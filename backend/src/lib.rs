use std::sync::Arc;

use sqlx::PgPool;

pub mod auth;
pub mod checks;
pub mod config;
pub mod crawl;
pub mod envelope;
pub mod error;
mod http;
pub mod jobs;
pub mod sites;
pub mod suggestions;
pub mod workspaces;

use auth::{Authenticator, DevTokenAuthenticator};
use config::Config;

#[derive(Clone)]
pub struct AppState {
    pub pool: PgPool,
    pub config: Arc<Config>,
    pub(crate) auth: Arc<dyn Authenticator>,
    pub(crate) limiter: Arc<http::RateLimiter>,
}

impl AppState {
    pub fn new(pool: PgPool, config: Arc<Config>) -> Self {
        let auth = Arc::new(DevTokenAuthenticator::new(
            pool.clone(),
            config.dev_tokens.clone(),
        ));
        Self {
            pool,
            config,
            auth,
            limiter: Arc::new(http::RateLimiter::new(120)),
        }
    }
}

pub fn app(state: AppState) -> axum::Router {
    http::router(state)
}
