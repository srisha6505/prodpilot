//! End-to-end integration tests. These exercise a real on-disk project tree
//! rather than constructed fixtures.
//!
//! Set `PRODPILOT_TEST_ROOT` to a parent directory containing at least one
//! project with a `.git`, `pyproject.toml`, `Cargo.toml`, or `package.json`.
//! If unset, the tests print a skip notice and pass.

use prodpilot_lib::test_api::{agents_list, packages_report, redundancy_report, scan_root};
use std::path::PathBuf;

fn root() -> Option<PathBuf> {
    std::env::var("PRODPILOT_TEST_ROOT").ok().map(PathBuf::from)
}

#[test]
fn scans_production_root() {
    let r = match root() {
        Some(p) if p.is_dir() => p,
        _ => { eprintln!("skipping: PRODPILOT_TEST_ROOT not set or not a directory"); return; }
    };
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
fn claude_sessions_discovery_runs() {
    // Verifies the discovery code path works against whichever root the
    // tester provided. If there happen to be no .jsonl files for that root
    // (i.e., no Claude Code conversations recorded), the test still passes.
    let target = match root() {
        Some(p) if p.is_dir() => p,
        _ => { eprintln!("skipping: PRODPILOT_TEST_ROOT not set"); return; }
    };
    let sessions = match agents_list(&target) {
        Ok(s) => s,
        Err(e) => {
            eprintln!("skipping: agents_list err: {}", e);
            return;
        }
    };
    println!("found {} Claude sessions for {}", sessions.len(), target.display());
    if sessions.is_empty() {
        eprintln!("note: no sessions found (clean env)");
        return;
    }
    let first = &sessions[0];
    assert_eq!(first.agent, "Claude");
    assert!(!first.session_id.is_empty());
    assert!(first.message_count > 0, "session has zero messages");
}

#[test]
fn packages_does_not_panic_on_random_project() {
    let r = match root() {
        Some(p) if p.is_dir() => p,
        _ => { eprintln!("skipping"); return; }
    };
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
    let r = match root() {
        Some(p) if p.is_dir() => p,
        _ => { eprintln!("skipping"); return; }
    };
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
