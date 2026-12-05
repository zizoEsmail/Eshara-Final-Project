import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link, useNavigate } from '@/components/motion';
import { useI18n } from '@/i18n/I18nProvider';
import { authService } from '@/services/endpoints/auth';
import { Button, ErrorState, Input } from '@/components/ui';
import { apiErrorText } from '@/utils/apiError';

export function ResetPasswordPage() {
  const { t } = useI18n();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const strong = pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(null);
    try { await authService.resetPassword(token, pw); nav('/login', { replace: true }); } catch (err) { setError(apiErrorText(t, err)); } finally { setLoading(false); }
  };
  return (
    <div className="animate-fade-up">
      <h1 className="text-center text-3xl font-extrabold text-brand-800">{t('auth.resetTitle')}</h1>
      <form onSubmit={submit} className="mt-8 grid gap-4" noValidate>
        {!token && <ErrorState message={t('errors.invalidToken')} />}
        {error && <ErrorState message={error} />}
        <Input label={t('auth.password')} type="password" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} error={pw && !strong ? t('auth.v.password') : undefined} />
        <Input label={t('auth.confirmPassword')} type="password" dir="ltr" value={pw2} onChange={(e) => setPw2(e.target.value)} error={pw2 && pw2 !== pw ? t('auth.v.match') : undefined} />
        <Button type="submit" size="lg" disabled={!token || !strong || pw !== pw2} loading={loading}>{t('auth.resetBtn')}</Button>
      </form>
      <p className="mt-6 text-center text-sm"><Link to="/login" className="font-semibold text-brand-600 hover:underline">{t('auth.backToLogin')}</Link></p>
    </div>
  );
}
