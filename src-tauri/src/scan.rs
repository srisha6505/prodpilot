use crate::ecosystem::scan_all;
use crate::error::AppResult;
use crate::git;
use crate::state::load as load_state;
use crate::types::{Config, ProjectSummary};
use chrono::{DateTime, TimeZone, Utc};
use std::path::{Path, PathBuf};

/// Files that identify a directory as a "project" worth surfacing.
/// First match wins; we don't descend into a directory once it's classified.
const PROJECT_MARKERS: &[&str] = &[
    ".git",
    "pyproject.toml",
    "Cargo.toml",
    "package.json",
    "go.mod",
    "Gemfile",
    "requirements.txt",
    "setup.py",
    "Pipfile",
    "environment.yml",
    "Dockerfile",
    "docker-compose.yml",
    "compose.yml",
    "pom.xml",
    "build.gradle",
    "build.gradle.kts",
    ".mise.toml",
    ".tool-versions",
    "Makefile",
    "flake.nix",
];

/// Directories we never descend into and never emit as projects.
/// Mix of build artifacts, language caches, and common XDG user dirs.
const ALWAYS_SKIP: &[&str] = &[
    // build / cache
    "node_modules", "target", "dist", "build", "__pycache__",
    ".venv", "venv", "env", ".tox", ".gradle", ".cargo",
    ".cache", "vendor", ".m2", ".rustup",
    // tooling
    ".idea", ".vscode", ".devcontainer", ".github",
    // user XDG dirs that are not project roots
    "Music", "Videos", "Pictures", "Public", "Templates", "Downloads",
    "snap", "Trash",
];

const DEFAULT_MAX_DEPTH: u32 = 4;

pub fn scan_all_roots(cfg: &Config) -> AppResult<Vec<ProjectSummary>> {
    let user_state = load_state().unwrap_or_default();
    let starred: std::collections::HashSet<PathBuf> =
        user_state.starred.into_iter().collect();

    let mut paths: Vec<PathBuf> = Vec::new();
    for root in &cfg.roots {
        if !root.is_dir() { continue; }
        discover_projects(root, DEFAULT_MAX_DEPTH, &cfg.ignore, &mut paths);
    }
    for extra in &cfg.extra_projects {
        if extra.is_dir() && !paths.contains(extra) {
            paths.push(extra.clone());
        }
    }

    // De-duplicate (a project can be reached via multiple roots).
    paths.sort();
    paths.dedup();

    let mut out = Vec::with_capacity(paths.len());
    for path in paths {
        match summarize(&path, &starred) {
            Ok(s) => out.push(s),
            Err(e) => tracing::warn!(?path, error = %e, "skipping project"),
        }
    }

    out.sort_by(|a, b| b.last_activity.cmp(&a.last_activity));
    Ok(out)
}

/// Walk `root` looking for project directories. A directory is a project iff
/// it contains any `PROJECT_MARKERS` entry. Once classified, we don't descend
/// into it — submodules / nested packages are intentionally not surfaced
/// (they live under their parent project's view).
fn discover_projects(root: &Path, max_depth: u32, ignore: &[String], out: &mut Vec<PathBuf>) {
    // Special case: root itself is a project — single-repo workspace.
    if is_project_dir(root) {
        out.push(root.to_path_buf());
        return;
    }
    walk_inner(root, 1, max_depth, ignore, out);
}

fn walk_inner(dir: &Path, depth: u32, max_depth: u32, ignore: &[String], out: &mut Vec<PathBuf>) {
    let entries = match std::fs::read_dir(dir) { Ok(e) => e, Err(_) => return };
    for entry in entries.flatten() {
        let path = entry.path();
        let ft = match entry.file_type() { Ok(f) => f, Err(_) => continue };
        if !ft.is_dir() || ft.is_symlink() { continue; }

        let name = match path.file_name().and_then(|n| n.to_str()) {
            Some(n) => n,
            None => continue,
        };
        if name.starts_with('.') { continue; }
        if ALWAYS_SKIP.iter().any(|s| *s == name) { continue; }
        if is_ignored(&path, ignore) { continue; }

        if is_project_dir(&path) {
            out.push(path);
            // Don't descend into projects.
            continue;
        }
        if depth < max_depth {
            walk_inner(&path, depth + 1, max_depth, ignore, out);
        }
    }
}

