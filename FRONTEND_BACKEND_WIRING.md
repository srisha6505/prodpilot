# Frontend ↔ Backend wiring

How the React frontend talks to the Rust/Tauri backend, what's already real
data, and what still uses mocks (with the exact `TODO[backend]` markers that
gate each switchover).

## Quick map

```
┌─────────────────────────────┐         ┌──────────────────────────────┐
│  React frontend             │ invoke()│  Tauri / Rust backend        │
│  src/                       │ ──────▶ │  src-tauri/src/              │
│                             │         │                              │
│  lib/ipc.ts ── typed thin   │         │  commands.rs ── #[tauri::    │
│    wrappers around invoke() │         │    command] handlers         │
│                             │         │                              │
│  lib/types.ts ── mirrors    │ ◀────── │  types.rs ── serde models    │
│    of Rust serde models     │  result │                              │
│                             │         │                              │
│  lib/adapt.ts ── shapes     │         │  index.rs ── in-memory cache │
│    ProjectSummary into UI   │         │  scan.rs   ── walks roots    │
│  lib/mock.ts ── fields the  │         │  git.rs    ── git2 wrappers  │
│    backend doesn't ship yet │         │  ecosystem ── lang detectors │
└─────────────────────────────┘         └──────────────────────────────┘
```

## Wired commands (live now)

Every wrapper lives in `src/lib/ipc.ts`. Backend handler in
`src-tauri/src/commands.rs`. Wire-format types in
`src/lib/types.ts` (frontend) and `src-tauri/src/types.rs` (backend) —
they must stay in sync.

| `ipc.*` wrapper | Backend command | Returns | Used by |
|---|---|---|---|
| `listProjects()` | `list_projects` | `ProjectSummary[]` | `App.tsx` initial load |
| `refreshAll()` | `refresh_all` | `IndexSnapshot` | Sidebar footer, top-bar refresh, `⌘R`, palette |
| `getProjectDetail(path)` | `get_project_detail` | `ProjectDetail` | (Not yet called — see TODOs) |
| `getConfig()` / `setConfig(cfg)` | `get_config` / `set_config` | `Config` | (Not yet called) |
| `getState()` / `setState(st)` | `get_state` / `set_state` | `UserState` | (Not yet called) |
| `detectEditors()` | `detect_editors` | `string[]` | (Not yet called) |
| `openInEditor(editor, path)` | `open_in_editor` | `void` | Project card "Open" split button |
| `openTerminalWithClaude(path)` | `open_terminal_with_claude` | `void` | "Open" split button (claude --continue) |

### Adaptation pipeline (live)

```
list_projects() : ProjectSummary[]
    │
    ▼  adaptProjects()        (src/lib/adapt.ts)
UIProject[]   ─── consumed by every screen
```

`adaptProjects` derives:
- `langs` chips from `languages` + `manifests`
- `edited` from `last_activity` (relative-time string)
- `status` (ok/warn/err/muted) from `git.dirty_count/untracked/staged`
- `counts.modified/untracked/staged` from `git`
- `branch`, `ahead`, `behind` from `git`

Anything not derivable from `ProjectSummary` is left empty (empty-state UI
will show), unless `adaptProject(p, { withMocks: true })` is passed — that
flag is **only used for demos**, never in shipping App.tsx.

## TODOs (still mocked — gated on backend work)

Each item below has a corresponding `TODO[backend]` comment in the code.
Grep for them once the matching command lands and switch over.

### Project detail (Phase 2 partial)

- `ProjectDetail.recent_commits` and `dirty_files` **are already returned by**
  `get_project_detail`, but **the frontend doesn't fetch detail yet** —
  `ScreenProject` reads from the cached `ProjectSummary` only.
  - **Action:** in `ScreenProject`, on mount call `ipc.getProjectDetail(project.path)`
    and merge `recent_commits` / `dirty_files` into the local UIProject.
  - **Files:** `src/screens/ScreenProject.tsx`, `src/lib/adapt.ts`

### Diff content (Phase 2.5)

- The Git tab diff body is hard-coded to `MOCK_DIFF_ASR`.
  - **Action:** add a `get_file_diff(path, file)` Tauri command that returns
    diff hunks (`Vec<DiffHunk>`); replace `MOCK_DIFF_ASR` usage.
  - **Files:** add `src-tauri/src/git.rs::file_diff()` + new command, then
    fetch from `ScreenProject.GitTab` when `activeFile` changes.

### Packages panel (Phase 3 + 4)

