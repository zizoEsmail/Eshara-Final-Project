import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link, useNavigate } from '@/components/motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { homeFor, useAuth } from '@/features/auth/AuthProvider';
import { loginSchema } from '@/features/auth/schemas';
import { Button, ErrorState, Input } from '@/components/ui';
import { ApiError } from '@/types';
export function LoginPage() {
  const { t, dir } = useI18n();
  const [showPw, setShowPw] = useState(false);
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const { login } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState(null);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  });
  const err = (k) => (k ? t(k) : undefined);
  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      const user = await login({ email: v.email, password: v.password }, v.remember);
      const next = params.get('next');
      nav(next && next.startsWith('/') ? next : homeFor(user), { replace: true });
    } catch (e) {
      setError(e instanceof ApiError && e.status === 401 ? t('auth.invalidCredentials') : e instanceof ApiError && e.code === 'ACCOUNT_DISABLED' ? t('auth.disabled') : t('errors.generic'));
    }
  });
  return (
    <div className="animate-fade-up">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-brand-800 sm:text-4xl">{t('auth.loginTitle')}</h1>
        <p className="caps-caption mt-3">{t('auth.loginSub')}</p>
      </div>
      <form onSubmit={onSubmit} className="mt-8 grid gap-4" noValidate>
        {error && <ErrorState message={error} />}
        <Input
          aria-label={t('auth.email')}
          placeholder={t('auth.email')}
          type="email"
          autoComplete="email"
          dir="ltr"
          className="h-14 text-[15px]"
          leading={<UserRound className="h-5 w-5" />}
          error={err(errors.email?.message)}
          {...register('email')}
        />
        <Input
          aria-label={t('auth.password')}
          placeholder={t('auth.password')}
          type={showPw ? 'text' : 'password'}
          autoComplete="current-password"
          dir="ltr"
          className="h-14 text-[15px]"
          leading={<LockKeyhole className="h-5 w-5" />}
          trailing={
            <button type="button" onClick={() => setShowPw((v) => !v)} className="rounded-full p-1.5 text-ink-muted hover:bg-white/70 hover:text-brand-800" aria-label={t('auth.showPassword')} aria-pressed={showPw}>
              {showPw ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          }
          error={err(errors.password?.message)}
          {...register('password')}
        />
        <div className="flex items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-soft">
            <input type="checkbox" className="h-5 w-5 rounded-md border-white accent-[#0077B6] shadow-card" {...register('remember')} />
            {t('auth.remember')}
          </label>
          <Link to="/forgot-password" className="text-sm font-semibold text-brand-600 hover:underline">
            {t('auth.forgot')}
          </Link>
        </div>
        <Button type="submit" size="lg" loading={isSubmitting} className="group relative mt-2 w-full">
          <span>{t('auth.loginBtn')}</span>
          <span className="absolute end-2 grid h-10 w-10 place-items-center rounded-full bg-white/20 ring-1 ring-white/30 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
            <Arrow className="h-5 w-5" />
          </span>
        </Button>
      </form>
      <div className="mt-8 flex items-center gap-3">
        <span className="h-px flex-1 bg-brand-200" />
        <span className="caps-caption">{t('auth.noAccount')}</span>
        <span className="h-px flex-1 bg-brand-200" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link to="/register" className="glass rounded-2xl px-4 py-3 text-center text-sm font-semibold text-brand-800 transition hover:bg-white/85">
          {t('nav.register')}
        </Link>
        <Link to="/register/provider" className="glass rounded-2xl px-4 py-3 text-center text-sm font-semibold text-brand-800 transition hover:bg-white/85">
          {t('nav.forProviders')}
        </Link>
      </div>
    </div>
  );
}
