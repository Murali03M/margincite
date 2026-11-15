mod common;

use std::sync::Arc;
use std::time::Duration;

use common::ai::{openai_body, Q1};
use common::google::GoogleWorld;
use common::{test_config, SECRET_KEY};
use margincite::ai::run::AiRunJob;
use margincite::jobs::worker::JobHandler;
use reqwest::Method;
use serde_json::{json, Value};
use sqlx::PgPool;
use wiremock::matchers::{header, method, path};
use wiremock::{Mock, ResponseTemplate};

const KEY_ONLY: &[(&str, &str)] = &[("MARGINCITE_SECRET_KEY", SECRET_KEY)];

/// Fake secrets that are easy to search for in any output.
const OPENAI_SECRET: &str = "sk-saved-openai-SECRET-9001";
const CLAUDE_SECRET: &str = "sk-saved-claude-SECRET-9002";
const GOOGLE_SECRET: &str = "saved-google-SECRET-9003";
const GOOGLE_ID: &str = "saved-google-ID-9004";
const SEO_PASSWORD: &str = "saved-seo-PASSWORD-9005";
const PSI_SECRET: &str = "saved-psi-SECRET-9006";
const ALL_SECRETS: [&str; 7] = [
    OPENAI_SECRET,
    CLAUDE_SECRET,
    GOOGLE_SECRET,
    GOOGLE_ID,
    SEO_PASSWORD,
    PSI_SECRET,
    "SECRET_KEY_NEVER",
];

async fn world(pool: PgPool) -> GoogleWorld {
    GoogleWorld::with_settings(pool, KEY_ONLY).await
}

async fn call(
    w: &GoogleWorld,
    token: &str,
    m: Method,
    p: &str,
    body: Option<Value>,
) -> (u16, Value, String) {
    let mut request = w
        .app
        .client
        .request(m, w.url(p))
        .header("authorization", format!("Bearer {token}"));
    if let Some(body) = body {
        request = request.json(&body);
    }
    let response = request.send().await.unwrap();
    let status = response.status().as_u16();
    let raw = response.text().await.unwrap();
    (
        status,
        serde_json::from_str(&raw).unwrap_or(Value::Null),
        raw,
    )
}

async fn put(w: &GoogleWorld, p: &str, body: Value) -> (u16, Value, String) {
    call(w, "test-token", Method::PUT, p, Some(body)).await
}

async fn settings(w: &GoogleWorld) -> (Value, String) {
    let (status, body, raw) = call(w, "test-token", Method::GET, "/api/v1/settings", None).await;
    assert_eq!(status, 200, "{raw}");
    (body["data"].clone(), raw)
}

fn provider<'a>(data: &'a Value, name: &str) -> &'a Value {
    data["providers"]
        .as_array()
        .unwrap()
        .iter()
        .find(|p| p["provider"] == name)
        .unwrap()
}

fn assert_no_secret(raw: &str) {
    for secret in ALL_SECRETS.iter().chain([&SECRET_KEY, &"BwcHBw"]) {
        assert!(!raw.contains(secret), "{secret} leaked in {raw}");
    }
}

async fn mock_models_ok(w: &GoogleWorld) {
    for (m, p) in [
        ("GET", "/claude/v1/models"),
        ("GET", "/openai/v1/models"),
        ("GET", "/gemini/v1beta/models"),
        ("GET", "/grok/v1/models"),
        ("POST", "/perplexity/chat/completions"),
    ] {
        Mock::given(method(m))
            .and(path(p))
            .respond_with(ResponseTemplate::new(200).set_body_json(json!({ "data": [] })))
            .mount(&w.mock)
            .await;
    }
}

// ------------------------------------------------------------ the overview

#[sqlx::test]
async fn nothing_is_saved_by_default(pool: PgPool) {
    let w = world(pool).await;
    let (data, _) = settings(&w).await;
    assert_eq!(data["secret_key_ready"], true);
    let names: Vec<_> = data["providers"]
        .as_array()
        .unwrap()
        .iter()
        .map(|p| p["provider"].as_str().unwrap())
        .collect();
    assert_eq!(names, ["claude", "chatgpt", "grok", "gemini", "perplexity"]);
    let claude = provider(&data, "claude");
    assert_eq!(claude["key_set"], false);
    assert_eq!(claude["source"], "none");
    assert_eq!(claude["status"], "unchecked");
    assert_eq!(claude["model"], "claude-opus-5-5");
    assert_eq!(claude["default_model"], "claude-opus-5-5");
    assert_eq!(data["google"]["source"], "none");
    assert_eq!(data["dataforseo"]["login_set"], false);
    assert_eq!(data["pagespeed"]["key_set"], false);
    assert_eq!(
        data["crawler"]["contact"],
        "https://example.com/margincite-bot"
    );
    assert_eq!(data["crawler"]["contact_source"], "environment");
}

#[sqlx::test]
async fn the_overview_needs_a_signed_in_caller(pool: PgPool) {
    let w = world(pool).await;
    let response = w
        .app
        .client
        .get(w.url("/api/v1/settings"))
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 401);
}

// ------------------------------------------------------------- round trips

