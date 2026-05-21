use super::{Detector, EcosystemScan};
use crate::types::{Language, ManifestKind, ManifestRef};
use std::path::Path;

pub struct Node;

impl Detector for Node {
    fn detect(&self, root: &Path, out: &mut EcosystemScan) {
        let pkg = root.join("package.json");
        if !pkg.is_file() {
            return;
        }
        out.manifests.push(ManifestRef {
            kind: ManifestKind::PackageJson,
            path: pkg,
        });

        for (name, kind) in [
            ("pnpm-lock.yaml", ManifestKind::PnpmLock),
            ("yarn.lock", ManifestKind::YarnLock),
        ] {
            let p = root.join(name);
            if p.is_file() {
                out.manifests.push(ManifestRef {
                    kind: kind.clone(),
                    path: p,
                });
            }
        }

        if !out.languages.contains(&Language::Node) {
            out.languages.push(Language::Node);
        }
    }
}
