import { useEffect, useState, type CSSProperties } from 'react';
import { Icon } from '../components/icons';
import {
  Badge, Button, IconButton, ResizeHandle, Segmented, ThemeTile, THEMES, Toggle,
} from '../components/primitives';
import { ipc } from '../lib/ipc';
import { useDragWidth } from '../lib/useDragWidth';
import type { Config } from '../lib/types';

type Toaster = (t: { kind: 'info' | 'success' | 'err' | 'warn'; text: string }) => void;

interface Props { onToast?: Toaster }

export function ScreenSettings({ onToast }: Props) {
  const [section, setSection] = useState('roots');
  const vtabs = useDragWidth({ storageKey: 'pp_settings_vtab_w', min: 140, max: 320, defaultWidth: 200 });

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
      <div className="settings-shell" style={{ '--settings-vtab-w': `${vtabs.width}px` } as CSSProperties}>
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

        <ResizeHandle onMouseDown={vtabs.startDrag} onDoubleClick={vtabs.reset} />

        <div className="settings-pane" style={{ paddingLeft: 'var(--space-3)' }}>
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
  const [config, setConfig] = useState<Config | null>(null);
  const [newRoot, setNewRoot] = useState('');
  const [newPattern, setNewPattern] = useState('');

  useEffect(() => {
    let cancelled = false;
    ipc.getConfig().then((c) => { if (!cancelled) setConfig(c); }).catch((e) => onToast?.({ kind: 'err', text: String(e) }));
    return () => { cancelled = true; };
  }, []);

  const save = async (next: Config) => {
    setConfig(next);
    try {
      await ipc.setConfig(next);
      onToast?.({ kind: 'success', text: 'Config saved + re-scanned.' });
    } catch (e) {
      onToast?.({ kind: 'err', text: String(e) });
    }
  };

  if (!config) {
    return (
      <div className="empty">
        <span className="spin"><Icon name="loader" size={20} /></span>
        <div className="body">Loading config…</div>
      </div>
    );
  }

  return (
    <>
      <div className="row" style={{ marginBottom: 16 }}>
        <h2 className="h2">Indexed roots</h2>
        <div style={{ flex: 1 }} />
      </div>
      <div className="settings-card" style={{ marginBottom: 16 }}>
        {config.roots.length === 0 ? (
          <div className="settings-row"><span className="muted">No roots configured.</span></div>
        ) : config.roots.map((r) => (
          <div key={r} className="settings-row">
            <Icon name="folder" size={16} style={{ color: 'var(--text-secondary)' }} />
            <div className="label-block">
              <div className="l mono">{r}</div>
              <div className="sub">indexed on refresh</div>
            </div>
            <IconButton
              name="trash"
              size="sm"
              label="Remove"
              onClick={() => save({ ...config, roots: config.roots.filter((x) => x !== r) })}
            />
          </div>
        ))}
      </div>
      <div className="settings-card" style={{ marginBottom: 32 }}>
        <div className="settings-row">
          <input
            className="input mono"
            placeholder="/absolute/path/to/parent/dir"
            value={newRoot}
            onChange={(e) => setNewRoot(e.currentTarget.value)}
            style={{ flex: 1 }}
          />
          <Button
            variant="primary"
            icon="plus"
            onClick={() => {
              const v = newRoot.trim();
              if (!v) return;
              save({ ...config, roots: [...config.roots, v] });
              setNewRoot('');
            }}
          >Add root</Button>
        </div>
      </div>

      <div className="row" style={{ marginBottom: 16 }}>
        <h3 className="h3">Ignored patterns</h3>
        <div style={{ flex: 1 }} />
      </div>
      <div className="settings-card">
        <div className="settings-row" style={{ flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {config.ignore.map((p) => (
            <span key={p} className="chip">
              {p}
              <span
                style={{ marginLeft: 4, color: 'var(--text-muted)', cursor: 'pointer', display: 'inline-flex' }}
                onClick={() => save({ ...config, ignore: config.ignore.filter((x) => x !== p) })}
              >
                <Icon name="x" size={10} />
              </span>
            </span>
          ))}
        </div>
        <div className="settings-row">
          <input
            className="input mono"
            placeholder="pattern (e.g. *-archived)"
            value={newPattern}
            onChange={(e) => setNewPattern(e.currentTarget.value)}
            style={{ flex: 1 }}
          />
          <Button
            variant="secondary"
            icon="plus"
            onClick={() => {
              const v = newPattern.trim();
              if (!v) return;
              save({ ...config, ignore: [...config.ignore, v] });
              setNewPattern('');
            }}
          >Add pattern</Button>
        </div>
      </div>
    </>
  );
}

function SettingsEditors({ onToast }: Props) {
  const KNOWN = [
    { name: 'Zed',    bin: 'zed' },
    { name: 'VS Code', bin: 'code' },
    { name: 'Helix',  bin: 'helix' },
    { name: 'Helix (hx)', bin: 'hx' },
    { name: 'nvim',   bin: 'nvim' },
    { name: 'vim',    bin: 'vim' },
  ];
  const [available, setAvailable] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<Config | null>(null);

  const detect = () => {
    setLoading(true);
    Promise.all([ipc.detectEditors(), ipc.getConfig()])
      .then(([avail, cfg]) => { setAvailable(avail); setConfig(cfg); })
      .catch((e) => onToast?.({ kind: 'err', text: String(e) }))
      .finally(() => setLoading(false));
  };
  useEffect(() => { detect(); }, []);

  const setDefault = async (bin: string) => {
    if (!config) return;
    const pref = [bin, ...config.editor_preference.filter((b) => b !== bin)];
    const next = { ...config, editor_preference: pref };
    setConfig(next);
    try {
      await ipc.setConfig(next);
      onToast?.({ kind: 'success', text: `Default editor: ${bin}` });
    } catch (e) {
      onToast?.({ kind: 'err', text: String(e) });
    }
  };

  const def = config?.editor_preference[0];

  return (
    <>
      <div className="row" style={{ marginBottom: 16 }}>
        <h2 className="h2">Editors</h2>
        <div style={{ flex: 1 }} />
        <Button variant="secondary" icon="refresh" onClick={detect}>Re-detect</Button>
      </div>
      {loading ? (
        <div className="empty">
          <span className="spin"><Icon name="loader" size={20} /></span>
          <div className="body">Probing PATH…</div>
        </div>
      ) : (
        <div className="settings-card" style={{ overflow: 'hidden' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Editor</th>
                <th>Binary</th>
                <th>Available</th>
                <th style={{ textAlign: 'right' }}>Default</th>
              </tr>
            </thead>
            <tbody>
              {KNOWN.map((e) => {
                const isAvail = available.includes(e.bin);
                return (
                  <tr key={e.bin}>
                    <td style={{ fontWeight: 500 }}>{e.name}</td>
                    <td><span className="mono" style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>{e.bin}</span></td>
                    <td>
                      {isAvail
                        ? <Badge variant="success" icon="checkCircle">on PATH</Badge>
                        : <Badge variant="neutral">not found</Badge>}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Toggle on={def === e.bin} onChange={() => isAvail && setDefault(e.bin)} label="Default" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function SettingsAgents({ onToast: _ }: Props) {
  const backends = [
    { name: 'Claude', path: '~/.claude/projects', enabled: true,  status: 'Live — readout from .jsonl files' },
    { name: 'Codex',  path: '—',                  enabled: false, status: 'Not wired yet' },
    { name: 'Aider',  path: '—',                  enabled: false, status: 'Not wired yet' },
  ];
  return (
    <>
      <div className="row" style={{ marginBottom: 16 }}>
        <h2 className="h2">Agent backends</h2>
      </div>
      <div className="settings-card">
        {backends.map((b) => (
          <div key={b.name} className="settings-row">
            <Icon name="bot" size={16} style={{ color: 'var(--text-secondary)' }} />
            <div className="label-block">
              <div className="l">{b.name}</div>
              <div className="sub mono">{b.path}</div>
              <div className="sub">{b.status}</div>
            </div>
            <Badge variant={b.enabled ? 'success' : 'neutral'}>{b.enabled ? 'Enabled' : 'Disabled'}</Badge>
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
            <div className="sub mono">github.com/srisha6505/prodpilot</div>
          </div>
        </div>
        <div className="settings-row">
          <div className="label-block">
            <div className="l">Logs</div>
            <div className="sub mono">~/.local/share/prodpilot/</div>
          </div>
          <Button variant="secondary" size="sm" icon="folder" onClick={() => onToast?.({ kind: 'info', text: 'Logs dir: ~/.local/share/prodpilot/' })}>Open</Button>
        </div>
      </div>
    </>
  );
}
