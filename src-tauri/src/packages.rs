//! Installed-package introspection.
//!
//! For now: Python (`.venv/lib/python*/site-packages/*.dist-info`), Rust
//! (`Cargo.lock` + `Cargo.toml`), Node (`node_modules/<name>/package.json`).
//!
//! Inverted index is Python-only via regex (`from X import …` / `import X.…`).
//! Tree-sitter for Rust/TS is a future Phase 4 upgrade; until then those
//! ecosystems report `uses = 0` and won't surface zombies.

use crate::error::AppResult;
use crate::types::{
    DepKind, DepStatus, InstalledPackage, Language, PackageRef, PackageStats, PackagesReport,
};
use regex::Regex;
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};

/* ─────────────────────────────────────────────────────────────────────────
   Entry point
   ───────────────────────────────────────────────────────────────────────── */

pub fn report(project: &Path) -> AppResult<PackagesReport> {
    let mut pkgs: Vec<InstalledPackage> = Vec::new();
    pkgs.extend(scan_python(project)?);
    pkgs.extend(scan_rust(project)?);
    pkgs.extend(scan_node(project)?);
    pkgs.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    let stats = compute_stats(&pkgs);
    Ok(PackagesReport { packages: pkgs, stats })
}

fn compute_stats(pkgs: &[InstalledPackage]) -> PackageStats {
    let mut s = PackageStats::default();
    s.total = pkgs.len() as u32;
    for p in pkgs {
        match p.kind {
            DepKind::Direct => s.direct += 1,
            DepKind::Transitive => s.transitive += 1,
        }
        if p.status == DepStatus::Zombie {
            s.zombie += 1;
        }
    }
    s
}

/* ─────────────────────────────────────────────────────────────────────────
   Python
   ───────────────────────────────────────────────────────────────────────── */

fn scan_python(project: &Path) -> AppResult<Vec<InstalledPackage>> {
    let venv = find_venv(project);
    let site_packages = venv.as_ref().and_then(find_site_packages);
    let direct_names = parse_python_direct_deps(project);

    let mut packages: Vec<InstalledPackage> = Vec::new();
    // import_name -> distribution_name
    let mut import_to_dist: HashMap<String, String> = HashMap::new();

    if let Some(sp) = site_packages.as_ref() {
        for entry in std::fs::read_dir(sp)?.flatten() {
            let p = entry.path();
            if !p.is_dir() { continue; }
            let name = match p.file_name().and_then(|n| n.to_str()) {
                Some(n) => n,
                None => continue,
            };
            if !name.ends_with(".dist-info") { continue; }
            let (dist, version) = match parse_dist_info(&p) {
                Some(t) => t,
                None => continue,
            };
            // top_level.txt gives one-or-more importable module names.
            let import_names = read_top_level(&p).unwrap_or_else(|| vec![normalize_import(&dist)]);
            for imp in &import_names {
                import_to_dist.insert(imp.clone(), dist.clone());
            }
            let kind = if matches_direct(&dist, &direct_names) {
                DepKind::Direct
            } else {
                DepKind::Transitive
            };
            packages.push(InstalledPackage {
                name: dist,
                version,
                kind,
                status: DepStatus::Used, // resolved below after building inverted index
                uses: 0,
                refs: Vec::new(),
                ecosystem: Language::Python,
            });
        }
    } else {
        // No venv → fall back to declared deps only (kind=Direct, uses=0, status=Zombie if direct).
        for name in &direct_names {
            packages.push(InstalledPackage {
                name: name.clone(),
                version: String::new(),
                kind: DepKind::Direct,
                status: DepStatus::Zombie,
                uses: 0,
                refs: Vec::new(),
                ecosystem: Language::Python,
            });
        }
        return Ok(packages);
    }

    // Build the inverted index by regex-scanning .py files outside .venv/etc.
    let usage = scan_python_imports(project, &import_to_dist)?;
    for p in packages.iter_mut() {
        if let Some(refs) = usage.get(&p.name) {
            p.uses = refs.len() as u32;
            p.refs = refs.clone();
        }
        p.status = derive_status(&p.kind, p.uses);
    }

    Ok(packages)
}

fn find_venv(project: &Path) -> Option<PathBuf> {
    for c in [".venv", "venv", "env"] {
        let p = project.join(c);
        if p.is_dir() { return Some(p); }
    }
    None
}

