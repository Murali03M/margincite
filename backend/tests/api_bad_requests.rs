//! A request that cannot be read answers in the usual envelope with a plain
//! message, and the message never quotes what was sent.

mod common;

use common::google::GoogleWorld;
use reqwest::Method;
use serde_json::{json, Value};
use sqlx::PgPool;

fn assert_plain_422(status: u16, body: &Value, sent: &str) {
    assert_eq!(status, 422, "{body}");
    assert_eq!(body["success"], false, "{body}");
    assert!(body["data"].is_null(), "{body}");
    let error = body["error"].as_str().expect("an error message");
    assert!(!error.is_empty());
    assert!(!error.contains(sent), "{error}");
    assert!(!error.contains("deserialize"), "{error}");
}

#[sqlx::test]
async fn a_site_settings_body_of_the_wrong_type_uses_the_envelope(pool: PgPool) {
    let w = GoogleWorld::new(pool).await;
    let (status, body) = w
        .send(
            "test-token",
            Method::PUT,
            &format!("/api/v1/sites/{}/settings", w.site_id),
            Some(json!({ "page_cap": "abc-secret-marker" })),
        )
        .await;
    assert_plain_422(status, &body, "abc-secret-marker");
}

#[sqlx::test]
async fn an_ideas_body_of_the_wrong_type_uses_the_envelope(pool: PgPool) {
    let w = GoogleWorld::new(pool).await;
    let (status, body) = w
        .send(
            "test-token",
            Method::POST,
            &format!("/api/v1/sites/{}/keywords/ideas", w.site_id),
            Some(json!({ "seed": 5 })),
        )
        .await;
    assert_plain_422(status, &body, "invalid type");
}

#[sqlx::test]
async fn a_usage_query_that_is_not_a_number_uses_the_envelope(pool: PgPool) {
    let w = GoogleWorld::new(pool).await;
    let (status, body) = w.get("/api/v1/usage?days=abc-secret-marker").await;
    assert_plain_422(status, &body, "abc-secret-marker");
}

#[sqlx::test]
async fn a_body_that_is_not_json_uses_the_envelope(pool: PgPool) {
    let w = GoogleWorld::new(pool).await;
    let response = w
        .app
        .client
        .put(w.url(&format!("/api/v1/sites/{}/settings", w.site_id)))
        .header("authorization", "Bearer test-token")
        .header("content-type", "application/json")
        .body("{not json")
        .send()
        .await
        .unwrap();
    let status = response.status().as_u16();
    let body: Value = response.json().await.unwrap_or(Value::Null);
    assert_plain_422(status, &body, "not json");
}
