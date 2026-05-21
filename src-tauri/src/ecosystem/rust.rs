use super::{Detector, EcosystemScan};
use crate::types::{Language, ManifestKind, ManifestRef};
use std::path::Path;

pub struct Rust;

impl Detector for Rust {
    fn detect(&self, root: &Path, out: &mut EcosystemScan) {
        let cargo = root.join("Cargo.toml");
        if cargo.is_file() {
            out.manifests.push(ManifestRef {
                kind: ManifestKind::CargoToml,
                path: cargo,
            });
            if !out.languages.contains(&Language::Rust) {
                out.languages.push(Language::Rust);
            }
        }
    }
}
