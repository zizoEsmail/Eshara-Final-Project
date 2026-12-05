import { Outlet } from 'react-router-dom';
import { Link } from '@/components/motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { LogoLockup } from '@/components/ui';
import { AmbientBackground } from '@/components/layout/AmbientBackground';

/** Centered glass auth screen (reference: soft frosted login). */
export function AuthLayout() {
  const { t, dir } = useI18n();
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft;
  return (
    <div className="relative isolate flex min-h-screen flex-col">
      <AmbientBackground />
      <div className="p-5">
        <Link to="/" className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-brand-800 hover:bg-white/80">
          <Back className="h-4 w-4" />
          {t('nav.home')}
        </Link>
      </div>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 pb-10">
        <Link to="/" aria-label={t('brand.name')} className="mb-8 animate-fade-up">
          <LogoLockup className="w-64 sm:w-72" />
        </Link>
        <div className="w-full">
          <Outlet />
        </div>
        <p className="caps-caption mt-10 text-center">{t('auth.tagline')}</p>
      </main>
    </div>
  );
}
