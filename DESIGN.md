# ProdPilot — UI Design Contract

**Status:** Source of truth. All UI work must match this file verbatim. If a screen is added or a component diverges, update this file first.

**Theme name:** Foundry (warm, low-saturation, engineering-document aesthetic — like reading a NASA blueprint by a desk lamp, dark mode default)

**Density:** Desktop-app dense (base font 14px, compact row heights). Not web-comfortable.

---

## 1. Design principles

1. **Information over chrome.** Borders and color do the work, not shadows or gradients. Almost no shadows except for floating surfaces (modals).
2. **Warm, never neon.** Saturation capped low; all accents are earth/brass/sage/rust. No pure blues, no cyans, no electric magenta.
3. **Monospace where data lives.** UI prose in sans; package versions, paths, code, hashes, timestamps in mono.
4. **Predictable spacing.** Every gap, padding, margin uses the 4px scale. No magic numbers.
5. **Two clicks max** to any indexed information. Nothing important hides behind hover-only reveals.

---

## 2. Color tokens (Foundry Dark — default theme)

All colors as CSS variables; the implementer wires them once and uses semantic names everywhere. Never hard-code hex outside this file.

### Surfaces
| Token | Hex | Use |
|---|---|---|
| `--bg-base` | `#1A1612` | App body background |
| `--bg-surface` | `#211C16` | Cards, panels, sidebar |
| `--bg-elevated` | `#2A241D` | Hovered surfaces, dropdowns, modals |
| `--bg-overlay` | `#1A1612E6` | Modal scrim (90% alpha) |
| `--bg-code` | `#14110D` | Code blocks, diff backgrounds |

### Borders
| Token | Hex | Use |
|---|---|---|
| `--border-subtle` | `#2F2823` | Hairline separators inside surfaces |
| `--border-default` | `#44392F` | Standard component borders |
| `--border-strong` | `#5C4F42` | Hover/focus borders |

### Text
| Token | Hex | Use |
|---|---|---|
| `--text-primary` | `#E8DDC8` | Headings, body, primary labels |
| `--text-secondary` | `#B5A48B` | Secondary labels, metadata |
| `--text-muted` | `#847459` | Captions, placeholders, section headers |
| `--text-inverse` | `#1A1612` | On light/accent backgrounds |

### Accents (the only color you should ever see "pop")
| Token | Hex | Use |
|---|---|---|
| `--accent` | `#C8924A` | Primary actions (brass amber) |
| `--accent-hover` | `#D9A35B` | Primary action hover |
| `--accent-press` | `#B68139` | Primary action active |
| `--accent-soft` | `#C8924A1F` | Active row tint (12% alpha) |
| `--accent-ring` | `#C8924A66` | Focus ring (40% alpha) |

### Semantic states
| Token | Hex | Use |
|---|---|---|
| `--ok` | `#8FA56A` | Success (sage olive) |
| `--warn` | `#D9B05E` | Warning (honey) |
| `--err` | `#C26B4A` | Danger/error (rust) |
| `--info` | `#94A398` | Info (sage mist) |

### Syntax highlighting (code blocks, diffs)
| Token | Hex | Use |
|---|---|---|
| `--code-string` | `#B5A48B` | String literals |
| `--code-keyword` | `#C8924A` | Keywords, imports |
| `--code-comment` | `#5C4F42` | Comments |
| `--code-number` | `#D9B05E` | Numerics |
| `--code-fn` | `#8FA56A` | Function names |
| `--diff-add-bg` | `#8FA56A1F` | Added lines |
| `--diff-add-text` | `#A8BC85` | Added line text |
| `--diff-del-bg` | `#C26B4A1F` | Removed lines |
| `--diff-del-text` | `#D9876A` | Removed line text |

---

## 3. Typography

### Font families
```css
--font-sans: 'IBM Plex Sans', system-ui, -apple-system, sans-serif;
--font-mono: 'IBM Plex Mono', 'JetBrains Mono', ui-monospace, monospace;
```

