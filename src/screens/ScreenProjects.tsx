import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/icons';
import { Button, Card, Chip, Input, ProjectMark, Select } from '../components/primitives';
import type { Route, UIProject } from '../lib/types';

interface OpenAction {
  (name: string, mode: string): void;
}

function OpenSplitButton({ projectName, onOpen, anchor = 'right' }: { projectName: string; onOpen: OpenAction; anchor?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);
  return (
    <div className="split-wrap" ref={ref} style={{ position: 'relative', display: 'inline-flex' }}>
      <div className="split-btn">
        <button className="split-main" onClick={() => onOpen(projectName, 'default')}>Open</button>
        <button className="split-caret" onClick={() => setOpen((o) => !o)} aria-label="Open options">
          <Icon name="chevronDown" size={14} />
        </button>
      </div>
      {open && (
        <div
          className="popover"
          style={{ position: 'absolute', top: 36, [anchor]: 0, minWidth: 220, textAlign: 'left' } as React.CSSProperties}
        >
          <div className="popover-section">Editor + agent</div>
          <div className="popover-item" onClick={() => { setOpen(false); onOpen(projectName, 'zed-claude'); }}><Icon name="terminal" size={14}/><span>Zed + claude --continue</span></div>
          <div className="popover-item" onClick={() => { setOpen(false); onOpen(projectName, 'code-claude'); }}><Icon name="terminal" size={14}/><span>VS Code + claude</span></div>
          <div className="popover-item" onClick={() => { setOpen(false); onOpen(projectName, 'helix'); }}><Icon name="terminal" size={14}/><span>Helix</span></div>
          <div className="popover-item" onClick={() => { setOpen(false); onOpen(projectName, 'nvim'); }}><Icon name="terminal" size={14}/><span>nvim</span></div>
          <div className="popover-sep" />
          <div className="popover-item" onClick={() => { setOpen(false); onOpen(projectName, 'term-only'); }}><Icon name="terminal" size={14}/><span>Terminal only</span></div>
          <div className="popover-item" onClick={() => { setOpen(false); onOpen(projectName, 'editor-only'); }}><Icon name="edit" size={14}/><span>Editor only</span></div>
        </div>
      )}
    </div>
  );
}

function ProjectCard({ p, onOpen }: { p: UIProject; onOpen: OpenAction }) {
  const statusCls =
    p.status.kind === 'ok'   ? 'text-ok'   :
    p.status.kind === 'warn' ? 'text-warn' :
    p.status.kind === 'err'  ? 'text-err'  : 'text-muted';
  return (
    <Card interactive className="proj-card" onClick={() => onOpen(p.name, 'navigate')}>
      <div className="head">
        <ProjectMark name={p.name} size={22} />
        <span className="name">{p.name}</span>
      </div>
      <div className="chips">
        {p.langs.map((l, i) => <Chip key={i} icon={l.icon}>{l.text}</Chip>)}
      </div>
      <div className="meta">edited {p.edited}</div>
      <div className="status">
        <i className={`dot ${p.status.kind}`} />
        <span className={statusCls}>{p.status.label}</span>
      </div>
      <div className="spacer" />
      <div className="actions" onClick={(e) => e.stopPropagation()}>
        <OpenSplitButton projectName={p.name} onOpen={onOpen} anchor="left" />
      </div>
    </Card>
  );
}

function ProjectRow({ p, onOpen }: { p: UIProject; onOpen: OpenAction }) {
  const statusCls =
    p.status.kind === 'ok'   ? 'text-ok'   :
    p.status.kind === 'warn' ? 'text-warn' :
    p.status.kind === 'err'  ? 'text-err'  : 'text-muted';
  return (
    <div className="proj-row" onClick={() => onOpen(p.name, 'navigate')}>
      <span className="proj-row-icon"><ProjectMark name={p.name} size={20} /></span>
      <span className="proj-row-name">{p.name}</span>
      <span className="proj-row-chips">
        {p.langs.map((l, i) => <Chip key={i} icon={l.icon}>{l.text}</Chip>)}
      </span>
      <span className="proj-row-branch mono">{p.branch || '—'}</span>
      <span className="proj-row-status">
        <i className={`dot ${p.status.kind}`} />
        <span className={statusCls}>{p.status.label}</span>
      </span>
      <span className="proj-row-meta">{p.edited}</span>
      <span className="proj-row-actions" onClick={(e) => e.stopPropagation()}>
        <OpenSplitButton projectName={p.name} onOpen={onOpen} anchor="right" />
      </span>
    </div>
  );
}

