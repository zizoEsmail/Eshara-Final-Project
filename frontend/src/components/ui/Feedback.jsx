import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { cn } from './cn';
export function Spinner({ className }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-brand-500', className)} aria-hidden />;
}
export function Skeleton({ className }) {
  return <div className={cn('animate-shimmer rounded-xl bg-[linear-gradient(90deg,rgba(3,4,94,0.05)_0%,rgba(255,255,255,0.7)_50%,rgba(3,4,94,0.05)_100%)] bg-[length:200%_100%]', className)} />;
}
export function EmptyState({ title, body, action, icon }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      <div className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand-600">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <p className="font-semibold text-ink">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-ink-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export function ErrorState({ message, onRetry, retryLabel }) {
  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger"
      role="alert"
    >
      <AlertTriangle className="h-4 w-4 shrink-0" />
      <span className="flex-1">{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="font-semibold underline underline-offset-2">
          {retryLabel ?? 'Retry'}
        </button>
      )}
    </div>
  );
}
export function Alert({ tone = 'info', children, icon }) {
  const t = {
    info: 'border-brand-100 bg-brand-50 text-brand-800',
    warning: 'border-warning/20 bg-warning/5 text-[#8A5A0B]',
    success: 'border-success/20 bg-success/5 text-success',
  }[tone];
  return (
    <div className={cn('flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm', t)}>
      {icon}
      <div className="flex-1">{children}</div>
    </div>
  );
}
