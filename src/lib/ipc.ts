/**
 * Typed wrappers around `invoke()` for every Tauri command in
 * src-tauri/src/commands.rs. Keep one wrapper per backend command.
 *
 * When running outside Tauri (rare — e.g. raw `vite` dev), `invoke` returns
 * a rejected promise; callers should handle and fall back gracefully.
 */

import { invoke } from '@tauri-apps/api/core';
import type {
  Config,
  IndexSnapshot,
  ProjectDetail,
  ProjectSummary,
  UserState,
} from './types';

export const ipc = {
  listProjects: () => invoke<ProjectSummary[]>('list_projects'),
  refreshAll:   () => invoke<IndexSnapshot>('refresh_all'),
  getProjectDetail: (path: string) =>
    invoke<ProjectDetail>('get_project_detail', { path }),

  getConfig: () => invoke<Config>('get_config'),
  setConfig: (cfg: Config) => invoke<void>('set_config', { cfg }),

  getState: () => invoke<UserState>('get_state'),
  setState: (st: UserState) => invoke<void>('set_state', { st }),

  detectEditors: () => invoke<string[]>('detect_editors'),
  openInEditor: (editor: string, path: string) =>
    invoke<void>('open_in_editor', { editor, path }),
  openTerminalWithClaude: (path: string) =>
    invoke<void>('open_terminal_with_claude', { path }),
};
