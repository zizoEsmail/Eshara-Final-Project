import { cn } from './cn';
const tones = {
  neutral: 'bg-ink/5 text-ink-soft',
  brand: 'bg-brand-50 text-brand-700',
  teal: 'bg-teal-50 text-teal-700',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-danger/10 text-danger',
};
export function Badge({ tone = 'neutral', icon, children, className }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium', tones[tone], className)}>
      {icon}
      {children}
    </span>
  );
}
export function Dot({ tone }) {
  const c = {
    neutral: 'bg-ink-muted',
    brand: 'bg-brand-500',
    teal: 'bg-teal-500',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
  };
  return <span className={cn('inline-block h-2 w-2 rounded-full', c[tone])} aria-hidden />;
}
