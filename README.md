# prodpilot

A Linux-first desktop dashboard for the directory of projects you keep on your
machine. It indexes every project under one or more configured roots and shows
git status, installed packages with usage analysis, agent session history, and
a cross-project redundancy view in one place.

Built with Tauri 2, React, TypeScript, and Rust. Ships as a single 5.8 MB
.deb on Linux.

## What it does

* **Project discovery.** Walks each configured root recursively up to four
  levels deep and treats a directory as a project when it contains any of
  `.git`, `pyproject.toml`, `Cargo.toml`, `package.json`, `go.mod`, `Gemfile`,
  `Dockerfile`, `pom.xml`, `build.gradle`, and similar markers. Common build
  and cache directories (`node_modules`, `target`, `.venv`, etc.) and standard
  XDG user folders are skipped automatically.

* **Git panel.** Per project: branch, ahead/behind, dirty/untracked/staged
  counts, recent commits, and a per-file working-tree diff rendered with
  light syntax highlighting.

* **Packages panel.** Reads installed packages directly from the filesystem.
  For Python, parses `*.dist-info/METADATA` under the project's `.venv` and
  builds a regex-based inverted index over `.py` files: every package gets a
  list of `file:line` references and direct deps with zero references are
  flagged as zombies. Rust reads `Cargo.lock`; Node reads `node_modules`
  package manifests.

* **Agents panel.** Discovers Claude Code conversations stored under
  `~/.claude/projects/<encoded-path>/*.jsonl`. Each row shows the conversation
  title, message count, and last activity. A `New session` button spawns a
  terminal with `claude --continue` in the project directory.

* **Redundancy view.** Joins installed packages across all indexed projects,
  surfaces version skew between projects (e.g. the same library pinned to
  three different versions), and estimates the disk savings of unifying.

* **One-click open.** Spawns the user's preferred editor (Zed, VS Code, Helix,
  or nvim, in that order if present on PATH) and a terminal running
  `claude --continue`, in the project directory.

* **Theming.** Six built-in themes (Foundry Dark and Light, Slate Dark,
  Forest Dark, Carbon Dark, Vellum Light). All use IBM Plex Sans + Mono.
  Theme choice persists.

* **Resizable panels.** Every sidebar and splitter can be dragged: the main
  sidebar (180 to 480 px), the project-view tabs strip, the settings tabs
  strip, and the Git tab's changed-files / diff split. Double-click to reset.

* **Chrome-style zoom.** `Ctrl +`, `Ctrl -`, `Ctrl 0` to zoom the whole app
  in and out, plus `Ctrl + scroll wheel`. Clamped to 50 to 200 percent.
  Persisted.

* **Command palette.** `Ctrl + K` opens a fuzzy command palette for jumping
  to projects and running actions.

## Install

### From a prebuilt .deb (recommended on Debian or Ubuntu)

Download `prodpilot_0.1.0_amd64.deb` from the Releases page, then:

```
sudo dpkg -i prodpilot_0.1.0_amd64.deb
```

The binary lands at `/usr/bin/prodpilot` with a `.desktop` entry under
`/usr/share/applications/prodpilot.desktop` and icons in
`/usr/share/icons/hicolor/`. Launch from your app launcher or run
`prodpilot` in a terminal. Uninstall with `sudo dpkg -r prodpilot`.

### From source

Prerequisites:

* Rust (stable) via rustup
* Node.js 20 and npm
* Tauri 2 system dependencies (Ubuntu or Debian):
  ```
  sudo apt install libwebkit2gtk-4.1-dev libgtk-3-dev \
                   libayatana-appindicator3-dev libsoup-3.0-dev librsvg2-dev
  ```

Build and run in dev mode:

```
git clone https://github.com/srisha6505/prodpilot.git
cd prodpilot
npm install
npm run tauri dev
```

Build a release `.deb`:

```
npm run tauri build -- --bundles deb
# Output: src-tauri/target/release/bundle/deb/prodpilot_0.1.0_amd64.deb
```

## Configuration

On first launch, prodpilot looks for `~/projects`, `~/code`, `~/dev`, and a
few other common locations under `$HOME` and uses any that exist as the
default indexed root. Otherwise it falls back to `$HOME` itself; the
recursive discovery will skip standard XDG dirs like `Music` and `Downloads`.

Config lives at `~/.config/prodpilot/config.toml`:

```toml
roots = ["/home/you/projects", "/home/you/code"]
ignore = ["*.bak", "*-archived", "node_modules", "target", ".venv"]
extra_projects = []
editor_preference = ["zed", "code", "helix", "nvim"]
```

State (starred projects, custom labels) lives at
`~/.local/share/prodpilot/state.json`.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Ctrl + K` | Command palette |
| `Ctrl + B` | Toggle sidebar (session only) |
| `Ctrl + ,` | Open Settings |
| `Ctrl + R` | Refresh current project index |
| `Ctrl + Shift + R` | Re-scan all roots |
| `Ctrl + 1` to `Ctrl + 9` | Open recent project N |
| `Ctrl + =` or `Ctrl + -` or `Ctrl + 0` | Zoom in, out, reset |
| `Ctrl + scroll` | Zoom |
| `Esc` | Close modal or palette |
| `?` | Show shortcuts toast |

## Architecture

```
src-tauri/                         Rust backend, single binary
  src/
    commands.rs                    Tauri command surface
    scan.rs                        Recursive project discovery
    git.rs                         libgit2 wrappers
    ecosystem/                     Language detectors (Python, Rust, Node, Docker)
    agents/claude.rs               Claude Code session reader
    packages.rs                    Installed package introspection + inverted index
    redundancy.rs                  Cross-project version skew + dedup estimate
    launcher.rs                    Editor and terminal spawning
    index.rs                       In-memory scan cache
    config.rs / state.rs           XDG-aware persistence
  tests/integration.rs             End-to-end tests against a real project tree

src/                               React + TypeScript frontend
  lib/                             Typed IPC wrappers, types, project adapter
  components/                      Icon + UI primitives (Button, Badge, etc.)
  shell/                           Sidebar and top bar
  screens/                         Projects, Project, Redundancy, Settings
  CommandPalette.tsx               Ctrl+K palette
  styles.css                       Foundry themes + layout
```

The Rust side exposes 14 commands (in `commands.rs`), all wrapped in a typed
`ipc` object on the TypeScript side (in `src/lib/ipc.ts`). Wire-format types
in `src/lib/types.ts` mirror the serde models in `src-tauri/src/types.rs` and
must be kept in sync.

See `DESIGN.md` for the UI design contract (colors, typography, component
specs, screens) and `FRONTEND_BACKEND_WIRING.md` for the per-panel data flow.

## Tests

```
cd src-tauri
cargo test --lib                                    # unit tests
PRODPILOT_TEST_ROOT=/path/to/projects cargo test --test integration
cd ..
npx tsc --noEmit                                    # frontend type check
```

The integration suite is parameterised by `PRODPILOT_TEST_ROOT`; if unset,
those tests print a skip notice and pass.

## Platform support

| Platform | Status |
| --- | --- |
| Linux (Ubuntu, Debian, derivatives) | Primary target |
| macOS | Best effort, untested on every release |
| Windows | Not supported; terminal-spawning logic is Linux only |

## License

MIT. See `LICENSE`.
