import { cn } from './cn';
export function Card({ className, ...rest }) {
  return <div className={cn('glass rounded-[22px]', className)} {...rest} />;
}
export function CardHeader({ title, action, subtitle }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/70 px-5 py-4">
      <div>
        <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
        {subtitle && <p className="mt-0.5 text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
