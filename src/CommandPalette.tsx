import { Fragment, useEffect, useRef, useState } from 'react';
import { Icon } from './components/icons';
import { ProjectMark } from './components/primitives';
import type { Route, UIProject } from './lib/types';

interface Cmd {
  id: string;
  section: 'Navigation' | 'Actions' | 'Projects';
  label: string;
  icon?: string;
  mark?: string;
  kbd?: string;
  run: () => void;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onNavigate: (r: Route) => void;
  onToggleSidebar: () => void;
  onRefresh: () => void;
  projects: UIProject[];
  onToast?: (t: { kind: 'info' | 'success'; text: string }) => void;
}

export function CommandPalette({ open, onClose, onNavigate, onToggleSidebar, onRefresh, projects, onToast }: Props) {
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setIdx(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  if (!open) return null;

  const cmds: Cmd[] = [
    { id: 'goto-projects',   section: 'Navigation', label: 'Go to All Projects', icon: 'grid',     kbd: '⌘1', run: () => onNavigate({ name: 'projects' }) },
    { id: 'goto-redundancy', section: 'Navigation', label: 'Go to Redundancy',   icon: 'layers',              run: () => onNavigate({ name: 'redundancy' }) },
    { id: 'goto-settings',   section: 'Navigation', label: 'Open Settings',      icon: 'settings', kbd: '⌘,', run: () => onNavigate({ name: 'settings' }) },
    { id: 'refresh-all',     section: 'Actions',    label: 'Refresh everything', icon: 'refresh',  kbd: '⌘⇧R',run: onRefresh },
    { id: 'toggle-sidebar',  section: 'Actions',    label: 'Toggle sidebar',     icon: 'panelLeftClose', kbd: '⌘B', run: onToggleSidebar },
    { id: 'new-session',     section: 'Actions',    label: 'Start new Claude session in current project', icon: 'bot', run: () => onToast?.({ kind: 'success', text: 'New session spawned.' }) },
    { id: 'shortcuts',       section: 'Actions',    label: 'Show keyboard shortcuts', icon: 'command', kbd: '?', run: () => onToast?.({ kind: 'info', text: 'Shortcuts: ⌘K, ⌘B, ⌘,, ⌘R, ⌘⇧R, Esc' }) },
    ...projects.slice(0, 9).map((p, i): Cmd => ({
      id: `open-${p.name}`,
      section: 'Projects',
      label: `Open ${p.name}`,
      mark: p.name,
      kbd: i < 9 ? `⌘${i + 1}` : undefined,
      run: () => onNavigate({ name: 'project', params: { name: p.name } }),
    })),
  ];

  const filtered = q.trim() ? cmds.filter((c) => c.label.toLowerCase().includes(q.toLowerCase())) : cmds;

  const groups: { name: string; items: Cmd[] }[] = [];
  filtered.forEach((c) => {
    let g = groups.find((g) => g.name === c.section);
    if (!g) { g = { name: c.section, items: [] }; groups.push(g); }
    g.items.push(c);
  });

  const flat = groups.flatMap((g) => g.items);

  const choose = (i: number) => {
    const item = flat[i];
    if (!item) return;
    item.run();
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown')    { e.preventDefault(); setIdx((i) => Math.min(flat.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Enter')   { e.preventDefault(); choose(idx); }
    else if (e.key === 'Escape')  { e.preventDefault(); onClose(); }
  };

  let counter = -1;

  return (
    <div className="scrim" onClick={onClose} role="dialog" aria-label="Command palette">
      <div className="palette" onClick={(e) => e.stopPropagation()}>
        <div className="palette-input">
          <Icon name="search" size={18} style={{ color: 'var(--text-muted)' }} />
          <input
            ref={inputRef}
            placeholder="Type a command or search projects…"
            value={q}
            onChange={(e) => { setQ(e.currentTarget.value); setIdx(0); }}
            onKeyDown={onKeyDown}
          />
          <span className="kbd">Esc</span>
        </div>
        <div className="palette-list">
          {flat.length === 0 ? (
            <div style={{ padding: '32px 18px', color: 'var(--text-muted)', textAlign: 'center', fontSize: 'var(--text-sm)' }}>
              No matching commands.
            </div>
          ) : groups.map((g) => (
            <Fragment key={g.name}>
              <div className="palette-section">{g.name}</div>
              {g.items.map((item) => {
                counter += 1;
                const myIdx = counter;
                return (
                  <div
                    key={item.id}
                    className={`palette-item ${myIdx === idx ? 'is-active' : ''}`}
                    onMouseEnter={() => setIdx(myIdx)}
                    onClick={() => choose(myIdx)}
                  >
                    <span className="ic">
                      {item.mark ? <ProjectMark name={item.mark} size={18} /> : item.icon ? <Icon name={item.icon} size={16} /> : null}
                    </span>
                    <span>{item.label}</span>
                    {item.kbd ? <span className="trail"><span className="kbd">{item.kbd}</span></span> : null}
                  </div>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
