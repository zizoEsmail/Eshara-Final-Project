import { useState } from 'react';
import { Link, useNavigate } from '@/components/motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { registerSchema } from '@/features/auth/schemas';
import { Button, ErrorState, Input } from '@/components/ui';
import { ApiError } from '@/types';
import { AccountTypeSwitch } from '@/features/auth/AccountTypeSwitch';
export function RegisterPage() {
  const { t, lang } = useI18n();
  const { register: signUp } = useAuth();
  const nav = useNavigate();
  const [error, setError] = useState(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(registerSchema) });
  const err = (k) => (k ? t(k) : undefined);
  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      await signUp({
        fullNameAr: v.fullNameAr,
        fullNameEn: v.fullNameEn,
        email: v.email,
        phone: v.phone,
        password: v.password,
        lang,
      });
      nav('/patient', { replace: true });
    } catch (e) {
      setError(e instanceof ApiError && e.status === 409 ? t('auth.emailTaken') : t('errors.generic'));
    }
  });
  return (
    <div className="animate-fade-up">
      <h1 className="text-center text-3xl font-extrabold text-brand-800">{t('auth.registerTitle')}</h1>
      <p className="mt-3 text-center text-sm text-ink-muted">{t('auth.registerSub')}</p>
      <AccountTypeSwitch value="patient" />
      <form onSubmit={onSubmit} className="mt-8 grid gap-4" noValidate>
        {error && <ErrorState message={error} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('auth.fullNameAr')}
            dir="rtl"
            autoComplete="name"
            error={err(errors.fullNameAr?.message)}
            {...register('fullNameAr')}
          />
          <Input label={t('auth.fullNameEn')} dir="ltr" error={err(errors.fullNameEn?.message)} {...register('fullNameEn')} />
        </div>
        <Input
          label={t('auth.email')}
          type="email"
          dir="ltr"
          autoComplete="email"
          error={err(errors.email?.message)}
          {...register('email')}
        />
        <Input
          label={t('common.phone')}
          type="tel"
          dir="ltr"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="01012345678"
          hint={t('auth.phoneHint')}
          error={err(errors.phone?.message)}
          {...register('phone')}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('auth.password')}
            type="password"
            dir="ltr"
            autoComplete="new-password"
            error={err(errors.password?.message)}
            {...register('password')}
          />
          <Input
            label={t('auth.confirmPassword')}
            type="password"
            dir="ltr"
            autoComplete="new-password"
            error={err(errors.confirmPassword?.message)}
            {...register('confirmPassword')}
          />
        </div>
        <p className="text-xs text-ink-muted">{t('auth.terms')}</p>
        <Button type="submit" size="lg" loading={isSubmitting}>
          {t('auth.registerBtn')}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted">
        {t('auth.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:underline">
          {t('nav.login')}
        </Link>
      </p>
    </div>
  );
}
