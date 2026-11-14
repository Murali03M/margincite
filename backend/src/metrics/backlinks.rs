//! Backlinks. Nothing feeds it yet: it reports why it is empty.

use serde::Serialize;
use sqlx::PgPool;
use time::OffsetDateTime;
use uuid::Uuid;

use super::Block;
use crate::error::AppError;

const NOT_CONNECTED: &str = "Connect Bing Webmaster Tools to see backlinks.";

#[derive(Debug, Serialize)]
pub struct LinkedPage {
    pub url: String,
    pub count: i64,
}

#[derive(Debug, Serialize)]
pub struct Backlinks {
    pub total: Option<i64>,
    pub linked_pages: Option<i64>,
    pub top_pages: Vec<LinkedPage>,
    pub source: &'static str,
    #[serde(with = "time::serde::rfc3339::option")]
    pub synced_at: Option<OffsetDateTime>,
    pub reason: Option<String>,
}

impl Block for Backlinks {
    fn unavailable(reason: &str) -> Self {
        Backlinks {
            total: None,
            linked_pages: None,
            top_pages: Vec::new(),
            source: "bing",
            synced_at: None,
            reason: Some(reason.to_string()),
        }
    }
}

pub async fn load(
    _pool: &PgPool,
    _workspace_id: Uuid,
    _site_id: Uuid,
) -> Result<Backlinks, AppError> {
    Ok(Backlinks::unavailable(NOT_CONNECTED))
}