Load IBM Plex Sans (weights 400/500/600/700) and IBM Plex Mono (weights 400/500/600) **locally bundled** with the app (don't fetch from Google Fonts at runtime — offline-first).

### Size scale (root = 16px)
| Token | Value | Use |
|---|---|---|
| `text-2xs` | 10px / 0.625rem | Tag superscript, microscopic labels |
| `text-xs` | 11px / 0.6875rem | Badge text, sidebar section headers (UPPERCASE) |
| `text-sm` | 12px / 0.75rem | Captions, secondary meta |
| `text-base` | 13px / 0.8125rem | **Buttons, inputs, table cells** |
| `text-body` | 14px / 0.875rem | **Default body and UI text** |
| `text-md` | 16px / 1rem | Card titles, panel headings |
| `text-lg` | 18px / 1.125rem | Section headings (H3) |
| `text-xl` | 22px / 1.375rem | Page subheadings (H2) |
| `text-2xl` | 28px / 1.75rem | Page titles (H1) |
| `text-3xl` | 36px / 2.25rem | Hero / empty-state titles |

### Weights
- Regular `400` — body
- Medium `500` — UI labels, button text, table headers
- Semibold `600` — section headings, emphasis
- Bold `700` — H1, H2 only

### Line heights
- `tight` 1.2 — headings
- `normal` 1.4 — UI text (default)
- `relaxed` 1.6 — prose paragraphs (rare in this app)

### Letter spacing
- `tight` -0.01em — H1, H2
- `normal` 0 — default
- `wide` 0.06em — ALL-CAPS section headers, badges

### Roles (where each is used)
| Role | Family | Size | Weight | LH | LS |
|---|---|---|---|---|---|
| Page title (H1) | Sans | text-2xl | 700 | tight | tight |
| Subheading (H2) | Sans | text-xl | 600 | tight | tight |
| Section heading (H3) | Sans | text-lg | 600 | tight | normal |
| Body | Sans | text-body | 400 | normal | normal |
| UI label | Sans | text-base | 500 | normal | normal |
| Caption / meta | Sans | text-sm | 400 | normal | normal |
| Section header (sidebar) | Sans | text-xs | 600 UPPERCASE | normal | wide |
| Badge | Sans | text-xs | 500 UPPERCASE | normal | wide |
| Code, version, path, hash | Mono | text-base | 400 | normal | normal |
| Code (small inline) | Mono | text-sm | 400 | normal | normal |

---

## 4. Spacing scale (4px base)

Use semantic token names; never hard-code px in components.

| Token | Value |
|---|---|
| `space-0` | 0px |
| `space-1` | 4px |
| `space-2` | 8px |
| `space-3` | 12px |
| `space-4` | 16px |
| `space-5` | 20px |
| `space-6` | 24px |
| `space-8` | 32px |
| `space-10` | 40px |
| `space-12` | 48px |
| `space-16` | 64px |
| `space-20` | 80px |

---

## 5. Border radius

| Token | Value | Use |
|---|---|---|
| `radius-sm` | 4px | Chips, inline pills |
| `radius-md` | 6px | **Buttons, inputs, dropdowns** |
| `radius-lg` | 8px | Cards, panels |
| `radius-xl` | 12px | Modals, primary surfaces |
| `radius-full` | 9999px | Avatars, dot indicators |

---

## 6. Elevation

Dark theme uses borders + bg shifts, not shadows, for depth — except floating surfaces.

| Token | Effect | Use |
|---|---|---|
| `e0` | none | Body backgrounds |
| `e1` | `1px solid var(--border-subtle)` | Cards at rest |
| `e2` | `1px solid var(--border-default)` | Hovered cards |
| `e3` | `0 1px 2px rgba(0,0,0,0.5)` | Dropdowns, popovers |
| `e4` | `0 12px 32px rgba(0,0,0,0.55)` | Modals, command palette |

---

## 7. Iconography

**Library:** `lucide-react` (only). Stroke width `1.5` (slightly thinner than default 2 = techy).

Sizes:
- `icon-xs` 12px — inline within badges
- `icon-sm` 14px — within chips, inline text
- `icon-md` 16px — **default in buttons, table cells**
- `icon-lg` 18px — sidebar nav, secondary buttons
- `icon-xl` 20px — top bar, hero contexts
- `icon-2xl` 24px — empty states, large prominent

Color: inherit current text color. Never set icon color directly — use the parent's `--text-*` token.

---

## 8. Layout — App shell

```
┌──────────────┬──────────────────────────────────────────────────────┐
│  SIDEBAR     │  TOP BAR (height 48px)                               │
│  240px wide  ├──────────────────────────────────────────────────────┤
│  (or 56px    │                                                      │
│   collapsed) │  CONTENT (padding 24px)                              │
│              │                                                      │
│              │                                                      │
│              │                                                      │
│              │                                                      │
└──────────────┴──────────────────────────────────────────────────────┘
                Min app window: 1024 x 640
                Recommended:    1440 x 900
```

- **Sidebar:** fixed left, 240px expanded / 56px collapsed (icons only). Toggle via `CMD+B`.
- **Top bar:** sticky, 48px height, full width minus sidebar.
- **Content:** scrolls independently of sidebar. Padding 24px on all sides.
- **Resizable split panels** (Git diff view, etc.) use a 4px-wide drag handle in `--border-default`, hover `--border-strong`.

---

## 9. Sidebar — full spec

### Layout
```
┌─────────────────────────────┐
│  ◆  prodpilot            ⇤  │  ← 64px header
├─────────────────────────────┤
│                             │
│  NAV                        │  ← 11px UPPERCASE label
│  ▾ ⊞  All Projects     23  │  ← 36px row
│  ▾ ⧉  Redundancy            │
│  ▾ ⚙  Settings              │
│                             │
│  RECENT                     │
│  ▾ ⬢  echonote              │
│  ▾ ⬡  vbot                  │
│  ▾ ⬣  forge                 │
│                             │
│  STARRED                    │
│  ▾ ★  vbot                  │
│                             │
│  (scrolls if list grows)    │
│                             │
├─────────────────────────────┤
│  ●  indexed 2m ago          │  ← 32px footer, click → refresh
└─────────────────────────────┘
```

### Header (64px)
- Logo mark 24x24 (custom mark: stylized `P` in a brass diamond)
- App name `prodpilot` in Sans Medium, text-md, `--text-primary`
- Collapse toggle icon (`PanelLeftClose` / `PanelLeftOpen`) at right, visible on hover, 16px icon, ghost button

### Section heading
- Padding `12px 16px 6px`
- Text: UPPERCASE, text-xs, 600 weight, letter-spacing wide
- Color: `--text-muted`

### Nav item
- Height 36px
- Padding `0 16px`
- Left: icon 18px (`--text-secondary`), gap 12px
- Center: label text-base, 500 weight, `--text-primary`
- Right: optional count badge (neutral variant)
- States:
  - **Rest:** transparent bg
  - **Hover:** bg `--bg-elevated`, text `--text-primary`
  - **Active (current route):** bg `--accent-soft`, left border 2px `--accent`, text `--text-primary`
- Active visual is mandatory — never use only color to indicate current page.

### Recent / Starred items
- Same row layout, but icon is the project's primary language icon (or fallback `Folder`)
- Project name in text-base, no badge
- Right edge: small dot indicator if project is dirty (warn-honey 6px)

### Footer
- Height 32px, border-top `--border-subtle`
- Left: 8px dot (`--ok` if idle, `--warn` if indexing, animated pulse)
- Text: "indexed Xm ago" in text-sm, `--text-muted`
- Click area = full footer row, hover bg-elevated, action = `refresh_all()`

### Collapsed state (56px wide)
- Only icons visible
- Section headings hidden
- Hover any icon shows tooltip with label (Tooltip component, e3)

---

## 10. Top bar — full spec

```
┌──────────────────────────────────────────────────────────────────────┐
│  ⌂ Projects › echonote        [ ⌘K Find anything... ]        ⟳  ⚙   │
└──────────────────────────────────────────────────────────────────────┘
```

- Height 48px
- Border-bottom `--border-subtle`
- Padding `0 16px`

### Left: Breadcrumb
- Sans 500, text-base, `--text-primary`
- Separator: `›` in `--text-muted`, padding 8px each side
- Each segment clickable; current segment not clickable
- Truncate with ellipsis if narrow

### Center: Command palette trigger
- Width 320px, height 32px
- Bg `--bg-surface`, border 1px `--border-default`, radius-md
- Padding `0 12px`
- Icon `Search` 14px `--text-muted`, gap 8px
- Placeholder: `Find anything…` in text-sm, `--text-muted`
- Right edge: `⌘K` keycap (text-xs, mono, `--text-muted`, in a 4px-rounded box of `--border-subtle`)
- Click → opens command palette modal

### Right: actions
- Indexing spinner (16px Loader2, animate-spin) — visible only when scanning, else hidden
- Settings icon button (ghost, 32x32)

---

## 11. Components — deterministic specs

### 11.1 Button

**Variants:** `primary` | `secondary` | `ghost` | `danger`
**Sizes:** `xs` (24px) | `sm` (28px) | `md` (32px, **default**) | `lg` (40px)

| Variant | Bg | Text | Border |
|---|---|---|---|
| primary | `--accent` | `--text-inverse` | none |
| primary:hover | `--accent-hover` | `--text-inverse` | none |
| primary:active | `--accent-press` | `--text-inverse` | none |
| secondary | transparent | `--text-primary` | 1px `--border-default` |
| secondary:hover | `--bg-elevated` | `--text-primary` | 1px `--border-strong` |
| secondary:active | `--bg-surface` | `--text-primary` | 1px `--border-strong` |
| ghost | transparent | `--text-primary` | none |
| ghost:hover | `--bg-elevated` | `--text-primary` | none |
| ghost:active | `--bg-surface` | `--text-primary` | none |
| danger | `--err` | `#FFF8EE` | none |
| danger:hover | (lighten 6%) | `#FFF8EE` | none |
| danger:active | (darken 6%) | `#FFF8EE` | none |

**All buttons:**
- Font Sans 500, text-base
- Radius-md
- Padding: `xs`/`sm` = `0 10px`, `md` = `0 14px`, `lg` = `0 18px`
- Icon (optional, left): icon-md, gap `space-2`
- Disabled: 0.5 opacity, `cursor: not-allowed`, no hover state
- Focus-visible: 2px ring `--accent-ring`, offset 2px

### 11.2 IconButton

Square ghost button.
- Sizes: `sm` 28x28, `md` 32x32 (default), `lg` 40x40
- Icon: icon-md (md size) or icon-lg (lg size)
- Same hover/active as ghost button
- Always provides `aria-label`

### 11.3 Badge

Inline pill for status/count.

- Height 22px, padding `2px 8px`, radius-full
- Font Sans 500, text-xs, UPPERCASE, letter-spacing wide
- Icon (optional, left): icon-xs

**Variants:**
| Name | Bg | Text |
|---|---|---|
| `neutral` | `--bg-elevated` | `--text-secondary` |
| `accent` | `--accent-soft` | `--accent` |
| `success` | `#8FA56A1F` | `--ok` |
| `warning` | `#D9B05E1F` | `--warn` |
| `danger` | `#C26B4A1F` | `--err` |
| `info` | `#94A3981F` | `--info` |

Count badges use `neutral` by default. Status badges (Dirty, Stale, Zombie) use `warning`/`danger`.

### 11.4 Chip (language)

Slightly different shape than Badge — used only for language/framework markers.

- Height 22px, padding `2px 8px`, radius-sm (4px — not full)
- Font Mono 500, text-xs, mixed case
- Icon (optional, left): icon-xs, 4px gap
- Bg `--bg-elevated`, text `--text-secondary`, border 1px `--border-subtle`

Examples: `Py 3.11` | `Rs` | `Node 20` | `Docker` | `CUDA 12.4`

### 11.5 Card

- Bg `--bg-surface`
- Border 1px `--border-subtle` (e1)
- Radius-lg
- Padding `space-4` (16px)
- Hover (if interactive): border `--border-default` (e2), bg unchanged
- Active/selected: border 1px `--accent`, bg unchanged
- No shadow at rest. No transform on hover.

### 11.6 Input

- Height: `sm` 28 / `md` 32 (**default**) / `lg` 40
- Bg `--bg-surface`
- Border 1px `--border-default`
- Radius-md
- Padding `0 12px` (md)
- Font Sans 400, text-base, `--text-primary`
- Placeholder `--text-muted`
- Focus: border `--accent`, ring 2px `--accent-ring`
- Disabled: bg `--bg-base`, text `--text-muted`, cursor not-allowed
- Error: border `--err`, helper text below in `--err`, text-sm

Variant for paths/code/versions: same as above but Font Mono.

### 11.7 Select / Dropdown

Trigger looks like Input + `ChevronDown` 14px on right.
Popover:
- Bg `--bg-elevated`
- Border 1px `--border-default`
- Radius-lg, elevation e3
- Padding `space-1` outer, items `0 12px` height 32px
- Item hover: bg `--bg-surface`
- Item selected: `--accent-soft` bg + `Check` icon-sm on right in `--accent`

### 11.8 Tabs

- Underline style only
- Row height 40px, gap `space-6` (24px) between tabs
- Border-bottom 1px `--border-subtle` under entire tab strip
- Inactive tab: text `--text-secondary`, Sans 500, text-base
- Inactive hover: text `--text-primary`
- Active: text `--text-primary`, underline 2px `--accent` (replacing the strip border under that tab)
- Optional icon: icon-md, gap 8px

### 11.9 Tab vertical (used inside Project View sidebar)

When a screen has its own internal sidebar (Project View), use vertical tabs instead of horizontal:
- Width 200px
- Each row 36px, same look as main sidebar nav items
- Active = left border 2px `--accent` + `--accent-soft` bg

### 11.10 List item (sidebar, settings)

- Height 36px (compact) or 44px (comfortable, used in Settings rows)
- Padding `0 16px`
- Layout: leading icon (optional) → label → spacer → trailing (badge / meta / chevron)
- Hover bg `--bg-elevated`
- Selected (in nav): see Sidebar spec

### 11.11 Table

- Header row: bg `--bg-elevated`, height 36px, text `--text-muted`, Sans 500, text-xs, UPPERCASE, letter-spacing wide
- Body row: height 40px, border-bottom 1px `--border-subtle`
- Body row hover: bg `--bg-elevated`
- Cell padding: 16px first/last column, 12px middle columns
- Numeric / version cells: Font Mono, right-aligned
- Sort indicator on header: `ChevronUp`/`ChevronDown` icon-xs after label
- Empty state: full-bleed row, height 80px, centered text `--text-muted`, text-sm

### 11.12 Progress bar

- Height 4px (slim) or 8px (medium)
- Bg `--bg-elevated`, fill `--accent`
- Radius-full
- Indeterminate variant: shimmering 30% segment that slides left→right, 1.4s loop

### 11.13 Toast

- Position: bottom-right
- Max width 360px, padding `12px 16px`
- Bg `--bg-elevated`, border 1px `--border-default`, radius-lg, e3
- Layout: leading icon (success/warn/err/info) → message → close button
- Auto-dismiss 4s (5s for errors, no auto for danger destructive confirms)

### 11.14 Modal

- Backdrop: full screen, bg `--bg-overlay`
- Panel: max-width 600px, bg `--bg-elevated`, border 1px `--border-default`, radius-xl, padding `space-6` (24px), elevation e4
- Title row: text-lg, 600 weight, close icon button at right
- Body: text-body
- Footer: button row right-aligned, gap `space-3` (12px), primary on the right

### 11.15 ContextMenu / DropdownMenu

- Same surface as Select popover (`--bg-elevated`, e3, radius-lg)
- Item height 32px, padding `0 12px`
- Submenu indicator: `ChevronRight` icon-sm right
- Separator: 1px `--border-subtle`, 4px vertical margin
- Destructive item: text `--err`, hover bg `#C26B4A1F`

### 11.16 Diff line (Git panel)

- Mono, text-base, line-height 1.5
- 32px gutter column on left: line number, Sans 400 text-sm, `--text-muted`, right-aligned
- Added line: bg `--diff-add-bg`, prefix `+`, text `--diff-add-text`
- Removed line: bg `--diff-del-bg`, prefix `-`, text `--diff-del-text`
- Context line: bg transparent, prefix ` ` (space), text `--text-secondary`
- File header row: bg `--bg-elevated`, Mono, text-base, padding `8px 12px`, sticky

### 11.17 Command palette (CMD+K)

- Centered overlay, top-aligned (top: 15vh)
- Width 640px, max-height 500px
- Bg `--bg-elevated`, radius-xl, e4
- Input row: 48px height, large `Search` icon 18px, no border (full-width inset), Sans 400, text-md
- Results list below input, each item 40px, leading icon + label + (optional) trailing kbd
- Section headings between groups (sidebar-style)
- Keyboard nav: up/down arrows, Enter to execute, Esc to close, navigated row gets `--accent-soft` bg

---

## 12. Screens

### 12.1 Project List (route: `/`)

```
┌─────────────────────────────────────────────────────────────────────┐
│  Projects (23)                                        [↻ Refresh]   │  H1 + count + secondary btn
│                                                                     │
│  [ Search projects... ]   [ All langs ▾ ]  [ Sort: Activity ▾ ]    │  filter row
│                                                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                │  3-col grid
│  │ echonote  ★ │  │ vbot      ★ │  │ forge       │                │
│  │ Py 3.11 ⬢  │  │ Py 3.11 ⬢  │  │ Rs          │                │
│  │ 2d ago      │  │ 3h ago      │  │ 1w ago      │                │
│  │ ● 4 dirty   │  │ ● clean     │  │ ● 12 dirty  │                │
│  │             │  │             │  │             │                │
│  │ [Open ▾]    │  │ [Open ▾]    │  │ [Open ▾]    │                │
│  └─────────────┘  └─────────────┘  └─────────────┘                │
│                                                                     │
│  (more cards...)                                                    │
└─────────────────────────────────────────────────────────────────────┘
```

**Card details (240x180):**
- Header row: project name (Sans 600, text-md, `--text-primary`) + star toggle (right)
- Lang chips row: 1-3 chips, mono
- Meta row: relative-time ago in Sans 400, text-sm, `--text-secondary`
- Status row: colored dot + status text (Sans 500, text-sm)
  - `--ok` "clean", `--warn` "N dirty", `--err` "merge conflict", `--text-muted` "no git"
- Action row: `Open` split button — left part runs default action (zed + claude --continue), right chevron opens dropdown (open in code/helix/nvim/none, open terminal only, open editor only)
- Whole card is clickable (navigates to Project View `/p/:name`); Open button stops propagation

**Empty state:** centered illustration (custom SVG mark in `--text-muted`), heading "No projects indexed", body "Add a root directory in Settings to begin.", primary button "Open Settings"

### 12.2 Project View (route: `/p/:name`)

```
┌─────────────────────────────────────────────────────────────────────┐
│  ⌂ Projects › echonote                  [ ⌘K Find... ]     ⟳  ⚙   │  top bar
├──────────────┬──────────────────────────────────────────────────────┤
│              │  echonote                              [Open ▾]      │  hero header
│  ⬢ Git       │  Py 3.11  Docker  CUDA 12.4        edited 2d ago    │
│  ⊞ Packages  │ ────────────────────────────────────────────────────│
│  ◈ Agents    │                                                      │
│  ⚙ Project   │  (active tab content here)                          │
│              │                                                      │
└──────────────┴──────────────────────────────────────────────────────┘
        ↑ 200px vertical-tabs subsidebar
```

**Header zone (above content):**
- Project name in H1 (text-2xl, Sans 700, `--text-primary`)
- Lang chips row
- Edited metadata + right-aligned Open dropdown
- Border-bottom `--border-subtle`

#### Git tab (default)

```
Branch: main · ↑2 ↓0       [Pull] [Push]            ← stats row
Modified: 4  Untracked: 1  Staged: 0

┌──────────────────────┬───────────────────────────────┐
│ Changed files (5)    │ src/asr.py                    │ ← file selected
│  M src/asr.py        │ ────────────────────────────  │
│  M src/vad.py        │   1 │ import logging          │
│  A tests/test_x.py   │   2 │ from typing import …    │
│  D scripts/old.py    │ + 3 │ from voice_common…      │
│  ? notes.md          │ ─ 4 │ # old comment           │
│                      │   5 │ class ASR:              │
│                      │                                │
└──────────────────────┴───────────────────────────────┘
Recent commits ──────────────────────────────────────
  a3f4c5  feat: add diarization fallback     2h ago  …
  b2e8d1  fix: pyannote version pin          1d ago  …
```

- Left pane (320px, resizable): file tree of dirty/staged files. Each row 28px, icon-sm + path + status badge (M/A/D/?/U)
- Right pane (fills): diff view for selected file
- Bottom panel: collapsible recent commits list (10 most recent), each row 40px, hash (Mono, `--text-muted`) + subject + author + time

#### Packages tab

```
247 installed · 12 direct · 235 transitive · 3 zombie         [↻]

[ All | Direct | Transitive | Zombie | Used | Unused ]

┌────────────────────────────────────────────────────────────────┐
│  ⬢  torch              2.5.1   direct   used in 14 files  ▸  │
│  ⬢  torchaudio         2.5.1   direct   used in 3 files   ▸  │
│  ⬢  numpy              2.1.3   direct   used in 41 files  ▸  │
│  ⬢  pillow             10.4.0  transitive  used in 0      🟡  │
│  ⬢  requests           2.32.3  direct   UNUSED            🔴  │
│  ...                                                            │
└────────────────────────────────────────────────────────────────┘
```

- Top stats banner (Sans 500, text-body)
- Filter tab strip (tabs component)
- Rows 44px each (slightly taller for legibility)
- Row layout: lang icon | name (Mono, text-base) | version (Mono, text-sm, `--text-muted`) | direct/transitive badge | usage count or status | chevron
- Click row → expands inline, height grows to ~200px, shows inverted index: list of files importing it, each row "src/asr.py:14" (Mono, clickable, opens editor at line)
- Zombie deps (direct + 0 usages): danger badge `UNUSED`, danger dot icon

#### Agents tab

```
Sessions (4)                                        [+ New session]

┌────────────────────────────────────────────────────────────────┐
│  ◈ Claude · "Refactor ASR wrapper..."              3d ago   ▸  │
│  ◈ Claude · "Debug diarization output..."          5d ago   ▸  │
│  ◈ Claude · "Initial setup, install deps..."       1w ago   ▸  │
│  ◈ Codex  · "Generate tests for VAD..."           2w ago   ▸  │
└────────────────────────────────────────────────────────────────┘
```

- New session button (primary, top-right) → spawns terminal with `claude` (no resume)
- Each row 56px: agent icon (Claude/Codex) | session title (first user msg, truncated) | last activity ago | chevron
- Click row → spawns terminal with `claude --resume <session-id>` in project dir
- Empty state: "No agent sessions yet for this project" + "Start new session" button

#### Project (settings) tab

- Star/unstar this project
- Custom label (free-text rename, doesn't rename the dir, just for display)
- Exclude from indexing (toggle)
- Override default editor for this project
- Notes field (markdown, persisted to state.json)

### 12.3 Redundancy (route: `/redundancy`)

```
┌─────────────────────────────────────────────────────────────────────┐
│  Cross-project Redundancy                                           │  H1
│                                                                     │
│  ┌───────────────────────────────────────────────────────────────┐ │
│  │  Total deps on disk: 12.4 GB    Potential savings: 3.8 GB    │ │ ← banner card
│  └───────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  [ All langs ▾ ]  [ Severity: any ▾ ]  [Show skew only □]          │
│                                                                     │
│  ┌───────────────────────────────────────────────────────────────┐ │
│  │ PACKAGE       │ VERSIONS    │ PROJECTS    │ DISK     │ SAVES │ │
│  ├───────────────┼─────────────┼─────────────┼──────────┼───────┤ │
│  │ torch         │ 2.5.1 (3)   │ echonote, … │ 7.2 GB   │ —     │ │
│  │ faster-whisper│ ⚠ 2 vers    │ echonote,vb │ 280 MB   │ 140MB │ │ ← skew row, warn bg
│  │ numpy         │ 2.1.3 (5)   │ ...         │ 410 MB   │ —     │ │
│  └───────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

- Banner card at top with the two numbers
- Filter row
- Sortable table (component 11.11)
- Skew rows highlighted: row bg `#D9B05E0F` (very light warning tint), version cell shows ⚠ + count
- Click row → modal showing version breakdown across projects + suggested action ("align all to 1.2.1 to reclaim 140MB")

### 12.4 Settings (route: `/settings`)

Left sidebar inside content area (Tab vertical, 200px):
- Roots
- Editors
- Agents
- Theme
- About

#### Roots
- List of indexed roots, each as a List item 44px (comfortable)
- Right edge: edit / remove icon buttons
- "Add root" button (primary, top-right)
- Ignored patterns list below

#### Editors
- Detected editors table: name | path | available | default toggle
- Refresh detection button

#### Agents
- Configured backends list: Claude (path to ~/.claude/projects), Codex, etc.
- Add new backend (modal with type select + path)

#### Theme
- Theme select: Foundry Dark (default), Foundry Light (future), System
- Density: Compact / Comfortable (changes row heights)
- Font size: 13 / 14 / 15

#### About
- App version, commit hash (Mono)
- License: MIT
- GitHub link
- Open log directory button

---

## 13. Interactions

### Keyboard shortcuts (global)
| Key | Action |
|---|---|
| `⌘K` / `Ctrl+K` | Open command palette |
| `⌘B` / `Ctrl+B` | Toggle sidebar collapsed/expanded |
| `⌘/` / `Ctrl+/` | Focus search in current view |
| `⌘,` / `Ctrl+,` | Open Settings |
| `⌘1` … `⌘9` | Switch to recent project N |
| `⌘R` / `Ctrl+R` | Refresh current project |
| `⌘⇧R` | Refresh everything |
| `Esc` | Close modal / palette / cancel inline edit |
| `?` | Show keyboard shortcuts overlay |

### In Project View tabs
| Key | Action |
|---|---|
| `g` then `g` | Go to Git tab |
| `g` then `p` | Go to Packages tab |
| `g` then `a` | Go to Agents tab |
| `o` | Open project (default editor + terminal) |
| `s` | Star/unstar |

### Animations
- All state transitions: `150ms cubic-bezier(0.2, 0, 0.2, 1)`
- Modal / palette enter: `200ms cubic-bezier(0.2, 0, 0.2, 1)` (fade + 4px upward)
- Spinner / indeterminate progress: `1.4s linear infinite`
- Respect `prefers-reduced-motion: reduce` → disable all transforms, keep opacity transitions, halve durations

---

## 14. Accessibility

- All interactive elements have `aria-label` if no visible text
- Focus visible always (2px `--accent-ring`) — never `outline: none` without replacement
- Contrast minimums: text on bg ≥ 4.5:1 (text-primary on bg-base = 11.2:1 ✓; text-secondary on bg-base = 6.4:1 ✓; text-muted on bg-base = 3.8:1 — acceptable for captions but never for primary content)
- Tab order follows visual layout
- Modals trap focus; Esc closes
- Screen reader announces async state changes (toast, indexing)

---

## 15. Implementation hints

### Tailwind config sketch
```ts
// tailwind.config.ts theme.extend
colors: {
  bg: { base: 'var(--bg-base)', surface: 'var(--bg-surface)', elevated: 'var(--bg-elevated)', overlay: 'var(--bg-overlay)', code: 'var(--bg-code)' },
  border: { subtle: 'var(--border-subtle)', DEFAULT: 'var(--border-default)', strong: 'var(--border-strong)' },
  fg: { DEFAULT: 'var(--text-primary)', secondary: 'var(--text-secondary)', muted: 'var(--text-muted)', inverse: 'var(--text-inverse)' },
  accent: { DEFAULT: 'var(--accent)', hover: 'var(--accent-hover)', press: 'var(--accent-press)', soft: 'var(--accent-soft)', ring: 'var(--accent-ring)' },
  ok: 'var(--ok)', warn: 'var(--warn)', err: 'var(--err)', info: 'var(--info)',
},
fontFamily: {
  sans: ['IBM Plex Sans', 'system-ui', 'sans-serif'],
  mono: ['IBM Plex Mono', 'JetBrains Mono', 'ui-monospace', 'monospace'],
},
fontSize: {
  '2xs': ['0.625rem', { lineHeight: '0.875rem' }],
  xs: ['0.6875rem', { lineHeight: '1rem' }],
  sm: ['0.75rem', { lineHeight: '1.125rem' }],
  base: ['0.8125rem', { lineHeight: '1.25rem' }],
  body: ['0.875rem', { lineHeight: '1.375rem' }],
  md: ['1rem', { lineHeight: '1.5rem' }],
  lg: ['1.125rem', { lineHeight: '1.5rem' }],
  xl: ['1.375rem', { lineHeight: '1.75rem' }],
  '2xl': ['1.75rem', { lineHeight: '2.125rem' }],
  '3xl': ['2.25rem', { lineHeight: '2.75rem' }],
},
borderRadius: { sm: '4px', md: '6px', lg: '8px', xl: '12px' },
```

### Root CSS
```css
:root {
  /* tokens listed in §2 + §3 + §4 + §5 + §6 above as CSS variables */
  color-scheme: dark;
  background: var(--bg-base);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 14px;
}
```

### Component library
- Do **not** import a third-party UI library (no shadcn, no Radix UI primitives as defaults). Build components in-house from spec.
- Exception: keyboard-handling primitives may use Radix UI Dialog / DropdownMenu / Tooltip — but **style them from scratch** against the tokens above. No default Radix theme bleeds through.

### Asset bundling
- IBM Plex fonts in `/src/assets/fonts/` — woff2 only, subset to Latin
- Icon imports from `lucide-react` are tree-shakable; import individually (`import { Search } from 'lucide-react'`)
- App icon for `.deb` desktop entry: 256x256 PNG in `/src-tauri/icons/`

---

## 16. What this file is NOT

- Not a brand guideline. Logo is provisional.
- Not a marketing site spec. This is the desktop app only.
- Not opinionated about the Rust backend's internal APIs — see `/src-tauri/` for that.
- Not a copy-deck. Microcopy can be iterated; the design system above cannot.

When in doubt, **match this file**. When this file is wrong, **fix this file first**, then update the code.
