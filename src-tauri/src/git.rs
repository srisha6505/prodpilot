use crate::error::AppResult;
use crate::types::{CommitRef, DirtyFile, FileStatus, GitSummary};
use chrono::{DateTime, TimeZone, Utc};
use git2::{Repository, Status, StatusOptions};
use std::path::Path;

pub fn summary(repo_path: &Path) -> AppResult<Option<GitSummary>> {
    let repo = match Repository::open(repo_path) {
        Ok(r) => r,
        Err(_) => return Ok(None),
    };

    let branch = repo
        .head()
        .ok()
        .and_then(|h| h.shorthand().map(|s| s.to_string()));

    let last_commit = repo
        .head()
        .ok()
        .and_then(|h| h.peel_to_commit().ok())
        .map(commit_to_ref);

    let mut opts = StatusOptions::new();
    opts.include_untracked(true)
        .recurse_untracked_dirs(false)
        .renames_head_to_index(true);

    let mut dirty_count = 0u32;
    let mut untracked_count = 0u32;
    let mut staged_count = 0u32;

    if let Ok(statuses) = repo.statuses(Some(&mut opts)) {
        for entry in statuses.iter() {
            let s = entry.status();
            if s.contains(Status::WT_NEW) {
                untracked_count += 1;
            } else if s.intersects(Status::WT_MODIFIED | Status::WT_DELETED | Status::WT_RENAMED) {
                dirty_count += 1;
            }
            if s.intersects(
                Status::INDEX_NEW
                    | Status::INDEX_MODIFIED
                    | Status::INDEX_DELETED
                    | Status::INDEX_RENAMED,
            ) {
                staged_count += 1;
            }
        }
    }

    let (ahead, behind) = ahead_behind(&repo).unwrap_or((0, 0));

    Ok(Some(GitSummary {
        branch,
        last_commit,
        dirty_count,
        untracked_count,
        staged_count,
        ahead,
        behind,
    }))
}

fn ahead_behind(repo: &Repository) -> AppResult<(u32, u32)> {
    let head = repo.head()?.peel_to_commit()?;
    let head_oid = head.id();
    let branch_name = repo
        .head()?
        .shorthand()
        .map(|s| s.to_string())
        .unwrap_or_default();

    let upstream_ref = format!("refs/remotes/origin/{}", branch_name);
    let upstream = match repo.find_reference(&upstream_ref) {
        Ok(r) => r.peel_to_commit()?,
        Err(_) => return Ok((0, 0)),
    };

    let (ahead, behind) = repo.graph_ahead_behind(head_oid, upstream.id())?;
    Ok((ahead as u32, behind as u32))
}

pub fn recent_commits(repo_path: &Path, limit: usize) -> AppResult<Vec<CommitRef>> {
    let repo = Repository::open(repo_path)?;
    let mut walk = repo.revwalk()?;
    walk.push_head()?;
    walk.set_sorting(git2::Sort::TIME)?;

    let mut out = Vec::with_capacity(limit);
    for oid in walk.take(limit) {
        let oid = oid?;
        let commit = repo.find_commit(oid)?;
        out.push(commit_to_ref(commit));
    }
    Ok(out)
}

pub fn dirty_files(repo_path: &Path) -> AppResult<Vec<DirtyFile>> {
    let repo = Repository::open(repo_path)?;
    let mut opts = StatusOptions::new();
    opts.include_untracked(true)
        .recurse_untracked_dirs(false)
        .renames_head_to_index(true);

    let statuses = repo.statuses(Some(&mut opts))?;
    let mut out = Vec::new();
    for entry in statuses.iter() {
        let s = entry.status();
        let path = match entry.path() {
            Some(p) => repo_path.join(p),
            None => continue,
        };
        let status = if s.contains(Status::CONFLICTED) {
            FileStatus::Conflicted
        } else if s.intersects(
            Status::INDEX_NEW
                | Status::INDEX_MODIFIED
                | Status::INDEX_DELETED
                | Status::INDEX_RENAMED,
        ) {
            FileStatus::Staged
        } else if s.contains(Status::WT_NEW) {
            FileStatus::Untracked
        } else if s.contains(Status::WT_MODIFIED) {
            FileStatus::Modified
        } else if s.contains(Status::WT_DELETED) {
            FileStatus::Deleted
        } else if s.contains(Status::WT_RENAMED) {
            FileStatus::Renamed
        } else {
            continue;
        };
        out.push(DirtyFile { path, status });
    }
    Ok(out)
}

fn commit_to_ref(commit: git2::Commit) -> CommitRef {
    let hash = commit.id().to_string();
    let short_hash: String = hash.chars().take(7).collect();
    let subject = commit
        .summary()
        .unwrap_or("(no subject)")
        .to_string();
    let author = commit
        .author()
        .name()
        .unwrap_or("(unknown)")
        .to_string();
    let time = Utc
        .timestamp_opt(commit.time().seconds(), 0)
        .single()
        .unwrap_or_else(Utc::now);
    CommitRef {
        hash,
        short_hash,
        subject,
        author,
        time,
    }
}

pub fn last_commit_time(repo_path: &Path) -> Option<DateTime<Utc>> {
    let repo = Repository::open(repo_path).ok()?;
    let commit = repo.head().ok()?.peel_to_commit().ok()?;
    Utc.timestamp_opt(commit.time().seconds(), 0).single()
}
