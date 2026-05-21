use crate::error::AppResult;
use crate::types::AgentSession;
use std::path::Path;

pub mod claude;

/// List all agent sessions discoverable for the given project root.
/// Today: Claude only. Add Codex/Aider behind feature flags as backends ship.
pub fn list_sessions(project_path: &Path) -> AppResult<Vec<AgentSession>> {
    let mut out = claude::list_sessions(project_path)?;
    out.sort_by(|a, b| b.last_activity_at.cmp(&a.last_activity_at));
    Ok(out)
}