fn find_site_packages(venv: &PathBuf) -> Option<PathBuf> {
    let lib = venv.join("lib");
    if !lib.is_dir() { return None; }
    for e in std::fs::read_dir(&lib).ok()?.flatten() {
        let n = e.file_name();
        let n = n.to_string_lossy();
        if n.starts_with("python") {
            let sp = e.path().join("site-packages");
            if sp.is_dir() { return Some(sp); }
        }
    }
    None
}

fn parse_dist_info(dir: &Path) -> Option<(String, String)> {
    let meta = std::fs::read_to_string(dir.join("METADATA")).ok()?;
    let mut name = None;
    let mut version = None;
    for line in meta.lines() {
        if let Some(v) = line.strip_prefix("Name:") {
            name = Some(v.trim().to_string());
        } else if let Some(v) = line.strip_prefix("Version:") {
            version = Some(v.trim().to_string());
        }
        if name.is_some() && version.is_some() { break; }
    }
    Some((name?, version?))
}

fn read_top_level(dist_info: &Path) -> Option<Vec<String>> {
    let txt = std::fs::read_to_string(dist_info.join("top_level.txt")).ok()?;
    Some(
        txt.lines()
            .map(|l| l.trim())
            .filter(|l| !l.is_empty())
            .map(|l| l.to_string())
            .collect(),
    )
}

fn normalize_import(dist: &str) -> String {
    dist.replace('-', "_").to_lowercase()
}

fn matches_direct(dist: &str, direct: &HashSet<String>) -> bool {
    let key = canonicalize(dist);
    direct.iter().any(|d| canonicalize(d) == key)
}

fn canonicalize(s: &str) -> String {
    s.to_lowercase().replace('_', "-")
}

fn derive_status(kind: &DepKind, uses: u32) -> DepStatus {
    if uses > 0 { return DepStatus::Used; }
    match kind {
        DepKind::Direct => DepStatus::Zombie,
        DepKind::Transitive => DepStatus::UnusedTx,
    }
}

/// Parse direct deps from pyproject.toml `[project].dependencies`, or
/// `[tool.poetry].dependencies`, or `requirements.txt`.
fn parse_python_direct_deps(project: &Path) -> HashSet<String> {
    let mut out = HashSet::new();

    if let Ok(raw) = std::fs::read_to_string(project.join("pyproject.toml")) {
        if let Ok(val) = raw.parse::<toml::Value>() {
            // [project].dependencies = [ "torch==2.5.1", "pyannote.audio>=3.1" ]
            if let Some(arr) = val
                .get("project")
                .and_then(|v| v.get("dependencies"))
                .and_then(|v| v.as_array())
            {
                for d in arr.iter().filter_map(|v| v.as_str()) {
                    if let Some(name) = strip_req_extras(d) {
                        out.insert(name);
                    }
                }
            }
            // [tool.poetry].dependencies
            if let Some(tab) = val
                .get("tool")
                .and_then(|v| v.get("poetry"))
                .and_then(|v| v.get("dependencies"))
                .and_then(|v| v.as_table())
            {
                for k in tab.keys() {
                    if k.eq_ignore_ascii_case("python") { continue; }
                    out.insert(k.clone());
                }
            }
        }
    }
    if let Ok(raw) = std::fs::read_to_string(project.join("requirements.txt")) {
        for line in raw.lines() {
            let line = line.trim();
            if line.is_empty() || line.starts_with('#') { continue; }
            if let Some(name) = strip_req_extras(line) {
                out.insert(name);
            }
        }
    }
    out
}

/// "torch==2.5.1" -> "torch"; "pyannote.audio>=3.1" -> "pyannote.audio";
/// "torch[cu124]==2.5.1" -> "torch"
fn strip_req_extras(s: &str) -> Option<String> {
    let s = s.trim();
    if s.is_empty() || s.starts_with('-') { return None; } // skip "-e ." etc.
    let end = s.find(|c: char| matches!(c, '[' | '=' | '<' | '>' | '!' | '~' | ';' | ' '));
    let name = match end {
        Some(i) => &s[..i],
        None => s,
    };
    let name = name.trim().to_string();
    if name.is_empty() { None } else { Some(name) }
}

