/**
 * Drag-to-resize hook for vertical resize handles (left/right splitter bars).
 *
 * Tracks a width in pixels, persists to localStorage, exposes a mousedown
 * starter that hooks into window-level move/up so dragging works even when
 * the cursor leaves the handle.
 *
 * Used by the main sidebar (App.tsx), project-view vtabs (ScreenProject),
 * settings vtabs (ScreenSettings), and the Git tab file/diff splitter.
 */
import { useCallback, useEffect, useState } from 'react';

interface UseDragWidthOpts {
  storageKey: string;
  min: number;
  max: number;
  defaultWidth: number;
}

export function useDragWidth({ storageKey, min, max, defaultWidth }: UseDragWidthOpts) {
  const [width, setWidth] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return defaultWidth;
      const v = parseFloat(raw);
      if (!Number.isFinite(v)) return defaultWidth;
      return Math.min(max, Math.max(min, v));
    } catch {
      return defaultWidth;
    }
  });

  useEffect(() => {
    try { localStorage.setItem(storageKey, String(width)); } catch { /* ignore */ }
  }, [storageKey, width]);

  const startDrag = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startW = width;

    const onMove = (ev: MouseEvent) => {
      const next = Math.min(max, Math.max(min, startW + (ev.clientX - startX)));
      setWidth(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, [width, min, max]);

  const reset = useCallback(() => setWidth(defaultWidth), [defaultWidth]);

  return { width, setWidth, startDrag, reset };
}
