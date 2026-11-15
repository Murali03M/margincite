//! The `keyword_volumes` job: one request to DataForSEO refreshes the search
//! volume, competition and cost per click of all of a site's keywords. It is
//! started only by a person, and asks nothing without the workspace's own
//! DataForSEO login.
//!
//! A rate limit (the Google Ads endpoints allow 12 requests a minute per
//! account), a timeout or a provider error fails the job so the queue tries
//! again; a login that is refused or a balance that has run out ends it and
//! marks the setting, since retrying cannot help.

use std::sync::Arc;

use async_trait::async_trait;
use sqlx::PgPool;
use time::OffsetDateTime;
use uuid::Uuid;

use super::repo;
use crate::config::Config;
use crate::integrations::dataforseo::keywords::{fits, MAX_VOLUME_KEYWORDS};
use crate::integrations::dataforseo::{
    locations, pricing, Credentials, DataForSeoClient, DataForSeoError,
};
use crate::jobs::queue::{self, Job};
use crate::jobs::worker::JobHandler;
use crate::settings::resolve;
use crate::sites::repo as sites;

pub const KIND: &str = "keyword_volumes";
pub const USAGE_SOURCE: &str = "dataforseo";
pub const USAGE_KIND: &str = "keyword_volume";

pub struct KeywordVolumesJob {
    pool: PgPool,
    config: Arc<Config>,
    client: Arc<DataForSeoClient>,
}

impl KeywordVolumesJob {
    pub fn new(pool: PgPool, config: Arc<Config>, client: Arc<DataForSeoClient>) -> Self {
        Self {
            pool,
            config,
            client,
        }
    }
}

fn site_ids(job: &Job) -> anyhow::Result<(Uuid, Uuid)> {
    let id = |key: &str| -> anyhow::Result<Uuid> {
        job.payload
            .get(key)
            .and_then(|value| value.as_str())
            .unwrap_or("")
            .parse()
            .map_err(|err| anyhow::anyhow!("{key}: {err}"))
    };
    Ok((id("workspace_id")?, id("site_id")?))
}

#[async_trait]
impl JobHandler for KeywordVolumesJob {
    fn kind(&self) -> &'static str {
        KIND
    }

    async fn run(&self, job: &Job) -> anyhow::Result<()> {
        let (workspace_id, site_id) = site_ids(job)?;
        refresh(
            &self.pool,
            &self.config,
            &self.client,
            workspace_id,
            site_id,
        )
        .await
    }
}

/// Queues a refresh for right now, unless one is already waiting.
pub async fn enqueue(pool: &PgPool, workspace_id: Uuid, site_id: Uuid) -> anyhow::Result<bool> {
    queue::enqueue_site_job_unless_queued(
        pool,
        KIND,
        workspace_id,
        site_id,
        OffsetDateTime::now_utc(),
    )
    .await
}

/// Says on the DataForSEO setting what is wrong, until it is tested again.
pub async fn mark_setting(pool: &PgPool, workspace_id: Uuid, err: DataForSeoError) {
    if let Err(failure) = crate::settings::repo::set_status(
        pool,
        workspace_id,
        crate::settings::DATAFORSEO,
        Some(&err.to_string()),
        None,
    )
    .await
    {
        tracing::warn!(error = %failure, "could not mark the DataForSEO setting");
    }
}

async fn refresh(
    pool: &PgPool,
    config: &Config,
    client: &DataForSeoClient,
    workspace_id: Uuid,
    site_id: Uuid,
) -> anyhow::Result<()> {
    let place = match sites::get_settings(pool, workspace_id, site_id).await {
        Ok(settings) => settings,
        Err(crate::error::AppError::NotFound) => return Ok(()),
        Err(err) => return Err(err.into()),
    };
    let Some((login, password)) = resolve::dataforseo(pool, config, workspace_id).await? else {
        return Ok(());
    };
    let asked: Vec<String> = repo::list(pool, workspace_id, site_id)
        .await?
        .into_iter()
        .map(|row| row.keyword)
        .filter(|keyword| fits(keyword))
        .take(MAX_VOLUME_KEYWORDS)
        .collect();
    let Some(location_code) = locations::location_code(&place.country) else {
        return Ok(());
    };
    if asked.is_empty() {
        return Ok(());
    }
    let credentials = Credentials {
        login: &login,
        password: &password,
    };
    let language = locations::ads_language(&place.language);
    match client
        .search_volume(&credentials, &asked, location_code, language)
        .await
    {
        Ok(found) => {
            crate::usage::record_quietly(
                pool,
                workspace_id,
                USAGE_SOURCE,
                USAGE_KIND,
                1,
                Some(pricing::ADS_REQUEST_USD),
            )
            .await;
            repo::save_metrics(pool, workspace_id, site_id, &asked, &found).await?;
            Ok(())
        }
        Err(err) if err.is_fatal() => {
            mark_setting(pool, workspace_id, err).await;
            Ok(())
        }
        Err(err) if err.is_temporary() => Err(anyhow::anyhow!(err.to_string())),
        Err(_) => Ok(()),
    }
}
