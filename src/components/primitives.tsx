/**
 * Shared UI primitives — Button, IconButton, Badge, Chip, Card, Input, Select,
 * Toggle, Segmented, Tabs, ProgressBar, Logo, ProjectMark, ThemeTile.
 *
 * Ported from design's components.jsx. Every class name corresponds to a CSS
 * rule in src/styles.css; do not rename without updating CSS in lockstep.
 */
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Icon } from './icons';

type Size = 'xs' | 'sm' | 'md' | 'lg';
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps {
  variant?: Variant;
  size?: Size;
  icon?: string;
  children?: ReactNode;
  onClick?: (e: React.MouseEvent) => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  children,
  onClick,
  type = 'button',
  disabled,
  className = '',
  ...rest
}: ButtonProps) {
  const cls = `btn btn-${variant} btn-${size} ${className}`.trim();
  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled} {...rest}>
      {icon ? <Icon name={icon} size={16} /> : null}
      {children}
    </button>
  );
}

interface IconButtonProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  label: string;
  onClick?: (e: React.MouseEvent) => void;
  className?: string;
  active?: boolean;
}

export function IconButton({ name, size = 'md', label, onClick, className = '', active }: IconButtonProps) {
  const isize = size === 'lg' ? 18 : 16;
  return (
    <button
      type="button"
      className={`icon-btn icon-btn-${size} ${className}`.trim()}
      onClick={onClick}
      aria-label={label}
      title={label}
      style={active ? { background: 'var(--bg-elevated)', color: 'var(--text-primary)' } : undefined}
    >
      <Icon name={name} size={isize} />
    </button>
  );
}

interface BadgeProps {
  variant?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
  icon?: string;
  children: ReactNode;
}

export function Badge({ variant = 'neutral', icon, children }: BadgeProps) {
  return (
    <span className={`badge badge-${variant}`}>
      {icon ? <Icon name={icon} size={12} /> : null}
      {children}
    </span>
  );
}

export function Chip({ icon, children }: { icon?: string; children: ReactNode }) {
  return (
    <span className="chip">
      {icon ? <Icon name={icon} size={12} /> : null}
      {children}
    </span>
  );
}

interface CardProps {
  interactive?: boolean;
  selected?: boolean;
  className?: string;
  children: ReactNode;
  onClick?: (e: React.MouseEvent) => void;
}

export function Card({ interactive, selected, className = '', children, onClick }: CardProps) {
  const cls = `card ${interactive ? 'card-interactive' : ''} ${selected ? 'is-selected' : ''} ${className}`.trim();
  return (
    <div className={cls} onClick={onClick}>{children}</div>
  );
}

interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  icon?: string;
  mono?: boolean;
}

export function Input({ icon, mono, ...props }: InputProps) {
  if (icon) {
    return (
      <label className="input-wrap">
        <span className="input-icon"><Icon name={icon} size={14} /></span>
        <input className={`input ${mono ? 'mono' : ''}`} {...props} />
      </label>
    );
  }
  return <input className={`input ${mono ? 'mono' : ''}`} {...props} />;
}

interface SelectOption<T = string | number> {
  value: T;
  label: string;
}

interface SelectProps<T = string | number> {
  value: T;
  options: SelectOption<T>[];
  onChange?: (v: T) => void;
  width?: number | string;
}

