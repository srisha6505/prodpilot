/**
 * Adapt backend `ProjectSummary` (live) → `UIProject` (what the screens expect).
 *
 * Where the backend already provides real data, we use it. Where it doesn't
 * yet (packages, sessions, full file diffs, pkgStats), we leave the field empty
 * so empty-state UI kicks in, OR optionally splice in mock data via the
 * `withMocks` flag for visual demo purposes.
 *
 * Every TODO marker here corresponds to a backend command that needs to be
 * built — see FRONTEND_BACKEND_WIRING.md for the full list.
 */

import {
  MOCK_COMMITS,
  MOCK_FILES,
  MOCK_PACKAGES,
  MOCK_SESSIONS,
} from './mock';
import type {
  Language,
  ManifestRef,
  ProjectSummary,
  StatusKind,
  UILang,
  UIProject,
  UIStatus,
} from './types';

const LANG_ICON: Record<Language, string> = {
  python: 'cpu',
  rust: 'cpu',
  node: 'cpu',
  go: 'cpu',
  docker: 'package',
  other: 'hash',
};

const LANG_LABEL: Record<Language, string> = {
  python: 'Py',
  rust: 'Rs',
  node: 'Node',
  go: 'Go',
  docker: 'Docker',
  other: '—',
};

function langsToChips(langs: Language[], manifests: ManifestRef[]): UILang[] {
  const out: UILang[] = [];
  for (const l of langs) {
    if (l === 'other') continue;
    out.push({ icon: LANG_ICON[l], text: LANG_LABEL[l] });
  }
  // Layer Docker on if we saw a Dockerfile but no docker-compose was the source signal.
  if (
    !out.some((c) => c.text === 'Docker') &&
    manifests.some((m) => m.kind === 'dockerfile' || m.kind === 'docker_compose')
  ) {
    out.push({ icon: 'package', text: 'Docker' });
  }
  return out;
}

function relativeTime(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '—';
  const diff = Date.now() - t;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 14) return `${day}d ago`;
  const wk = Math.floor(day / 7);
  if (wk < 8) return `${wk}w ago`;
  const mo = Math.floor(day / 30);
  if (mo < 12) return `${mo}mo ago`;
  const yr = Math.floor(day / 365);
  return `${yr}y ago`;
}

function deriveStatus(p: ProjectSummary): UIStatus {
  if (!p.git) return { kind: 'muted', label: 'no git' };
  const total = p.git.dirty_count + p.git.untracked_count + p.git.staged_count;
  if (total === 0) return { kind: 'ok', label: 'clean' };
  let kind: StatusKind = 'warn';
  if (total > 10) kind = 'err';
  return { kind, label: `${total} dirty`, dirty: total };
}

export function adaptProject(p: ProjectSummary, opts?: { withMocks?: boolean }): UIProject {
  const withMocks = opts?.withMocks ?? false;
  const counts = {
    modified: p.git?.dirty_count ?? 0,
    untracked: p.git?.untracked_count ?? 0,
    staged: p.git?.staged_count ?? 0,
  };
  return {
    key: p.path || p.name,
    name: p.name,
    path: p.path,
    starred: p.starred,
    primary: 'hexagon',
    langs: langsToChips(p.languages, p.manifests),
    edited: relativeTime(p.last_activity),
    status: deriveStatus(p),
    branch: p.git?.branch ?? '',
    ahead: p.git?.ahead ?? 0,
    behind: p.git?.behind ?? 0,
    counts,
    // TODO[backend]: replace MOCK_* with real data from get_project_detail()
    files: withMocks ? MOCK_FILES : [],
    commits: withMocks ? MOCK_COMMITS : [],
    packages: withMocks ? MOCK_PACKAGES : [],
    sessions: withMocks ? MOCK_SESSIONS : [],
    pkgStats: withMocks
      ? { total: 247, direct: 12, transitive: 235, zombie: 3 }
      : { total: 0, direct: 0, transitive: 0, zombie: 0 },
    notes: '',
  };
}

export function adaptProjects(list: ProjectSummary[], opts?: { withMocks?: boolean }): UIProject[] {
  return list.map((p) => adaptProject(p, opts));
}
