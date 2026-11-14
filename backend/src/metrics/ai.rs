//! AI visibility. Nothing feeds it yet: it reports why it is empty.

use serde::Serialize;
use sqlx::PgPool;
use time::OffsetDateTime;
use uuid::Uuid;

use super::Block;
use crate::error::AppError;

const NO_RUN: &str = "Run an AI visibility check to see this.";

#[derive(Debug, Serialize)]
pub struct EngineShare {
    pub engine: String,
    pub percent: f64,
    pub mentions: i64,
    pub answers: i64,
}

#[derive(Debug, Serialize)]
pub struct AiVisibility {
    pub percent: Option<f64>,
    pub mentions: Option<i64>,
    pub citations: Option<i64>,
    pub answers: i64,
    #[serde(with = "time::serde::rfc3339::option")]
    pub last_run_at: Option<OffsetDateTime>,
    pub engines: Vec<EngineShare>,
    pub reason: Option<String>,
}

impl Block for AiVisibility {
    fn unavailable(reason: &str) -> Self {
        AiVisibility {
            percent: None,
            mentions: None,
            citations: None,
            answers: 0,
            last_run_at: None,
            engines: Vec::new(),
            reason: Some(reason.to_string()),
        }
    }
}

pub async fn load(
    _pool: &PgPool,
    _workspace_id: Uuid,
    _site_id: Uuid,
) -> Result<AiVisibility, AppError> {
    Ok(AiVisibility::unavailable(NO_RUN))
}
