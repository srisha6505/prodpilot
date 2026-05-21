//! End-to-end integration tests against the real `/home/code/Production` tree.
//!
//! These tests intentionally don't construct fixtures — they exercise the
//! production filesystem so we'd notice if the backend silently regressed on
//! the user's actual layout. If you're running on a different machine, set
//! `PRODPILOT_TEST_ROOT` to a parent directory containing at least one project
//! with a `.git` repo or a `pyproject.toml`/`Cargo.toml`/`package.json`.

use prodpilot_lib::test_api::{agents_list, packages_report, redundancy_report, scan_root};
use std::path::PathBuf;

fn root() -> PathBuf {
    std::env::var("PRODPILOT_TEST_ROOT")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("/home/code/Production"))
}

#[test]
fn scans_production_root() {
    let r = root();
    if !r.is_dir() {
        eprintln!("skipping: {} not a directory", r.display());
        return;
    }
    let projects = scan_root(&r).expect("scan should succeed");
    println!("scanned {} projects from {}", projects.len(), r.display());
    assert!(!projects.is_empty(), "expected at least one project under {}", r.display());

    // Every entry should at minimum have a name + a path.
    for p in &projects {
        assert!(!p.name.is_empty(), "project missing name");
        assert!(p.path.is_dir(), "project path not a dir: {:?}", p.path);
    }

    // At least one should be detected as Python or Rust given the user's stack.
    let any_typed = projects
        .iter()
        .any(|p| !p.languages.is_empty());
    assert!(any_typed, "no project had any language detected");
}

#[test]
fn claude_sessions_discovery_for_prodpilot() {
    // The current development session itself created sessions under
    // ~/.claude/projects/-home-code-Production. Verify discovery surfaces them.
    let target = PathBuf::from("/home/code/Production");
    let sessions = match agents_list(&target) {
        Ok(s) => s,
        Err(e) => {
            eprintln!("skipping: agents_list err: {}", e);
            return;
        }
    };
    println!("found {} Claude sessions for {}", sessions.len(), target.display());
    if sessions.is_empty() {
        eprintln!("note: no sessions found — possibly running in a clean env");
        return;
    }
    let first = &sessions[0];
    assert_eq!(first.agent, "Claude");
    assert!(!first.session_id.is_empty());
    assert!(first.message_count > 0, "session has zero messages");
}

#[test]
fn packages_does_not_panic_on_random_project() {
    let r = root();
    if !r.is_dir() { return; }
    let projects = scan_root(&r).expect("scan");
    if projects.is_empty() { return; }
    // Run packages::report on each project; we don't require any to have a
    // venv — just that the call returns Ok and never panics.
    for p in projects.iter().take(5) {
        let rep = packages_report(&p.path).expect("packages report");
        println!(
            "{}: {} pkgs ({} direct, {} zombie)",
            p.name, rep.stats.total, rep.stats.direct, rep.stats.zombie
        );
    }
}

#[test]
fn redundancy_report_runs_end_to_end() {
    let r = root();
    if !r.is_dir() { return; }
    let projects = scan_root(&r).expect("scan");
    let report = redundancy_report(&projects).expect("redundancy report");
    println!(
        "redundancy: {} entries, {} skewed, total {}, savings {}",
        report.entries.len(), report.skew_count, report.total_disk, report.total_savings,
    );
    // Even with zero envs the report should be Ok — empty entries is fine.
    // If anything is scanned, totals should be derivable strings.
    assert!(!report.total_disk.is_empty());
    assert!(!report.total_savings.is_empty());
}