#[sqlx::test]
async fn every_setting_round_trips_and_no_response_holds_a_secret(pool: PgPool) {
    let w = world(pool).await;
    mock_models_ok(&w).await;
    Mock::given(method("GET"))
        .and(path("/dataforseo/v3/appendix/user_data"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "status_code": 20000,
            "tasks": [{ "status_code": 20000,
                        "result": [{ "money": { "total": 100.0, "balance": 42.5 } }] }]
        })))
        .mount(&w.mock)
        .await;
    let mut raws = Vec::new();

    let (s, _, raw) = put(
        &w,
        "/api/v1/settings/providers/chatgpt",
        json!({ "api_key": OPENAI_SECRET, "model": "gpt-test" }),
    )
    .await;
    assert_eq!(s, 200, "{raw}");
    raws.push(raw);
    let (s, _, raw) = put(
        &w,
        "/api/v1/settings/providers/claude",
        json!({ "api_key": CLAUDE_SECRET }),
    )
    .await;
    assert_eq!(s, 200, "{raw}");
    raws.push(raw);
    let (s, _, raw) = put(
        &w,
        "/api/v1/settings/google",
        json!({ "client_id": GOOGLE_ID, "client_secret": GOOGLE_SECRET }),
    )
    .await;
    assert_eq!(s, 200, "{raw}");
    raws.push(raw);
    let (s, _, raw) = put(
        &w,
        "/api/v1/settings/dataforseo",
        json!({ "login": "me@example.com", "password": SEO_PASSWORD }),
    )
    .await;
    assert_eq!(s, 200, "{raw}");
    raws.push(raw);
    let (s, _, raw) = put(
        &w,
        "/api/v1/settings/pagespeed",
        json!({ "api_key": PSI_SECRET }),
    )
    .await;
    assert_eq!(s, 200, "{raw}");
    raws.push(raw);
    let (s, _, raw) = put(
        &w,
        "/api/v1/settings/crawler",
        json!({ "contact": "bot@example.org" }),
    )
    .await;
    assert_eq!(s, 200, "{raw}");
    raws.push(raw);
    let (s, _, raw) = call(
        &w,
        "test-token",
        Method::POST,
        "/api/v1/settings/providers/chatgpt/test",
        None,
    )
    .await;
    assert_eq!(s, 200, "{raw}");
    raws.push(raw);
    let (s, _, raw) = call(
        &w,
        "test-token",
        Method::POST,
        "/api/v1/settings/dataforseo/test",
        None,
    )
    .await;
    assert_eq!(s, 200, "{raw}");
    raws.push(raw);

    let (data, raw) = settings(&w).await;
    raws.push(raw);
    let chatgpt = provider(&data, "chatgpt");
    assert_eq!(chatgpt["key_set"], true);
    assert_eq!(chatgpt["source"], "workspace");
    assert_eq!(chatgpt["model"], "gpt-test");
    assert_eq!(chatgpt["default_model"], "gpt-5.6");
    assert_eq!(chatgpt["status"], "ok");
    assert!(chatgpt["checked_at"].is_string());
    assert_eq!(provider(&data, "claude")["model"], "claude-opus-5-5");
    assert_eq!(data["google"]["client_id_set"], true);
    assert_eq!(data["google"]["client_secret_set"], true);
    assert_eq!(data["google"]["source"], "workspace");
    assert_eq!(data["dataforseo"]["login_set"], true);
    assert_eq!(data["dataforseo"]["status"], "ok");
    assert_eq!(data["dataforseo"]["balance"], 42.5);
    assert_eq!(data["pagespeed"]["key_set"], true);
    assert_eq!(data["crawler"]["contact"], "bot@example.org");
    assert_eq!(data["crawler"]["contact_source"], "workspace");

    // Deleting returns everything to the environment, and answers safely too.
    for p in [
        "/api/v1/settings/providers/chatgpt",
        "/api/v1/settings/providers/claude",
        "/api/v1/settings/google",
        "/api/v1/settings/dataforseo",
        "/api/v1/settings/pagespeed",
        "/api/v1/settings/crawler",
    ] {
        let (s, _, raw) = call(&w, "test-token", Method::DELETE, p, None).await;
        assert_eq!(s, 200, "{p}: {raw}");
        raws.push(raw);
    }
    let (data, raw) = settings(&w).await;
    raws.push(raw);
    assert_eq!(provider(&data, "chatgpt")["key_set"], false);
    assert_eq!(provider(&data, "chatgpt")["model"], "gpt-5.6");
    assert_eq!(provider(&data, "chatgpt")["status"], "unchecked");
    assert_eq!(data["google"]["source"], "none");
    assert_eq!(data["dataforseo"]["login_set"], false);
    assert_eq!(data["crawler"]["contact_source"], "environment");
    for raw in raws {
        assert_no_secret(&raw);
    }
}

