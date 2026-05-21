use crate::config::load as load_config;
use crate::error::AppResult;
use crate::scan::scan_all_roots;
use crate::types::ProjectSummary;
use chrono::{DateTime, Utc};
use parking_lot::RwLock;
use serde::{Deserialize, Serialize};
use std::sync::Arc;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IndexSnapshot {
    pub projects: Vec<ProjectSummary>,
    pub indexed_at: DateTime<Utc>,
}

#[derive(Default)]
pub struct Index {
    inner: RwLock<Option<IndexSnapshot>>,
}

impl Index {
    pub fn new() -> Arc<Self> {
        Arc::new(Self::default())
    }

    pub fn snapshot(&self) -> Option<IndexSnapshot> {
        self.inner.read().clone()
    }

    pub fn refresh(&self) -> AppResult<IndexSnapshot> {
        let cfg = load_config()?;
        let projects = scan_all_roots(&cfg)?;
        let snap = IndexSnapshot {
            projects,
            indexed_at: Utc::now(),
        };
        *self.inner.write() = Some(snap.clone());
        Ok(snap)
    }
}