export function Select<T extends string | number>({ value, options, onChange, width }: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);
  const current = options.find((o) => o.value === value) || options[0];
  return (
    <div ref={ref} style={{ position: 'relative', width: width || 'auto' }}>
      <button
        type="button"
        className={`select-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen((o) => !o)}
        style={{ width: '100%' }}
      >
        <span>{current?.label}</span>
        <span className="caret"><Icon name="chevronDown" size={14} /></span>
      </button>
      {open && (
        <div className="popover" style={{ top: 36, left: 0, minWidth: '100%' }}>
          {options.map((o) => (
            <div
              key={String(o.value)}
              className={`popover-item ${o.value === value ? 'is-selected' : ''}`}
              onClick={() => { onChange?.(o.value); setOpen(false); }}
            >
              <span>{o.label}</span>
              {o.value === value && <Icon name="check" size={14} className="check" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange?: (v: boolean) => void; label?: string }) {
  return (
    <span
      className={`toggle ${on ? 'on' : ''}`}
      role="switch"
      aria-checked={on}
      aria-label={label}
      tabIndex={0}
      onClick={() => onChange?.(!on)}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onChange?.(!on);
        }
      }}
    />
  );
}

interface SegmentedProps<T> {
  value: T;
  options: { value: T; label: string }[];
  onChange?: (v: T) => void;
}

export function Segmented<T extends string | number>({ value, options, onChange }: SegmentedProps<T>) {
  return (
    <div className="segmented" role="tablist">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          className={value === o.value ? 'on' : ''}
          onClick={() => onChange?.(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

interface TabsProps {
  value: string;
  options: { value: string; label: string; icon?: string }[];
  onChange?: (v: string) => void;
}

export function Tabs({ value, options, onChange }: TabsProps) {
  return (
    <div className="tabs" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          className={`tab ${value === o.value ? 'is-active' : ''}`}
          onClick={() => onChange?.(o.value)}
        >
          {o.icon ? <Icon name={o.icon} size={16} /> : null}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function ProgressBar({ indeterminate, value }: { indeterminate?: boolean; value?: number }) {
  return (
    <div className={`progress ${indeterminate ? 'indeterminate' : ''}`}>
      <i style={indeterminate ? undefined : { width: `${value || 0}%` }} />
    </div>
  );
}

export function Logo({ size = 24 }: { size?: number }) {
  return (
    <span className="logo-mark" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 1.5 22.5 12 12 22.5 1.5 12z" fill="var(--accent)" stroke="var(--accent-press)" strokeWidth="1" />
        <path
          d="M9 7v10M9 7h4.5a2.5 2.5 0 0 1 0 5H9"
          stroke="var(--text-inverse)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    </span>
  );
}

const _MARK_HUES = [
  { bg: 'oklch(0.42 0.07 38)',  fg: 'oklch(0.92 0.05 80)' },
  { bg: 'oklch(0.40 0.06 130)', fg: 'oklch(0.92 0.05 130)' },
  { bg: 'oklch(0.42 0.07 240)', fg: 'oklch(0.92 0.04 240)' },
  { bg: 'oklch(0.42 0.08 25)',  fg: 'oklch(0.92 0.05 30)' },
  { bg: 'oklch(0.42 0.06 190)', fg: 'oklch(0.92 0.05 190)' },
  { bg: 'oklch(0.42 0.07 310)', fg: 'oklch(0.92 0.05 310)' },
  { bg: 'oklch(0.42 0.07 70)',  fg: 'oklch(0.92 0.05 80)' },
];

function _hashStr(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function ProjectMark({ name, size = 18 }: { name: string; size?: number }) {
  const hue = _MARK_HUES[_hashStr(name) % _MARK_HUES.length];
  const letter = (name || '?').replace(/[^a-zA-Z0-9]/g, '').slice(0, 1).toUpperCase() || '?';
  const radius = Math.max(3, Math.round(size * 0.22));
  return (
    <span
      className="proj-mark"
      style={{
        width: size,
        height: size,
        background: hue.bg,
        color: hue.fg,
        borderRadius: radius,
        fontSize: Math.round(size * 0.55),
      }}
      aria-hidden="true"
    >{letter}</span>
  );
}

export interface ThemeDef {
  id: string;
  name: string;
  mode: 'dark' | 'light';
  bg: string;
  surface: string;
  accent: string;
  text: string;
}

export const THEMES: ThemeDef[] = [
  { id: 'foundry-dark',  name: 'Foundry Dark',  mode: 'dark',  bg: '#1A1612', surface: '#211C16', accent: '#C8924A', text: '#E8DDC8' },
  { id: 'foundry-light', name: 'Foundry Light', mode: 'light', bg: '#F2EBDB', surface: '#FBF6EB', accent: '#B68139', text: '#2A241D' },
  { id: 'slate-dark',    name: 'Slate Dark',    mode: 'dark',  bg: '#14171E', surface: '#1A1E27', accent: '#7E9CC9', text: '#DCE3F0' },
  { id: 'forest-dark',   name: 'Forest Dark',   mode: 'dark',  bg: '#141813', surface: '#1A1F19', accent: '#9DBA70', text: '#DDE5CC' },
  { id: 'carbon-dark',   name: 'Carbon Dark',   mode: 'dark',  bg: '#151515', surface: '#1C1C1C', accent: '#5DB0A6', text: '#E6E6E6' },
  { id: 'vellum-light',  name: 'Vellum Light',  mode: 'light', bg: '#ECEAEF', surface: '#F5F3F7', accent: '#8B5A8C', text: '#2C2731' },
];

interface ThemeTileProps {
  theme: ThemeDef;
  active: boolean;
  onSelect: (id: string) => void;
  size?: 'sm' | 'md';
}

interface ResizeHandleProps {
  onMouseDown: (e: React.MouseEvent) => void;
  onDoubleClick?: () => void;
  /** Visual orientation; horizontal splitter (drag left/right) is default. */
  orientation?: 'vertical' | 'horizontal';
  className?: string;
}

/** Thin column with a col-resize cursor; drag to resize parent grid columns. */
export function ResizeHandle({ onMouseDown, onDoubleClick, orientation = 'vertical', className = '' }: ResizeHandleProps) {
  return (
    <div
      className={`resize-handle resize-handle-${orientation} ${className}`.trim()}
      onMouseDown={onMouseDown}
      onDoubleClick={onDoubleClick}
      role="separator"
      aria-orientation={orientation}
      title="Drag to resize · Double-click to reset"
    />
  );
}

export function ThemeTile({ theme, active, onSelect, size = 'md' }: ThemeTileProps) {
  return (
    <button
      type="button"
      className={`theme-tile ${active ? 'is-active' : ''} theme-tile-${size}`}
      onClick={() => onSelect(theme.id)}
      aria-label={`Switch to ${theme.name}`}
      title={theme.name}
    >
      <span className="theme-tile-swatch" style={{ background: theme.bg }}>
        <span className="theme-tile-card" style={{ background: theme.surface, color: theme.text }}>
          <span className="theme-tile-bar" />
          <span className="theme-tile-dot" style={{ background: theme.accent }} />
        </span>
      </span>
      <span className="theme-tile-name">{theme.name}</span>
      {active ? <span className="theme-tile-check"><Icon name="check" size={12} /></span> : null}
    </button>
  );
}
