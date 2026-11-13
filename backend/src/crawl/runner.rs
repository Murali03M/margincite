use std::collections::{HashSet, VecDeque};
use std::sync::Arc;
use std::time::Duration;

use async_trait::async_trait;
use serde_json::{json, Value};
use url::Url;
use uuid::Uuid;

use super::client::CrawlClient;
use super::extract::{self, PageFacts};
use super::render::Renderer;
use super::repo::{self, Finish, NewPage};
use super::robots::{self, Robots};
use super::sitemap;
use super::urls;
use crate::error::AppError;
use crate::jobs::worker::JobHandler;
use crate::sites::scope::SiteScope;

#[derive(Debug, Clone, Copy)]
pub struct CrawlSettings {
    pub concurrency: usize,
    pub delay: Duration,
}

impl Default for CrawlSettings {
    fn default() -> Self {
        Self {
            concurrency: 2,
            delay: Duration::from_millis(500),
        }
    }
}

#[derive(Clone)]
pub struct CrawlDeps {
    pub pool: sqlx::PgPool,
    pub client: CrawlClient,
    pub renderer: Arc<dyn Renderer>,
    pub settings: CrawlSettings,
}

struct Item {
    url: Url,
    depth: i32,
    in_sitemap: bool,
}

struct Frontier {
    queue: VecDeque<Item>,
    seen: HashSet<String>,
}

impl Frontier {
    fn new() -> Self {
        Self {
            queue: VecDeque::new(),
            seen: HashSet::new(),
        }
    }

    fn push(&mut self, url: Url, depth: i32, in_sitemap: bool) {
        let url = urls::normalize(&url);
        let key = url.as_str().to_string();
        if let Some(existing) = self.queue.iter_mut().find(|item| item.url.as_str() == key) {
            existing.in_sitemap |= in_sitemap;
            return;
        }
        if !self.seen.insert(key) {
            return;
        }
        self.queue.push_back(Item {
            url,
            depth,
            in_sitemap,
        });
    }

    fn pop_n(&mut self, n: usize) -> Vec<Item> {
        let mut batch = Vec::new();
        while batch.len() < n {
            let Some(item) = self.queue.pop_front() else {
                break;
            };
            batch.push(item);
        }
        batch
    }
}

pub async fn run_crawl(deps: &CrawlDeps, workspace_id: Uuid, crawl_id: Uuid) -> anyhow::Result<()> {
    let crawl = match repo::get_crawl(&deps.pool, workspace_id, crawl_id).await {
        Ok(crawl) => crawl,
        Err(AppError::NotFound) => return Ok(()),
        Err(err) => return Err(err.into()),
    };
    let site = match crate::sites::repo::get(&deps.pool, workspace_id, crawl.site_id).await {
        Ok(site) => site,
        Err(AppError::NotFound) => return Ok(()),
        Err(err) => return Err(err.into()),
    };
    repo::mark_running(&deps.pool, workspace_id, crawl_id).await?;
    let scope = scope_from_site(&site)?;
    let outcome = robots::load_robots(&deps.client, &scope).await;
    let llms = llms_exists(&deps.client, &scope).await;
    let map = sitemap::load_sitemap_urls(&deps.client, &scope, &outcome.rules).await;
    repo::note_discovery(
        &deps.pool,
        workspace_id,
        crawl_id,
        outcome.raw.as_deref(),
        map.found,
        llms,
    )
    .await?;
    if outcome.unreachable {
        return finish_now(
            deps,
            workspace_id,
            crawl_id,
            &done(
                "failed",
                "site_unreachable",
                0,
                0,
                Some("The site could not be reached."),
            ),
        )
        .await;
    }
    if !outcome.rules.allows(&scope.root) {
        return finish_now(
            deps,
            workspace_id,
            crawl_id,
            &done("completed", "robots_blocked", 0, 0, None),
        )
        .await;
    }
    let mut frontier = seed_frontier(deps, workspace_id, crawl_id, &scope, &map.urls).await?;
    let delay = polite_delay(deps.settings, &outcome.rules);
    let walk = Walk {
        deps,
        workspace_id,
        crawl_id,
        scope: &scope,
        rules: &outcome.rules,
    };
    let (crawled, failed, reason) = crawl_pages(&walk, &mut frontier, site.page_cap, delay).await?;
    let status = if reason == "site_unreachable" {
        "failed"
    } else {
        "completed"
    };
    let error =
        (reason == "site_unreachable").then(|| "The site could not be reached.".to_string());
    finish_now(
        deps,
        workspace_id,
        crawl_id,
        &done(status, reason, crawled, failed, error.as_deref()),
    )
    .await
}

