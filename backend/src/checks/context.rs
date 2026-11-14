//! The inputs and outputs shared by every check.

use serde::{Deserialize, Serialize};
use url::Url;

use crate::crawl::extract::PageFacts;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Category {
    Technical,
    AiReadiness,
    Content,
}

impl Category {
    pub const ALL: [Category; 3] = [
        Category::Technical,
        Category::AiReadiness,
        Category::Content,
    ];

    pub fn as_str(self) -> &'static str {
        match self {
            Category::Technical => "technical",
            Category::AiReadiness => "ai_readiness",
            Category::Content => "content",
        }
    }

    pub fn parse(text: &str) -> Option<Category> {
        Category::ALL.into_iter().find(|c| c.as_str() == text)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum TargetKind {
    Page,
    Site,
}

impl TargetKind {
    pub fn as_str(self) -> &'static str {
        match self {
            TargetKind::Page => "page",
            TargetKind::Site => "site",
        }
    }
}

/// One crawled page, as the checks see it.
#[derive(Debug, Clone)]
pub struct PageView {
    pub url: String,
    pub depth: i32,
    pub in_sitemap: bool,
    pub status_code: Option<i32>,
    pub content_type: Option<String>,
    pub fetch_error: Option<String>,
    pub redirects: Vec<String>,
    pub response_ms: Option<i32>,
    pub bytes: Option<i32>,
    pub is_https: bool,
    pub x_robots_tag: Option<String>,
    pub needed_javascript: bool,
    pub facts: Option<PageFacts>,
}

impl PageView {
    /// A page that answered 200 and was read as HTML.
    pub fn is_html_ok(&self) -> bool {
        self.status_code == Some(200) && self.facts.is_some()
    }

    /// The page's facts, only when it is working HTML.
    pub fn html_facts(&self) -> Option<&PageFacts> {
        if self.is_html_ok() {
            self.facts.as_ref()
        } else {
            None
        }
    }

    /// An error status or a failed fetch.
    pub fn is_broken(&self) -> bool {
        self.fetch_error.is_some() || self.status_code.is_some_and(|code| code >= 400)
    }
}

/// A word or phrase a person wants the site to be found for, and the page
/// they chose for it, if any.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct KeywordTarget {
    pub keyword: String,
    pub target_url: Option<String>,
}

/// One search query and one page that Search Console showed for it.
#[derive(Debug, Clone, PartialEq)]
pub struct QueryPage {
    pub query: String,
    pub page: String,
    pub clicks: i64,
    pub impressions: i64,
}

/// What Search Console knows about the site, bounded by the sync's row limit.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct SearchData {
    pub rows: Vec<QueryPage>,
}

/// Everything a crawl found, loaded once and read by every check.
#[derive(Debug, Clone)]
pub struct CrawlContext {
    pub root: Url,
    pub robots_txt: Option<String>,
    pub sitemap_found: bool,
    pub pages: Vec<PageView>,
    /// The site's target keywords, oldest first. Empty when none were added.
    pub keywords: Vec<KeywordTarget>,
    /// `None` until Search Console is connected and has synced.
    pub search: Option<SearchData>,
}

impl CrawlContext {
    pub fn is_home(&self, page: &PageView) -> bool {
        page.depth == 0 || page.url == self.root.as_str()
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct Finding {
    pub check_id: &'static str,
    pub target: String,
    pub target_kind: TargetKind,
    pub evidence: serde_json::Value,
}

impl Finding {
    pub fn page(check_id: &'static str, target: &str, evidence: serde_json::Value) -> Self {
        Self {
            check_id,
            target: target.to_string(),
            target_kind: TargetKind::Page,
            evidence,
        }
    }

    pub fn site(check_id: &'static str, target: &str, evidence: serde_json::Value) -> Self {
        Self {
            check_id,
            target: target.to_string(),
            target_kind: TargetKind::Site,
            evidence,
        }
    }
}

#[cfg(test)]
pub mod fixtures {
    use super::*;

    pub fn root() -> Url {
        Url::parse("https://example.com/").unwrap()
    }

    /// A working page that triggers no check at all.
    pub fn healthy(url: &str) -> PageView {
        let words = "word ".repeat(400);
        let facts = PageFacts {
            title: Some(format!("A healthy page title for {url}")),
            meta_description: Some(format!(
                "A clear description of what this page offers to visitors, written for {url}"
            )),
            h1s: vec!["Heading".into()],
            headings: vec![],
            canonical: None,
            robots_meta: None,
            has_viewport: true,
            word_count: 400,
            text: format!("{words}{url}"),
            structured_data: vec![serde_json::json!({"@type": "Article"})],
            structured_data_errors: 0,
            links: vec![],
            images: vec![],
            has_scripts: false,
            published: Some("2026-01-01".into()),
            modified: None,
            author: Some("A. Writer".into()),
        };
        PageView {
            url: url.to_string(),
            depth: 1,
            in_sitemap: true,
            status_code: Some(200),
            content_type: Some("text/html".into()),
            fetch_error: None,
            redirects: vec![],
            response_ms: Some(200),
            bytes: Some(5_000),
            is_https: true,
            x_robots_tag: None,
            needed_javascript: false,
            facts: Some(facts),
        }
    }

    pub fn with_facts(url: &str, edit: impl FnOnce(&mut PageFacts)) -> PageView {
        let mut page = healthy(url);
        if let Some(facts) = page.facts.as_mut() {
            edit(facts);
        }
        page
    }

    pub fn context(pages: Vec<PageView>) -> CrawlContext {
        CrawlContext {
            root: root(),
            robots_txt: None,
            sitemap_found: true,
            pages,
            keywords: vec![],
            search: None,
        }
    }
}
