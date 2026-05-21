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
| `getProjectDetail(path)` | `get_project_detail` | `ProjectDetail` | `ScreenProject` on mount → commits + dirty files |
| `getFileDiff(path, file)` | `get_file_diff` | `DiffLine[]` | `GitTab` when active file changes |
| `listAgentSessions(path)` | `list_agent_sessions` | `AgentSession[]` | `AgentsTab` — reads `~/.claude/projects/<encoded>/*.jsonl` |
| `getInstalledPackages(path)` | `get_installed_packages` | `PackagesReport` | `PackagesTab` — walks `.venv` / `Cargo.lock` / `node_modules` |
| `getRedundancyReport()` | `get_redundancy_report` | `RedundancyReport` | `ScreenRedundancy` — cross-project package join |
| `getConfig()` / `setConfig(cfg)` | `get_config` / `set_config` | `Config` / `IndexSnapshot` | `SettingsRoots`, `SettingsEditors` — add/remove roots+patterns triggers re-scan |
| `getState()` / `setState(st)` | `get_state` / `set_state` | `UserState` / `void` | `App.tsx` — toggleStar persists with 300ms debounce |
| `detectEditors()` | `detect_editors` | `string[]` | `SettingsEditors` — shows which editors are on PATH |
| `openInEditor(editor, path)` | `open_in_editor` | `void` | Project card "Open" split button |
| `openTerminalWithClaude(path)` | `open_terminal_with_claude` | `void` | "Open" split button (claude --continue), Agents tab |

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

## Remaining TODOs

Everything else from the original wiring doc is now live (see the table above).
What's still mock or stubbed:

### Diff: per-file +/- counts (cosmetic)

- The "Changed files" list shows `+0 -0` for every row. The actual diff body
  is now real (from `getFileDiff`), but the summary counts in the file tree
  aren't computed.
- **Action:** extend `git::dirty_files` to also return adds/dels per file
  (via libgit2 `Diff::stats_per_file`), surface in `DirtyFile`, and use
  in `STATUS_TO_STAT` mapping.

### Tree-sitter inverted index for Rust + Node (Phase 4 upgrade)

- Python inverted index is real (regex over `.py` files), but Rust and Node
  packages report `uses = 0` and no zombies.
- **Action:** add tree-sitter-rust and tree-sitter-typescript grammars,
  parse `use crate::…` and `import X from 'foo'` and union into the same
  `PackageRef[]` shape as Python.
- **Files:** new `src-tauri/src/imports/` module.

### Real per-wheel disk sizes

- `redundancy::report` estimates disk at 20MB per wheel — wildly inaccurate
  for torch (~2GB) and noise for tiny libs.
- **Action:** for Python, sum `du -s` of the `<dist-info>/` directory plus the
  installed top-level packages (parsed from `RECORD`). For Rust/Node, use the
  on-disk size of the registry/node_modules subtree.

### Claude session resume by id

- Today "resume session" runs `claude --continue` which picks the most recent
  session in cwd. Useful but coarse.
- **Action:** add a `open_terminal_with_claude_session(path, session_id)` command
  that runs `claude --resume <session_id>`.

### Custom labels + per-project notes persistence

- `ProjectSettingsTab` lets the user type a label and notes, but neither
  persists yet.
- **Action:** wire to `ipc.setState({ ...userState, labels: {...} })`.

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