struct Walk<'a> {
    deps: &'a CrawlDeps,
    workspace_id: Uuid,
    crawl_id: Uuid,
    scope: &'a SiteScope,
    rules: &'a Robots,
}

fn done(
    status: &str,
    stop_reason: &str,
    pages_crawled: i32,
    pages_failed: i32,
    error: Option<&str>,
) -> Finish {
    Finish {
        status: status.to_string(),
        stop_reason: stop_reason.to_string(),
        pages_crawled,
        pages_failed,
        error: error.map(str::to_string),
    }
}

fn scope_from_site(site: &crate::sites::repo::Site) -> anyhow::Result<SiteScope> {
    Ok(SiteScope {
        root: Url::parse(&site.root_url)?,
        host: site.host.clone(),
        path_prefix: site.path_prefix.clone(),
    })
}

async fn seed_frontier(
    deps: &CrawlDeps,
    workspace_id: Uuid,
    crawl_id: Uuid,
    scope: &SiteScope,
    sitemap_urls: &[Url],
) -> Result<Frontier, AppError> {
    let mut frontier = Frontier::new();
    for url in repo::crawled_urls(&deps.pool, workspace_id, crawl_id).await? {
        if let Ok(url) = Url::parse(&url) {
            frontier.seen.insert(urls::normalize(&url).to_string());
        }
    }
    frontier.push(scope.root.clone(), 0, false);
    for url in sitemap_urls {
        frontier.push(url.clone(), 0, true);
    }
    for (href, depth, in_sitemap) in repo::stored_links(&deps.pool, workspace_id, crawl_id).await? {
        if let Ok(url) = Url::parse(&href) {
            if scope.contains(&url) {
                frontier.push(url, depth, in_sitemap);
            }
        }
    }
    Ok(frontier)
}

async fn crawl_pages(
    walk: &Walk<'_>,
    frontier: &mut Frontier,
    page_cap: i32,
    delay: Duration,
) -> anyhow::Result<(i32, i32, &'static str)> {
    let mut crawled = repo::crawled_urls(&walk.deps.pool, walk.workspace_id, walk.crawl_id)
        .await?
        .len() as i32;
    let mut failed = 0;
    let mut first_failed_hard = crawled == 0;
    while crawled < page_cap {
        let room = (page_cap - crawled) as usize;
        let batch = frontier.pop_n(room.min(walk.deps.settings.concurrency.max(1)));
        if batch.is_empty() {
            return Ok((crawled, failed, "finished"));
        }
        let pages = fetch_batch(walk.deps, batch).await;
        for page in pages {
            let http_failed = page.row.status_code.unwrap_or(0) >= 500;
            if page.fetch_error.is_some() || http_failed {
                failed += 1;
            }
            if !page.hard_failure {
                first_failed_hard = false;
            }
            for (link, depth) in &page.links {
                if walk.scope.contains(link) && walk.rules.allows(link) {
                    frontier.push(link.clone(), *depth, false);
                }
            }
            repo::upsert_page(&walk.deps.pool, walk.workspace_id, walk.crawl_id, &page.row).await?;
            crawled += 1;
        }
        if first_failed_hard {
            return Ok((crawled, failed, "site_unreachable"));
        }
        if delay > Duration::ZERO && crawled < page_cap && !frontier.queue.is_empty() {
            tokio::time::sleep(delay).await;
        }
    }
    let reason = if frontier.queue.is_empty() {
        "finished"
    } else {
        "page_cap"
    };
    Ok((crawled, failed, reason))
}

