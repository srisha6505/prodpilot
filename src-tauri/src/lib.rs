mod commands;
mod config;
mod ecosystem;
mod error;
mod git;
mod index;
mod launcher;
mod scan;
mod state;
mod types;

use index::Index;
use std::sync::Arc;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| tracing_subscriber::EnvFilter::new("info")),
        )
        .init();

    let index: Arc<Index> = Index::new();

    // Warm the index in the background so the first list_projects call is fast.
    {
        let idx = index.clone();
        std::thread::spawn(move || {
            if let Err(e) = idx.refresh() {
                tracing::warn!(error = %e, "initial index refresh failed");
            } else {
                tracing::info!("initial index ready");
            }
        });
    }

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(index)
        .invoke_handler(tauri::generate_handler![
            commands::list_projects,
            commands::refresh_all,
            commands::get_project_detail,
            commands::get_config,
            commands::set_config,
            commands::get_state,
            commands::set_state,
            commands::detect_editors,
            commands::open_in_editor,
            commands::open_terminal_with_claude,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
