import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/icons';
import { Badge, IconButton, Logo, ProjectMark, ThemeTile, THEMES } from '../components/primitives';
import type { Route, UIProject } from '../lib/types';

interface SidebarProps {
  route: Route;
  onNavigate: (r: Route) => void;
  collapsed: boolean;
  onToggle: () => void;
  totalProjects: number;
  recents: UIProject[];
  starred: UIProject[];
  onRefresh: () => void;
  indexedAgo: string;
}

export function Sidebar({
  route, onNavigate, collapsed, onToggle,
  totalProjects, recents, starred, onRefresh, indexedAgo,
}: SidebarProps) {
  function item(
    id: string,
    iconNode: React.ReactNode,
    label: string,
    opts: { count?: number; dirty?: boolean; starTrail?: boolean } = {},
  ) {
    const isActive =
      (id === 'projects' && route.name === 'projects') ||
      (id === 'redundancy' && route.name === 'redundancy') ||
      (id === 'settings' && route.name === 'settings') ||
      (id.startsWith('proj:') && route.name === 'project' && route.params.name === id.slice(5));
    const onClick = () => {
      if (id === 'projects') onNavigate({ name: 'projects' });
      else if (id === 'redundancy') onNavigate({ name: 'redundancy' });
      else if (id === 'settings') onNavigate({ name: 'settings' });
      else if (id.startsWith('proj:')) onNavigate({ name: 'project', params: { name: id.slice(5) } });
    };
    return (
      <div
        key={id}
        className={`nav-item ${isActive ? 'is-active' : ''}`}
        onClick={onClick}
        title={collapsed ? label : undefined}
      >
        <span className="nav-icon">{iconNode}</span>
        <span className="nav-label">{label}</span>
        {opts.count != null ? <span className="nav-trailing"><Badge variant="neutral">{opts.count}</Badge></span> : null}
        {opts.dirty ? <span className="nav-trailing"><i className="dot warn" /></span> : null}
        {opts.starTrail ? <span className="nav-trailing" style={{ color: 'var(--accent)' }}><Icon name="star" size={12} /></span> : null}
      </div>
    );
  }

  return (
    <aside className="sidebar" aria-label="Primary">
      <div className="sidebar-header">
        <Logo size={24} />
        <span className="sidebar-name">prodpilot</span>
        <span className="sidebar-collapse">
          <IconButton
            name={collapsed ? 'panelLeftOpen' : 'panelLeftClose'}
            size="sm"
            label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={onToggle}
          />
        </span>
      </div>

      <div className="sidebar-scroll">
        <div className="sidebar-section-label">Nav</div>
        {item('projects',   <Icon name="grid"     size={18} />, 'All Projects', { count: totalProjects })}
        {item('redundancy', <Icon name="layers"   size={18} />, 'Redundancy',   { count: 4 })}
        {item('settings',   <Icon name="settings" size={18} />, 'Settings')}

        <div className="sidebar-section-label">Recent</div>
        {recents.map((p) =>
          item(`proj:${p.name}`, <ProjectMark name={p.name} size={18} />, p.name, {
            dirty: p.status.kind === 'warn' || p.status.kind === 'err',
          }),
        )}

        <div className="sidebar-section-label">Starred</div>
        {starred.length === 0 ? (
          <div style={{ padding: '4px 16px 8px', color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
            No starred projects yet.
          </div>
        ) : (
          starred.map((p) =>
            item(`proj:${p.name}`, <ProjectMark name={p.name} size={18} />, p.name, { starTrail: true }),
          )
        )}
      </div>

      <div className="sidebar-footer" onClick={onRefresh} title="Click to refresh index">
        <i className="dot ok pulse" />
        <span className="label">indexed {indexedAgo}</span>
      </div>
    </aside>
  );
}

interface TopBarProps {
  route: Route;
  onNavigate: (r: Route) => void;
  onOpenPalette: () => void;
  onRefresh: () => void;
  indexing: boolean;
  theme: string;
  onChangeTheme: (id: string) => void;
}

export function TopBar({
  route, onNavigate, onOpenPalette, onRefresh, indexing, theme, onChangeTheme,
}: TopBarProps) {
  type Crumb = { label: string; current?: boolean; onClick?: () => void };
  let crumbs: Crumb[] = [];
  if (route.name === 'projects') {
    crumbs = [{ label: 'Projects', current: true }];
  } else if (route.name === 'project') {
    crumbs = [
      { label: 'Projects', onClick: () => onNavigate({ name: 'projects' }) },
      { label: route.params.name, current: true },
    ];
  } else if (route.name === 'redundancy') {
    crumbs = [{ label: 'Redundancy', current: true }];
  } else if (route.name === 'settings') {
    crumbs = [{ label: 'Settings', current: true }];
  }

  return (
    <div className="topbar">
      <div className="crumbs">
        {crumbs.map((c, i) => (
          <span key={i} style={{ display: 'inline-flex', alignItems: 'center' }}>
            {i > 0 ? <span className="sep">›</span> : null}
            <span
              className={`crumb ${c.current ? 'current' : ''}`}
              onClick={!c.current ? c.onClick : undefined}
            >
              {c.label}
            </span>
          </span>
        ))}
      </div>

      <div style={{ flex: 1 }} />

      <button
        type="button"
        className="cmd-trigger"
        onClick={onOpenPalette}
        aria-label="Open command palette (Ctrl/Cmd+K)"
      >
        <Icon name="search" size={14} />
        <span className="flex-1" style={{ textAlign: 'left' }}>Find anything…</span>
        <span className="kbd">⌘K</span>
      </button>

      <div style={{ width: 12 }} />

      {indexing ? (
        <span className="spin" style={{ color: 'var(--text-secondary)', marginRight: 4 }}>
          <Icon name="loader" size={16} />
        </span>
      ) : null}
      <ThemeButton theme={theme} onChange={onChangeTheme} />
      <IconButton name="refresh"  size="md" label="Refresh"  onClick={onRefresh} />
      <IconButton name="settings" size="md" label="Settings" onClick={() => onNavigate({ name: 'settings' })} />
    </div>
  );
}

function ThemeButton({ theme, onChange }: { theme: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <IconButton
        name="palette"
        size="md"
        label="Change theme"
        onClick={() => setOpen((o) => !o)}
        active={open}
      />
      {open && <ThemePopover theme={theme} onChange={onChange} onClose={() => setOpen(false)} />}
    </div>
  );
}

function ThemePopover({ theme, onChange, onClose }: { theme: string; onChange: (id: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);
  return (
    <div className="theme-popover" ref={ref} role="dialog" aria-label="Theme picker">
      <div className="theme-popover-title">Theme</div>
      <div className="theme-grid">
        {THEMES.map((t) => (
          <ThemeTile
            key={t.id}
            theme={t}
            size="sm"
            active={t.id === theme}
            onSelect={(id) => { onChange(id); onClose(); }}
          />
        ))}
      </div>
    </div>
  );
}