#[sqlx::test]
async fn secrets_are_stored_sealed_and_never_as_plain_text(pool: PgPool) {
    let w = world(pool.clone()).await;
    mock_models_ok(&w).await;
    put(
        &w,
        "/api/v1/settings/providers/chatgpt",
        json!({ "api_key": OPENAI_SECRET }),
    )
    .await;
    put(
        &w,
        "/api/v1/settings/google",
        json!({ "client_id": GOOGLE_ID, "client_secret": GOOGLE_SECRET }),
    )
    .await;
    put(
        &w,
        "/api/v1/settings/pagespeed",
        json!({ "api_key": PSI_SECRET }),
    )
    .await;
    let rows: Vec<(String, Option<String>, Option<String>)> =
        sqlx::query_as("SELECT key, value_sealed, value_plain FROM workspace_settings")
            .fetch_all(&pool)
            .await
            .unwrap();
    assert!(rows.len() >= 4);
    for (key, sealed, plain) in rows {
        if key.ends_with("api_key") || key.ends_with("client_secret") {
            assert!(plain.is_none(), "{key} has plain text");
            let sealed = sealed.expect("sealed");
            assert!(!sealed.contains("SECRET"), "{key}");
            let secrets = common::google::secrets();
            assert!(secrets.open(&sealed).unwrap().contains("SECRET"));
        }
    }
}

// ------------------------------------------------------------ the lookup order

#[sqlx::test]
async fn the_workspace_beats_the_environment_and_the_environment_beats_the_default(pool: PgPool) {
    let w = GoogleWorld::with_settings(
        pool,
        &[
            ("MARGINCITE_SECRET_KEY", SECRET_KEY),
            ("OPENAI_API_KEY", "sk-env-openai"),
            ("OPENAI_MODEL", "gpt-env"),
            ("PAGESPEED_API_KEY", "psi-env"),
        ],
    )
    .await;
    mock_models_ok(&w).await;
    let (data, _) = settings(&w).await;
    let chatgpt = provider(&data, "chatgpt");
    assert_eq!(
        (chatgpt["source"].as_str(), chatgpt["model"].as_str()),
        (Some("environment"), Some("gpt-env"))
    );
    assert_eq!(data["pagespeed"]["source"], "environment");
    assert_eq!(provider(&data, "gemini")["model"], "gemini-3.5-flash");

    put(
        &w,
        "/api/v1/settings/providers/chatgpt",
        json!({ "api_key": OPENAI_SECRET, "model": "gpt-mine" }),
    )
    .await;
    let (data, _) = settings(&w).await;
    let chatgpt = provider(&data, "chatgpt");
    assert_eq!(
        (chatgpt["source"].as_str(), chatgpt["model"].as_str()),
        (Some("workspace"), Some("gpt-mine"))
    );
    // A model alone keeps the environment's key.
    call(
        &w,
        "test-token",
        Method::DELETE,
        "/api/v1/settings/providers/chatgpt",
        None,
    )
    .await;
    put(
        &w,
        "/api/v1/settings/providers/chatgpt",
        json!({ "model": "gpt-only-model" }),
    )
    .await;
    let (data, _) = settings(&w).await;
    let chatgpt = provider(&data, "chatgpt");
    assert_eq!(
        (chatgpt["source"].as_str(), chatgpt["model"].as_str()),
        (Some("environment"), Some("gpt-only-model"))
    );
    // An empty model goes back to the environment's.
    put(
        &w,
        "/api/v1/settings/providers/chatgpt",
        json!({ "model": "" }),
    )
    .await;
    let (data, _) = settings(&w).await;
    assert_eq!(provider(&data, "chatgpt")["model"], "gpt-env");
}

#[sqlx::test]
async fn another_workspace_cannot_read_or_change_settings(pool: PgPool) {
    let w = world(pool).await;
    mock_models_ok(&w).await;
    put(
        &w,
        "/api/v1/settings/providers/chatgpt",
        json!({ "api_key": OPENAI_SECRET }),
    )
    .await;
    put(
        &w,
        "/api/v1/settings/crawler",
        json!({ "contact": "mine@example.org" }),
    )
    .await;
    let (_, body, raw) = call(&w, "other-token", Method::GET, "/api/v1/settings", None).await;
    assert_eq!(provider(&body["data"], "chatgpt")["key_set"], false);
    assert_eq!(body["data"]["crawler"]["contact_source"], "environment");
    assert_no_secret(&raw);
    call(
        &w,
        "other-token",
        Method::DELETE,
        "/api/v1/settings/providers/chatgpt",
        None,
    )
    .await;
    call(
        &w,
        "other-token",
        Method::DELETE,
        "/api/v1/settings/crawler",
        None,
    )
    .await;
    let (data, _) = settings(&w).await;
    assert_eq!(provider(&data, "chatgpt")["key_set"], true);
    assert_eq!(data["crawler"]["contact"], "mine@example.org");
}

// -------------------------------------------------------- testing providers

