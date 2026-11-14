use std::sync::Arc;

use sqlx::PgPool;

pub mod auth;
pub mod checks;
pub mod config;
pub mod crawl;
pub mod envelope;
pub mod error;
mod http;
pub mod integrations;
pub mod jobs;
pub mod keywords;
pub mod secrets;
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
    /// Counts every request by the caller's address.
    pub(crate) limiter: Arc<http::RateLimiter>,
    /// Counts signed-in requests by workspace.
    pub(crate) workspace_limiter: Arc<http::RateLimiter>,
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
            workspace_limiter: Arc::new(http::RateLimiter::new(120)),
        }
    }
}

pub fn app(state: AppState) -> axum::Router {
    http::router(state)
}

/// The app as a service that tells each request its caller's address, which
/// the rate limiter keys on. Serve this, not `app`, outside of tests.
pub fn service(
    state: AppState,
) -> axum::extract::connect_info::IntoMakeServiceWithConnectInfo<axum::Router, std::net::SocketAddr>
{
    app(state).into_make_service_with_connect_info::<std::net::SocketAddr>()
}
