import { Fragment, useEffect, useState } from 'react';
import { Icon } from '../components/icons';
import { Badge, Button, Chip, IconButton, ProjectMark, Select, Tabs, Toggle } from '../components/primitives';
import { MOCK_DIFF_ASR } from '../lib/mock';
import type { UIProject } from '../lib/types';

type Toaster = (t: { kind: 'info' | 'success' | 'warn' | 'err'; text: string }) => void;

/* lightweight Python syntax highlight for diff bodies */
function highlight(text: string) {
  if (!text) return null;
  const comment = /(#.*$)/;
  const cm = text.match(comment);
  let main = text;
  let tail = '';
  if (cm && cm.index !== undefined) { main = text.slice(0, cm.index); tail = text.slice(cm.index); }
  const tokens: { t: string; text: string }[] = [];
  let last = 0;
  const re = /("[^"]*"|'[^']*'|\b\d+(?:\.\d+)?\b|\b(?:import|from|def|class|return|with|for|in|as|if|else|elif|yield|None|True|False)\b|[A-Za-z_][A-Za-z0-9_]*(?=\())/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(main))) {
    if (m.index > last) tokens.push({ t: 'p', text: main.slice(last, m.index) });
    const tok = m[0];
    if (/^['"]/.test(tok)) tokens.push({ t: 's', text: tok });
    else if (/^\d/.test(tok)) tokens.push({ t: 'n', text: tok });
    else if (/^(import|from|def|class|return|with|for|in|as|if|else|elif|yield|None|True|False)$/.test(tok)) tokens.push({ t: 'k', text: tok });
    else tokens.push({ t: 'f', text: tok });
    last = m.index + tok.length;
  }
  if (last < main.length) tokens.push({ t: 'p', text: main.slice(last) });

  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.t === 's') return <span key={i} className="hl-str">{tok.text}</span>;
        if (tok.t === 'n') return <span key={i} className="hl-num">{tok.text}</span>;
        if (tok.t === 'k') return <span key={i} className="hl-kw">{tok.text}</span>;
        if (tok.t === 'f') return <span key={i} className="hl-fn">{tok.text}</span>;
        return <span key={i}>{tok.text}</span>;
      })}
      {tail ? <span className="hl-cm">{tail}</span> : null}
    </>
  );
}

