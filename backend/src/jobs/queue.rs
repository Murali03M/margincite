use serde_json::Value;
use time::OffsetDateTime;
use uuid::Uuid;

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct Job {
    pub id: Uuid,
    pub kind: String,
    pub payload: Value,
    pub attempts: i32,
}

pub async fn enqueue(
    pool: &sqlx::PgPool,
    kind: &str,
    payload: &Value,
    run_at: OffsetDateTime,
) -> anyhow::Result<Uuid> {
    let id = Uuid::new_v4();
    sqlx::query(
        "INSERT INTO jobs (id, kind, payload, status, run_at) VALUES ($1, $2, $3, 'queued', $4)",
    )
    .bind(id)
    .bind(kind)
    .bind(payload)
    .bind(run_at)
    .execute(pool)
    .await?;
    Ok(id)
}

pub async fn claim(pool: &sqlx::PgPool, worker: &str) -> anyhow::Result<Option<Job>> {
    let job = sqlx::query_as::<_, Job>(
        "UPDATE jobs
         SET status = 'running', attempts = attempts + 1, locked_at = now(), locked_by = $1
         WHERE id = (
             SELECT id FROM jobs
             WHERE status = 'queued' AND run_at <= now()
             ORDER BY run_at, created_at
             FOR UPDATE SKIP LOCKED
             LIMIT 1
         )
         RETURNING id, kind, payload, attempts",
    )
    .bind(worker)
    .fetch_optional(pool)
    .await?;
    Ok(job)
}

pub async fn complete(pool: &sqlx::PgPool, id: Uuid) -> anyhow::Result<()> {
    sqlx::query(
        "UPDATE jobs SET status = 'done', locked_at = NULL, locked_by = NULL WHERE id = $1",
    )
    .bind(id)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn fail(pool: &sqlx::PgPool, id: Uuid, error: &str) -> anyhow::Result<()> {
    let attempts: i32 = sqlx::query_scalar("SELECT attempts FROM jobs WHERE id = $1")
        .bind(id)
        .fetch_one(pool)
        .await?;
    if attempts >= 3 {
        dead(pool, id, error).await
    } else {
        let delay_secs: i64 = if attempts <= 1 { 60 } else { 300 };
        sqlx::query(
            "UPDATE jobs
             SET status = 'queued', run_at = now() + ($2 * interval '1 second'),
                 last_error = $3, locked_at = NULL, locked_by = NULL
             WHERE id = $1",
        )
        .bind(id)
        .bind(delay_secs)
        .bind(error)
        .execute(pool)
        .await?;
        Ok(())
    }
}

pub async fn dead(pool: &sqlx::PgPool, id: Uuid, error: &str) -> anyhow::Result<()> {
    sqlx::query(
        "UPDATE jobs SET status = 'failed', last_error = $2, locked_at = NULL, locked_by = NULL WHERE id = $1",
    )
    .bind(id)
    .bind(error)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn release_stale(
    pool: &sqlx::PgPool,
    older_than: std::time::Duration,
) -> anyhow::Result<u64> {
    let secs = i64::try_from(older_than.as_secs()).unwrap_or(i64::MAX);
    let result = sqlx::query(
        "UPDATE jobs
         SET status = 'queued', locked_at = NULL, locked_by = NULL
         WHERE status = 'running' AND locked_at < now() - ($1 * interval '1 second')",
    )
    .bind(secs)
    .execute(pool)
    .await?;
    Ok(result.rows_affected())
}
