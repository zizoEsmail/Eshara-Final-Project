import { CountUp, Indicator, Link, useIndicator } from '@/components/motion';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/components/ui';

/** Shared page building blocks used across the whole site (Overview / Youcare style). */

export function DashHeader({ title, accent, subtitle, actions }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-brand-800 sm:text-[28px]">
          {title}
          {accent && <span className="text-brand-600"> {accent}</span>}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardTitle({ title, action, className }) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      <h2 className="min-w-0 text-[15px] font-semibold text-brand-800">{title}</h2>
      {action}
    </div>
  );
}

export function DetailsPill({ to, children }) {
  const { t } = useI18n();
  return (
    <Link
      to={to}
      className="rounded-full border border-white/80 bg-white/60 px-3 py-1 text-xs font-semibold text-brand-700 shadow-card backdrop-blur transition hover:bg-white/90"
    >
      {children ?? t('dash.seeDetails')}
    </Link>
  );
}

/** Segmented pill tabs (like the reference's top navigation). */
export function PillTabs({ tabs, value, onChange, label }) {
  const [ref, rect] = useIndicator([value, tabs.length]);
  return (
    <div ref={ref} className="glass relative inline-flex flex-wrap gap-1 rounded-full p-1" role="tablist" aria-label={label}>
      <Indicator rect={rect} className="bg-gradient-to-r from-brand-600 to-brand-800 shadow-glow rtl:bg-gradient-to-l" />
      {tabs.map((x) => (
        <button
          key={x.id}
          role="tab"
          aria-selected={value === x.id}
          onClick={() => onChange(x.id)}
          className={cn(
            'relative z-10 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors duration-300',
            value === x.id ? 'text-white' : 'text-ink-muted hover:bg-white/70 hover:text-brand-800',
          )}
        >
          {x.label}
          {x.count !== undefined && (
            <span className={cn('num rounded-full px-1.5 text-[11px]', value === x.id ? 'bg-white/20' : 'bg-brand-50 text-brand-700')}>{x.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Compact stat card: icon bubble, big light number, label. */
export function MiniStat({ icon: Icon, label, value, tone = 'default' }) {
  const { fmtNumber } = useI18n();
  return (
    <div
      className={cn(
        'stat-tile flex items-center gap-4 rounded-[20px] p-4 shadow-card',
        tone === 'primary' ? 'bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-glow' : 'glass',
      )}
    >
      <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full', tone === 'primary' ? 'bg-white/20 ring-1 ring-white/30' : 'bg-white/80 text-brand-700 shadow-card ring-1 ring-white')}>
        <Icon className="h-5 w-5" />
      </span>
      <span>
        <span className={cn('num block text-3xl font-light leading-none', tone === 'primary' ? 'text-white' : 'text-brand-800')}>
          <CountUp value={value} format={fmtNumber} />
        </span>
        <span className={cn('mt-1 block text-xs font-medium', tone === 'primary' ? 'text-white/80' : 'text-ink-muted')}>{label}</span>
      </span>
    </div>
  );
}

/** Highlighted blue gradient card (like "Next visit"). Children are laid out inside `bodyClassName`. */
export function FeatureCard({ className, bodyClassName, children }) {
  return (
    <div className={cn('relative overflow-hidden rounded-[22px] bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-glow ring-1 ring-white/20', className)}>
      <div aria-hidden className="pointer-events-none absolute -end-14 -top-14 h-44 w-44 rounded-full border-[22px] border-white/10" />
      <div className={cn('relative', bodyClassName)}>{children}</div>
    </div>
  );
}

/** Round icon bubble used beside section titles and list rows. */
export function IconBubble({ icon: Icon, tone = 'light', className }) {
  return (
    <span
      className={cn(
        'grid h-10 w-10 shrink-0 place-items-center rounded-full',
        tone === 'primary' ? 'bg-gradient-to-br from-brand-600 to-brand-800 text-white' : tone === 'onDark' ? 'bg-white/15 text-white ring-1 ring-white/25' : 'bg-white/80 text-brand-700 shadow-card ring-1 ring-white text-brand-700',
        className,
      )}
    >
      <Icon className="h-[18px] w-[18px]" />
    </span>
  );
}
