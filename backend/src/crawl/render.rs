use async_trait::async_trait;
use url::Url;

#[async_trait]
pub trait Renderer: Send + Sync {
    async fn render(&self, url: &Url) -> Result<String, String>;
}

pub struct NoRenderer;

#[async_trait]
impl Renderer for NoRenderer {
    async fn render(&self, _url: &Url) -> Result<String, String> {
        Err("no browser is configured".into())
    }
}
