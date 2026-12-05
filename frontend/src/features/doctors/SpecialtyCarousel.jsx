import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/components/ui';
import { prefersReducedMotion } from '@/components/motion';
import { SpecialtyArt } from '@/components/shared/SpecialtyArt';
import { specialtyIconFor } from '@/components/shared/specialtyIcon';

const INTERVAL = 3000;

/**
 * Three-up rotating carousel: one specialty in focus in the middle, its neighbours
 * faded on each side. Advances automatically (pauses on hover / focus / reduced motion);
 * a side card can be clicked to bring it to the middle, the middle one filters doctors.
 */
export function SpecialtyCarousel({ specs, counts, activeSpec, onPick }) {
  const { t, l, dir, fmtNumber } = useI18n();
  const n = specs.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const rtl = dir === 'rtl';
  const Next = rtl ? ArrowLeft : ArrowRight;

  const go = useCallback((step) => setIndex((i) => (n ? (i + step + n) % n : 0)), [n]);

  // keep the active filter in the middle when it changes from elsewhere
  useEffect(() => {
    const i = specs.findIndex((s) => s.id === activeSpec);
    if (i >= 0) setIndex(i);
  }, [activeSpec, specs]);

  useEffect(() => {
    if (paused || n < 2 || prefersReducedMotion()) return undefined;
    const id = setInterval(() => go(1), INTERVAL);
    return () => clearInterval(id);
  }, [paused, n, go]);

  if (!n) return <div className="mt-8 h-[27rem] animate-pulse rounded-[28px] bg-white/50" />;

  /** shortest signed distance from the middle card, e.g. -1 = left neighbour */
  const offsetOf = (i) => {
    let d = i - index;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    return d;
  };

  return (
    <div
      className="relative mt-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(rtl ? -1 : 1);
        if (e.key === 'ArrowLeft') go(rtl ? 1 : -1);
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label={t('docPage.specTitle')}
    >
      <div className="relative mx-auto h-[21rem] max-w-5xl overflow-hidden sm:h-[27rem]">
        {specs.map((s, i) => {
          const off = offsetOf(i);
          const abs = Math.abs(off);
          const centre = off === 0;
          const Icon = specialtyIconFor(s);
          // physical direction: in RTL the "next" card sits on the left
          const x = (rtl ? -off : off) * 68;
          return (
            <button
              key={s.id}
              type="button"
              tabIndex={abs <= 1 ? 0 : -1}
              aria-hidden={abs > 1}
              aria-current={centre ? 'true' : undefined}
              onClick={() => (centre ? onPick(s.id) : setIndex(i))}
              className={cn(
                'group absolute left-1/2 top-0 w-[78%] max-w-[30rem] rounded-[26px] bg-white p-2 text-center shadow-pop ring-1 transition-[transform,opacity,filter] duration-700 ease-soft sm:w-[56%]',
                centre ? 'z-30' : abs === 1 ? 'z-20' : 'z-10',
                activeSpec === s.id ? 'ring-2 ring-brand-500' : 'ring-white',
              )}
              style={{
                transform: `translateX(calc(-50% + ${x}%)) scale(${centre ? 1 : abs === 1 ? 0.8 : 0.65})`,
                opacity: centre ? 1 : abs === 1 ? 0.35 : 0,
                filter: centre ? 'none' : 'saturate(0.7)',
                pointerEvents: abs > 1 ? 'none' : undefined,
              }}
            >
              <span className="block overflow-hidden rounded-[20px]">
                <SpecialtyArt
                  name={s.name.en}
                  className={cn('block aspect-[5/3] w-full transition-transform duration-[1.2s] ease-soft', centre && 'group-hover:scale-105')}
                />
              </span>
              <span
                className={cn(
                  'relative z-10 mx-auto -mt-8 grid h-16 w-16 place-items-center rounded-full ring-[6px] ring-white transition duration-500',
                  centre ? 'bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-glow' : 'bg-white text-brand-700 shadow-card',
                )}
              >
                <Icon className="h-7 w-7" strokeWidth={1.7} />
              </span>
              <span className="block px-3 pt-2 text-xl font-extrabold text-brand-900">{l(s.name)}</span>
              <span className="flex items-center justify-center gap-2 pb-4 pt-1 text-sm text-ink-muted">
                {t('docPage.specDoctors', { n: fmtNumber(counts[s.id] ?? 0) })}
                {centre && (
                  <span className="inline-flex items-center gap-1 font-semibold text-brand-600">
                    · {t('docPage.specView')}
                    <Next className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* controls */}
      <div className="mt-4 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label={t('common.previous')}
          className="glass grid h-11 w-11 place-items-center rounded-full text-brand-800 transition hover:bg-white"
        >
          {rtl ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </button>
        <div className="flex max-w-[60vw] flex-wrap justify-center gap-1.5">
          {specs.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={l(s.name)}
              className={cn(
                'h-2 rounded-full transition-all duration-500 ease-soft',
                i === index ? 'w-7 bg-brand-600' : 'w-2 bg-brand-200 hover:bg-brand-300',
              )}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label={t('common.next')}
          className="glass grid h-11 w-11 place-items-center rounded-full text-brand-800 transition hover:bg-white"
        >
          {rtl ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
        </button>
      </div>
    </div>
  );
}