- `UIProject.packages` and `pkgStats` are empty in real data; the Packages
  tab will show "No packages indexed".
  - **Action (Phase 3 — installed list only):** new Tauri command
    `get_installed_packages(path)` that reads `<.venv>/lib/python*/site-packages/*.dist-info/METADATA`,
    `Cargo.lock`, `node_modules/*/package.json`, etc.
  - **Action (Phase 4 — inverted index + zombies):** new command
    `get_inverted_index(path)` driven by tree-sitter (see task #5).
  - **Files:** new `src-tauri/src/imports/`, `src-tauri/src/packages.rs`; then
    `src/screens/ScreenProject.tsx::PackagesTab` switches off mock.

### Agents panel (Phase 5)

- `UIProject.sessions` is empty in real data.
  - **Action:** new Tauri command `list_agent_sessions(path)` that walks
    `~/.claude/projects/<encoded-path>/*.jsonl` and reads first/last message
    timestamps + first user msg as title.
  - **Files:** `src-tauri/src/agents.rs::claude::list_sessions()`, expose via
    `commands.rs`, then `ScreenProject.AgentsTab` reads it.
- "Resume session" should call something like `open_terminal_with_claude_session(path, session_id)`
  instead of the unparameterized `--continue` we have today.

### Redundancy view (Phase 7)

- `ScreenRedundancy` reads `MOCK_REDUNDANCY` entirely.
  - **Action:** new Tauri command `get_redundancy_report()` that joins the
    installed-package facts (Phase 3) across all indexed projects, computes
    version skew, disk usage, and dedup savings.
  - **Files:** new `src-tauri/src/redundancy.rs`, then
    `src/screens/ScreenRedundancy.tsx` switches off mock.

### User state (stars, labels, last-opened)

- `toggleStar` in `App.tsx` updates local state only — does **not** persist.
  - **Action:** debounce + call `ipc.setState({ ...userState, starred: [...] })`.
  - Also seed `App.tsx` initial mount with `ipc.getState()` so stars survive
    restart; `scan.rs` already plumbs `UserState.starred` into ProjectSummary.
  - **Files:** `src/App.tsx` (toggleStar), state mgmt around it.

### Editor detection in Settings (cosmetic now)

- `SettingsEditors` shows hardcoded paths and availability.
  - **Action:** on mount, call `ipc.detectEditors()` and reconcile with the
    known list (`zed`, `code`, `helix`/`hx`, `nvim`).
  - **Files:** `src/screens/ScreenSettings.tsx::SettingsEditors`.

### Roots and ignore patterns in Settings

- `SettingsRoots` uses local React state, not the backend config.
  - **Action:** on mount, `ipc.getConfig()`; on add/remove,
    `ipc.setConfig({ ...cfg, roots: [...] })`. Then `ipc.refreshAll()` to
    re-scan with the new roots.
  - **Files:** `src/screens/ScreenSettings.tsx::SettingsRoots`.

## Conventions

- **Never call `invoke()` directly from a component.** Always go through
  `src/lib/ipc.ts`. That file is the audit point — if a wrapper isn't there,
  the backend command hasn't been agreed yet.
- **Don't import from `lib/mock.ts` outside of `ScreenRedundancy`,
  `ScreenProject` (diff body), or test/demo paths.** Mock data is allowlisted
  per file — see grep for `MOCK_` references.
- **Type changes go in lockstep.** When you change a serde struct in Rust,
  update `src/lib/types.ts` in the same commit and run `tsc` to catch fallout.
- **Tauri serializes enums in `snake_case`** because Rust uses
  `#[serde(rename_all = "snake_case")]`. The TS enum string literals in
  `src/lib/types.ts` must match.
- **Errors round-trip as strings.** `AppError` in Rust derives `Serialize`
  manually to emit `to_string()`. Catch and pass to `pushToast({ kind: 'err', text: String(e) })`.

## Smoke-test checklist (manual)

After any backend-IPC change:

1. `cd src-tauri && cargo check` — backend compiles
2. `cd .. && npm run build` — frontend types pass
3. `npm run tauri dev` — app launches, projects list appears
4. Click a project card → ScreenProject opens (currently mock-empty panels)
5. Click sidebar refresh → toast "Indexed N projects"
6. `⌘K` → palette opens with project list
7. Theme picker → switch to "Slate Dark", reload → theme persists

## Out-of-scope reminders

- **Don't install VS Code** as part of any setup script. Detection only; the
  UI still lists VS Code as an option because the design includes it, but
  availability is determined at runtime by `detect_editors()`.
- **Linux first.** macOS best-effort. Windows builds are deliberately broken
  (terminal-spawn list in `launcher.rs` only knows Linux emulators).
