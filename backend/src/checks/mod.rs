//! Checks are pure rules: a crawl's pages in, findings out.

pub mod catalog;
pub mod context;
pub mod technical;

pub use context::{Category, CrawlContext, Finding, PageView, TargetKind};

#[cfg(test)]
mod catalog_tests {
    use super::catalog;
    use std::collections::HashSet;

    #[test]
    fn catalog_ids_are_unique_and_every_field_is_filled() {
        let mut seen = HashSet::new();
        for check in catalog::all() {
            assert!(seen.insert(check.id), "duplicate id {}", check.id);
            assert!(!check.id.is_empty() && !check.title.is_empty());
            assert!(!check.why.is_empty() && !check.fix.is_empty());
            assert!((1..=3).contains(&check.severity), "{}", check.id);
            assert!((1..=3).contains(&check.effort), "{}", check.id);
            assert_eq!(catalog::get(check.id).map(|c| c.id), Some(check.id));
        }
        assert!(catalog::get("nope").is_none());
    }

    #[test]
    fn catalog_copy_never_promises_results() {
        for check in catalog::all() {
            for text in [check.title, check.why, check.fix] {
                let lower = text.to_lowercase();
                for banned in ["guarantee", "will rank", "will be cited", "boost"] {
                    assert!(!lower.contains(banned), "{}: {text}", check.id);
                }
            }
        }
    }
}
