import { useEffect, useState } from 'react';
import { Icon } from '../components/icons';
import { Badge, Button, IconButton, Segmented, ThemeTile, THEMES, Toggle } from '../components/primitives';

type Toaster = (t: { kind: 'info' | 'success'; text: string }) => void;

interface Props { onToast?: Toaster }

export function ScreenSettings({ onToast }: Props) {
  const [section, setSection] = useState('roots');

  const sections = [
    { value: 'roots',   label: 'Roots',   icon: 'folder' },
    { value: 'editors', label: 'Editors', icon: 'edit' },
    { value: 'agents',  label: 'Agents',  icon: 'bot' },
    { value: 'theme',   label: 'Theme',   icon: 'sun' },
    { value: 'about',   label: 'About',   icon: 'info' },
  ];

  return (
    <div>
      <h1 className="h1" style={{ marginBottom: 24 }}>Settings</h1>
      <div className="settings-shell">
        <div className="vtabs">
          {sections.map((s) => (
            <div
              key={s.value}
              className={`vtab ${section === s.value ? 'is-active' : ''}`}
              onClick={() => setSection(s.value)}
            >
              <span className="ic"><Icon name={s.icon} size={16} /></span>
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        <div className="settings-pane">
          {section === 'roots'   && <SettingsRoots   onToast={onToast} />}
          {section === 'editors' && <SettingsEditors onToast={onToast} />}
          {section === 'agents'  && <SettingsAgents  onToast={onToast} />}
          {section === 'theme'   && <SettingsTheme   onToast={onToast} />}
          {section === 'about'   && <SettingsAbout   onToast={onToast} />}
        </div>
      </div>
    </div>
  );
}

function SettingsRoots({ onToast }: Props) {
  const [roots, setRoots] = useState([
    { path: '/home/code/Production', count: 12, indexed: '2m ago' },
  ]);
  const [ignored, setIgnored] = useState([
    'node_modules', '.venv', 'target', 'dist', 'build', '__pycache__', '.git',
  ]);
  return (
    <>
      <div className="row" style={{ marginBottom: 16 }}>
        <h2 className="h2">Indexed roots</h2>
        <div style={{ flex: 1 }} />
        <Button variant="primary" icon="plus" onClick={() => onToast?.({ kind: 'success', text: 'Root added.' })}>Add root</Button>
      </div>
      <div className="settings-card" style={{ marginBottom: 32 }}>
        {roots.map((r) => (
          <div key={r.path} className="settings-row">
            <Icon name="folder" size={16} style={{ color: 'var(--text-secondary)' }} />
            <div className="label-block">
              <div className="l mono">{r.path}</div>
              <div className="sub">{r.count} projects · indexed {r.indexed}</div>
            </div>
            <IconButton name="refresh" size="sm" label="Re-scan" />
            <IconButton name="edit"    size="sm" label="Edit"    />
            <IconButton name="trash"   size="sm" label="Remove"  onClick={() => setRoots((rs) => rs.filter((x) => x.path !== r.path))} />
          </div>
        ))}
      </div>

      <div className="row" style={{ marginBottom: 16 }}>
        <h3 className="h3">Ignored patterns</h3>
        <div style={{ flex: 1 }} />
        <Button variant="secondary" size="sm" icon="plus">Add pattern</Button>
      </div>
      <div className="settings-card">
        <div className="settings-row" style={{ flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {ignored.map((p) => (
            <span key={p} className="chip">
              {p}
              <span style={{ marginLeft: 4, color: 'var(--text-muted)', cursor: 'pointer', display: 'inline-flex' }} onClick={() => setIgnored((xs) => xs.filter((x) => x !== p))}>
                <Icon name="x" size={10} />
              </span>
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

function SettingsEditors({ onToast }: Props) {
  const editors = [
    { name: 'Zed',    path: '~/.local/bin/zed',     available: true,  isDefault: true  },
    { name: 'VS Code',path: '/usr/local/bin/code',  available: false, isDefault: false },
    { name: 'Helix',  path: '/usr/local/bin/hx',    available: false, isDefault: false },
    { name: 'nvim',   path: '/usr/local/bin/nvim',  available: false, isDefault: false },
  ];
  const [defaultIdx, setDefault] = useState(0);
  return (
    <>
      <div className="row" style={{ marginBottom: 16 }}>
        <h2 className="h2">Editors</h2>
        <div style={{ flex: 1 }} />
        <Button variant="secondary" icon="refresh" onClick={() => onToast?.({ kind: 'info', text: 'Re-detecting installed editors…' })}>Re-detect</Button>
      </div>
      <div className="settings-card" style={{ overflow: 'hidden' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Editor</th>
              <th>Path</th>
              <th>Available</th>
              <th style={{ textAlign: 'right' }}>Default</th>
            </tr>
          </thead>
          <tbody>
            {editors.map((e, i) => (
              <tr key={e.name}>
                <td style={{ fontWeight: 500 }}>{e.name}</td>
                <td><span className="mono" style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>{e.path}</span></td>
                <td>
                  {e.available ? (
                    <Badge variant="success" icon="checkCircle">Available</Badge>
                  ) : (
                    <Badge variant="neutral">Not found</Badge>
                  )}
                </td>
                <td style={{ textAlign: 'right' }}>
                  <Toggle on={defaultIdx === i} onChange={() => e.available && setDefault(i)} label="Default" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function SettingsAgents({ onToast }: Props) {
  const backends = [
    { name: 'Claude', path: '~/.claude/projects', enabled: true  },
    { name: 'Codex',  path: '~/.codex/sessions',  enabled: false },
    { name: 'Aider',  path: '~/.aider/history',   enabled: false },
  ];
  return (
    <>
      <div className="row" style={{ marginBottom: 16 }}>
        <h2 className="h2">Agent backends</h2>
        <div style={{ flex: 1 }} />
        <Button variant="primary" icon="plus" onClick={() => onToast?.({ kind: 'success', text: 'Backend added.' })}>Add backend</Button>
      </div>
      <div className="settings-card">
        {backends.map((b) => (
          <div key={b.name} className="settings-row">
            <Icon name="bot" size={16} style={{ color: 'var(--text-secondary)' }} />
            <div className="label-block">
              <div className="l">{b.name}</div>
              <div className="sub mono">{b.path}</div>
            </div>
            <Badge variant={b.enabled ? 'success' : 'neutral'}>{b.enabled ? 'Enabled' : 'Disabled'}</Badge>
            <IconButton name="edit"  size="sm" label="Edit" />
            <IconButton name="trash" size="sm" label="Remove" />
          </div>
        ))}
      </div>
    </>
  );
}

function SettingsTheme({ onToast }: Props) {
  const initialTheme =
    (typeof document !== 'undefined' && document.documentElement.dataset.theme) ||
    (typeof localStorage !== 'undefined' && localStorage.getItem('pp_theme')) ||
    'foundry-dark';
  const [theme, setTheme]     = useState(initialTheme);
  const [density, setDensity] = useState('compact');
  const [size, setSize]       = useState<13 | 14 | 15>(14);

  useEffect(() => {
    const onChange = (e: Event) => setTheme((e as CustomEvent<string>).detail);
    window.addEventListener('pp:theme', onChange as EventListener);
    return () => window.removeEventListener('pp:theme', onChange as EventListener);
  }, []);

  const applyTheme = (v: string) => {
    setTheme(v);
    document.documentElement.dataset.theme = v;
    try { localStorage.setItem('pp_theme', v); } catch { /* ignore */ }
    window.dispatchEvent(new CustomEvent('pp:theme', { detail: v }));
    const t = THEMES.find((x) => x.id === v);
    onToast?.({ kind: 'success', text: `Theme: ${t?.name || v}` });
  };

  return (
    <>
      <h2 className="h2" style={{ marginBottom: 16 }}>Theme</h2>
      <div style={{ marginBottom: 24 }}>
        <div style={{ marginBottom: 12, color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
          Pick a color scheme. All themes share the same structure; only palette and surface tones change.
        </div>
        <div className="theme-grid">
          {THEMES.map((t) => (
            <ThemeTile
              key={t.id}
              theme={t}
              active={t.id === theme}
              onSelect={applyTheme}
            />
          ))}
        </div>
      </div>

      <div className="settings-card" style={{ marginBottom: 24 }}>
        <div className="settings-row">
          <div className="label-block">
            <div className="l">Density</div>
            <div className="sub">Changes row heights and padding across the app.</div>
          </div>
          <Segmented
            value={density}
            onChange={setDensity}
            options={[
              { value: 'compact',     label: 'Compact' },
              { value: 'comfortable', label: 'Comfortable' },
            ]}
          />
        </div>
        <div className="settings-row">
          <div className="label-block">
            <div className="l">Font size</div>
            <div className="sub">Base UI text size.</div>
          </div>
          <Segmented
            value={size}
            onChange={(v) => setSize(v as 13 | 14 | 15)}
            options={[
              { value: 13, label: '13' },
              { value: 14, label: '14' },
              { value: 15, label: '15' },
            ]}
          />
        </div>
      </div>

      <h3 className="h3" style={{ marginBottom: 12 }}>Accent preview</h3>
      <div className="settings-card">
        <div className="settings-row" style={{ gap: 16, flexWrap: 'wrap' }}>
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Badge variant="accent" icon="zap">Accent</Badge>
          <Badge variant="success" icon="checkCircle">Success</Badge>
          <Badge variant="warning" icon="alertTriangle">Warning</Badge>
          <Badge variant="danger"  icon="alertCircle">Danger</Badge>
          <Badge variant="info"    icon="info">Info</Badge>
        </div>
      </div>
    </>
  );
}

function SettingsAbout({ onToast }: Props) {
  return (
    <>
      <h2 className="h2" style={{ marginBottom: 16 }}>About</h2>
      <div className="settings-card" style={{ marginBottom: 24 }}>
        <div className="settings-row">
          <div className="label-block">
            <div className="l">Version</div>
            <div className="sub mono">0.1.0</div>
          </div>
          <Button variant="secondary" size="sm" icon="copy">Copy</Button>
        </div>
        <div className="settings-row">
          <div className="label-block">
            <div className="l">License</div>
            <div className="sub">MIT</div>
          </div>
        </div>
        <div className="settings-row">
          <div className="label-block">
            <div className="l">Source</div>
            <div className="sub mono">github.com/code-srisha/prodpilot</div>
          </div>
          <Button variant="secondary" size="sm" icon="github">Open on GitHub</Button>
        </div>
        <div className="settings-row">
          <div className="label-block">
            <div className="l">Logs</div>
            <div className="sub mono">~/.local/share/prodpilot/logs</div>
          </div>
          <Button variant="secondary" size="sm" icon="folder" onClick={() => onToast?.({ kind: 'info', text: 'Opening log directory…' })}>Open</Button>
        </div>
      </div>
    </>
  );
}