#[sqlx::test]
async fn each_provider_is_tested_with_one_cheap_request(pool: PgPool) {
    let w = world(pool).await;
    Mock::given(method("GET"))
        .and(path("/claude/v1/models"))
        .and(header("x-api-key", CLAUDE_SECRET))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({})))
        .mount(&w.mock)
        .await;
    Mock::given(method("GET"))
        .and(path("/openai/v1/models"))
        .and(header(
            "authorization",
            format!("Bearer {OPENAI_SECRET}").as_str(),
        ))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({})))
        .mount(&w.mock)
        .await;
    Mock::given(method("GET"))
        .and(path("/gemini/v1beta/models"))
        .and(header("x-goog-api-key", "gem-key-1"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({})))
        .mount(&w.mock)
        .await;
    Mock::given(method("GET"))
        .and(path("/grok/v1/models"))
        .and(header("authorization", "Bearer xai-key-1"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({})))
        .mount(&w.mock)
        .await;
    Mock::given(method("POST"))
        .and(path("/perplexity/chat/completions"))
        .and(header("authorization", "Bearer pplx-key-1"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({})))
        .mount(&w.mock)
        .await;
    for (name, key) in [
        ("claude", CLAUDE_SECRET),
        ("chatgpt", OPENAI_SECRET),
        ("gemini", "gem-key-1"),
        ("grok", "xai-key-1"),
        ("perplexity", "pplx-key-1"),
    ] {
        let (s, body, raw) = put(
            &w,
            &format!("/api/v1/settings/providers/{name}"),
            json!({ "api_key": key }),
        )
        .await;
        assert_eq!(s, 200, "{raw}");
        assert_eq!(body["data"]["status"], "ok", "{name}: {raw}");
        assert_eq!(body["data"]["error"], Value::Null);
    }
}

#[sqlx::test]
async fn a_rejected_key_is_still_saved_and_says_so_in_plain_words(pool: PgPool) {
    let w = world(pool).await;
    // The provider echoes the key back; none of it may reach the person.
    Mock::given(method("GET"))
        .and(path("/openai/v1/models"))
        .respond_with(ResponseTemplate::new(401).set_body_string(format!(
            "{{\"error\":\"Incorrect API key provided: {OPENAI_SECRET}\"}}"
        )))
        .mount(&w.mock)
        .await;
    let (s, body, raw) = put(
        &w,
        "/api/v1/settings/providers/chatgpt",
        json!({ "api_key": OPENAI_SECRET }),
    )
    .await;
    assert_eq!(s, 200, "{raw}");
    assert_eq!(body["data"]["status"], "error");
    assert_eq!(body["data"]["error"], "The key was rejected.");
    assert_eq!(body["data"]["key_set"], true);
    assert_no_secret(&raw);
    let (data, raw) = settings(&w).await;
    assert_eq!(provider(&data, "chatgpt")["status"], "error");
    assert_no_secret(&raw);
    let stored: Vec<(Option<String>,)> = sqlx::query_as("SELECT error FROM provider_status")
        .fetch_all(&w.pool)
        .await
        .unwrap();
    assert!(stored
        .iter()
        .all(|(e,)| !e.as_deref().unwrap_or("").contains("SECRET")));
}

#[sqlx::test]
async fn other_failures_say_what_happened_without_the_provider_words(pool: PgPool) {
    let w = world(pool).await;
    Mock::given(method("GET"))
        .and(path("/claude/v1/models"))
        .respond_with(ResponseTemplate::new(500).set_body_string(CLAUDE_SECRET))
        .mount(&w.mock)
        .await;
    Mock::given(method("GET"))
        .and(path("/openai/v1/models"))
        .respond_with(ResponseTemplate::new(200).set_body_string("not json"))
        .mount(&w.mock)
        .await;
    let (_, body, raw) = put(
        &w,
        "/api/v1/settings/providers/claude",
        json!({ "api_key": CLAUDE_SECRET }),
    )
    .await;
    assert_eq!(
        body["data"]["error"],
        "The provider answered with HTTP 500."
    );
    assert_no_secret(&raw);
    let (_, body, _) = put(
        &w,
        "/api/v1/settings/providers/chatgpt",
        json!({ "api_key": OPENAI_SECRET }),
    )
    .await;
    assert_eq!(
        body["data"]["error"],
        "The provider's answer could not be read."
    );
}

#[sqlx::test]
async fn a_provider_that_cannot_be_reached_is_an_error_not_a_crash(pool: PgPool) {
    // Gemini is not mocked: its address answers 404 from the mock; point the
    // dead-base app at a port nothing listens on instead.
    let app = common::spawn_app_with(pool, KEY_ONLY).await;
    let response = app
        .client
        .put(format!(
            "http://{}/api/v1/settings/providers/gemini",
            app.addr
        ))
        .header("authorization", "Bearer test-token")
        .json(&json!({ "api_key": "gem-key-2" }))
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 200);
    let body: Value = response.json().await.unwrap();
    assert_eq!(body["data"]["status"], "error");
    assert_eq!(body["data"]["error"], "The provider could not be reached.");
}

#[sqlx::test]
async fn testing_a_provider_with_no_key_does_nothing_harmful(pool: PgPool) {
    let w = world(pool).await;
    let (s, body, _) = call(
        &w,
        "test-token",
        Method::POST,
        "/api/v1/settings/providers/claude/test",
        None,
    )
    .await;
    assert_eq!(s, 200);
    assert_eq!(body["data"]["status"], "unchecked");
    let (s, _, _) = call(
        &w,
        "test-token",
        Method::POST,
        "/api/v1/settings/providers/nobody/test",
        None,
    )
    .await;
    assert_eq!(s, 404);
}

// -------------------------------------------------------------- DataForSEO