interface Props {
  projects: UIProject[];
  onNavigate: (r: Route) => void;
  onOpen: OpenAction;
  onToast?: (t: { kind: 'info' | 'success'; text: string }) => void;
}

export function ScreenProjects({ projects, onNavigate, onOpen, onToast }: Props) {
  const [search, setSearch] = useState('');
  const [lang, setLang] = useState('all');
  const [sort, setSort] = useState('activity');
  const [view, setView] = useState<'grid' | 'list'>(() => {
    try { return (localStorage.getItem('pp_proj_view') as 'grid' | 'list') || 'grid'; } catch { return 'grid'; }
  });

  useEffect(() => {
    try { localStorage.setItem('pp_proj_view', view); } catch { /* ignore */ }
  }, [view]);

  const langs = useMemo(() => {
    const s = new Set<string>();
    projects.forEach((p) => p.langs.forEach((l) => s.add(l.text.split(' ')[0])));
    return ['all', ...Array.from(s)];
  }, [projects]);

  const filtered = useMemo(() => {
    let list = projects;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q));
    }
    if (lang !== 'all') {
      list = list.filter((p) => p.langs.some((l) => l.text.startsWith(lang)));
    }
    if (sort === 'name')    list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'starred') list = [...list].sort((a, b) => Number(b.starred) - Number(a.starred));
    return list;
  }, [projects, search, lang, sort]);

  return (
    <div>
      <div className="page-title-row">
        <h1 className="h1">Projects <span className="count-after">({projects.length})</span></h1>
        <div style={{ flex: 1 }} />
        <Button variant="secondary" icon="refresh" onClick={() => onToast?.({ kind: 'info', text: 'Re-scanning indexed roots…' })}>
          Refresh
        </Button>
      </div>

      <div className="filter-row">
        <Input icon="search" placeholder="Search projects…" value={search} onChange={(e) => setSearch(e.currentTarget.value)} />
        <Select
          width={150}
          value={lang}
          onChange={setLang}
          options={langs.map((l) => ({ value: l, label: l === 'all' ? 'All langs' : l }))}
        />
        <Select
          width={180}
          value={sort}
          onChange={setSort}
          options={[
            { value: 'activity', label: 'Sort: Activity' },
            { value: 'name',     label: 'Sort: Name' },
            { value: 'starred',  label: 'Sort: Starred first' },
          ]}
        />
        <div style={{ flex: 1 }} />
        <div className="view-toggle" role="tablist" aria-label="View mode">
          <button
            type="button"
            className={view === 'grid' ? 'on' : ''}
            onClick={() => setView('grid')}
            aria-pressed={view === 'grid'}
            title="Grid view"
          ><Icon name="grid" size={14} /></button>
          <button
            type="button"
            className={view === 'list' ? 'on' : ''}
            onClick={() => setView('list')}
            aria-pressed={view === 'list'}
            title="List view"
          ><Icon name="layers" size={14} /></button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty">
          <Icon name="folder" size={32} />
          <div className="title">No projects match</div>
          <div className="body">Try clearing filters, or add a new root directory in Settings.</div>
          <Button variant="primary" onClick={() => onNavigate({ name: 'settings' })}>Open Settings</Button>
        </div>
      ) : view === 'grid' ? (
        <div className="proj-grid">
          {filtered.map((p) => <ProjectCard key={p.key} p={p} onOpen={onOpen} />)}
        </div>
      ) : (
        <div className="proj-list">
          <div className="proj-list-head">
            <span />
            <span>NAME</span>
            <span>LANGUAGES</span>
            <span>BRANCH</span>
            <span>STATUS</span>
            <span>EDITED</span>
            <span />
          </div>
          {filtered.map((p) => <ProjectRow key={p.key} p={p} onOpen={onOpen} />)}
        </div>
      )}
    </div>
  );
}
