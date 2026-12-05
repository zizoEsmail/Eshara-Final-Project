import { forwardRef } from 'react';
import { Link } from '@/components/motion';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';
const variants = {
  primary: 'btn-primary',
  dark: 'btn-dark',
  teal: 'btn-light',
  light: 'btn-light',
  secondary: 'btn-outline',
  outline: 'btn-outline',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
};
const sizes = { sm: 'btn-sm', md: '', lg: 'btn-lg' };
export function buttonClass(variant = 'primary', size = 'md', extra) {
  return cn(
    'btn',
    variants[variant],
    sizes[size],
    extra,
  );
}
export const Button = forwardRef(
  ({ variant, size, loading, icon, className, children, disabled, type = 'button', ...rest }, ref) => (
    <button ref={ref} type={type} disabled={disabled || loading} className={buttonClass(variant, size, className)} {...rest}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';
export function ButtonLink({ variant, size, className, icon, children, ...rest }) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
