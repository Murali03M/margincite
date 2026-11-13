use std::sync::Arc;

use sqlx::PgPool;

pub mod config;
pub mod envelope;
pub mod error;
mod http;

use config::Config;

#[derive(Clone)]
pub struct AppState {
    pub pool: PgPool,
    pub config: Arc<Config>,
}

pub fn app(state: AppState) -> axum::Router {
    http::router(state)
}
