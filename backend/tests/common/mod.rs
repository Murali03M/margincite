use std::net::SocketAddr;
use std::sync::Arc;

use margincite::config::Config;
use margincite::{app, AppState};
use sqlx::PgPool;

pub struct TestApp {
    pub addr: SocketAddr,
    pub client: reqwest::Client,
}

pub async fn spawn_app(pool: PgPool) -> TestApp {
    let config = Arc::new(
        Config::from_env(|key| match key {
            "DATABASE_URL" => Some("postgres://127.0.0.1:5432/margincite_dev".into()),
            "CRAWLER_CONTACT" => Some("https://example.com/margincite-bot".into()),
            "DEV_API_TOKENS" => {
                Some("test-token=ada@example.com,other-token=bea@example.com".into())
            }
            _ => None,
        })
        .expect("test config"),
    );
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0")
        .await
        .expect("bind test server");
    let addr = listener.local_addr().expect("local addr");
    let state = AppState { pool, config };
    tokio::spawn(async move {
        axum::serve(listener, app(state))
            .await
            .expect("test server");
    });
    TestApp {
        addr,
        client: reqwest::Client::builder()
            .build()
            .expect("test client"),
    }
}
