import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarX } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { Skeleton, cn } from '@/components/ui';
import { addDays, dateKey, startOfDay } from '@/utils/time';
const DAYS_AHEAD = 14;
/** Day strip + computed time slots for one doctor assignment. Used by booking and rescheduling. */
export function SlotPicker({ assignment, value, onChange }) {
  const { t, dict, fmtTime, fmtDate } = useI18n();
  const today = useMemo(() => startOfDay(new Date()), []);
  const days = useMemo(() => Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i)), [today]);
  const workDays = new Set(assignment.schedules.map((s) => s.dayOfWeek));
  const [day, setDay] = useState(() => days.find((d) => workDays.has(d.getDay())) ?? today);
  const slots = useQuery({
    queryKey: qk.slots(assignment.id, dateKey(day)),
    queryFn: () => discoveryService.slots(assignment.id, day),
    refetchInterval: 30_000,
  });
  const free = slots.data?.filter((s) => s.available) ?? [];
  return (
    <div>
      <p className="field-label">{t('booking.chooseDate')}</p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2" role="listbox" aria-label={t('booking.chooseDate')}>
        {days.map((d, i) => {
          const works = workDays.has(d.getDay());
          const selected = dateKey(d) === dateKey(day);
          return (
            <button
              key={d.toISOString()}
              role="option"
              aria-selected={selected}
              disabled={!works}
              onClick={() => {
                setDay(d);
                onChange(null);
              }}
              className={cn(
                'flex w-16 shrink-0 flex-col items-center rounded-xl border px-2 py-2.5 text-center transition',
                selected
                  ? 'border-brand-700 bg-brand-700 text-white'
                  : works
                    ? 'border-line bg-white hover:border-brand-300'
                    : 'cursor-not-allowed border-transparent bg-canvas text-ink-muted/60',
              )}
            >
              <span className="text-[11px] font-medium">
                {i === 0 ? t('booking.today') : i === 1 ? t('booking.tomorrow') : dict.daysShort[d.getDay()]}
              </span>
              <span className="num mt-0.5 text-lg font-bold">{d.getDate()}</span>
              <span className="text-[10px] opacity-80">{fmtDate(d, { month: 'short' })}</span>
            </button>
          );
        })}
      </div>

      <p className="field-label mt-4">{t('booking.chooseTime')}</p>
      {slots.isLoading ? (
        <Skeleton className="h-24" />
      ) : free.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl bg-canvas px-4 py-5 text-sm text-ink-muted">
          <CalendarX className="h-4 w-4" />
          {t('booking.noSlots')}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5" role="listbox" aria-label={t('booking.chooseTime')}>
          {slots.data?.map((s) => (
            <button
              key={s.start}
              role="option"
              aria-selected={value === s.start}
              disabled={!s.available}
              onClick={() => onChange(s.start)}
              className={cn(
                'num rounded-lg border py-2 text-sm font-semibold transition',
                value === s.start
                  ? 'border-teal-700 bg-teal-600 text-white'
                  : s.available
                    ? 'border-line bg-white hover:border-teal-400'
                    : 'cursor-not-allowed border-transparent bg-canvas text-ink-muted/50 line-through',
              )}
            >
              {fmtTime(s.start)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
