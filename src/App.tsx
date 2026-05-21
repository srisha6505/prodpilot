import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Sidebar, TopBar } from './shell/Sidebar';
import { Toaster } from './Toaster';
import { ScreenProjects } from './screens/ScreenProjects';
import { ScreenProject } from './screens/ScreenProject';
import { ScreenRedundancy } from './screens/ScreenRedundancy';
import { ScreenSettings } from './screens/ScreenSettings';
import { CommandPalette } from './CommandPalette';
import { Icon } from './components/icons';
import { Button, ResizeHandle, THEMES } from './components/primitives';
import { adaptProjects } from './lib/adapt';
import { ipc } from './lib/ipc';
import { useDragWidth } from './lib/useDragWidth';
import type { Route, Toast, UIProject, ProjectSummary, UserState } from './lib/types';

function relativeAgo(iso: string | null): string {
  if (!iso) return 'just now';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return 'just now';
  const sec = Math.floor((Date.now() - t) / 1000);
  if (sec < 60) return `${sec}s ago`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2.0;
const ZOOM_STEP = 0.1;
const roundZoom = (n: number) => Math.round(n * 10) / 10;
const clampZoom = (n: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, roundZoom(n)));

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'projects' });
  // Always start expanded. ⌘B toggle is session-only; persisting it caused
  // a frustrating stuck-collapsed state across reinstalls.
  const [collapsed, setCollapsed] = useState(false);
  const sidebar = useDragWidth({ storageKey: 'pp_sidebar_w', min: 180, max: 480, defaultWidth: 240 });

  // One-time cleanup: scrub any persisted collapsed state from prior builds.
  useEffect(() => {
    try {
      localStorage.removeItem('pp_sidebar_collapsed');
      localStorage.removeItem('pp_sidebar_collapsed_v2');
    } catch { /* ignore */ }
  }, []);
  const [paletteOpen, setPalette] = useState(false);
  const [indexing, setIndexing] = useState(false);
  const [indexedAt, setIndexedAt] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [projects, setProjects] = useState<UIProject[]>([]);
  const [userState, setUserState] = useState<UserState>({ starred: [], labels: {}, last_opened: [] });
  const [loadError, setLoadError] = useState<string | null>(null);
  const stateDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [zoom, setZoom] = useState<number>(() => {
    try {
      const v = parseFloat(localStorage.getItem('pp_zoom') || '1');
      if (!Number.isNaN(v) && v >= ZOOM_MIN && v <= ZOOM_MAX) return roundZoom(v);
    } catch { /* ignore */ }
    return 1;
  });
  const [theme, setTheme] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('pp_theme');
      if (saved === 'dark') return 'foundry-dark';
      if (saved === 'light') return 'foundry-light';
      if (saved && THEMES.some((t) => t.id === saved)) return saved;
    } catch { /* ignore */ }
    return 'foundry-dark';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('pp_theme', theme); } catch { /* ignore */ }
    window.dispatchEvent(new CustomEvent('pp:theme', { detail: theme }));
  }, [theme]);

  // Apply zoom — `zoom` is non-standard but widely supported in webkit
  // (which is what Tauri uses on Linux/macOS). Persisted across runs.
  useEffect(() => {
    (document.documentElement.style as unknown as { zoom: string }).zoom = String(zoom);
    try { localStorage.setItem('pp_zoom', String(zoom)); } catch { /* ignore */ }
  }, [zoom]);

  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).slice(2);
    const entry: Toast = { id, kind: t.kind, text: t.text };
    setToasts((ts) => [...ts, entry]);
    const dur = entry.kind === 'err' ? 5000 : 4000;
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), dur);
  }, []);

  const dismissToast = (id: string) => setToasts((ts) => ts.filter((x) => x.id !== id));

  const applySnapshot = useCallback((list: ProjectSummary[], indexedIso: string) => {
    setProjects(adaptProjects(list));
    setIndexedAt(indexedIso);
    setLoadError(null);
  }, []);

  const refresh = useCallback(async () => {
    setIndexing(true);
    pushToast({ kind: 'info', text: 'Re-indexing roots…' });
    try {
      const snap = await ipc.refreshAll();
      applySnapshot(snap.projects, snap.indexed_at);
      pushToast({ kind: 'success', text: `Indexed ${snap.projects.length} projects.` });
    } catch (e) {
      const msg = String(e);
      setLoadError(msg);
      pushToast({ kind: 'err', text: `Refresh failed: ${msg}` });
    } finally {
      setIndexing(false);
    }
  }, [applySnapshot, pushToast]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [list, st] = await Promise.all([ipc.listProjects(), ipc.getState()]);
        if (cancelled) return;
        setUserState(st);
        applySnapshot(list, new Date().toISOString());
      } catch (e) {
        if (cancelled) return;
        setLoadError(String(e));
      }
    })();
    return () => { cancelled = true; };
  }, [applySnapshot]);

  const persistState = useCallback((next: UserState) => {
    setUserState(next);
    if (stateDebounce.current) clearTimeout(stateDebounce.current);
    stateDebounce.current = setTimeout(() => {
      ipc.setState(next).catch((e) => pushToast({ kind: 'err', text: `state save failed: ${e}` }));
    }, 300);
  }, [pushToast]);

  const toggleStar = useCallback((name: string) => {
    setProjects((ps) => ps.map((p) => (p.name === name ? { ...p, starred: !p.starred } : p)));
    const proj = projects.find((p) => p.name === name);
    if (!proj) return;
    const isStarred = userState.starred.includes(proj.path);
    const nextStarred = isStarred
      ? userState.starred.filter((p) => p !== proj.path)
      : [...userState.starred, proj.path];
    persistState({ ...userState, starred: nextStarred });
  }, [projects, userState, persistState]);

  const openProject = useCallback(async (name: string, mode: string) => {
    if (mode === 'navigate') {
      setRoute({ name: 'project', params: { name } });
      return;
    }
    const proj = projects.find((p) => p.name === name);
    if (!proj) return;
    try {
      if (mode === 'default' || mode === 'zed-claude') {
        await ipc.openInEditor('zed', proj.path);
        await ipc.openTerminalWithClaude(proj.path);
        pushToast({ kind: 'success', text: `Opened ${name} in Zed + claude --continue` });
      } else if (mode === 'code-claude') {
        await ipc.openInEditor('code', proj.path);
        await ipc.openTerminalWithClaude(proj.path);
        pushToast({ kind: 'success', text: `Opened ${name} in VS Code + claude` });
      } else if (mode === 'helix' || mode === 'nvim') {
        await ipc.openInEditor(mode, proj.path);
        pushToast({ kind: 'success', text: `Opened ${name} in ${mode}` });
      } else if (mode === 'term-only') {
        await ipc.openTerminalWithClaude(proj.path);
        pushToast({ kind: 'success', text: `Terminal opened in ${name}` });
      } else if (mode === 'editor-only') {
        await ipc.openInEditor('zed', proj.path);
        pushToast({ kind: 'success', text: `Editor opened on ${name}` });
      } else {
        setRoute({ name: 'project', params: { name } });
      }
    } catch (e) {
      pushToast({ kind: 'err', text: String(e) });
    }
  }, [projects, pushToast]);

  const zoomBy = useCallback((delta: number) => {
    setZoom((z) => {
      const next = clampZoom(z + delta);
      if (next !== z) pushToast({ kind: 'info', text: `Zoom: ${Math.round(next * 100)}%` });
      return next;
    });
  }, [pushToast]);
  const resetZoom = useCallback(() => {
    setZoom((z) => {
      if (z !== 1) pushToast({ kind: 'info', text: 'Zoom: 100%' });
      return 1;
    });
  }, [pushToast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      const target = e.target as HTMLElement | null;
      const inEditable = !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (meta && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(true); return; }
      if (meta && e.key.toLowerCase() === 'b') { e.preventDefault(); setCollapsed((c) => !c); return; }
      if (meta && e.key === ',')               { e.preventDefault(); setRoute({ name: 'settings' }); return; }
      if (meta && e.shiftKey && e.key.toLowerCase() === 'r') { e.preventDefault(); refresh(); return; }
      if (meta && e.key.toLowerCase() === 'r') { e.preventDefault(); refresh(); return; }
      // Chrome-style zoom: Ctrl/Cmd + = | + | - | _ | 0
      if (meta && (e.key === '=' || e.key === '+')) { e.preventDefault(); zoomBy(ZOOM_STEP);   return; }
      if (meta && (e.key === '-' || e.key === '_')) { e.preventDefault(); zoomBy(-ZOOM_STEP);  return; }
      if (meta && e.key === '0')                    { e.preventDefault(); resetZoom();        return; }
      if (meta && /^[1-9]$/.test(e.key)) {
        e.preventDefault();
        const idx = parseInt(e.key, 10) - 1;
        const p = projects[idx];
        if (p) setRoute({ name: 'project', params: { name: p.name } });
        return;
      }
      if (e.key === 'Escape' && paletteOpen) { setPalette(false); return; }
      if (!inEditable && !meta && e.key === '?') {
        e.preventDefault();
        pushToast({ kind: 'info', text: 'Shortcuts: ⌘K palette · ⌘B sidebar · ⌘, settings · ⌘R refresh · ⌘1–9 recent · ⌘± zoom · ⌘0 reset · Esc close' });
      }
    };
    // Also handle scroll-wheel zoom: Ctrl+wheel
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoomBy(e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
    };
  }, [projects, paletteOpen, refresh, pushToast, zoomBy, resetZoom]);

  const recents = useMemo(() => projects.slice(0, 5), [projects]);
  const starred = useMemo(() => projects.filter((p) => p.starred), [projects]);
  const currentProject = route.name === 'project' ? projects.find((p) => p.name === route.params.name) : null;
  const indexedAgo = relativeAgo(indexedAt);

  const appStyle = {
    '--sidebar-w': `${collapsed ? 56 : sidebar.width}px`,
  } as CSSProperties;

  return (
    <div className={`app ${collapsed ? 'is-collapsed' : ''}`} style={appStyle}>
      <Sidebar
        route={route}
        onNavigate={setRoute}
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        totalProjects={projects.length}
        recents={recents}
        starred={starred}
        onRefresh={refresh}
        indexedAgo={indexedAgo}
      />

      <ResizeHandle onMouseDown={sidebar.startDrag} onDoubleClick={sidebar.reset} />

      <div className="main">
        <TopBar
          route={route}
          onNavigate={setRoute}
          onOpenPalette={() => setPalette(true)}
          onRefresh={refresh}
          indexing={indexing}
          theme={theme}
          onChangeTheme={setTheme}
        />

        <div className="content">
          {loadError && projects.length === 0 ? (
            <div className="empty">
              <Icon name="alertCircle" size={32} style={{ color: 'var(--err)' }} />
              <div className="title">Backend unreachable</div>
              <div className="body">
                <code className="mono">{loadError}</code>
                <br />
                Are you running this outside Tauri? Use <code className="mono">npm run tauri dev</code>.
              </div>
              <Button variant="primary" icon="refresh" onClick={refresh}>Retry</Button>
            </div>
          ) : (
            <>
              {route.name === 'projects' && (
                <ScreenProjects
                  projects={projects}
                  onNavigate={setRoute}
                  onOpen={openProject}
                  onToast={pushToast}
                />
              )}
              {route.name === 'project' && currentProject && (
                <ScreenProject
                  project={currentProject}
                  onToggleStar={toggleStar}
                  onOpen={openProject}
                  onToast={pushToast}
                />
              )}
              {route.name === 'project' && !currentProject && (
                <div className="empty">
                  <Icon name="alertCircle" size={32} />
                  <div className="title">Project not found</div>
                  <Button variant="primary" onClick={() => setRoute({ name: 'projects' })}>Back to projects</Button>
                </div>
              )}
              {route.name === 'redundancy' && <ScreenRedundancy onToast={pushToast} />}
              {route.name === 'settings'   && <ScreenSettings   onToast={pushToast} />}
            </>
          )}
        </div>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPalette(false)}
        onNavigate={setRoute}
        onToggleSidebar={() => setCollapsed((c) => !c)}
        onRefresh={refresh}
        projects={projects}
        onToast={pushToast}
      />

      <Toaster toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
