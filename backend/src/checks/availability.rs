//! What a site has, which decides which checks can run for it.

use sqlx::PgExecutor;
use uuid::Uuid;

use super::catalog::Available;
use crate::error::AppError;

/// Reads what the site has right now. Search Console and AI visibility have
/// no data yet, so only target keywords can count here.
pub async fn load<'e>(
    db: impl PgExecutor<'e>,
    workspace_id: Uuid,
    site_id: Uuid,
) -> Result<Available, AppError> {
    let keywords: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM site_keywords WHERE workspace_id = $1 AND site_id = $2)",
    )
    .bind(workspace_id)
    .bind(site_id)
    .fetch_one(db)
    .await
    .map_err(|err| AppError::Internal(err.into()))?;
    Ok(Available {
        keywords,
        search_console: false,
        ai_run: false,
    })
}
