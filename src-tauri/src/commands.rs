use crate::agents;
use crate::config;
use crate::error::{AppError, AppResult};
use crate::git;
use crate::index::{Index, IndexSnapshot};
use crate::launcher;
use crate::packages;
use crate::redundancy;
use crate::state;
use crate::types::{
    AgentSession, Config, DiffLine, PackagesReport, ProjectDetail, ProjectSummary,
    RedundancyReport, UserState,
};
use std::path::PathBuf;
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub fn list_projects(index: State<Arc<Index>>) -> AppResult<Vec<ProjectSummary>> {
    if let Some(snap) = index.snapshot() {
        return Ok(snap.projects);
    }
    let snap = index.refresh()?;
    Ok(snap.projects)
}

#[tauri::command]
pub fn refresh_all(index: State<Arc<Index>>) -> AppResult<IndexSnapshot> {
    index.refresh()
}

#[tauri::command]
pub fn get_project_detail(
    path: String,
    index: State<Arc<Index>>,
) -> AppResult<ProjectDetail> {
    let path = PathBuf::from(&path);
    let summary = {
        let snap = index
            .snapshot()
            .ok_or_else(|| AppError::Other("index not ready".into()))?;
        snap.projects
            .into_iter()
            .find(|p| p.path == path)
            .ok_or_else(|| AppError::NotFound(path.display().to_string()))?
    };
    let recent_commits = git::recent_commits(&path, 10).unwrap_or_default();
    let dirty_files = git::dirty_files(&path).unwrap_or_default();
    Ok(ProjectDetail {
        summary,
        recent_commits,
        dirty_files,
    })
}

#[tauri::command]
pub fn get_file_diff(path: String, file: String) -> AppResult<Vec<DiffLine>> {
    git::file_diff(&PathBuf::from(path), &file)
}

#[tauri::command]
pub fn list_agent_sessions(path: String) -> AppResult<Vec<AgentSession>> {
    agents::list_sessions(&PathBuf::from(path))
}

#[tauri::command]
pub fn get_installed_packages(path: String) -> AppResult<PackagesReport> {
    packages::report(&PathBuf::from(path))
}

#[tauri::command]
pub fn get_redundancy_report(index: State<Arc<Index>>) -> AppResult<RedundancyReport> {
    let snap = index
        .snapshot()
        .ok_or_else(|| AppError::Other("index not ready".into()))?;
    redundancy::report(&snap.projects)
}

#[tauri::command]
pub fn get_config() -> AppResult<Config> {
    config::load()
}

#[tauri::command]
pub fn set_config(cfg: Config, index: State<Arc<Index>>) -> AppResult<IndexSnapshot> {
    config::save(&cfg)?;
    // Roots/ignores changed → re-scan immediately so the UI sees the effect.
    index.refresh()
}

#[tauri::command]
pub fn get_state() -> AppResult<UserState> {
    state::load()
}

#[tauri::command]
pub fn set_state(st: UserState) -> AppResult<()> {
    state::save(&st)
}

#[tauri::command]
pub fn detect_editors() -> Vec<String> {
    launcher::detect_editors()
}

#[tauri::command]
pub fn open_in_editor(editor: String, path: String) -> AppResult<()> {
    launcher::open_in_editor(&editor, &PathBuf::from(path))
}

#[tauri::command]
pub fn open_terminal_with_claude(path: String) -> AppResult<()> {
    launcher::open_terminal_with_claude(&PathBuf::from(path))
}