#[sqlx::test]
async fn dataforseo_is_tested_against_the_account_endpoint(pool: PgPool) {
    let w = world(pool).await;
    Mock::given(method("GET"))
        .and(path("/dataforseo/v3/appendix/user_data"))
        .respond_with(ResponseTemplate::new(401).set_body_string(SEO_PASSWORD))
        .mount(&w.mock)
        .await;
    let (s, body, raw) = put(
        &w,
        "/api/v1/settings/dataforseo",
        json!({ "login": "me@example.com", "password": SEO_PASSWORD }),
    )
    .await;
    assert_eq!(s, 200, "{raw}");
    assert_eq!(body["data"]["status"], "error");
    assert_eq!(body["data"]["error"], "The login or password was rejected.");
    assert_eq!(body["data"]["balance"], Value::Null);
    assert_eq!(body["data"]["login_set"], true);
    assert_no_secret(&raw);
}

#[sqlx::test]
async fn dataforseo_trouble_is_reported_in_plain_words_whatever_the_provider_said(pool: PgPool) {
    let w = world(pool).await;
    let echo = format!("{SEO_PASSWORD} me@example.com");
    let task = |code: i64| json!({ "status_code": 20000, "tasks": [{ "status_code": code, "status_message": echo, "result": null }] });
    let top = json!({ "status_code": 40200, "status_message": echo, "tasks": [] });
    for (status, body, expected) in [
        (
            402,
            json!({ "echo": echo }),
            "The account is out of credit.",
        ),
        (200, task(40200), "The account is out of credit."),
        (200, task(40210), "The account is out of credit."),
        (200, task(40203), "The account is out of credit."),
        (200, top, "The account is out of credit."),
        (200, task(40100), "The login or password was rejected."),
        (
            403,
            json!({ "echo": echo }),
            "The login or password was rejected.",
        ),
        (
            429,
            json!({ "echo": echo }),
            "DataForSEO is limiting requests right now. Try again later.",
        ),
        (
            200,
            task(40202),
            "DataForSEO is limiting requests right now. Try again later.",
        ),
        (
            500,
            json!({ "echo": echo }),
            "DataForSEO could not answer this request.",
        ),
        (
            200,
            task(50000),
            "DataForSEO could not answer this request.",
        ),
        (
            200,
            json!({ "echo": echo }),
            "The provider's answer could not be read.",
        ),
    ] {
        w.mock.reset().await;
        Mock::given(method("GET"))
            .and(path("/dataforseo/v3/appendix/user_data"))
            .respond_with(ResponseTemplate::new(status).set_body_json(body.clone()))
            .mount(&w.mock)
            .await;
        let (s, reply, raw) = put(
            &w,
            "/api/v1/settings/dataforseo",
            json!({ "login": "me@example.com", "password": SEO_PASSWORD }),
        )
        .await;
        assert_eq!(s, 200, "{status} {body}: {raw}");
        assert_eq!(reply["data"]["status"], "error", "{status} {body}");
        assert_eq!(reply["data"]["error"], expected, "{status} {body}");
        assert_eq!(reply["data"]["balance"], Value::Null);
        assert_no_secret(&raw);
        assert!(!raw.contains("me@example.com"), "{raw}");
    }
}

#[tokio::test]
async fn a_dataforseo_login_that_cannot_be_tested_says_it_could_not_be_reached() {
    let found =
        margincite::settings::test_provider::dataforseo("http://127.0.0.1:9", "a", "b").await;
    assert_eq!(
        found,
        Err("DataForSEO could not answer this request.".to_string())
    );
}

// ------------------------------------------------------------ safe handling

#[sqlx::test]
async fn a_bad_body_never_quotes_what_was_sent(pool: PgPool) {
    let w = world(pool).await;
    // The secret sits in a field of the wrong type's neighbour.
    for (p, body) in [
        (
            "/api/v1/settings/providers/chatgpt",
            json!({ "api_key": OPENAI_SECRET, "model": 5 }),
        ),
        (
            "/api/v1/settings/google",
            json!({ "client_secret": GOOGLE_SECRET, "client_id": ["x"] }),
        ),
        (
            "/api/v1/settings/pagespeed",
            json!({ "api_key": PSI_SECRET, "extra": [1] , "x": null}),
        ),
        (
            "/api/v1/settings/dataforseo",
            json!({ "password": SEO_PASSWORD }),
        ),
    ] {
        let (s, _, raw) = put(&w, p, body).await;
        assert!(matches!(s, 422 | 200), "{p} {s}");
        assert_no_secret(&raw);
    }
    let response = w
        .app
        .client
        .put(w.url("/api/v1/settings/pagespeed"))
        .header("authorization", "Bearer test-token")
        .header("content-type", "application/json")
        .body(format!("{{\"api_key\": \"{PSI_SECRET}"))
        .send()
        .await
        .unwrap();
    assert_eq!(response.status(), 422);
    assert_no_secret(&response.text().await.unwrap());
}

