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
    pub fn default_for_user() -> Self {
        Self {
            roots: vec![PathBuf::from("/home/code/Production")],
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
