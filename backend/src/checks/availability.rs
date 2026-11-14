//! What a site has, which decides which checks can run for it.

use sqlx::PgExecutor;
use uuid::Uuid;

use super::catalog::Available;
use crate::error::AppError;

/// Reads what the site has right now. AI visibility has no data yet, so only
/// target keywords and Search Console count here.
pub async fn load<'e>(
    db: impl PgExecutor<'e>,
    workspace_id: Uuid,
    site_id: Uuid,
) -> Result<Available, AppError> {
    let (keywords, search_console): (bool, bool) = sqlx::query_as(concat!(
        "SELECT EXISTS(SELECT 1 FROM site_keywords WHERE workspace_id = $1 AND site_id = $2), ",
        crate::search_console_has_data_sql!()
    ))
    .bind(workspace_id)
    .bind(site_id)
    .fetch_one(db)
    .await
    .map_err(|err| AppError::Internal(err.into()))?;
    Ok(Available {
        keywords,
        search_console,
        ai_run: false,
    })
}