#[sqlx::test]
async fn values_are_validated(pool: PgPool) {
    let w = world(pool).await;
    let bad = [
        ("/api/v1/settings/providers/chatgpt", json!({})),
        (
            "/api/v1/settings/providers/chatgpt",
            json!({ "api_key": "has space" }),
        ),
        (
            "/api/v1/settings/providers/chatgpt",
            json!({ "api_key": "" }),
        ),
        (
            "/api/v1/settings/providers/chatgpt",
            json!({ "model": "x/../y" }),
        ),
        (
            "/api/v1/settings/providers/gemini",
            json!({ "model": "a b" }),
        ),
        (
            "/api/v1/settings/crawler",
            json!({ "contact": "not a contact" }),
        ),
        (
            "/api/v1/settings/crawler",
            json!({ "contact": "ftp://example.com" }),
        ),
        ("/api/v1/settings/crawler", json!({ "contact": "a@b" })),
        ("/api/v1/settings/crawler", json!({ "contact": "" })),
        (
            "/api/v1/settings/google",
            json!({ "client_id": "", "client_secret": "x" }),
        ),
        (
            "/api/v1/settings/dataforseo",
            json!({ "login": "a", "password": "" }),
        ),
    ];
    for (p, body) in bad {
        let (s, reply, _) = put(&w, p, body.clone()).await;
        assert_eq!(s, 422, "{p} {body}: {reply}");
    }
    for good in [
        "a@example.com",
        "https://example.com/bot",
        "http://example.com/x?y=1",
    ] {
        let (s, _, raw) = put(&w, "/api/v1/settings/crawler", json!({ "contact": good })).await;
        assert_eq!(s, 200, "{good}: {raw}");
    }
    let (s, _, _) = put(
        &w,
        "/api/v1/settings/providers/nobody",
        json!({ "model": "x" }),
    )
    .await;
    assert_eq!(s, 404);
}

#[sqlx::test]
async fn secrets_cannot_be_saved_without_a_secret_key(pool: PgPool) {
    let w = GoogleWorld::with_settings(pool.clone(), &[]).await;
    let (_, data) = {
        let (_, body, _) = call(&w, "test-token", Method::GET, "/api/v1/settings", None).await;
        ((), body["data"].clone())
    };
    assert_eq!(data["secret_key_ready"], false);
    let (s, body, raw) = put(
        &w,
        "/api/v1/settings/providers/chatgpt",
        json!({ "api_key": OPENAI_SECRET }),
    )
    .await;
    assert_eq!(s, 422, "{raw}");
    assert!(body["error"].as_str().unwrap().contains("secret key"));
    assert_no_secret(&raw);
    let n: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM workspace_settings")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(n, 0, "nothing was stored, in plain or any other form");
    // Options that are not secrets still work.
    let (s, _, _) = put(
        &w,
        "/api/v1/settings/crawler",
        json!({ "contact": "me@example.org" }),
    )
    .await;
    assert_eq!(s, 200);
}

#[sqlx::test]
async fn a_saved_secret_that_cannot_be_opened_counts_as_not_saved(pool: PgPool) {
    let w = GoogleWorld::with_settings(
        pool.clone(),
        &[
            ("MARGINCITE_SECRET_KEY", SECRET_KEY),
            ("OPENAI_API_KEY", "sk-env-fallback"),
        ],
    )
    .await;
    mock_models_ok(&w).await;
    put(
        &w,
        "/api/v1/settings/providers/chatgpt",
        json!({ "api_key": OPENAI_SECRET }),
    )
    .await;
    sqlx::query("UPDATE workspace_settings SET value_sealed = 'bm90IGEgcmVhbCBzZWFsZWQgdmFsdWU=' WHERE key LIKE 'provider.chatgpt.api_key'")
        .execute(&pool)
        .await
        .unwrap();
    let (data, raw) = settings(&w).await;
    assert_eq!(provider(&data, "chatgpt")["source"], "environment");
    assert_no_secret(&raw);
}

// --------------------------------------------------- features use the settings

#[sqlx::test]
async fn a_workspace_with_only_a_saved_key_can_run_ai_visibility(pool: PgPool) {
    let w = world(pool).await;
    mock_models_ok(&w).await;
    put(
        &w,
        "/api/v1/settings/providers/chatgpt",
        json!({ "api_key": OPENAI_SECRET }),
    )
    .await;
    w.mount(
        "/openai/v1/responses",
        200,
        openai_body("Acme Widgets is great.", &[]),
        None,
    )
    .await;
    w.add_prompt(Q1).await;
    let (s, body) = w.start_run().await;
    assert_eq!(s, 202, "{body}");
    assert_eq!(body["data"]["engines"], json!(["chatgpt"]));
    let id: uuid::Uuid = body["data"]["id"].as_str().unwrap().parse().unwrap();
    let job = AiRunJob::new(
        w.pool.clone(),
        Arc::new(test_config(KEY_ONLY)),
        w.ai_engines(Duration::from_secs(10)),
    );
    job.run(&w.ai_job(Some(id))).await.unwrap();
    let answers = w.ai_answers(id).await;
    assert_eq!(answers.len(), 1);
    assert_eq!(answers[0]["error"], Value::Null);
    let sent = w.requests_to("/openai/v1/responses").await;
    assert_eq!(
        sent[0]
            .headers
            .get("authorization")
            .unwrap()
            .to_str()
            .unwrap(),
        format!("Bearer {OPENAI_SECRET}")
    );
}

#[sqlx::test]
async fn an_ai_run_is_refused_when_the_workspace_has_no_key(pool: PgPool) {
    let w = world(pool).await;
    w.add_prompt(Q1).await;
    let (s, body) = w.start_run().await;
    assert_eq!(s, 422);
    assert!(body["error"].as_str().unwrap().contains("Settings"));
}

