import { useEffect, type ReactNode } from 'react';
import { Icon } from './Icon';

/** Hoja inferior modal, cómoda con una mano. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Cerrar" className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="sheet-up relative w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl bg-surface border-t border-line px-4 pt-3 pb-[calc(var(--safe-bottom)+16px)]">
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-line" />
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button aria-label="Cerrar" onClick={onClose} className="h-9 w-9 grid place-items-center rounded-full bg-surface-2">
            <Icon name="x" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
