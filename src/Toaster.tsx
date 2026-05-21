import { Icon } from './components/icons';
import { IconButton } from './components/primitives';
import type { Toast } from './lib/types';

interface Props {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

export function Toaster({ toasts, onDismiss }: Props) {
  return (
    <div className="toast-wrap" role="status" aria-live="polite">
      {toasts.map((t) => {
        const ic =
          t.kind === 'success' ? 'checkCircle' :
          t.kind === 'warn'    ? 'alertTriangle' :
          t.kind === 'err'     ? 'alertCircle' : 'info';
        return (
          <div key={t.id} className={`toast ${t.kind}`}>
            <span className="ic"><Icon name={ic} size={16} /></span>
            <span style={{ flex: 1 }}>{t.text}</span>
            <span className="x">
              <IconButton name="x" size="sm" label="Dismiss" onClick={() => onDismiss(t.id)} />
            </span>
          </div>
        );
      })}
    </div>
  );
}
