//! Cross-project redundancy: walk every indexed project's installed packages,
//! group by name, surface version skew + dedup-loss potential.
//!
//! Disk and savings figures are estimates — we don't actually `du -s` each
//! wheel. Heuristic: each duplicate version costs ~20 MB on average; refine
//! with real sizes (read METADATA `Size:` or stat the dist-info dir) once it
//! matters.

use crate::error::AppResult;
use crate::packages;
use crate::types::{
    InstalledPackage, ProjectSummary, RedundancyEntry, RedundancyReport, RedundancySeverity,
    RedundancyVersionDetail,
};
use std::collections::BTreeMap;

const AVG_WHEEL_BYTES: u64 = 20 * 1024 * 1024; // 20 MB

pub fn report(projects: &[ProjectSummary]) -> AppResult<RedundancyReport> {
    // pkg_name -> version -> Vec<project_name>
    let mut map: BTreeMap<String, BTreeMap<String, Vec<String>>> = BTreeMap::new();

    for proj in projects {
        let packs = match packages::report(&proj.path) {
            Ok(r) => r.packages,
            Err(_) => continue,
        };
        for p in packs {
            map.entry(p.name.clone())
                .or_default()
                .entry(p.version.clone())
                .or_default()
                .push(proj.name.clone());
        }
    }

    let mut entries: Vec<RedundancyEntry> = Vec::new();
    let mut total_disk: u64 = 0;
    let mut total_savings: u64 = 0;
    let mut skew_count: u32 = 0;

    for (name, by_version) in map {
        // Aggregate distinct projects across versions.
        let mut all_projects: Vec<String> = Vec::new();
        for projects in by_version.values() {
            for p in projects {
                if !all_projects.contains(p) {
                    all_projects.push(p.clone());
                }
            }
        }
        all_projects.sort();
        let project_count = all_projects.len() as u32;
        let version_count = by_version.len() as u32;
        if project_count == 0 { continue; }

        // Cheap disk estimate: one copy per version, summed over installations.
        let total_installs: u32 =
            by_version.values().map(|v| v.len() as u32).sum();
        let disk_bytes = AVG_WHEEL_BYTES * total_installs as u64;
        total_disk += disk_bytes;

        let skew = version_count > 1;
        let mut detail: Vec<RedundancyVersionDetail> = by_version
            .into_iter()
            .map(|(v, projects)| RedundancyVersionDetail { v, projects })
            .collect();
        detail.sort_by(|a, b| b.projects.len().cmp(&a.projects.len()));

        let savings_bytes = if skew {
            // If we aligned to the most-common version, the projects on the
            // minority versions would now hardlink → reclaim their bytes.
            let majority = detail.first().map(|d| d.projects.len()).unwrap_or(0) as u64;
            let total = total_installs as u64;
            (total.saturating_sub(majority)) * AVG_WHEEL_BYTES
        } else { 0 };
        total_savings += savings_bytes;
        if skew { skew_count += 1; }

        let severity = if !skew {
            RedundancySeverity::Low
        } else if savings_bytes > 500 * 1024 * 1024 {
            RedundancySeverity::High
        } else if savings_bytes > 50 * 1024 * 1024 {
            RedundancySeverity::Med
        } else {
            RedundancySeverity::Low
        };

        let versions = if skew {
            format!("⚠ {} vers", version_count)
        } else {
            detail.first().map(|d| d.v.clone()).unwrap_or_default()
        };

        entries.push(RedundancyEntry {
            name,
            versions,
            version_count,
            projects: all_projects,
            project_count,
            disk: human_bytes(disk_bytes),
            savings: if savings_bytes == 0 { "—".into() } else { human_bytes(savings_bytes) },
            skew,
            severity,
            detail,
        });
    }

    // Sort by disk desc, skew first.
    entries.sort_by(|a, b| {
        b.skew.cmp(&a.skew).then_with(|| {
            parse_bytes(&b.disk).cmp(&parse_bytes(&a.disk))
        })
    });

    Ok(RedundancyReport {
        entries,
        total_disk: human_bytes(total_disk),
        total_savings: human_bytes(total_savings),
        skew_count,
    })
}

fn human_bytes(b: u64) -> String {
    const KB: u64 = 1024;
    const MB: u64 = 1024 * KB;
    const GB: u64 = 1024 * MB;
    if b >= GB { format!("{:.1} GB", b as f64 / GB as f64) }
    else if b >= MB { format!("{:.0} MB", b as f64 / MB as f64) }
    else if b >= KB { format!("{:.0} KB", b as f64 / KB as f64) }
    else { format!("{} B", b) }
}

fn parse_bytes(s: &str) -> u64 {
    let s = s.trim();
    let num: String = s.chars().take_while(|c| c.is_ascii_digit() || *c == '.').collect();
    let n = num.parse::<f64>().unwrap_or(0.0);
    if s.contains("GB") { (n * 1024.0 * 1024.0 * 1024.0) as u64 }
    else if s.contains("MB") { (n * 1024.0 * 1024.0) as u64 }
    else if s.contains("KB") { (n * 1024.0) as u64 }
    else { n as u64 }
}

#[allow(dead_code)]
pub fn report_from_packages(_: Vec<Vec<InstalledPackage>>) {
    // Reserved hook for caching path; currently report() walks live.
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn human_bytes_scales() {
        assert_eq!(human_bytes(500), "500 B");
        assert_eq!(human_bytes(2048), "2 KB");
        assert_eq!(human_bytes(5 * 1024 * 1024), "5 MB");
        assert_eq!(human_bytes(2 * 1024 * 1024 * 1024 + 500_000_000), "2.5 GB");
    }

    #[test]
    fn parse_bytes_roundtrip() {
        assert!(parse_bytes("1.5 GB") > parse_bytes("999 MB"));
        assert_eq!(parse_bytes("—"), 0);
    }
}
