use async_trait::async_trait;
use url::Url;

#[async_trait]
pub trait Renderer: Send + Sync {
    async fn render(&self, url: &Url) -> Result<String, String>;
}

pub struct NoRenderer;

pub struct ChromeRenderer {
    browser: chromiumoxide::Browser,
    network: super::client::Network,
    gate: tokio::sync::Mutex<()>,
}

impl ChromeRenderer {
    pub async fn launch(
        chrome_path: &std::path::Path,
        network: super::client::Network,
    ) -> anyhow::Result<Self> {
        let profile = std::env::temp_dir().join(format!("margincite-chrome-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&profile)?;
        let config = chromiumoxide::BrowserConfig::builder()
            .chrome_executable(chrome_path)
            .user_data_dir(&profile)
            .no_sandbox()
            .build()
            .map_err(|err| anyhow::anyhow!(err))?;
        let (browser, mut handler) = chromiumoxide::Browser::launch(config).await?;
        tokio::spawn(async move {
            use futures::StreamExt;
            while let Some(event) = handler.next().await {
                if let Err(err) = event {
                    tracing::debug!(error = %err, "chrome handler");
                    break;
                }
            }
        });
        Ok(Self {
            browser,
            network,
            gate: tokio::sync::Mutex::new(()),
        })
    }
}

#[async_trait]
impl Renderer for NoRenderer {
    async fn render(&self, _url: &Url) -> Result<String, String> {
        Err("no browser is configured".into())
    }
}

#[async_trait]
impl Renderer for ChromeRenderer {
    async fn render(&self, url: &Url) -> Result<String, String> {
        permit(self.network, url)?;
        let _guard = self.gate.lock().await;
        let page = self
            .browser
            .new_page("about:blank")
            .await
            .map_err(|err| err.to_string())?;
        let loaded =
            tokio::time::timeout(std::time::Duration::from_secs(15), page.goto(url.as_str())).await;
        let html = match loaded {
            Ok(Ok(_)) => page.content().await.map_err(|err| err.to_string()),
            Ok(Err(err)) => Err(err.to_string()),
            Err(_) => Err("the page did not settle".into()),
        };
        page.close().await.ok();
        html
    }
}

fn permit(network: super::client::Network, url: &Url) -> Result<(), String> {
    if url.scheme() != "http" && url.scheme() != "https" {
        return Err("blocked".into());
    }
    let ip = match url.host() {
        Some(url::Host::Ipv4(ip)) => std::net::IpAddr::V4(ip),
        Some(url::Host::Ipv6(ip)) => std::net::IpAddr::V6(ip),
        _ => return Ok(()),
    };
    if network == super::client::Network::AllowPrivate && ip.is_loopback() {
        return Ok(());
    }
    super::guard::check_ip(ip).map_err(|_| "blocked".to_string())
}