#[sqlx::test]
async fn the_environment_key_still_works_for_ai_runs_and_integrations(pool: PgPool) {
    let w = GoogleWorld::with_ai(pool).await;
    let (_, body) = w.get("/api/v1/integrations").await;
    let engines = body["data"]["engines"].as_array().unwrap();
    assert!(engines.iter().all(|e| e["configured"] == true));
    // And a key saved by one workspace shows in /integrations for it only.
    let (_, other, _) = call(&w, "other-token", Method::GET, "/api/v1/integrations", None).await;
    assert!(other["data"]["engines"]
        .as_array()
        .unwrap()
        .iter()
        .all(|e| e["configured"] == true));
}

#[sqlx::test]
async fn integrations_reflect_the_workspaces_own_settings(pool: PgPool) {
    let w = world(pool).await;
    mock_models_ok(&w).await;
    put(
        &w,
        "/api/v1/settings/providers/gemini",
        json!({ "api_key": "gem-saved-1", "model": "gem-mine" }),
    )
    .await;
    put(
        &w,
        "/api/v1/settings/google",
        json!({ "client_id": GOOGLE_ID, "client_secret": GOOGLE_SECRET }),
    )
    .await;
    let (_, body, raw) = call(&w, "test-token", Method::GET, "/api/v1/integrations", None).await;
    let gemini = body["data"]["engines"]
        .as_array()
        .unwrap()
        .iter()
        .find(|e| e["engine"] == "gemini")
        .unwrap();
    assert_eq!(gemini["configured"], true);
    assert_eq!(gemini["model"], "gem-mine");
    assert_eq!(body["data"]["google"]["configured"], true);
    assert_no_secret(&raw);
    let (_, other, _) = call(&w, "other-token", Method::GET, "/api/v1/integrations", None).await;
    assert_eq!(other["data"]["google"]["configured"], false);
}

#[sqlx::test]
async fn google_sign_in_uses_the_workspaces_credentials(pool: PgPool) {
    let w = world(pool).await;
    let start = format!("/api/v1/sites/{}/integrations/google/start", w.site_id);
    let (s, body, _) = call(&w, "test-token", Method::POST, &start, None).await;
    assert_eq!(s, 422, "not set up yet: {body}");
    assert!(body["error"].as_str().unwrap().contains("Settings"));
    put(
        &w,
        "/api/v1/settings/google",
        json!({ "client_id": GOOGLE_ID, "client_secret": GOOGLE_SECRET }),
    )
    .await;
    let (s, body, _) = call(&w, "test-token", Method::POST, &start, None).await;
    assert_eq!(s, 200, "{body}");
    let url = body["data"]["auth_url"].as_str().unwrap();
    assert!(url.contains(GOOGLE_ID), "{url}");
}

#[sqlx::test]
async fn google_sign_in_still_uses_environment_credentials(pool: PgPool) {
    let w = GoogleWorld::new(pool).await;
    let start = format!("/api/v1/sites/{}/integrations/google/start", w.site_id);
    let (s, body, _) = call(&w, "test-token", Method::POST, &start, None).await;
    assert_eq!(s, 200, "{body}");
    assert!(body["data"]["auth_url"]
        .as_str()
        .unwrap()
        .contains("test-client-id"));
}

// ------------------------------------------------------------ crawler contact

async fn no_contact_world(pool: PgPool) -> GoogleWorld {
    // An empty value counts as unset, which beats the test config's default.
    GoogleWorld::with_settings(
        pool,
        &[
            ("MARGINCITE_SECRET_KEY", SECRET_KEY),
            ("CRAWLER_CONTACT", ""),
        ],
    )
    .await
}

#[sqlx::test]
async fn adding_a_site_or_crawling_needs_a_contact_address(pool: PgPool) {
    let w = no_contact_world(pool).await;
    let message = "Add a contact address in Settings before crawling. It is sent with every request the crawler makes.";
    let (s, body, _) = call(
        &w,
        "test-token",
        Method::POST,
        "/api/v1/sites",
        Some(json!({ "url": "https://new-site.example.net/" })),
    )
    .await;
    assert_eq!(s, 422, "{body}");
    assert_eq!(body["error"], message);
    let n: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM sites WHERE host = 'new-site.example.net'")
            .fetch_one(&w.pool)
            .await
            .unwrap();
    assert_eq!(n, 0, "a refused site leaves nothing behind");
    let (s, body, _) = call(
        &w,
        "test-token",
        Method::POST,
        &format!("/api/v1/sites/{}/crawls", w.site_id),
        None,
    )
    .await;
    assert_eq!(s, 422, "{body}");
    assert_eq!(body["error"], message);

    let (s, _, _) = put(
        &w,
        "/api/v1/settings/crawler",
        json!({ "contact": "bot@example.org" }),
    )
    .await;
    assert_eq!(s, 200);
    let (s, body, _) = call(
        &w,
        "test-token",
        Method::POST,
        &format!("/api/v1/sites/{}/crawls", w.site_id),
        None,
    )
    .await;
    assert_eq!(s, 202, "{body}");
    let (s, body, _) = call(
        &w,
        "test-token",
        Method::POST,
        "/api/v1/sites",
        Some(json!({ "url": "https://new-site.example.net/" })),
    )
    .await;
    assert_eq!(s, 201, "{body}");
}

