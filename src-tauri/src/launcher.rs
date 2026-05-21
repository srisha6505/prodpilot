use crate::error::{AppError, AppResult};
use std::path::Path;
use std::process::Command;

/// Editor identifiers we know how to detect on PATH.
const KNOWN_EDITORS: &[&str] = &["zed", "code", "helix", "hx", "nvim", "vim"];

pub fn detect_editors() -> Vec<String> {
    KNOWN_EDITORS
        .iter()
        .filter(|name| which(name).is_some())
        .map(|s| s.to_string())
        .collect()
}

pub fn open_in_editor(editor: &str, project_path: &Path) -> AppResult<()> {
    if !KNOWN_EDITORS.contains(&editor) {
        return Err(AppError::Other(format!("unknown editor: {editor}")));
    }
    if which(editor).is_none() {
        return Err(AppError::Other(format!("editor not on PATH: {editor}")));
    }
    Command::new(editor)
        .arg(project_path)
        .spawn()
        .map_err(AppError::from)?;
    Ok(())
}

/// Best-effort terminal spawn that runs `claude --continue` in the project dir.
/// Probes common terminals; first hit wins.
pub fn open_terminal_with_claude(project_path: &Path) -> AppResult<()> {
    let path_str = project_path
        .to_str()
        .ok_or_else(|| AppError::InvalidPath(format!("{:?}", project_path)))?;

    let candidates: &[(&str, &[&str])] = &[
        ("gnome-terminal", &["--working-directory", path_str, "--", "claude", "--continue"]),
        ("kgx", &["--working-directory", path_str, "--", "claude", "--continue"]),
        ("alacritty", &["--working-directory", path_str, "-e", "claude", "--continue"]),
        ("kitty", &["--directory", path_str, "claude", "--continue"]),
        ("wezterm", &["start", "--cwd", path_str, "--", "claude", "--continue"]),
        ("xterm", &["-e", "bash", "-lc", "cd \"$1\" && claude --continue"]),
    ];

    for (term, args) in candidates {
        if which(term).is_some() {
            Command::new(term).args(*args).spawn()?;
            return Ok(());
        }
    }
    Err(AppError::Other(
        "no known terminal emulator found on PATH".into(),
    ))
}

fn which(bin: &str) -> Option<std::path::PathBuf> {
    let path = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&path) {
        let candidate = dir.join(bin);
        if candidate.is_file() {
            return Some(candidate);
        }
    }
    None
}
