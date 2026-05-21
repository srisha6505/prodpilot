import { useMemo, useState } from 'react';
import { Icon } from '../components/icons';
import { Badge, Button, IconButton, Select, Toggle } from '../components/primitives';
import { MOCK_REDUNDANCY, type RedundancyRow } from '../lib/mock';

type Sort = { key: 'name' | 'versions' | 'projects' | 'disk' | 'savings'; dir: 'asc' | 'desc' };

interface Props {
  onToast?: (t: { kind: 'info' | 'success'; text: string }) => void;
}

export function ScreenRedundancy({ onToast }: Props) {
  const [lang, setLang]     = useState('all');
  const [sev, setSev]       = useState('any');
  const [skewOnly, setSkew] = useState(false);
  const [sort, setSort]     = useState<Sort>({ key: 'disk', dir: 'desc' });
  const [openRow, setOpenRow] = useState<string | null>(null);

  const sortBy = (key: Sort['key']) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));
  };

  const rows = useMemo(() => {
    let list = MOCK_REDUNDANCY.slice();
    if (skewOnly) list = list.filter((r) => r.skew);
    if (sev !== 'any') list = list.filter((r) => r.severity === sev);
    list.sort((a, b) => {
      const dir = sort.dir === 'asc' ? 1 : -1;
      if (sort.key === 'name')     return a.name.localeCompare(b.name) * dir;
      if (sort.key === 'versions') return (a.versionCount - b.versionCount) * dir;
      if (sort.key === 'projects') return (a.projectCount - b.projectCount) * dir;
      if (sort.key === 'disk') {
        const parse = (s: string) => parseFloat(s) * (s.includes('GB') ? 1024 : 1);
        return (parse(a.disk) - parse(b.disk)) * dir;
      }
      if (sort.key === 'savings') {
        const parse = (s: string) => (s === '—' ? 0 : parseFloat(s) * (s.includes('GB') ? 1024 : 1));
        return (parse(a.savings) - parse(b.savings)) * dir;
      }
      return 0;
    });
    return list;
  }, [lang, sev, skewOnly, sort]);

  const sortIcon = (key: Sort['key']) =>
    sort.key === key ? (sort.dir === 'asc' ? <Icon name="chevronUp" size={10} /> : <Icon name="chevronDown" size={10} />) : null;

  const headerCell = (label: string, key: Sort['key'], opts: { right?: boolean } = {}) => (
    <th onClick={() => sortBy(key)} style={{ cursor: 'pointer', textAlign: opts.right ? 'right' : 'left' }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        {label}{sortIcon(key)}
      </span>
    </th>
  );

  const currentRow: RedundancyRow | undefined = rows.find((r) => r.name === openRow);

  return (
    <div>
      <h1 className="h1" style={{ marginBottom: 16 }}>Cross-project Redundancy</h1>

      <div className="banner-card">
        <div className="stat">
          <span className="label">Total deps on disk</span>
          <span className="value">12.4 GB</span>
        </div>
        <div style={{ width: 1, alignSelf: 'stretch', background: 'var(--border-subtle)' }} />
        <div className="stat savings">
          <span className="label">Potential savings</span>
          <span className="value">3.8 GB</span>
        </div>
        <div style={{ width: 1, alignSelf: 'stretch', background: 'var(--border-subtle)' }} />
        <div className="stat">
          <span className="label">Skewed packages</span>
          <span className="value" style={{ color: 'var(--warn)' }}>4</span>
        </div>
        <div style={{ flex: 1 }} />
        <Button variant="secondary" icon="refresh">Re-scan</Button>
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
                      <span className="mono">{r.versionCount} versions</span>
                    </span>
                  ) : (
                    <span className="mono">{r.versions} <span style={{ color: 'var(--text-muted)' }}>({r.projectCount})</span></span>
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
              {currentRow.versionCount} versions installed across {currentRow.projectCount} projects.
              Reclaim <span style={{ color: 'var(--ok)' }}>{currentRow.savings}</span> by aligning.
            </div>
            <div className="settings-card" style={{ marginBottom: 16 }}>
              {(currentRow.detail || [{ v: currentRow.versions, projects: currentRow.projects }]).map((d, i) => (
                <div key={i} className="settings-row">
                  <span className="mono" style={{ minWidth: 80, color: 'var(--text-primary)' }}>{d.v}</span>
                  <span style={{ flex: 1, color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>{d.projects.join(', ')}</span>
                  <Badge variant="neutral">{d.projects.length} projects</Badge>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              Suggested action: align all to <span className="mono" style={{ color: 'var(--text-primary)' }}>{currentRow.detail?.[0]?.v || currentRow.versions}</span> to reclaim <span style={{ color: 'var(--ok)' }}>{currentRow.savings}</span>.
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