struct FetchedPage {
    row: NewPage,
    links: Vec<(Url, i32)>,
    fetch_error: Option<String>,
    hard_failure: bool,
}

async fn fetch_batch(deps: &CrawlDeps, batch: Vec<Item>) -> Vec<FetchedPage> {
    let mut tasks = Vec::new();
    for item in batch {
        let client = deps.client.clone();
        let renderer = deps.renderer.clone();
        tasks.push(async move { fetch_one(&client, renderer, item).await });
    }
    futures::future::join_all(tasks).await
}

async fn fetch_one(client: &CrawlClient, renderer: Arc<dyn Renderer>, item: Item) -> FetchedPage {
    let fetched = client.fetch(&item.url).await;
    let hard_failure = fetched.error.is_some() && fetched.status.is_none();
    let fetch_error = fetched.error.as_ref().map(|err| err.to_string());
    let (facts, needed) = page_facts(&fetched, &renderer).await;
    let links = facts
        .as_ref()
        .map(|facts| {
            facts
                .links
                .iter()
                .map(|link| (link.url.clone(), item.depth + 1))
                .collect()
        })
        .unwrap_or_default();
    let (facts_json, text) = split_text(facts);
    FetchedPage {
        row: NewPage {
            url: item.url.to_string(),
            depth: item.depth,
            in_sitemap: item.in_sitemap,
            status_code: fetched.status.map(i32::from),
            content_type: fetched.content_type,
            fetch_error: fetch_error.clone(),
            redirects: json!(fetched
                .redirects
                .iter()
                .map(|url| url.as_str())
                .collect::<Vec<_>>()),
            response_ms: Some(fetched.elapsed_ms as i32),
            bytes: Some(fetched.bytes as i32),
            is_https: item.url.scheme() == "https",
            x_robots_tag: fetched
                .headers
                .get("x-robots-tag")
                .and_then(|value| value.to_str().ok())
                .map(str::to_string),
            needed_javascript: needed,
            facts: facts_json,
            text,
        },
        links,
        fetch_error,
        hard_failure,
    }
}

async fn page_facts(
    fetched: &super::client::Fetched,
    renderer: &Arc<dyn Renderer>,
) -> (Option<PageFacts>, bool) {
    let Some(body) = fetched.body.as_deref() else {
        return (None, false);
    };
    let mut facts = extract::extract(body, &fetched.final_url);
    if !extract::looks_javascript_only(&facts) {
        return (Some(facts), false);
    }
    match renderer.render(&fetched.final_url).await {
        Ok(html) => {
            let rendered = extract::extract(&html, &fetched.final_url);
            if rendered.word_count > facts.word_count {
                facts = rendered;
            }
            (Some(facts), true)
        }
        Err(_) => (Some(facts), true),
    }
}

fn split_text(facts: Option<PageFacts>) -> (Option<Value>, Option<String>) {
    let Some(facts) = facts else {
        return (None, None);
    };
    let text = facts.text.clone();
    let mut value = serde_json::to_value(&facts).unwrap_or(Value::Null);
    if let Some(object) = value.as_object_mut() {
        object.remove("text");
    }
    (Some(value), Some(text))
}

async fn llms_exists(client: &CrawlClient, scope: &SiteScope) -> bool {
    let mut url = scope.root.clone();
    url.set_path("/llms.txt");
    url.set_query(None);
    let fetched = client.fetch_text(&url).await;
    matches!(fetched.status, Some(code) if (200..300).contains(&code))
}

