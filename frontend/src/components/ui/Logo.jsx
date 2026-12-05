import { Link } from '@/components/motion';
import { useI18n } from '@/i18n/I18nProvider';
import markSrc from '@/assets/brand/hakeem-mark.webp';
import lockupSrc from '@/assets/brand/hakeem-lockup.webp';
import wordSrc from '@/assets/brand/hakeem-wordmark.webp';
import wordLightSrc from '@/assets/brand/hakeem-wordmark-light.webp';
import { cn } from './cn';

/**
 * Brand mark (the team's logo): a map pin with a medical cross and heartbeat,
 * a person-shaped swoosh and a location ring — "care, located near you".
 */
export function LogoMark({ size = 'md', className }) {
  const lg = size === 'lg';
  return (
    <img
      src={markSrc}
      alt=""
      aria-hidden
      draggable={false}
      className={cn(
        'shrink-0 select-none object-contain drop-shadow-[0_6px_10px_rgba(3,4,94,0.18)]',
        lg ? 'h-28 w-28' : 'h-11 w-11',
        className,
      )}
    />
  );
}

/** Full logo artwork (mark + "Hakeem" + tagline in both languages) for hero-style places. */
export function LogoLockup({ className }) {
  const { t } = useI18n();
  return <img src={lockupSrc} alt={`${t('brand.name')} — ${t('brand.tagline')}`} draggable={false} className={cn('h-auto select-none', className)} />;
}

/** Logo = the mark + the "Hakeem" wordmark exactly as in the team's artwork (same in both languages); optional tagline. */
export function Logo({ to = '/', light = false, tagline = false }) {
  const { t } = useI18n();
  return (
    <Link to={to} className="group flex items-center gap-2" dir="ltr" aria-label={t('brand.name')}>
      <LogoMark className="transition-transform duration-500 ease-spring group-hover:-rotate-6 group-hover:scale-105" />
      <span className="flex flex-col items-start" dir="ltr">
        <img src={light ? wordLightSrc : wordSrc} alt="Hakeem" draggable={false} className="h-[26px] w-auto select-none" />
        {tagline && <span className={cn('mt-1.5 text-[11px] font-medium', light ? 'text-brand-200' : 'text-brand-600')} dir="auto">{t('brand.tagline')}</span>}
      </span>
    </Link>
  );
}
