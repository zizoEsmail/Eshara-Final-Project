import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
/** Accessible dialog using the native <dialog> element (focus trap + Esc handled by the browser). */
export function Modal({ open, onClose, title, children }) {
  const ref = useRef(null);
  const { t } = useI18n();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="glass-strong w-[min(92vw,30rem)] rounded-[28px] p-0 text-ink backdrop:bg-brand-900/25 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between border-b border-white/70 px-6 py-4">
        <h2 className="text-base font-semibold">{title}</h2>
        <button onClick={onClose} className="rounded-md p-1 text-ink-muted hover:bg-ink/5" aria-label={t('common.close')}>
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="px-6 py-5">{open && children}</div>
    </dialog>
  );
}