fn scan_python_imports(
    project: &Path,
    import_to_dist: &HashMap<String, String>,
) -> AppResult<HashMap<String, Vec<PackageRef>>> {
    let re_from = Regex::new(r"^\s*from\s+([a-zA-Z_][a-zA-Z0-9_]*)").unwrap();
    let re_import = Regex::new(r"^\s*import\s+([a-zA-Z_][a-zA-Z0-9_]*)").unwrap();

    let mut out: HashMap<String, Vec<PackageRef>> = HashMap::new();

    for entry in walkdir::WalkDir::new(project)
        .max_depth(8)
        .follow_links(false)
        .into_iter()
        .filter_entry(|e| {
            let name = e.file_name().to_string_lossy();
            !matches!(
                name.as_ref(),
                ".venv" | "venv" | "env" | "__pycache__" | ".git" | "node_modules" | "target" | "dist" | "build"
            )
        })
        .flatten()
    {
        let path = entry.path();
        if !path.is_file() { continue; }
        if path.extension().and_then(|e| e.to_str()) != Some("py") { continue; }
        let content = match std::fs::read_to_string(path) {
            Ok(s) => s,
            Err(_) => continue,
        };
        for (i, line) in content.lines().enumerate() {
            if line.len() > 400 { continue; } // skip super long lines (likely data)
            let import_name = re_from.captures(line)
                .or_else(|| re_import.captures(line))
                .and_then(|c| c.get(1))
                .map(|m| m.as_str().to_string());
            if let Some(imp) = import_name {
                if let Some(dist) = import_to_dist.get(&imp) {
                    out.entry(dist.clone())
                        .or_default()
                        .push(PackageRef {
                            file: path.to_path_buf(),
                            line: (i + 1) as u32,
                        });
                }
            }
        }
    }

    Ok(out)
}

/* ─────────────────────────────────────────────────────────────────────────
   Rust
   ───────────────────────────────────────────────────────────────────────── */

fn scan_rust(project: &Path) -> AppResult<Vec<InstalledPackage>> {
    let cargo_toml = project.join("Cargo.toml");
    if !cargo_toml.is_file() { return Ok(Vec::new()); }
    let direct = parse_cargo_direct(&cargo_toml);
    let lockfile = project.join("Cargo.lock");
    if !lockfile.is_file() {
        // No lockfile yet — just emit direct deps with unknown versions.
        return Ok(direct.into_iter().map(|name| InstalledPackage {
            name,
            version: String::new(),
            kind: DepKind::Direct,
            status: DepStatus::Used, // can't tell usage without parsing source
            uses: 0,
            refs: Vec::new(),
            ecosystem: Language::Rust,
        }).collect());
    }
    let raw = std::fs::read_to_string(&lockfile)?;
    let val: toml::Value = raw.parse()?;
    let mut out = Vec::new();
    if let Some(arr) = val.get("package").and_then(|v| v.as_array()) {
        for pkg in arr {
            let name = pkg.get("name").and_then(|v| v.as_str()).unwrap_or("").to_string();
            let version = pkg.get("version").and_then(|v| v.as_str()).unwrap_or("").to_string();
            if name.is_empty() { continue; }
            let is_direct = direct.contains(&name);
            out.push(InstalledPackage {
                name,
                version,
                kind: if is_direct { DepKind::Direct } else { DepKind::Transitive },
                // Without tree-sitter-rust we can't compute usage; mark Used for direct,
                // UnusedTx for transitive — visually neutral until Phase 4.
                status: if is_direct { DepStatus::Used } else { DepStatus::UnusedTx },
                uses: 0,
                refs: Vec::new(),
                ecosystem: Language::Rust,
            });
        }
    }
    Ok(out)
}

fn parse_cargo_direct(cargo_toml: &Path) -> HashSet<String> {
    let mut out = HashSet::new();
    let raw = match std::fs::read_to_string(cargo_toml) { Ok(s) => s, Err(_) => return out };
    let val: toml::Value = match raw.parse() { Ok(v) => v, Err(_) => return out };
    for key in ["dependencies", "dev-dependencies", "build-dependencies"] {
        if let Some(t) = val.get(key).and_then(|v| v.as_table()) {
            for k in t.keys() { out.insert(k.clone()); }
        }
    }
    out
}

