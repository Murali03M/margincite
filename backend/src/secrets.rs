//! Encrypts the few secrets Margincite stores (Google refresh tokens, Bing API
//! keys). ChaCha20-Poly1305 with a fresh random nonce for every seal.

use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use chacha20poly1305::aead::{Aead, Generate, KeyInit};
use chacha20poly1305::{ChaCha20Poly1305, Nonce};

use crate::config::ConfigError;

const KEY_BYTES: usize = 32;
const NONCE_BYTES: usize = 12;

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum SecretError {
    #[error("The stored secret could not be read.")]
    Unreadable,
}

/// The key that seals and opens stored secrets. Its `Debug` output never
/// shows the key, so a config can be logged safely.
#[derive(Clone)]
pub struct Secrets {
    cipher: ChaCha20Poly1305,
}

impl std::fmt::Debug for Secrets {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("Secrets(..)")
    }
}

impl Secrets {
    /// Reads a key written as base64 of exactly 32 bytes.
    pub fn from_base64(key: &str) -> Result<Secrets, ConfigError> {
        let bytes = STANDARD.decode(key.trim()).map_err(|_| {
            ConfigError::new("MARGINCITE_SECRET_KEY is not valid base64 (expected 32 random bytes)")
        })?;
        let bytes: [u8; KEY_BYTES] = bytes.try_into().map_err(|_| {
            ConfigError::new("MARGINCITE_SECRET_KEY must decode to exactly 32 bytes")
        })?;
        Ok(Secrets {
            cipher: ChaCha20Poly1305::new(&bytes.into()),
        })
    }

    /// `base64(nonce || ciphertext)`, with a random nonce each time.
    pub fn seal(&self, plain: &str) -> String {
        let nonce = Nonce::generate();
        let ciphertext = self
            .cipher
            .encrypt(&nonce, plain.as_bytes())
            .expect("sealing in memory cannot fail");
        let mut out = nonce.to_vec();
        out.extend_from_slice(&ciphertext);
        STANDARD.encode(out)
    }

    pub fn open(&self, sealed: &str) -> Result<String, SecretError> {
        let bytes = STANDARD
            .decode(sealed.trim())
            .map_err(|_| SecretError::Unreadable)?;
        if bytes.len() <= NONCE_BYTES {
            return Err(SecretError::Unreadable);
        }
        let (nonce, ciphertext) = bytes.split_at(NONCE_BYTES);
        let nonce = Nonce::try_from(nonce).map_err(|_| SecretError::Unreadable)?;
        let plain = self
            .cipher
            .decrypt(&nonce, ciphertext)
            .map_err(|_| SecretError::Unreadable)?;
        String::from_utf8(plain).map_err(|_| SecretError::Unreadable)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn key() -> String {
        STANDARD.encode([7u8; 32])
    }

    #[test]
    fn seal_then_open_returns_the_original() {
        let secrets = Secrets::from_base64(&key()).unwrap();
        let sealed = secrets.seal("1//refresh-token");
        assert!(!sealed.contains("refresh-token"));
        assert_eq!(secrets.open(&sealed).unwrap(), "1//refresh-token");
        assert_eq!(secrets.open(&secrets.seal("")).unwrap(), "");
    }

    #[test]
    fn two_seals_of_one_value_differ() {
        let secrets = Secrets::from_base64(&key()).unwrap();
        assert_ne!(secrets.seal("same"), secrets.seal("same"));
    }

    #[test]
    fn a_changed_byte_is_refused() {
        let secrets = Secrets::from_base64(&key()).unwrap();
        let mut bytes = STANDARD.decode(secrets.seal("secret")).unwrap();
        let last = bytes.len() - 1;
        bytes[last] ^= 1;
        assert_eq!(
            secrets.open(&STANDARD.encode(&bytes)),
            Err(SecretError::Unreadable)
        );
        bytes[last] ^= 1;
        bytes[0] ^= 1;
        assert_eq!(
            secrets.open(&STANDARD.encode(&bytes)),
            Err(SecretError::Unreadable)
        );
    }

    #[test]
    fn garbage_and_short_input_are_refused() {
        let secrets = Secrets::from_base64(&key()).unwrap();
        for bad in ["", "not base64!!", &STANDARD.encode([1u8; 12])] {
            assert_eq!(secrets.open(bad), Err(SecretError::Unreadable), "{bad}");
        }
    }

    #[test]
    fn another_key_cannot_open_it() {
        let secrets = Secrets::from_base64(&key()).unwrap();
        let other = Secrets::from_base64(&STANDARD.encode([8u8; 32])).unwrap();
        assert!(other.open(&secrets.seal("secret")).is_err());
    }

    #[test]
    fn a_key_that_is_not_32_bytes_is_refused() {
        for bad in [STANDARD.encode([1u8; 16]), STANDARD.encode([1u8; 33])] {
            let err = Secrets::from_base64(&bad).unwrap_err();
            assert!(err.to_string().contains("MARGINCITE_SECRET_KEY"));
        }
        let err = Secrets::from_base64("%%%").unwrap_err();
        assert!(err.to_string().contains("MARGINCITE_SECRET_KEY"));
    }

    #[test]
    fn debug_output_hides_the_key() {
        let secrets = Secrets::from_base64(&key()).unwrap();
        assert_eq!(format!("{secrets:?}"), "Secrets(..)");
    }
}
