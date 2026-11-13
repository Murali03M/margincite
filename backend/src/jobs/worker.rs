use std::sync::Arc;
use std::time::Duration;

use async_trait::async_trait;
use serde_json::Value;
use tokio_util::sync::CancellationToken;

use super::queue::{self, Job};

#[async_trait]
pub trait JobHandler: Send + Sync {
    fn kind(&self) -> &'static str;
    async fn run(&self, payload: Value) -> anyhow::Result<()>;
}

pub async fn run(
    pool: sqlx::PgPool,
    handlers: Vec<Arc<dyn JobHandler>>,
    shutdown: CancellationToken,
) {
    let mut tick = tokio::time::interval(Duration::from_secs(2));
    loop {
        tokio::select! {
            _ = shutdown.cancelled() => break,
            _ = tick.tick() => {
                if shutdown.is_cancelled() {
                    break;
                }
                let _ = queue::release_stale(&pool, Duration::from_secs(15 * 60)).await;
                match queue::claim(&pool, "margincite").await {
                    Ok(Some(job)) => dispatch(&pool, &handlers, job).await,
                    Ok(None) => {}
                    Err(err) => tracing::error!(error = %err, "could not claim a job"),
                }
            }
        }
    }
}

async fn dispatch(pool: &sqlx::PgPool, handlers: &[Arc<dyn JobHandler>], job: Job) {
    let Some(handler) = handlers.iter().find(|handler| handler.kind() == job.kind) else {
        let _ = queue::dead(pool, job.id, "No handler is registered for this job.").await;
        return;
    };
    match handler.run(job.payload).await {
        Ok(()) => {
            let _ = queue::complete(pool, job.id).await;
        }
        Err(err) => {
            tracing::warn!(error = %err, job_id = %job.id, "job failed");
            let _ = queue::fail(pool, job.id, &err.to_string()).await;
        }
    }
}
