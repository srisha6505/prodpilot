use super::{Detector, EcosystemScan};
use crate::types::{Language, ManifestKind, ManifestRef};
use std::path::Path;

pub struct Docker;

impl Detector for Docker {
    fn detect(&self, root: &Path, out: &mut EcosystemScan) {
        let mut found = false;

        let dockerfile = root.join("Dockerfile");
        if dockerfile.is_file() {
            out.manifests.push(ManifestRef {
                kind: ManifestKind::Dockerfile,
                path: dockerfile,
            });
            found = true;
        }

        for name in ["docker-compose.yml", "docker-compose.yaml", "compose.yml", "compose.yaml"] {
            let p = root.join(name);
            if p.is_file() {
                out.manifests.push(ManifestRef {
                    kind: ManifestKind::DockerCompose,
                    path: p,
                });
                found = true;
                break;
            }
        }

        if found && !out.languages.contains(&Language::Docker) {
            out.languages.push(Language::Docker);
        }
    }
}
