use super::{Detector, EcosystemScan};
use crate::types::{Language, ManifestKind, ManifestRef};
use std::path::Path;

pub struct Python;

impl Detector for Python {
    fn detect(&self, root: &Path, out: &mut EcosystemScan) {
        let mut found = false;

        for (name, kind) in [
            ("pyproject.toml", ManifestKind::Pyproject),
            ("requirements.txt", ManifestKind::RequirementsTxt),
            ("environment.yml", ManifestKind::CondaEnv),
        ] {
            let p = root.join(name);
            if p.is_file() {
                out.manifests.push(ManifestRef {
                    kind: kind.clone(),
                    path: p,
                });
                found = true;
            }
        }

        // Also count a top-level .venv/ or venv/ as a Python signal.
        if root.join(".venv").is_dir() || root.join("venv").is_dir() {
            found = true;
        }

        if found && !out.languages.contains(&Language::Python) {
            out.languages.push(Language::Python);
        }
    }
}
