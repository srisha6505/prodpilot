use crate::error::{AppError, AppResult};
use crate::types::Config;
use std::path::PathBuf;

pub fn config_dir() -> AppResult<PathBuf> {
    let base = dirs::config_dir()
        .ok_or_else(|| AppError::Config("no XDG config dir".into()))?;
    Ok(base.join("prodpilot"))
}

pub fn config_path() -> AppResult<PathBuf> {
    Ok(config_dir()?.join("config.toml"))
}

pub fn load() -> AppResult<Config> {
    let path = config_path()?;
    if !path.exists() {
        let cfg = Config::default_for_user();
        save(&cfg)?;
        return Ok(cfg);
    }
    let raw = std::fs::read_to_string(&path)?;
    Ok(toml::from_str(&raw)?)
}

pub fn save(cfg: &Config) -> AppResult<()> {
    let dir = config_dir()?;
    std::fs::create_dir_all(&dir)?;
    let raw = toml::to_string_pretty(cfg)?;
    std::fs::write(config_path()?, raw)?;
    Ok(())
}
