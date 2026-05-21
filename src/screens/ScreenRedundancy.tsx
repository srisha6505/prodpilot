import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../components/icons';
import { Badge, Button, IconButton, Select, Toggle } from '../components/primitives';
import { ipc } from '../lib/ipc';
import type { RedundancyEntry, RedundancyReport } from '../lib/types';

type Sort = { key: 'name' | 'versions' | 'projects' | 'disk' | 'savings'; dir: 'asc' | 'desc' };
type Toaster = (t: { kind: 'info' | 'success' | 'err'; text: string }) => void;

interface Props {
  onToast?: Toaster;
}

export function ScreenRedundancy({ onToast }: Props) {
  const [lang, setLang]     = useState('all');
  const [sev, setSev]       = useState('any');
  const [skewOnly, setSkew] = useState(false);
  const [sort, setSort]     = useState<Sort>({ key: 'disk', dir: 'desc' });
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [report, setReport] = useState<RedundancyReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true);
    setError(null);
    ipc.getRedundancyReport()
      .then((r) => setReport(r))
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const sortBy = (key: Sort['key']) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));
  };

  const rows = useMemo<RedundancyEntry[]>(() => {
    if (!report) return [];
    let list = report.entries.slice();
    if (skewOnly) list = list.filter((r) => r.skew);
    if (sev !== 'any') list = list.filter((r) => r.severity === sev);
    const parseBytes = (s: string) => {
      if (s === '—') return 0;
      const num = parseFloat(s) || 0;
      if (s.includes('GB')) return num * 1024 * 1024;
      if (s.includes('MB')) return num * 1024;
      return num;
    };
    list.sort((a, b) => {
      const dir = sort.dir === 'asc' ? 1 : -1;
      if (sort.key === 'name')     return a.name.localeCompare(b.name) * dir;
      if (sort.key === 'versions') return (a.version_count - b.version_count) * dir;
      if (sort.key === 'projects') return (a.project_count - b.project_count) * dir;
      if (sort.key === 'disk')     return (parseBytes(a.disk) - parseBytes(b.disk)) * dir;
      if (sort.key === 'savings')  return (parseBytes(a.savings) - parseBytes(b.savings)) * dir;
      return 0;
    });
    return list;
  }, [report, lang, sev, skewOnly, sort]);

  const sortIcon = (key: Sort['key']) =>
    sort.key === key ? (sort.dir === 'asc' ? <Icon name="chevronUp" size={10} /> : <Icon name="chevronDown" size={10} />) : null;

  const headerCell = (label: string, key: Sort['key'], opts: { right?: boolean } = {}) => (
    <th onClick={() => sortBy(key)} style={{ cursor: 'pointer', textAlign: opts.right ? 'right' : 'left' }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        {label}{sortIcon(key)}
      </span>
    </th>
  );

  const currentRow: RedundancyEntry | undefined = rows.find((r) => r.name === openRow);

  return (
    <div>
      <h1 className="h1" style={{ marginBottom: 16 }}>Cross-project Redundancy</h1>

      <div className="banner-card">
        <div className="stat">
          <span className="label">Total deps on disk</span>
          <span className="value">{report?.total_disk ?? '—'}</span>
        </div>
        <div style={{ width: 1, alignSelf: 'stretch', background: 'var(--border-subtle)' }} />
        <div className="stat savings">
          <span className="label">Potential savings</span>
          <span className="value">{report?.total_savings ?? '—'}</span>
        </div>
        <div style={{ width: 1, alignSelf: 'stretch', background: 'var(--border-subtle)' }} />
        <div className="stat">
          <span className="label">Skewed packages</span>
          <span className="value" style={{ color: 'var(--warn)' }}>{report?.skew_count ?? 0}</span>
        </div>
        <div style={{ flex: 1 }} />
        <Button variant="secondary" icon="refresh" onClick={() => { load(); onToast?.({ kind: 'info', text: 'Re-scanning all projects…' }); }}>Re-scan</Button>
      </div>

      <div className="filter-row">
        <Select
          width={150}
          value={lang}
          onChange={setLang}
          options={[
            { value: 'all',  label: 'All langs' },
            { value: 'py',   label: 'Python' },
            { value: 'node', label: 'Node' },
            { value: 'rust', label: 'Rust' },
          ]}
        />
        <Select
          width={170}
          value={sev}
          onChange={setSev}
          options={[
            { value: 'any',  label: 'Severity: any' },
            { value: 'high', label: 'Severity: high' },
            { value: 'med',  label: 'Severity: medium' },
            { value: 'low',  label: 'Severity: low' },
          ]}
        />
        <label className="row gap-2" style={{ marginLeft: 8, cursor: 'pointer', userSelect: 'none' }}>
          <Toggle on={skewOnly} onChange={setSkew} label="Show skew only" />
          <span style={{ fontSize: 'var(--text-base)' }}>Show skew only</span>
        </label>
      </div>

      {loading ? (
        <div className="empty">
          <span className="spin"><Icon name="loader" size={20} /></span>
          <div className="body">Walking every project's installed packages…</div>
        </div>
      ) : error ? (
        <div className="empty">
          <Icon name="alertCircle" size={32} style={{ color: 'var(--err)' }} />
          <div className="title">Redundancy scan failed</div>
          <div className="body mono">{error}</div>
        </div>
      ) : rows.length === 0 ? (
        <div className="empty">
          <Icon name="layers" size={32} />
          <div className="title">No installed packages found</div>
          <div className="body">
            No <span className="mono">.venv</span>, <span className="mono">Cargo.lock</span>, or <span className="mono">node_modules</span> across any indexed project yet.
          </div>
        </div>
      ) : (
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <table className="table">
            <thead>
              <tr>
                {headerCell('Package', 'name')}
                {headerCell('Versions', 'versions')}
                <th>Projects</th>
                {headerCell('Disk', 'disk', { right: true })}
                {headerCell('Savings', 'savings', { right: true })}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className={r.skew ? 'is-skew' : ''} style={{ cursor: 'pointer' }} onClick={() => setOpenRow(r.name)}>
                  <td><span className="mono">{r.name}</span></td>
                  <td>
                    {r.skew ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--warn)' }}>
                        <Icon name="alertTriangle" size={14} />
                        <span className="mono">{r.version_count} versions</span>
                      </span>
                    ) : (
                      <span className="mono">{r.versions} <span style={{ color: 'var(--text-muted)' }}>({r.project_count})</span></span>
                    )}
                  </td>
                  <td>
                    <span className="ellipsis" style={{ display: 'inline-block', maxWidth: 360, color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
                      {r.projects.slice(0, 3).join(', ')}
                      {r.projects.length > 3 ? `, +${r.projects.length - 3}` : ''}
                    </span>
                  </td>
                  <td className="num right">{r.disk}</td>
                  <td className="num right">
                    {r.savings === '—' ? <span className="muted">—</span> : <span style={{ color: 'var(--ok)' }}>{r.savings}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {currentRow && (
        <div className="scrim" onClick={() => setOpenRow(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="title-row">
              <Icon name="alertTriangle" size={18} style={{ color: 'var(--warn)' }} />
              <h2 className="h3">Version skew — <span className="mono">{currentRow.name}</span></h2>
              <span className="x">
                <IconButton name="x" size="sm" label="Close" onClick={() => setOpenRow(null)} />
              </span>
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-body)', marginBottom: 16 }}>
              {currentRow.version_count} version{currentRow.version_count === 1 ? '' : 's'} installed across {currentRow.project_count} project{currentRow.project_count === 1 ? '' : 's'}.
              {currentRow.savings !== '—' && (
                <> Reclaim <span style={{ color: 'var(--ok)' }}>{currentRow.savings}</span> by aligning.</>
              )}
            </div>
            <div className="settings-card" style={{ marginBottom: 16 }}>
              {currentRow.detail.map((d, i) => (
                <div key={i} className="settings-row">
                  <span className="mono" style={{ minWidth: 80, color: 'var(--text-primary)' }}>{d.v || '—'}</span>
                  <span style={{ flex: 1, color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>{d.projects.join(', ')}</span>
                  <Badge variant="neutral">{d.projects.length} project{d.projects.length === 1 ? '' : 's'}</Badge>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              {currentRow.skew
                ? <>Suggested action: align all to <span className="mono" style={{ color: 'var(--text-primary)' }}>{currentRow.detail[0]?.v || currentRow.versions}</span>{currentRow.savings !== '—' && <> to reclaim <span style={{ color: 'var(--ok)' }}>{currentRow.savings}</span></>}.</>
                : <>No skew — all projects on the same version.</>}
            </div>
            <div className="footer">
              <Button variant="ghost" onClick={() => setOpenRow(null)}>Cancel</Button>
              <Button variant="secondary">Copy command</Button>
              <Button
                variant="primary"
                onClick={() => { setOpenRow(null); onToast?.({ kind: 'success', text: `Alignment plan generated for ${currentRow.name}.` }); }}
              >
                Generate plan
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
