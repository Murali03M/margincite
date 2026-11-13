use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::routing::get;
use axum::{Json, Router};
use serde::Deserialize;
use uuid::Uuid;

use super::repo;
use super::scope::SiteScope;
use crate::auth::Principal;
use crate::envelope::Envelope;
use crate::error::AppError;
use crate::AppState;

/// Sites one workspace may hold.
const MAX_SITES: i64 = 25;

#[derive(Deserialize)]
struct CreateSite {
    url: String,
    name: Option<String>,
}

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/api/v1/sites", get(list_sites).post(create_site))
        .route("/api/v1/sites/{id}", get(get_site).delete(delete_site))
}

async fn list_sites(
    State(state): State<AppState>,
    principal: Principal,
) -> Result<Json<Envelope<Vec<repo::Site>>>, AppError> {
    let sites = repo::list(&state.pool, principal.workspace_id).await?;
    Ok(Json(Envelope::ok(sites)))
}

async fn create_site(
    State(state): State<AppState>,
    principal: Principal,
    Json(body): Json<CreateSite>,
) -> Result<(StatusCode, Json<Envelope<CreatedSite>>), AppError> {
    let scope = SiteScope::parse(&body.url).map_err(|err| AppError::Invalid(err.to_string()))?;
    if repo::count(&state.pool, principal.workspace_id).await? >= MAX_SITES {
        return Err(AppError::Conflict(
            "You have reached the limit of 25 sites. Delete one to add another.".into(),
        ));
    }
    crate::crawl::routes::ensure_daily_allowance(&state.pool, principal.workspace_id).await?;
    let site = repo::create(&state.pool, principal.workspace_id, &scope, body.name).await?;
    let first_crawl_id =
        crate::crawl::routes::start_for_site(&state, principal.workspace_id, site.id, "first")
            .await?;
    Ok((
        StatusCode::CREATED,
        Json(Envelope::ok(CreatedSite {
            site,
            first_crawl_id,
        })),
    ))
}

#[derive(serde::Serialize)]
struct CreatedSite {
    #[serde(flatten)]
    site: repo::Site,
    first_crawl_id: Uuid,
}

async fn get_site(
    State(state): State<AppState>,
    principal: Principal,
    Path(id): Path<Uuid>,
) -> Result<Json<Envelope<repo::Site>>, AppError> {
    let site = repo::get(&state.pool, principal.workspace_id, id).await?;
    Ok(Json(Envelope::ok(site)))
}

async fn delete_site(
    State(state): State<AppState>,
    principal: Principal,
    Path(id): Path<Uuid>,
) -> Result<Json<Envelope<serde_json::Value>>, AppError> {
    repo::delete(&state.pool, principal.workspace_id, id).await?;
    Ok(Json(Envelope::ok(serde_json::json!({ "deleted": true }))))
}
