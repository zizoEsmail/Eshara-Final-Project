import { Star } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
export function Rating({ value, count, size = 'sm' }) {
  const { t, fmtNumber } = useI18n();
  return (
    <span className={`inline-flex items-center gap-1 ${size === 'md' ? 'text-sm' : 'text-xs'} text-ink-soft`}>
      <Star className={`${size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5'} fill-amber-400 text-amber-400`} aria-hidden />
      <span className="num font-semibold text-ink">{fmtNumber(value, 1)}</span>
      {count !== undefined && <span className="text-ink-muted">({t('common.reviews', { n: fmtNumber(count) })})</span>}
    </span>
  );
}