fn is_project_dir(p: &Path) -> bool {
    PROJECT_MARKERS.iter().any(|m| p.join(m).exists())
}

fn is_ignored(path: &Path, patterns: &[String]) -> bool {
    let name = match path.file_name().and_then(|n| n.to_str()) {
        Some(n) => n,
        None => return false,
    };
    patterns.iter().any(|p| glob_match(p, name))
}

/// Tiny glob matcher: supports leading/trailing `*` and exact match.
fn glob_match(pattern: &str, name: &str) -> bool {
    if pattern == name {
        return true;
    }
    if let Some(rest) = pattern.strip_prefix('*') {
        if let Some(rest2) = rest.strip_suffix('*') {
            return name.contains(rest2);
        }
        return name.ends_with(rest);
    }
    if let Some(rest) = pattern.strip_suffix('*') {
        return name.starts_with(rest);
    }
    false
}

fn summarize(
    path: &Path,
    starred: &std::collections::HashSet<PathBuf>,
) -> AppResult<ProjectSummary> {
    let name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("(unknown)")
        .to_string();

    let scan = scan_all(path);
    let git_sum = git::summary(path).ok().flatten();
    let last_activity = compute_last_activity(path, git_sum.as_ref());

    Ok(ProjectSummary {
        name,
        path: path.to_path_buf(),
        last_activity,
        languages: scan.languages,
        manifests: scan.manifests,
        git: git_sum,
        starred: starred.contains(path),
    })
}

fn compute_last_activity(path: &Path, git: Option<&crate::types::GitSummary>) -> DateTime<Utc> {
    let dir_mtime = std::fs::metadata(path)
        .and_then(|m| m.modified())
        .ok()
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .and_then(|d| Utc.timestamp_opt(d.as_secs() as i64, 0).single())
        .unwrap_or_else(Utc::now);

    let git_time = git
        .and_then(|g| g.last_commit.as_ref())
        .map(|c| c.time);

    match git_time {
        Some(t) if t > dir_mtime => t,
        _ => dir_mtime,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn glob_match_basics() {
        assert!(glob_match("node_modules", "node_modules"));
        assert!(glob_match("*.bak", "foo.bak"));
        assert!(glob_match("*-archived", "old-archived"));
        assert!(glob_match("tmp*", "tmp123"));
        assert!(!glob_match("node_modules", "node_modules2"));
    }

    #[test]
    fn discover_finds_marker_files() {
        let dir = tempfile::tempdir().unwrap();
        let r = dir.path();
        std::fs::create_dir(r.join("a")).unwrap();
        std::fs::write(r.join("a/pyproject.toml"), "").unwrap();
        std::fs::create_dir(r.join("b")).unwrap();
        std::fs::create_dir(r.join("b/nested")).unwrap();
        std::fs::write(r.join("b/nested/Cargo.toml"), "").unwrap();
        std::fs::create_dir(r.join("Music")).unwrap();
        std::fs::write(r.join("Music/song.mp3"), "").unwrap();

        let mut out = Vec::new();
        discover_projects(r, 4, &[], &mut out);
        let names: Vec<String> = out.iter().map(|p| p.file_name().unwrap().to_string_lossy().into()).collect();
        assert!(names.contains(&"a".to_string()), "found pyproject project");
        assert!(names.contains(&"nested".to_string()), "found nested Cargo project");
        assert!(!names.iter().any(|n| n == "Music"), "Music should be skipped");
        assert!(!names.iter().any(|n| n == "b"), "b is not itself a project");
    }

    #[test]
    fn root_itself_can_be_a_project() {
        let dir = tempfile::tempdir().unwrap();
        let r = dir.path();
        std::fs::write(r.join("Cargo.toml"), "").unwrap();
        let mut out = Vec::new();
        discover_projects(r, 4, &[], &mut out);
        assert_eq!(out.len(), 1);
        assert_eq!(out[0], r);
    }
}
