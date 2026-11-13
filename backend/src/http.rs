use axum::routing::get;
use axum::{Json, Router};
use serde::Serialize;

use crate::envelope::Envelope;
use crate::error::AppError;
use crate::AppState;

#[derive(Serialize)]
struct Health {
    status: &'static str,
}

pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/healthz", get(health))
        .fallback(unknown)
        .with_state(state)
}

async fn health() -> Json<Envelope<Health>> {
    Json(Envelope::ok(Health { status: "ok" }))
}

async fn unknown() -> AppError {
    AppError::NotFound
}