function GitTab({ project }: { project: UIProject }) {
  const [activeFile, setActiveFile] = useState(project.files[0]?.path || null);
  const [showCommits, setShowCommits] = useState(true);

  useEffect(() => {
    setActiveFile(project.files[0]?.path || null);
  }, [project.name, project.files]);

  const statLabel = (s: string) => (s === '?' ? 'Q' : s);

  return (
    <div>
      <div className="git-stats">
        <span className="branch">{project.branch || '—'}</span>
        <span className="arr">·</span>
        <span className="arr">↑{project.ahead} ↓{project.behind}</span>
        <div className="stat-counts">
          <span>Modified: <strong>{project.counts.modified}</strong></span>
          <span>Untracked: <strong>{project.counts.untracked}</strong></span>
          <span>Staged: <strong>{project.counts.staged}</strong></span>
        </div>
        <div className="actions">
          <Button variant="secondary" icon="arrowDown" size="sm">Pull</Button>
          <Button variant="secondary" icon="arrowUp"   size="sm">Push</Button>
        </div>
      </div>

      {project.files.length === 0 ? (
        <div className="empty" style={{ padding: '64px 24px' }}>
          <Icon name="checkCircle" size={32} style={{ color: 'var(--ok)' }} />
          <div className="title">Working tree clean</div>
          <div className="body">No modified, staged, or untracked files.</div>
        </div>
      ) : (
        <div className="git-split">
          <div className="git-files">
            <header>Changed files ({project.files.length})</header>
            <ul>
              {project.files.map((f) => (
                <li
                  key={f.path}
                  className={activeFile === f.path ? 'is-active' : ''}
                  onClick={() => setActiveFile(f.path)}
                  title={f.path}
                >
                  <span className={`stat stat-${statLabel(f.stat)}`}>{f.stat}</span>
                  <span className="path">{f.path}</span>
                  {f.adds || f.dels ? (
                    <span className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                      <span style={{ color: 'var(--ok)' }}>+{f.adds}</span>{' '}
                      <span style={{ color: 'var(--err)' }}>-{f.dels}</span>
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
          <div className="git-handle" aria-hidden="true" />
          <div className="git-diff">
            <header>{activeFile || 'No file selected'}</header>
            <div className="diff-body">
              {MOCK_DIFF_ASR.map((row) => (
                <div key={row.n} className={`diff-row ${row.kind}`}>
                  <span className="ln">{row.n}</span>
                  <span className="sign">{row.sign}</span>
                  <span>{highlight(row.text)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="commits">
        <header onClick={() => setShowCommits((s) => !s)}>
          <Icon name={showCommits ? 'chevronDown' : 'chevronRight'} size={12} />
          <span style={{ marginLeft: 8 }}>Recent commits ({Math.min(project.commits.length, 10)})</span>
        </header>
        {showCommits && (
          <div>
            {project.commits.length === 0 ? (
              <div className="row" style={{ color: 'var(--text-muted)', justifyContent: 'center' }}>No commits to show.</div>
            ) : (
              project.commits.slice(0, 10).map((c) => (
                <div key={c.hash} className="row">
                  <span className="hash">{c.hash.slice(0, 7)}</span>
                  <span className="subject">{c.subject}</span>
                  <span className="author">{c.author}</span>
                  <span className="when">{c.when}</span>
                  <IconButton name="copy" size="sm" label="Copy hash" />
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function PackagesTab({ project, onToast }: { project: UIProject; onToast?: Toaster }) {
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState<string | null>(null);

  const filters = [
    { value: 'all',        label: `All (${project.packages.length})` },
    { value: 'direct',     label: `Direct (${project.packages.filter((p) => p.kind === 'direct').length})` },
    { value: 'transitive', label: `Transitive (${project.packages.filter((p) => p.kind === 'transitive').length})` },
    { value: 'zombie',     label: `Zombie (${project.packages.filter((p) => p.status === 'zombie').length})` },
    { value: 'used',       label: 'Used' },
    { value: 'unused',     label: 'Unused' },
  ];

  const visible = project.packages.filter((p) => {
    if (filter === 'all') return true;
    if (filter === 'direct')     return p.kind === 'direct';
    if (filter === 'transitive') return p.kind === 'transitive';
    if (filter === 'zombie')     return p.status === 'zombie';
    if (filter === 'used')       return p.uses > 0;
    if (filter === 'unused')     return p.uses === 0;
    return true;
  });

  return (
    <div>
      <div className="pkg-stats">
        <span><strong>{project.pkgStats.total}</strong> installed</span>
        <span style={{ color: 'var(--text-muted)' }}>·</span>
        <span><strong>{project.pkgStats.direct}</strong> direct</span>
        <span style={{ color: 'var(--text-muted)' }}>·</span>
        <span><strong>{project.pkgStats.transitive}</strong> transitive</span>
        <span style={{ color: 'var(--text-muted)' }}>·</span>
        <span style={{ color: 'var(--err)' }}><strong style={{ color: 'var(--err)' }}>{project.pkgStats.zombie}</strong> zombie</span>
        <div className="actions">
          <IconButton name="refresh" size="md" label="Re-scan packages" onClick={() => onToast?.({ kind: 'info', text: 'Re-scanning packages…' })} />
        </div>
      </div>

      <div className="pkg-tabs">
        <Tabs value={filter} onChange={setFilter} options={filters} />
      </div>

      {project.packages.length === 0 ? (
        <div className="empty">
          <Icon name="package" size={32} />
          <div className="title">No packages indexed</div>
          <div className="body">Run a project scan to populate the package list.</div>
        </div>
      ) : (
        <div className="pkg-list">
          {visible.map((p) => (
            <Fragment key={p.name}>
              <div
                className={`pkg-row ${expanded === p.name ? 'expanded' : ''}`}
                onClick={() => setExpanded((e) => (e === p.name ? null : p.name))}
              >
                <span className="pkg-icon"><Icon name="package" size={16} /></span>
                <span className="pkg-name">{p.name}</span>
                <span className="pkg-version">{p.ver}</span>
                <Badge variant={p.kind === 'direct' ? 'accent' : 'neutral'}>{p.kind}</Badge>
                <span className="pkg-use">
                  {p.status === 'zombie' ? (
                    <Badge variant="danger" icon="alertCircle">UNUSED</Badge>
                  ) : p.status === 'unused-tx' ? (
                    <span className="muted">unreferenced</span>
                  ) : (
                    <>used in <span style={{ color: 'var(--text-primary)' }}>{p.uses}</span> files</>
                  )}
                </span>
                <span className="chev"><Icon name="chevronRight" size={14} /></span>
              </div>
              {expanded === p.name && (
                <div className="pkg-expand">
                  <div className="label">Inverted index — files importing {p.name}</div>
                  {p.uses === 0 ? (
                    <div className="muted">No references found in this project. Safe to remove.</div>
                  ) : (
                    ['src/asr.py:14', 'src/vad.py:3', 'src/pipeline.py:21', 'tests/test_asr.py:7']
                      .slice(0, Math.min(p.uses, 4))
                      .map((ref) => (
                        <div key={ref} className="ref">
                          {ref.split(':')[0]}<span className="ln">:{ref.split(':')[1]}</span>
                        </div>
                      ))
                  )}
                </div>
              )}
            </Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

function AgentsTab({ project, onToast }: { project: UIProject; onToast?: Toaster }) {
  return (
    <div>
      <div className="row" style={{ marginBottom: 16 }}>
        <h2 className="h2">
          Sessions <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: 'var(--text-md)', marginLeft: 6 }}>
            ({project.sessions.length})
          </span>
        </h2>
        <div style={{ flex: 1 }} />
        <Button variant="primary" icon="plus" onClick={() => onToast?.({ kind: 'success', text: 'New Claude session spawned.' })}>
          New session
        </Button>
      </div>

      {project.sessions.length === 0 ? (
        <div className="empty">
          <Icon name="bot" size={32} />
          <div className="title">No agent sessions yet</div>
          <div className="body">Start a session and prodpilot will track it here for one-click resume.</div>
          <Button variant="primary" icon="plus" onClick={() => onToast?.({ kind: 'success', text: 'New session started.' })}>
            Start new session
          </Button>
        </div>
      ) : (
        <div className="agent-list">
          {project.sessions.map((s, i) => (
            <div
              key={i}
              className="agent-row"
              onClick={() => onToast?.({ kind: 'info', text: `Resuming: ${s.title.slice(0, 40)}…` })}
            >
              <span className="ag-icon">
                <Icon
                  name={s.agent === 'Codex' ? 'cpu' : 'bot'}
                  size={16}
                  style={{ color: s.agent === 'Codex' ? 'var(--info)' : 'var(--accent)' }}
                />
              </span>
              <span className="ag-title">
                <span className="who">{s.agent}</span>
                <span className="what">{s.title}</span>
              </span>
              <span className="ag-when">{s.when}</span>
              <span className="chev"><Icon name="chevronRight" size={14} /></span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProjectSettingsTab({ project, onToggleStar, onToast }: { project: UIProject; onToggleStar: (n: string) => void; onToast?: Toaster }) {
  const [excluded, setExcluded] = useState(false);
  const [label, setLabel] = useState('');
  const [editor, setEditor] = useState('default');
  const [notes, setNotes] = useState(project.notes || '');

  return (
    <div className="settings-pane">
      <div className="settings-section">
        <div className="settings-card">
          <div className="settings-row">
            <div className="label-block">
              <div className="l">Starred</div>
              <div className="sub">Pin this project to the sidebar Starred list.</div>
            </div>
            <Toggle on={project.starred} onChange={() => onToggleStar(project.name)} label="Starred" />
          </div>
          <div className="settings-row">
            <div className="label-block">
              <div className="l">Custom label</div>
              <div className="sub">Display name only — does not rename the directory.</div>
            </div>
            <input className="input" style={{ width: 240 }} placeholder={project.name} value={label} onChange={(e) => setLabel(e.currentTarget.value)} />
          </div>
          <div className="settings-row">
            <div className="label-block">
              <div className="l">Exclude from indexing</div>
              <div className="sub">Skip this project on every scan and hide from search.</div>
            </div>
            <Toggle on={excluded} onChange={setExcluded} label="Exclude" />
          </div>
          <div className="settings-row">
            <div className="label-block">
              <div className="l">Editor override</div>
              <div className="sub">Used when launching from the Open action.</div>
            </div>
            <Select
              width={200}
              value={editor}
              onChange={setEditor}
              options={[
                { value: 'default', label: 'Use default' },
                { value: 'zed',     label: 'Zed' },
                { value: 'code',    label: 'VS Code' },
                { value: 'helix',   label: 'Helix' },
                { value: 'nvim',    label: 'nvim' },
              ]}
            />
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3 className="h3" style={{ marginBottom: 12 }}>Notes</h3>
        <textarea
          className="input"
          style={{ minHeight: 180, padding: 12, fontFamily: 'var(--font-mono)', fontSize: 'var(--text-base)', lineHeight: 1.5, resize: 'vertical' }}
          placeholder="# Project notes…&#10;Markdown supported."
          value={notes}
          onChange={(e) => setNotes(e.currentTarget.value)}
        />
        <div className="row" style={{ marginTop: 12, justifyContent: 'flex-end', gap: 12 }}>
          <Button variant="ghost" onClick={() => setNotes(project.notes || '')}>Revert</Button>
          <Button variant="primary" onClick={() => onToast?.({ kind: 'success', text: 'Notes saved to state.json' })}>Save</Button>
        </div>
      </div>
    </div>
  );
}

interface Props {
  project: UIProject;
  onToggleStar: (n: string) => void;
  onOpen: (name: string, mode: string) => void;
  onToast?: Toaster;
}

export function ScreenProject({ project, onToggleStar, onOpen, onToast }: Props) {
  const [tab, setTab] = useState('git');

  useEffect(() => { setTab('git'); }, [project.name]);

  const tabs = [
    { value: 'git',      label: 'Git',      icon: 'gitBranch' },
    { value: 'packages', label: 'Packages', icon: 'package' },
    { value: 'agents',   label: 'Agents',   icon: 'bot' },
    { value: 'project',  label: 'Project',  icon: 'settings' },
  ];

  return (
    <div>
      <div className="hero">
        <div className="row1">
          <ProjectMark name={project.name} size={32} />
          <h1 className="h1">{project.name}</h1>
          <button
            type="button"
            className={`star-btn ${project.starred ? 'is-starred' : ''}`}
            onClick={() => {
              onToggleStar(project.name);
              onToast?.({ kind: 'success', text: project.starred ? `Unstarred ${project.name}` : `Starred ${project.name}` });
            }}
            aria-label={project.starred ? 'Unstar this project' : 'Star this project'}
            title={project.starred ? 'Starred — click to unstar' : 'Star this project'}
          >
            <Icon name="star" size={16} />
            <span>{project.starred ? 'Starred' : 'Star'}</span>
          </button>
          <div style={{ flex: 1 }} />
          <div className="split-btn">
            <button className="split-main" onClick={() => onOpen(project.name, 'default')}>Open</button>
            <button className="split-caret" aria-label="Open options" onClick={() => onToast?.({ kind: 'info', text: 'Open options menu' })}>
              <Icon name="chevronDown" size={14} />
            </button>
          </div>
        </div>
        <div className="row2">
          {project.langs.map((l, i) => <Chip key={i} icon={l.icon}>{l.text}</Chip>)}
          <span className="meta">edited {project.edited}</span>
        </div>
      </div>

      <div className="subview">
        <div className="vtabs">
          {tabs.map((t) => (
            <div
              key={t.value}
              className={`vtab ${tab === t.value ? 'is-active' : ''}`}
              onClick={() => setTab(t.value)}
            >
              <span className="ic"><Icon name={t.icon} size={16} /></span>
              <span>{t.label}</span>
            </div>
          ))}
        </div>

        <div style={{ minWidth: 0 }}>
          {tab === 'git'      && <GitTab      project={project} />}
          {tab === 'packages' && <PackagesTab project={project} onToast={onToast} />}
          {tab === 'agents'   && <AgentsTab   project={project} onToast={onToast} />}
          {tab === 'project'  && <ProjectSettingsTab project={project} onToggleStar={onToggleStar} onToast={onToast} />}
        </div>
      </div>
    </div>
  );
}
