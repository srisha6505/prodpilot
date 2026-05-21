/**
 * Type mirrors for src-tauri/src/types.rs.
 * Keep in sync when backend types change.
 */

export type Language = 'python' | 'rust' | 'node' | 'go' | 'docker' | 'other';

export type ManifestKind =
  | 'pyproject'
  | 'requirements_txt'
  | 'conda_env'
  | 'cargo_toml'
  | 'package_json'
  | 'pnpm_lock'
  | 'yarn_lock'
  | 'go_mod'
  | 'dockerfile'
  | 'docker_compose'
  | 'github_workflow';

export type FileStatus =
  | 'modified'
  | 'added'
  | 'deleted'
  | 'renamed'
  | 'untracked'
  | 'conflicted'
  | 'staged';

export interface ManifestRef {
  kind: ManifestKind;
  path: string;
}

export interface CommitRef {
  hash: string;
  short_hash: string;
  subject: string;
  author: string;
  time: string; // ISO-8601
}

export interface GitSummary {
  branch: string | null;
  last_commit: CommitRef | null;
  dirty_count: number;
  untracked_count: number;
  staged_count: number;
  ahead: number;
  behind: number;
}

export interface ProjectSummary {
  name: string;
  path: string;
  last_activity: string; // ISO-8601
  languages: Language[];
  manifests: ManifestRef[];
  git: GitSummary | null;
  starred: boolean;
}

export interface DirtyFile {
  path: string;
  status: FileStatus;
}

export interface ProjectDetail {
  summary: ProjectSummary;
  recent_commits: CommitRef[];
  dirty_files: DirtyFile[];
}

export interface IndexSnapshot {
  projects: ProjectSummary[];
  indexed_at: string;
}

export interface Config {
  roots: string[];
  ignore: string[];
  extra_projects: string[];
  editor_preference: string[];
}

export interface UserState {
  starred: string[];
  labels: Record<string, string>;
  last_opened: string[];
}

/* ──────────── UI-side shapes (post-adaptation) ──────────── */

export type StatusKind = 'ok' | 'warn' | 'err' | 'muted';

export interface UILang {
  icon: string;
  text: string;
}

export interface UIStatus {
  kind: StatusKind;
  label: string;
  dirty?: number;
}

export interface UIFile {
  path: string;
  stat: 'M' | 'A' | 'D' | '?' | 'U';
  adds: number;
  dels: number;
}

export interface UICommit {
  hash: string;
  subject: string;
  author: string;
  when: string;
}

export interface UIPackage {
  name: string;
  ver: string;
  kind: 'direct' | 'transitive';
  uses: number;
  status: 'used' | 'unused-tx' | 'zombie';
}

export interface UISession {
  agent: 'Claude' | 'Codex' | 'Aider';
  title: string;
  when: string;
}

export interface UIProject {
  /** Stable key — uses backend `path` when available, otherwise `name`. */
  key: string;
  name: string;
  path: string;
  starred: boolean;
  primary: 'hexagon';
  langs: UILang[];
  edited: string;
  status: UIStatus;
  branch: string;
  ahead: number;
  behind: number;
  counts: { modified: number; untracked: number; staged: number };
  files: UIFile[];
  commits: UICommit[];
  packages: UIPackage[];
  sessions: UISession[];
  pkgStats: { total: number; direct: number; transitive: number; zombie: number };
  notes: string;
}

export type Route =
  | { name: 'projects' }
  | { name: 'project'; params: { name: string } }
  | { name: 'redundancy' }
  | { name: 'settings' };

export interface Toast {
  id: string;
  kind: 'info' | 'success' | 'warn' | 'err';
  text: string;
}