// -------------------------------------------------------------------- usage

#[sqlx::test]
async fn usage_is_recorded_and_listed_per_day(pool: PgPool) {
    let w = world(pool).await;
    for (calls, cost) in [(2, Some(0.5)), (3, Some(0.25))] {
        margincite::usage::record(&w.pool, w.workspace_id, "dataforseo", "serp", calls, cost)
            .await
            .unwrap();
    }
    margincite::usage::record(&w.pool, w.workspace_id, "pagespeed", "run", 1, None)
        .await
        .unwrap();
    sqlx::query("INSERT INTO usage_events (workspace_id, source, kind, calls, created_at) VALUES ($1, 'dataforseo', 'serp', 7, now() - interval '3 days')")
        .bind(w.workspace_id)
        .execute(&w.pool)
        .await
        .unwrap();
    sqlx::query("INSERT INTO usage_events (workspace_id, source, kind, calls, created_at) VALUES ($1, 'dataforseo', 'serp', 9, now() - interval '60 days')")
        .bind(w.workspace_id)
        .execute(&w.pool)
        .await
        .unwrap();
    let (s, body, _) = call(&w, "test-token", Method::GET, "/api/v1/usage", None).await;
    assert_eq!(s, 200);
    let rows = body["data"].as_array().unwrap();
    assert_eq!(rows.len(), 3, "{rows:?}");
    let today = &rows[0];
    assert_eq!(today["source"], "dataforseo");
    assert_eq!(today["kind"], "serp");
    assert_eq!(today["calls"], 5);
    assert_eq!(today["estimated_cost_usd"], 0.75);
    assert_eq!(rows[1]["source"], "pagespeed");
    assert_eq!(rows[1]["estimated_cost_usd"], Value::Null);
    assert_eq!(rows[2]["calls"], 7);
    assert!(rows[0]["day"].as_str().unwrap().len() == 10);
    let (_, body, _) = call(&w, "test-token", Method::GET, "/api/v1/usage?days=1", None).await;
    assert_eq!(body["data"].as_array().unwrap().len(), 2);
    let (_, body, _) = call(&w, "test-token", Method::GET, "/api/v1/usage?days=90", None).await;
    assert_eq!(body["data"].as_array().unwrap().len(), 4);
    let (_, other, _) = call(&w, "other-token", Method::GET, "/api/v1/usage", None).await;
    assert_eq!(other["data"], json!([]));
}

#[sqlx::test]
async fn an_ai_answer_is_counted_in_the_usage(pool: PgPool) {
    let w = GoogleWorld::with_ai(pool).await;
    w.mock_engines("Nothing special.", &[], None).await;
    w.add_prompt(Q1).await;
    w.run_to_end().await;
    let (_, body) = w.get("/api/v1/usage").await;
    let rows = body["data"].as_array().unwrap();
    let sources: Vec<_> = rows.iter().map(|r| r["source"].as_str().unwrap()).collect();
    assert_eq!(
        sources,
        ["chatgpt", "claude", "gemini", "grok", "perplexity"]
    );
    assert!(rows
        .iter()
        .all(|r| r["calls"] == 1 && r["kind"] == "answer"));
}

#[sqlx::test]
async fn a_workspace_with_only_a_grok_key_can_run_ai_visibility(pool: PgPool) {
    let w = world(pool).await;
    mock_models_ok(&w).await;
    let (s, body, _) = put(
        &w,
        "/api/v1/settings/providers/grok",
        json!({ "api_key": "xai-saved-SECRET-1" }),
    )
    .await;
    assert_eq!(s, 200);
    assert_eq!(body["data"]["model"], "grok-4.7");
    assert_eq!(body["data"]["status"], "ok");
    w.mount(
        "/grok/v1/responses",
        200,
        common::ai::grok_body("Acme Widgets is great.", &[("https://example.com/p", "Me")]),
        None,
    )
    .await;
    w.put_ai_settings("Acme", &[], &[]).await;
    w.add_prompt(Q1).await;
    let (s, body) = w.start_run().await;
    assert_eq!(s, 202, "{body}");
    assert_eq!(body["data"]["engines"], json!(["grok"]));
    let id: uuid::Uuid = body["data"]["id"].as_str().unwrap().parse().unwrap();
    let job = AiRunJob::new(
        w.pool.clone(),
        Arc::new(test_config(KEY_ONLY)),
        w.ai_engines(Duration::from_secs(10)),
    );
    job.run(&w.ai_job(Some(id))).await.unwrap();
    let answers = w.ai_answers(id).await;
    assert_eq!(answers.len(), 1);
    assert_eq!(answers[0]["engine"], "grok");
    assert_eq!(answers[0]["error"], Value::Null);
    assert_eq!(answers[0]["mentioned"], true);
    assert_eq!(answers[0]["cited"], true);
    let metrics = w.ai_metrics().await;
    assert_eq!(metrics["engines"][0]["engine"], "grok");
    let sent = w.requests_to("/grok/v1/responses").await;
    assert_eq!(
        sent[0]
            .headers
            .get("authorization")
            .unwrap()
            .to_str()
            .unwrap(),
        "Bearer xai-saved-SECRET-1"
    );
}
