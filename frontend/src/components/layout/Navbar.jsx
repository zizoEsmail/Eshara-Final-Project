import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Indicator, Link, NavLink, useIndicator } from '@/components/motion';
import { BriefcaseMedical, Building2, Cross, FlaskConical, Home, Hospital, Info, LayoutGrid, Mail, Menu, Pill, Siren, Stethoscope, X } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { ButtonLink, Logo, cn } from '@/components/ui';
import { UserMenu } from './UserMenu';

/** App links — shown in the navbar once the user is signed in (also used by the footer). */
export const PUBLIC_NAV = [
  { to: '/doctors', key: 'nav.doctors', icon: Stethoscope },
  { to: '/hospitals', key: 'nav.hospitals', icon: Hospital },
  { to: '/clinics', key: 'nav.clinics', icon: Building2 },
  { to: '/labs', key: 'nav.labs', icon: FlaskConical },
  { to: '/pharmacies', key: 'nav.pharmacies', icon: Cross },
  { to: '/medicines', key: 'nav.medicines', icon: Pill },
];

/** Website links — shown to visitors who are not signed in. */
export const GUEST_NAV = [
  { to: '/', key: 'nav.home', icon: Home, end: true },
  { to: '/services', key: 'nav.services', icon: LayoutGrid },
  { to: '/about', key: 'nav.about', icon: Info },
  { to: '/contact', key: 'nav.contact', icon: Mail },
];

/** Semi-transparent (frosted glass) navbar; links depend on whether the user is signed in. */
export function Navbar() {
  const { t } = useI18n();
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = isAuthenticated ? PUBLIC_NAV : GUEST_NAV;
  const [navRef, navRect] = useIndicator([pathname, isAuthenticated]);
  const linkCls = ({ isActive }) =>
    cn(
      'relative z-10 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[15px] font-medium transition-colors duration-300',
      isActive ? 'text-white' : 'text-brand-800/80 hover:bg-brand-800/5 hover:text-brand-800',
    );

  return (
    <header
      className={cn(
        'vt-header sticky top-0 z-40 border-b backdrop-blur-xl backdrop-saturate-150 transition-colors',
        scrolled ? 'border-white/60 bg-white/70 shadow-card' : 'border-white/40 bg-white/40',
      )}
    >
      <div className="mx-auto flex h-[72px] w-full max-w-[1840px] items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav ref={navRef} className="relative ms-6 hidden items-center gap-1 xl:flex" aria-label="Main">
          <Indicator rect={navRect} className="bg-gradient-to-r from-brand-700 to-brand-800 shadow-glow" />
          {links.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={linkCls}>
              <n.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
              {t(n.key)}
            </NavLink>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1.5">
          <Link
            to="/emergency"
            className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-danger hover:bg-danger/5 md:inline-flex"
          >
            <Siren className="h-4 w-4" />
            {t('nav.emergency')}
          </Link>
          {isAuthenticated ? (
            <UserMenu />
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              {/* providers register separately (documents + admin approval) — a quiet link, not a third button */}
              <Link
                to="/register/provider"
                className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-800/5 lg:inline-flex"
              >
                <BriefcaseMedical className="h-4 w-4" />
                {t('nav.forProviders')}
              </Link>
              <ButtonLink to="/login" variant="ghost" className="!text-brand-800 hover:!bg-brand-800/5">
                {t('nav.login')}
              </ButtonLink>
              <ButtonLink to="/register">{t('nav.register')}</ButtonLink>
            </div>
          )}
          <button
            className="rounded-full p-2 text-brand-800 hover:bg-brand-800/5 xl:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={t('common.menu')}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="origin-top animate-scale-in border-t border-white/60 bg-white/90 backdrop-blur-xl xl:hidden">
          <nav className="mx-auto grid w-full max-w-[1840px] gap-1 px-4 py-3 sm:px-6 lg:px-8" aria-label="Mobile">
            {links.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={(a) => cn(linkCls(a), a.isActive && 'bg-brand-800')}>
                <n.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                {t(n.key)}
              </NavLink>
            ))}
            <NavLink to="/emergency" className="rounded-full px-4 py-2 text-sm font-semibold text-danger">
              {t('nav.emergency')}
            </NavLink>
            {!isAuthenticated && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <ButtonLink to="/login" variant="outline">{t('nav.login')}</ButtonLink>
                <ButtonLink to="/register">{t('nav.register')}</ButtonLink>
                <Link to="/register/provider" className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-800/5">
                  <BriefcaseMedical className="h-4 w-4" />
                  {t('footer.joinProvider')}
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
