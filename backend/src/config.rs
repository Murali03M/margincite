use std::net::SocketAddr;
use std::path::PathBuf;

#[derive(Debug)]
pub struct Config {
    pub database_url: String,
    pub bind_addr: SocketAddr,
    pub dev_tokens: Vec<(String, String)>,
    pub crawler_contact: String,
    pub chrome_path: Option<PathBuf>,
    /// `RENDER_SITES_I_TRUST=yes`. Rendering lets the crawled pages make this
    /// machine fetch internal addresses, so it is a separate, explicit opt-in.
    pub render_sites_i_trust: bool,
}

#[derive(Debug)]
pub struct ConfigError(String);

impl std::fmt::Display for ConfigError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.0)
    }
}

impl std::error::Error for ConfigError {}

impl Config {
    pub fn from_env(vars: impl Fn(&str) -> Option<String>) -> Result<Config, ConfigError> {
        let database_url = required(&vars, "DATABASE_URL")?;
        let crawler_contact = required(&vars, "CRAWLER_CONTACT")?;
        let bind_addr = parse_bind(vars("BIND_ADDR"))?;
        let dev_tokens = parse_tokens(vars("DEV_API_TOKENS").as_deref().unwrap_or(""))?;
        let chrome_path = vars("CHROME_PATH")
            .filter(|p| !p.is_empty())
            .map(PathBuf::from);
        let render_sites_i_trust = vars("RENDER_SITES_I_TRUST").is_some_and(|v| v.trim() == "yes");
        Ok(Config {
            database_url,
            bind_addr,
            dev_tokens,
            crawler_contact,
            chrome_path,
            render_sites_i_trust,
        })
    }

    /// The browser to render with: only when a browser is set and the operator
    /// has said the crawled sites are trusted.
    pub fn rendering_browser(&self) -> Option<&std::path::Path> {
        self.chrome_path
            .as_deref()
            .filter(|_| self.render_sites_i_trust)
    }
}

fn required(vars: &impl Fn(&str) -> Option<String>, name: &str) -> Result<String, ConfigError> {
    vars(name)
        .filter(|v| !v.is_empty())
        .ok_or_else(|| ConfigError(format!("{name} is required")))
}

fn parse_bind(raw: Option<String>) -> Result<SocketAddr, ConfigError> {
    let raw = raw.unwrap_or_else(|| "127.0.0.1:8787".to_string());
    raw.parse()
        .map_err(|_| ConfigError(format!("BIND_ADDR is not a socket address: {raw}")))
}

fn parse_tokens(raw: &str) -> Result<Vec<(String, String)>, ConfigError> {
    let mut tokens = Vec::new();
    for pair in raw.split(',').map(str::trim).filter(|p| !p.is_empty()) {
        let (token, email) = pair
            .split_once('=')
            .ok_or_else(|| ConfigError(format!("DEV_API_TOKENS pair is malformed: {pair}")))?;
        if token.is_empty() || email.is_empty() {
            return Err(ConfigError(format!(
                "DEV_API_TOKENS pair is malformed: {pair}"
            )));
        }
        tokens.push((token.to_string(), email.to_string()));
    }
    Ok(tokens)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn set(key: &str) -> Option<String> {
        match key {
            "DATABASE_URL" => Some("postgres://localhost/margincite_dev".into()),
            "BIND_ADDR" => Some("0.0.0.0:9000".into()),
            "DEV_API_TOKENS" => Some("tok=ada@example.com".into()),
            "CRAWLER_CONTACT" => Some("https://example.com/margincite-bot".into()),
            "CHROME_PATH" => Some("/Applications/Google Chrome.app".into()),
            "RENDER_SITES_I_TRUST" => Some("yes".into()),
            _ => None,
        }
    }

    #[test]
    fn reads_every_setting() {
        let config = Config::from_env(set).unwrap();
        assert_eq!(config.database_url, "postgres://localhost/margincite_dev");
        assert_eq!(config.bind_addr.to_string(), "0.0.0.0:9000");
        assert_eq!(
            config.dev_tokens,
            vec![("tok".into(), "ada@example.com".into())]
        );
        assert_eq!(config.crawler_contact, "https://example.com/margincite-bot");
        assert_eq!(
            config.chrome_path.unwrap().to_string_lossy(),
            "/Applications/Google Chrome.app"
        );
        assert!(config.render_sites_i_trust);
    }

    fn with_render(trust: Option<&'static str>, chrome: Option<&'static str>) -> Config {
        Config::from_env(|key| match key {
            "DATABASE_URL" => Some("postgres://localhost/margincite_dev".into()),
            "CRAWLER_CONTACT" => Some("https://example.com/margincite-bot".into()),
            "CHROME_PATH" => chrome.map(str::to_string),
            "RENDER_SITES_I_TRUST" => trust.map(str::to_string),
            _ => None,
        })
        .unwrap()
    }

    #[test]
    fn rendering_needs_both_a_browser_and_the_trust_setting() {
        let on = with_render(Some("yes"), Some("/bin/chrome"));
        assert!(on.rendering_browser().is_some());
        let no_trust = with_render(None, Some("/bin/chrome"));
        assert!(no_trust.chrome_path.is_some());
        assert!(no_trust.rendering_browser().is_none());
        let no_browser = with_render(Some("yes"), None);
        assert!(no_browser.rendering_browser().is_none());
    }

    #[test]
    fn only_yes_turns_trust_on() {
        for value in ["no", "true", "1", "", "YES please"] {
            let config = with_render(Some(value), Some("/bin/chrome"));
            assert!(!config.render_sites_i_trust, "{value}");
        }
    }

    #[test]
    fn bind_addr_defaults_to_local_8787() {
        let config = Config::from_env(|key| match key {
            "DATABASE_URL" => Some("postgres://localhost/margincite_dev".into()),
            "CRAWLER_CONTACT" => Some("https://example.com/margincite-bot".into()),
            _ => None,
        })
        .unwrap();
        assert_eq!(config.bind_addr.to_string(), "127.0.0.1:8787");
    }

    #[test]
    fn missing_database_url_names_the_variable() {
        let err = Config::from_env(|_| None).unwrap_err();
        assert!(err.to_string().contains("DATABASE_URL"));
    }

    #[test]
    fn missing_crawler_contact_names_the_variable() {
        let err = Config::from_env(|key| match key {
            "DATABASE_URL" => Some("postgres://localhost/margincite_dev".into()),
            _ => None,
        })
        .unwrap_err();
        assert!(err.to_string().contains("CRAWLER_CONTACT"));
    }

    #[test]
    fn malformed_dev_token_pair_is_rejected() {
        let err = Config::from_env(|key| match key {
            "DATABASE_URL" => Some("postgres://localhost/margincite_dev".into()),
            "CRAWLER_CONTACT" => Some("https://example.com/margincite-bot".into()),
            "DEV_API_TOKENS" => Some("abc".into()),
            _ => None,
        })
        .unwrap_err();
        assert!(err.to_string().contains("DEV_API_TOKENS"));
    }
}
