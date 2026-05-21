use crate::types::{Language, ManifestRef};
use std::path::Path;

pub mod python;
pub mod rust;
pub mod node;
pub mod docker;

/// Result of running every detector against a single project root.
#[derive(Debug, Default)]
pub struct EcosystemScan {
    pub languages: Vec<Language>,
    pub manifests: Vec<ManifestRef>,
}

pub trait Detector {
    fn detect(&self, root: &Path, out: &mut EcosystemScan);
}

pub fn scan_all(root: &Path) -> EcosystemScan {
    let mut out = EcosystemScan::default();
    python::Python.detect(root, &mut out);
    rust::Rust.detect(root, &mut out);
    node::Node.detect(root, &mut out);
    docker::Docker.detect(root, &mut out);
    out
}
