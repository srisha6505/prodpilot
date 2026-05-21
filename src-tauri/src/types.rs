use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "lowercase")]
pub enum Language {
    Python,
    Rust,
    Node,
    Go,
    Docker,
    Other,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ManifestKind {
    Pyproject,
    RequirementsTxt,
    CondaEnv,
    CargoToml,
    PackageJson,
    PnpmLock,
    YarnLock,
    GoMod,
    Dockerfile,
    DockerCompose,
    GitHubWorkflow,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ManifestRef {
    pub kind: ManifestKind,
    pub path: PathBuf,
}

/// Cheap, list-view-friendly summary of a project.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectSummary {
    pub name: String,
    pub path: PathBuf,
    pub last_activity: DateTime<Utc>,
    pub languages: Vec<Language>,
    pub manifests: Vec<ManifestRef>,
    pub git: Option<GitSummary>,
    pub starred: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GitSummary {
    pub branch: Option<String>,
    pub last_commit: Option<CommitRef>,
    pub dirty_count: u32,
    pub untracked_count: u32,
    pub staged_count: u32,
    pub ahead: u32,
    pub behind: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommitRef {
    pub hash: String,
    pub short_hash: String,
    pub subject: String,
    pub author: String,
    pub time: DateTime<Utc>,
}

/// Full project detail — heavier; only fetched when user opens a project.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectDetail {
    pub summary: ProjectSummary,
    pub recent_commits: Vec<CommitRef>,
    pub dirty_files: Vec<DirtyFile>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DirtyFile {
    pub path: PathBuf,
    pub status: FileStatus,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum FileStatus {
    Modified,
    Added,
    Deleted,
    Renamed,
    Untracked,
    Conflicted,
    Staged,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct Config {
    /// Directories whose immediate children become projects.
    pub roots: Vec<PathBuf>,
    /// Path patterns to skip during scanning.
    pub ignore: Vec<String>,
    /// Extra individual project paths outside any root.
    pub extra_projects: Vec<PathBuf>,
    pub editor_preference: Vec<String>,
}

impl Config {
    /// Probe common project-directory locations under $HOME, falling back to
    /// $HOME itself if none exist. The recursive scan in `scan.rs` will then
    /// pick out actual projects by marker file.
    pub fn default_for_user() -> Self {
        let home = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
        let candidates = ["projects", "Projects", "code", "Code", "dev", "src", "workspace"];
        let mut roots: Vec<PathBuf> = candidates
            .iter()
            .map(|s| home.join(s))
            .filter(|p| p.is_dir())
            .collect();
        if roots.is_empty() {
            roots.push(home);
        }
        Self {
            roots,
            ignore: vec![
                "*.bak".into(),
                "*-archived".into(),
                "node_modules".into(),
                "target".into(),
                ".venv".into(),
            ],
            extra_projects: vec![],
            editor_preference: vec!["zed".into(), "code".into(), "helix".into(), "nvim".into()],
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct UserState {
    pub starred: Vec<PathBuf>,
    pub labels: std::collections::HashMap<PathBuf, String>,
    pub last_opened: Vec<PathBuf>,
}

/* ──────────── Agents ──────────── */

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgentSession {
    pub agent: String, // "Claude" for now
    pub session_id: String,
    pub title: String,
    pub started_at: Option<DateTime<Utc>>,
    pub last_activity_at: Option<DateTime<Utc>>,
    pub message_count: u32,
}

/* ──────────── Packages ──────────── */

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum DepKind {
    Direct,
    Transitive,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum DepStatus {
    /// Imported anywhere in source.
    Used,
    /// Transitive and not imported.
    UnusedTx,
    /// Direct dep that's never imported.
    Zombie,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PackageRef {
    pub file: PathBuf,
    pub line: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstalledPackage {
    pub name: String,
    pub version: String,
    pub kind: DepKind,
    pub status: DepStatus,
    pub uses: u32,
    pub refs: Vec<PackageRef>,
    pub ecosystem: Language,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct PackageStats {
    pub total: u32,
    pub direct: u32,
    pub transitive: u32,
    pub zombie: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PackagesReport {
    pub packages: Vec<InstalledPackage>,
    pub stats: PackageStats,
}

/* ──────────── Diff ──────────── */

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum DiffLineKind {
    Add,
    Del,
    Ctx,
    Hunk,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiffLine {
    pub kind: DiffLineKind,
    pub n: Option<u32>,
    pub sign: String,
    pub text: String,
}

/* ──────────── Redundancy ──────────── */

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RedundancyVersionDetail {
    pub v: String,
    pub projects: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum RedundancySeverity {
    Low,
    Med,
    High,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RedundancyEntry {
    pub name: String,
    /// Display string: single version like "2.5.1" or "⚠ N vers" if skew.
    pub versions: String,
    pub version_count: u32,
    pub projects: Vec<String>,
    pub project_count: u32,
    /// Human-readable disk usage like "1.2 GB", or "—" if unknown.
    pub disk: String,
    /// Human-readable savings like "140 MB", or "—" if none.
    pub savings: String,
    pub skew: bool,
    pub severity: RedundancySeverity,
    pub detail: Vec<RedundancyVersionDetail>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct RedundancyReport {
    pub entries: Vec<RedundancyEntry>,
    pub total_disk: String,
    pub total_savings: String,
    pub skew_count: u32,
}
