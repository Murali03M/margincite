use std::sync::Arc;
use std::time::Duration;

use async_trait::async_trait;
use tokio_util::sync::CancellationToken;

use super::queue::{self, Job};

#[async_trait]
pub trait JobHandler: Send + Sync {
    fn kind(&self) -> &'static str;
    async fn run(&self, job: &Job) -> anyhow::Result<()>;

    /// Called once when a job of this kind has failed for good.
    async fn on_dead(&self, _job: &Job, _error: &str) {}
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
    match handler.run(&job).await {
        Ok(()) => {
            let _ = queue::complete(pool, job.id).await;
        }
        Err(err) => {
            tracing::warn!(error = %err, job_id = %job.id, "job failed");
            let message = err.to_string();
            if matches!(queue::fail(pool, job.id, &message).await, Ok(true)) {
                handler.on_dead(&job, &message).await;
            }
        }
    }
}
