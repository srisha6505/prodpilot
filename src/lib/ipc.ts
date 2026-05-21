/**
 * Typed wrappers around `invoke()` for every Tauri command in
 * src-tauri/src/commands.rs. Keep one wrapper per backend command.
 */
import { invoke } from '@tauri-apps/api/core';
import type {
  AgentSession,
  Config,
  DiffLine,
  IndexSnapshot,
  PackagesReport,
  ProjectDetail,
  ProjectSummary,
  RedundancyReport,
  UserState,
} from './types';

export const ipc = {
  listProjects: () => invoke<ProjectSummary[]>('list_projects'),
  refreshAll:   () => invoke<IndexSnapshot>('refresh_all'),

  getProjectDetail: (path: string) =>
    invoke<ProjectDetail>('get_project_detail', { path }),

  getFileDiff: (path: string, file: string) =>
    invoke<DiffLine[]>('get_file_diff', { path, file }),

  listAgentSessions: (path: string) =>
    invoke<AgentSession[]>('list_agent_sessions', { path }),

  getInstalledPackages: (path: string) =>
    invoke<PackagesReport>('get_installed_packages', { path }),

  getRedundancyReport: () =>
    invoke<RedundancyReport>('get_redundancy_report'),

  getConfig: () => invoke<Config>('get_config'),
  setConfig: (cfg: Config) => invoke<IndexSnapshot>('set_config', { cfg }),

  getState: () => invoke<UserState>('get_state'),
  setState: (st: UserState) => invoke<void>('set_state', { st }),

  detectEditors: () => invoke<string[]>('detect_editors'),
  openInEditor: (editor: string, path: string) =>
    invoke<void>('open_in_editor', { editor, path }),
  openTerminalWithClaude: (path: string) =>
    invoke<void>('open_terminal_with_claude', { path }),
};
