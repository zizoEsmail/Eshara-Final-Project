import { useState } from 'react';
import { Link, useNavigate } from '@/components/motion';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileText, Upload, X } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { homeFor, useAuth } from '@/features/auth/AuthProvider';
import { ALLOWED_TYPES, providerSchema } from '@/features/auth/schemas';
import { Button, ErrorState, FieldWrap, Input, Select } from '@/components/ui';
import { ApiError } from '@/types';
import { AccountTypeSwitch } from '@/features/auth/AccountTypeSwitch';
const ROLES = ['Doctor', 'FacilityManager', 'Pharmacist', 'LabManager'];
export function ProviderRegisterPage() {
  const { t, lang, fmtNumber } = useI18n();
  const { registerProvider } = useAuth();
  const nav = useNavigate();
  const [error, setError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(providerSchema),
    defaultValues: { role: 'Doctor', documents: [] },
  });
  const err = (k) => (k ? t(k) : undefined);
  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      const user = await registerProvider({ ...v, lang });
      // Account exists but is unpublished until an admin approves; the dashboard shows the pending state.
      nav(homeFor(user), { replace: true });
    } catch (e) {
      setError(e instanceof ApiError && e.status === 409 ? t('auth.emailTaken') : t('errors.generic'));
    }
  });
  return (
    <div className="animate-fade-up">
      <h1 className="text-center text-3xl font-extrabold text-brand-800">{t('auth.providerTitle')}</h1>
      <p className="mt-3 text-center text-sm text-ink-muted">{t('auth.providerSub')}</p>
      <AccountTypeSwitch value="provider" />
      <form onSubmit={onSubmit} className="mt-8 grid gap-4" noValidate>
        {error && <ErrorState message={error} />}
        <Select label={t('auth.providerRole')} {...register('role')}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {t(`roles.${r}`)}
            </option>
          ))}
        </Select>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={t('auth.fullNameAr')} dir="rtl" error={err(errors.fullNameAr?.message)} {...register('fullNameAr')} />
          <Input label={t('auth.fullNameEn')} dir="ltr" error={err(errors.fullNameEn?.message)} {...register('fullNameEn')} />
        </div>
        <Input label={t('auth.orgName')} error={err(errors.organizationName?.message)} {...register('organizationName')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={t('auth.email')} type="email" dir="ltr" error={err(errors.email?.message)} {...register('email')} />
          <Input
            label={t('common.phone')}
            type="tel"
            dir="ltr"
            placeholder="01012345678"
            error={err(errors.phone?.message)}
            {...register('phone')}
          />
        </div>
        <Input label={t('auth.licenseNo')} dir="ltr" error={err(errors.licenseNumber?.message)} {...register('licenseNumber')} />
        <Controller
          control={control}
          name="documents"
          render={({ field }) => (
            <FieldWrap label={t('auth.documents')} hint={t('auth.documentsHint')} error={err(errors.documents?.message)}>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line bg-canvas px-4 py-6 text-sm text-ink-muted transition hover:border-brand-300">
                <Upload className="h-5 w-5 text-brand-500" />
                <span className="font-medium text-ink-soft">{t('auth.documents')}</span>
                <input
                  type="file"
                  multiple
                  className="sr-only"
                  accept={ALLOWED_TYPES.join(',')}
                  onChange={(e) => {
                    field.onChange([...field.value, ...Array.from(e.target.files ?? [])]);
                    e.target.value = '';
                  }}
                />
              </label>
              {field.value.length > 0 && (
                <ul className="mt-2 grid gap-1.5">
                  {field.value.map((f, i) => (
                    <li
                      key={`${f.name}-${i}`}
                      className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm"
                    >
                      <FileText className="h-4 w-4 text-ink-muted" />
                      <span className="flex-1 truncate" dir="ltr">
                        {f.name}
                      </span>
                      <span className="num text-xs text-ink-muted">{fmtNumber(f.size / 1024 / 1024, 1)} MB</span>
                      <button
                        type="button"
                        onClick={() => field.onChange(field.value.filter((_, j) => j !== i))}
                        className="rounded p-0.5 text-ink-muted hover:text-danger"
                        aria-label={t('common.clear')}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </FieldWrap>
          )}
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
        <Button type="submit" size="lg" loading={isSubmitting}>
          {t('auth.providerBtn')}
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
