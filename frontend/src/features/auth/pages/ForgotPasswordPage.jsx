import { useState } from 'react';
import { Link } from '@/components/motion';
import { Mail, MailCheck } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { authService } from '@/services/endpoints/auth';
import { Button, ErrorState, Input } from '@/components/ui';

export function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const valid = /^\S+@\S+\.\S+$/.test(email.trim());
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(false);
    try { await authService.forgotPassword(email); setSent(true); } catch { setError(true); } finally { setLoading(false); }
  };
  return (
    <div className="animate-fade-up">
      <h1 className="text-center text-3xl font-extrabold text-brand-800">{t('auth.forgotTitle')}</h1>
      <p className="mt-3 text-center text-sm text-ink-muted">{t('auth.forgotSub')}</p>
      {sent ? (
        <div className="mt-8 rounded-2xl bg-brand-50 p-6 text-center">
          <MailCheck className="mx-auto h-8 w-8 text-brand-600" />
          <p className="mt-3 font-semibold">{t('auth.resetSent')}</p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8 grid gap-4" noValidate>
          {error && <ErrorState message={t('errors.generic')} />}
          <Input label={t('auth.email')} type="email" dir="ltr" leading={<Mail className="h-4 w-4" />} value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" size="lg" disabled={!valid} loading={loading}>{t('auth.sendLink')}</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/login" className="font-semibold text-brand-600 hover:underline">{t('auth.backToLogin')}</Link></p>
    </div>
  );
}
