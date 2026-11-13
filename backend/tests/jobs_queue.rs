use std::sync::{Arc, Mutex};
use std::time::Duration;

use async_trait::async_trait;
use margincite::jobs::queue::{self, Job};
use margincite::jobs::worker::{self, JobHandler};
use serde_json::json;
use sqlx::PgPool;
use time::OffsetDateTime;
use tokio_util::sync::CancellationToken;
use uuid::Uuid;

struct Record {
    seen: Mutex<Vec<serde_json::Value>>,
    fail: bool,
}

#[async_trait]
impl JobHandler for Record {
    fn kind(&self) -> &'static str {
        "record"
    }

    async fn run(&self, payload: serde_json::Value) -> anyhow::Result<()> {
        if self.fail && payload["fail"] == true {
            anyhow::bail!("handler failed");
        }
        self.seen.lock().unwrap().push(payload);
        Ok(())
    }
}

async fn due(pool: &PgPool, kind: &str) -> Uuid {
    queue::enqueue(pool, kind, &json!({}), OffsetDateTime::now_utc())
        .await
        .unwrap()
}

#[sqlx::test]
async fn a_due_job_is_claimed_once(pool: PgPool) {
    let id = due(&pool, "crawl").await;
    let first = queue::claim(&pool, "a").await.unwrap().unwrap();
    assert_eq!(first.id, id);
    assert!(queue::claim(&pool, "b").await.unwrap().is_none());
}

#[sqlx::test]
async fn a_future_job_is_not_claimed(pool: PgPool) {
    queue::enqueue(
        &pool,
        "crawl",
        &json!({}),
        OffsetDateTime::now_utc() + time::Duration::hours(1),
    )
    .await
    .unwrap();
    assert!(queue::claim(&pool, "a").await.unwrap().is_none());
}

#[sqlx::test]
async fn two_workers_never_get_the_same_job(pool: PgPool) {
    for _ in 0..20 {
        due(&pool, "crawl").await;
    }
    let mut tasks = Vec::new();
    for worker in 0..4 {
        let pool = pool.clone();
        tasks.push(tokio::spawn(async move {
            let mut ids = Vec::new();
            for _ in 0..20 {
                if let Some(job) = queue::claim(&pool, &format!("w{worker}")).await.unwrap() {
                    ids.push(job.id);
                }
            }
            ids
        }));
    }
    let mut all = Vec::new();
    for task in tasks {
        all.extend(task.await.unwrap());
    }
    all.sort();
    all.dedup();
    assert_eq!(all.len(), 20);
}

#[sqlx::test]
async fn a_failed_job_is_retried_later(pool: PgPool) {
    let id = due(&pool, "crawl").await;
    queue::claim(&pool, "a").await.unwrap().unwrap();
    queue::fail(&pool, id, "boom").await.unwrap();
    let (status, attempts, wait): (String, i32, f64) = sqlx::query_as(
        "SELECT status, attempts, EXTRACT(EPOCH FROM (run_at - now()))::float8 FROM jobs WHERE id = $1",
    )
    .bind(id)
    .fetch_one(&pool)
    .await
    .unwrap();
    assert_eq!(status, "queued");
    assert_eq!(attempts, 1);
    assert!((50.0..80.0).contains(&wait), "{wait}");
}

#[sqlx::test]
async fn a_job_is_failed_for_good_after_three_tries(pool: PgPool) {
    let id = due(&pool, "crawl").await;
    for _ in 0..3 {
        sqlx::query("UPDATE jobs SET status = 'queued', run_at = now() WHERE id = $1")
            .bind(id)
            .execute(&pool)
            .await
            .unwrap();
        queue::claim(&pool, "a").await.unwrap().unwrap();
        queue::fail(&pool, id, "boom").await.unwrap();
    }
    let status: String = sqlx::query_scalar("SELECT status FROM jobs WHERE id = $1")
        .bind(id)
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(status, "failed");
}

#[sqlx::test]
async fn a_stale_running_job_is_released(pool: PgPool) {
    let id = Uuid::new_v4();
    sqlx::query(
        "INSERT INTO jobs (id, kind, payload, status, run_at, attempts, locked_at, locked_by)
         VALUES ($1, 'crawl', '{}', 'running', now(), 1, now() - interval '16 minutes', 'dead')",
    )
    .bind(id)
    .execute(&pool)
    .await
    .unwrap();
    let released = queue::release_stale(&pool, Duration::from_secs(15 * 60))
        .await
        .unwrap();
    assert_eq!(released, 1);
    let job = queue::claim(&pool, "a").await.unwrap().unwrap();
    assert_eq!(job.id, id);
}

#[sqlx::test]
async fn the_worker_runs_a_handler_and_marks_it_done(pool: PgPool) {
    let handler = Arc::new(Record {
        seen: Mutex::new(Vec::new()),
        fail: false,
    });
    let shutdown = CancellationToken::new();
    let running = tokio::spawn(worker::run(
        pool.clone(),
        vec![handler.clone()],
        shutdown.clone(),
    ));
    let id = queue::enqueue(&pool, "record", &json!({"n": 1}), OffsetDateTime::now_utc())
        .await
        .unwrap();
    wait_for_status(&pool, id, "done").await;
    shutdown.cancel();
    running.await.unwrap();
    assert_eq!(handler.seen.lock().unwrap().len(), 1);
}

#[sqlx::test]
async fn a_handler_error_is_recorded_without_stopping_the_worker(pool: PgPool) {
    let handler = Arc::new(Record {
        seen: Mutex::new(Vec::new()),
        fail: true,
    });
    let shutdown = CancellationToken::new();
    let running = tokio::spawn(worker::run(pool.clone(), vec![handler], shutdown.clone()));
    let bad = queue::enqueue(
        &pool,
        "record",
        &json!({"fail": true}),
        OffsetDateTime::now_utc(),
    )
    .await
    .unwrap();
    let good = queue::enqueue(
        &pool,
        "record",
        &json!({"fail": false}),
        OffsetDateTime::now_utc(),
    )
    .await
    .unwrap();
    wait_for_status(&pool, good, "done").await;
    let error: String = sqlx::query_scalar("SELECT last_error FROM jobs WHERE id = $1")
        .bind(bad)
        .fetch_one(&pool)
        .await
        .unwrap();
    assert!(error.contains("handler failed"));
    shutdown.cancel();
    running.await.unwrap();
}

#[sqlx::test]
async fn a_job_of_unknown_kind_is_failed_with_a_reason(pool: PgPool) {
    let shutdown = CancellationToken::new();
    let running = tokio::spawn(worker::run(pool.clone(), vec![], shutdown.clone()));
    let id = due(&pool, "missing").await;
    wait_for_status(&pool, id, "failed").await;
    let error: String = sqlx::query_scalar("SELECT last_error FROM jobs WHERE id = $1")
        .bind(id)
        .fetch_one(&pool)
        .await
        .unwrap();
    assert!(error.contains("No handler"));
    shutdown.cancel();
    running.await.unwrap();
}

async fn wait_for_status(pool: &PgPool, id: Uuid, wanted: &str) {
    for _ in 0..30 {
        let status: Option<String> = sqlx::query_scalar("SELECT status FROM jobs WHERE id = $1")
            .bind(id)
            .fetch_optional(pool)
            .await
            .unwrap();
        if status.as_deref() == Some(wanted) {
            return;
        }
        tokio::time::sleep(Duration::from_millis(100)).await;
    }
    panic!("job {id} did not become {wanted}");
}

#[allow(dead_code)]
fn _job_type(job: Job) -> Uuid {
    job.id
}
