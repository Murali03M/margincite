use std::collections::{HashMap, VecDeque};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use axum::extract::State;
use axum::http::Request;
use axum::middleware::Next;
use axum::response::Response;
use axum::routing::get;
use axum::{middleware, Json, Router};
use serde::Serialize;
use uuid::Uuid;

use crate::auth::Principal;
use crate::envelope::Envelope;
use crate::error::AppError;
use crate::workspaces;
use crate::AppState;

#[derive(Serialize)]
struct Health {
    status: &'static str,
}

#[derive(Serialize)]
struct Me {
    user_id: Uuid,
    workspace_id: Uuid,
    email: String,
}

pub struct RateLimiter {
    max: usize,
    hits: Mutex<HashMap<String, VecDeque<Instant>>>,
}

impl RateLimiter {
    pub fn new(max: usize) -> Self {
        Self {
            max,
            hits: Mutex::new(HashMap::new()),
        }
    }

    pub fn allow(&self, key: &str) -> bool {
        let mut hits = self
            .hits
            .lock()
            .unwrap_or_else(|poison| poison.into_inner());
        let now = Instant::now();
        let window = hits.entry(key.to_string()).or_default();
        while window
            .front()
            .is_some_and(|at| now.duration_since(*at) > Duration::from_secs(60))
        {
            window.pop_front();
        }
        if window.len() >= self.max {
            return false;
        }
        window.push_back(now);
        true
    }
}

pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/healthz", get(health))
        .route("/api/v1/me", get(me))
        .merge(crate::sites::routes::routes())
        .merge(crate::crawl::routes::routes())
        .merge(crate::suggestions::routes::routes())
        .fallback(unknown)
        .layer(middleware::from_fn_with_state(
            state.clone(),
            limit_requests,
        ))
        .with_state(state)
}

async fn health() -> Json<Envelope<Health>> {
    Json(Envelope::ok(Health { status: "ok" }))
}

async fn me(
    State(state): State<AppState>,
    principal: Principal,
) -> Result<Json<Envelope<Me>>, AppError> {
    let email =
        workspaces::email_of(&state.pool, principal.user_id, principal.workspace_id).await?;
    Ok(Json(Envelope::ok(Me {
        user_id: principal.user_id,
        workspace_id: principal.workspace_id,
        email,
    })))
}

async fn unknown() -> AppError {
    AppError::NotFound
}

async fn limit_requests(
    State(state): State<AppState>,
    request: Request<axum::body::Body>,
    next: Next,
) -> Result<Response, AppError> {
    let key = limit_key(&request);
    if !state.limiter.allow(&key) {
        return Err(AppError::RateLimited);
    }
    Ok(next.run(request).await)
}

fn limit_key(request: &Request<axum::body::Body>) -> String {
    request
        .headers()
        .get(axum::http::header::AUTHORIZATION)
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.strip_prefix("Bearer "))
        .filter(|token| !token.is_empty())
        .map(|token| format!("token:{token}"))
        .unwrap_or_else(|| "ip:unknown".to_string())
}
