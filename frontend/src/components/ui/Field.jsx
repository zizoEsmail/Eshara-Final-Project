import { forwardRef } from 'react';
import { cn } from './cn';
export function FieldWrap({ label, error, hint, children, htmlFor, className }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="field-label">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}
export const Input = forwardRef(({ label, error, hint, leading, trailing, className, id, ...rest }, ref) => {
  const fid = id ?? rest.name;
  return (
    <FieldWrap label={label} error={error} hint={hint} htmlFor={fid}>
      <div className="relative">
        {leading && (
          <span className="pointer-events-none absolute inset-y-0 start-4 flex items-center text-ink-muted">{leading}</span>
        )}
        <input
          ref={ref}
          id={fid}
          aria-invalid={Boolean(error)}
          className={cn('field-input', leading && 'ps-11', trailing && 'pe-11', error && '!border-danger/60', className)}
          {...rest}
        />
        {trailing && <span className="absolute inset-y-0 end-3 flex items-center">{trailing}</span>}
      </div>
    </FieldWrap>
  );
});
Input.displayName = 'Input';
export const Select = forwardRef(({ label, error, className, id, children, ...rest }, ref) => {
  const fid = id ?? rest.name;
  return (
    <FieldWrap label={label} error={error} htmlFor={fid}>
      <select ref={ref} id={fid} className={cn('field-input pe-8', className)} {...rest}>
        {children}
      </select>
    </FieldWrap>
  );
});
Select.displayName = 'Select';
export const Textarea = forwardRef(({ label, error, className, id, ...rest }, ref) => {
  const fid = id ?? rest.name;
  return (
    <FieldWrap label={label} error={error} htmlFor={fid}>
      <textarea ref={ref} id={fid} className={cn('field-input min-h-[88px]', className)} {...rest} />
    </FieldWrap>
  );
});
Textarea.displayName = 'Textarea';
export function Toggle({ checked, onChange, label }) {
  return (
    <label className="inline-flex cursor-pointer select-none items-center gap-2 text-sm text-ink-soft">
      <span className="relative inline-flex">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-5 w-9 rounded-full bg-line transition peer-checked:bg-gradient-to-r peer-checked:from-brand-600 peer-checked:to-brand-800 shadow-inset peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400" />
        <span className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all duration-300 ease-spring start-0.5 peer-checked:start-[18px]" />
      </span>
      {label}
    </label>
  );
}
