use std::sync::Arc;

use margincite::config::Config;
use margincite::{app, AppState};

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt().init();

    let config = match Config::from_env(|key| std::env::var(key).ok()) {
        Ok(config) => config,
        Err(err) => {
            eprintln!("{err}");
            std::process::exit(1);
        }
    };

    let pool = match sqlx::PgPool::connect(&config.database_url).await {
        Ok(pool) => pool,
        Err(err) => {
            tracing::error!(error = %err, "database connection failed");
            eprintln!("Could not connect to the database.");
            std::process::exit(1);
        }
    };
    if let Err(err) = sqlx::migrate!().run(&pool).await {
        tracing::error!(error = %err, "migrations failed");
        eprintln!("Could not prepare the database.");
        std::process::exit(1);
    }

    let addr = config.bind_addr;
    let listener = match tokio::net::TcpListener::bind(addr).await {
        Ok(listener) => listener,
        Err(err) => {
            tracing::error!(error = %err, %addr, "bind failed");
            eprintln!("Could not listen on {addr}.");
            std::process::exit(1);
        }
    };
    tracing::info!(%addr, "listening");
    let state = AppState::new(pool, Arc::new(config));
    if let Err(err) = axum::serve(listener, app(state)).await {
        tracing::error!(error = %err, "server stopped");
        std::process::exit(1);
    }
}