/* ─────────────────────────────────────────────────────────────────────────
   Node
   ───────────────────────────────────────────────────────────────────────── */

fn scan_node(project: &Path) -> AppResult<Vec<InstalledPackage>> {
    let pkg_json = project.join("package.json");
    if !pkg_json.is_file() { return Ok(Vec::new()); }
    let direct = parse_node_direct(&pkg_json);
    let node_modules = project.join("node_modules");
    if !node_modules.is_dir() {
        return Ok(direct.into_iter().map(|name| InstalledPackage {
            name,
            version: String::new(),
            kind: DepKind::Direct,
            status: DepStatus::Used,
            uses: 0,
            refs: Vec::new(),
            ecosystem: Language::Node,
        }).collect());
    }
    let mut out = Vec::new();
    walk_node_modules(&node_modules, 0, &direct, &mut out)?;
    Ok(out)
}

fn walk_node_modules(
    dir: &Path,
    depth: u32,
    direct: &HashSet<String>,
    out: &mut Vec<InstalledPackage>,
) -> AppResult<()> {
    if depth > 3 { return Ok(()); }
    for e in std::fs::read_dir(dir)?.flatten() {
        let p = e.path();
        if !p.is_dir() { continue; }
        let name = p.file_name().and_then(|n| n.to_str()).unwrap_or("");
        if name == ".bin" || name.is_empty() { continue; }
        // Scoped packages live one level deeper.
        if name.starts_with('@') {
            walk_node_modules(&p, depth + 1, direct, out)?;
            continue;
        }
        let pj = p.join("package.json");
        if !pj.is_file() { continue; }
        let raw = std::fs::read_to_string(&pj)?;
        let val: serde_json::Value = match serde_json::from_str(&raw) { Ok(v) => v, Err(_) => continue };
        let pkg_name = val.get("name").and_then(|v| v.as_str()).unwrap_or(name).to_string();
        let version = val.get("version").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let is_direct = direct.contains(&pkg_name);
        out.push(InstalledPackage {
            name: pkg_name,
            version,
            kind: if is_direct { DepKind::Direct } else { DepKind::Transitive },
            status: if is_direct { DepStatus::Used } else { DepStatus::UnusedTx },
            uses: 0,
            refs: Vec::new(),
            ecosystem: Language::Node,
        });
    }
    Ok(())
}

fn parse_node_direct(pkg_json: &Path) -> HashSet<String> {
    let mut out = HashSet::new();
    let raw = match std::fs::read_to_string(pkg_json) { Ok(s) => s, Err(_) => return out };
    let val: serde_json::Value = match serde_json::from_str(&raw) { Ok(v) => v, Err(_) => return out };
    for key in ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"] {
        if let Some(obj) = val.get(key).and_then(|v| v.as_object()) {
            for k in obj.keys() { out.insert(k.clone()); }
        }
    }
    out
}

/* ─────────────────────────────────────────────────────────────────────────
   Tests
   ───────────────────────────────────────────────────────────────────────── */

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn strip_req_extras_basic() {
        assert_eq!(strip_req_extras("torch==2.5.1").as_deref(), Some("torch"));
        assert_eq!(strip_req_extras("torch[cu124]==2.5.1").as_deref(), Some("torch"));
        assert_eq!(strip_req_extras("pyannote.audio>=3.1").as_deref(), Some("pyannote.audio"));
        assert_eq!(strip_req_extras("# comment").as_deref(), Some("#"));
        assert_eq!(strip_req_extras("").as_deref(), None);
        assert_eq!(strip_req_extras("-e .").as_deref(), None);
    }

    #[test]
    fn canonicalize_collapses_separators() {
        assert_eq!(canonicalize("Faster-Whisper"), "faster-whisper");
        assert_eq!(canonicalize("faster_whisper"), "faster-whisper");
    }

    #[test]
    fn derive_status_table() {
        assert_eq!(derive_status(&DepKind::Direct, 3), DepStatus::Used);
        assert_eq!(derive_status(&DepKind::Direct, 0), DepStatus::Zombie);
        assert_eq!(derive_status(&DepKind::Transitive, 0), DepStatus::UnusedTx);
        assert_eq!(derive_status(&DepKind::Transitive, 7), DepStatus::Used);
    }
}