fn parse_id(payload: &Value, key: &str) -> anyhow::Result<Uuid> {
    payload
        .get(key)
        .and_then(|value| value.as_str())
        .unwrap_or("")
        .parse()
        .map_err(|err| anyhow::anyhow!("{key}: {err}"))
}

fn polite_delay(settings: CrawlSettings, rules: &Robots) -> Duration {
    let asked = rules.crawl_delay().unwrap_or(Duration::ZERO);
    settings.delay.max(asked).min(Duration::from_secs(5))
}

async fn finish_now(
    deps: &CrawlDeps,
    workspace_id: Uuid,
    crawl_id: Uuid,
    done: &Finish,
) -> anyhow::Result<()> {
    let analysed = analyse(deps, workspace_id, crawl_id, done).await;
    repo::finish(&deps.pool, workspace_id, crawl_id, &analysed).await?;
    if let Ok(crawl) = repo::get_crawl(&deps.pool, workspace_id, crawl_id).await {
        schedule_next(&deps.pool, workspace_id, crawl.site_id).await?;
        repo::trim_old_text(&deps.pool, workspace_id, crawl.site_id).await?;
    }
    Ok(())
}

/// Runs the checks for a crawl that completed. A failure is kept as the
/// crawl's `error` and never changes how the crawl ended.
async fn analyse(deps: &CrawlDeps, workspace_id: Uuid, crawl_id: Uuid, done: &Finish) -> Finish {
    if done.status != "completed" {
        return done.clone();
    }
    match crate::checks::store::run_for_crawl(&deps.pool, workspace_id, crawl_id).await {
        Ok(()) => done.clone(),
        Err(err) => {
            tracing::error!(%crawl_id, error = %err, "checks failed after a crawl");
            Finish {
                error: Some("The checks could not be run for this crawl.".into()),
                ..done.clone()
            }
        }
    }
}

pub async fn schedule_next(
    pool: &sqlx::PgPool,
    workspace_id: Uuid,
    site_id: Uuid,
) -> anyhow::Result<()> {
    if crate::sites::repo::get(pool, workspace_id, site_id)
        .await
        .is_err()
    {
        return Ok(());
    }
    let run_at = time::OffsetDateTime::now_utc() + time::Duration::days(7);
    crate::jobs::queue::enqueue(
        pool,
        "crawl",
        &serde_json::json!({
            "workspace_id": workspace_id,
            "site_id": site_id,
            "trigger": "scheduled"
        }),
        run_at,
    )
    .await?;
    Ok(())
}

pub struct CrawlJob {
    pub deps: CrawlDeps,
}

#[async_trait]
impl JobHandler for CrawlJob {
    fn kind(&self) -> &'static str {
        "crawl"
    }

    async fn run(&self, payload: Value) -> anyhow::Result<()> {
        let workspace_id = parse_id(&payload, "workspace_id")?;
        if let Some(crawl_id) = payload.get("crawl_id").and_then(|value| value.as_str()) {
            return run_crawl(&self.deps, workspace_id, crawl_id.parse()?).await;
        }
        let site_id = parse_id(&payload, "site_id")?;
        if crate::sites::repo::get(&self.deps.pool, workspace_id, site_id)
            .await
            .is_err()
        {
            return Ok(());
        }
        let trigger = payload["trigger"].as_str().unwrap_or("scheduled");
        let crawl_id = repo::create_crawl(&self.deps.pool, workspace_id, site_id, trigger).await?;
        run_crawl(&self.deps, workspace_id, crawl_id).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tracking_parameters_share_one_queue_slot() {
        let mut frontier = Frontier::new();
        let plain = Url::parse("https://example.com/a?id=2").unwrap();
        let tracked = Url::parse("https://example.com/a?id=2&utm_source=x#top").unwrap();
        frontier.push(plain, 1, false);
        frontier.push(tracked, 1, true);
        assert_eq!(frontier.queue.len(), 1);
        assert!(frontier.queue[0].in_sitemap);
    }
}
