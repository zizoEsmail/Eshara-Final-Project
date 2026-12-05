import { BriefcaseMedical, User } from 'lucide-react';
import { Link } from '@/components/motion';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/components/ui';

/**
 * Patient / provider choice at the top of both sign-up pages.
 * Each option is its own page: patients sign up directly, providers upload documents
 * and wait for an admin — the server never lets a public sign-up pick a role.
 */
export function AccountTypeSwitch({ value }) {
  const { t } = useI18n();
  const opts = [
    { id: 'patient', to: '/register', icon: User, label: t('auth.asPatient') },
    { id: 'provider', to: '/register/provider', icon: BriefcaseMedical, label: t('auth.asProvider') },
  ];
  return (
    <div className="mt-6">
      <div role="tablist" aria-label={t('auth.accountType')} className="grid grid-cols-2 gap-1 rounded-full bg-white/60 p-1 ring-1 ring-white/80 backdrop-blur">
        {opts.map((o) => (
          <Link
            key={o.id}
            to={o.to}
            role="tab"
            aria-selected={value === o.id}
            replace
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-semibold transition',
              value === o.id ? 'bg-gradient-to-r from-brand-700 to-brand-800 text-white shadow-glow' : 'text-brand-800 hover:bg-white/80',
            )}
          >
            <o.icon className="h-4 w-4" />
            {o.label}
          </Link>
        ))}
      </div>
      {value === 'provider' && <p className="mt-2 text-center text-xs text-ink-muted">{t('auth.providerNote')}</p>}
    </div>
  );
}
