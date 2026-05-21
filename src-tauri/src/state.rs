use crate::error::{AppError, AppResult};
use crate::types::UserState;
use std::path::PathBuf;

pub fn state_dir() -> AppResult<PathBuf> {
    let base = dirs::data_local_dir()
        .ok_or_else(|| AppError::Config("no XDG data dir".into()))?;
    Ok(base.join("prodpilot"))
}

pub fn state_path() -> AppResult<PathBuf> {
    Ok(state_dir()?.join("state.json"))
}

pub fn load() -> AppResult<UserState> {
    let path = state_path()?;
    if !path.exists() {
        let st = UserState::default();
        save(&st)?;
        return Ok(st);
    }
    let raw = std::fs::read_to_string(&path)?;
    Ok(serde_json::from_str(&raw)?)
}

pub fn save(st: &UserState) -> AppResult<()> {
    let dir = state_dir()?;
    std::fs::create_dir_all(&dir)?;
    let raw = serde_json::to_string_pretty(st)?;
    std::fs::write(state_path()?, raw)?;
    Ok(())
}
