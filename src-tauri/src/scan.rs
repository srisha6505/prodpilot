use crate::ecosystem::scan_all;
use crate::error::AppResult;
use crate::git;
use crate::state::load as load_state;
use crate::types::{Config, ProjectSummary};
use chrono::{DateTime, TimeZone, Utc};
use std::path::{Path, PathBuf};

pub fn scan_all_roots(cfg: &Config) -> AppResult<Vec<ProjectSummary>> {
    let user_state = load_state().unwrap_or_default();
    let starred: std::collections::HashSet<PathBuf> =
        user_state.starred.into_iter().collect();

    let mut paths: Vec<PathBuf> = Vec::new();
    for root in &cfg.roots {
        if !root.is_dir() {
            continue;
        }
        for entry in std::fs::read_dir(root)? {
            let entry = match entry {
                Ok(e) => e,
                Err(_) => continue,
            };
            let path = entry.path();
            if !path.is_dir() {
                continue;
            }
            if is_ignored(&path, &cfg.ignore) {
                continue;
            }
            // Skip hidden dirs like .git, .cache.
            if let Some(name) = path.file_name().and_then(|n| n.to_str()) {
                if name.starts_with('.') {
                    continue;
                }
            }
            paths.push(path);
        }
    }
    for extra in &cfg.extra_projects {
        if extra.is_dir() {
            paths.push(extra.clone());
        }
    }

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

fn is_ignored(path: &Path, patterns: &[String]) -> bool {
    let name = match path.file_name().and_then(|n| n.to_str()) {
        Some(n) => n,
        None => return false,
    };
    patterns.iter().any(|p| glob_match(p, name))
}

/// Tiny glob matcher: supports leading/trailing `*` and exact match.
/// Enough for "node_modules", "*-archived", "*.bak".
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
