import { ArrowLeft, ArrowRight, ArrowUp, Building2, HeartPulse, LifeBuoy, Mail, MapPin, Phone, Siren, Stethoscope } from 'lucide-react';
import { Link } from '@/components/motion';
import { useI18n } from '@/i18n/I18nProvider';
import { Logo } from '@/components/ui';
import { PUBLIC_NAV } from './Navbar';

function Column({ title, children }) {
  return (
    <div>
      <h3 className="text-sm font-bold text-white">{title}</h3>
      <span aria-hidden className="mt-2 block h-0.5 w-8 rounded-full bg-gradient-to-r from-brand-400 to-transparent rtl:bg-gradient-to-l" />
      <ul className="mt-4 grid gap-2.5 text-sm">{children}</ul>
    </div>
  );
}

function FooterLink({ to, children, icon: Icon }) {
  return (
    <li>
      <Link to={to} className="group inline-flex items-center gap-2 text-white/65 transition-colors hover:text-white">
        {Icon ? (
          <Icon className="h-4 w-4 text-brand-300/70 transition-colors group-hover:text-brand-300" />
        ) : (
          <span className="h-1 w-1 rounded-full bg-brand-400/60 transition-all duration-300 ease-spring group-hover:w-3 group-hover:bg-brand-300" />
        )}
        {children}
      </Link>
    </li>
  );
}

export function Footer() {
  const { t, dir } = useI18n();
  const Next = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-32">
      {/* call-to-action card floating over the top edge */}
      <div className="container-page relative z-10 -mb-20">
        <div className="relative overflow-hidden rounded-[28px] bg-white p-6 shadow-pop ring-1 ring-white sm:p-8">
          <div aria-hidden className="absolute -end-16 -top-16 h-48 w-48 rounded-full bg-brand-100" />
          <div aria-hidden className="absolute -bottom-20 end-24 h-40 w-40 rounded-full bg-brand-50" />
          <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-glow">
                <HeartPulse className="h-7 w-7" />
              </span>
              <div>
                <h2 className="text-xl font-extrabold text-brand-900 sm:text-2xl">{t('footer.ctaTitle')}</h2>
                <p className="mt-1 text-sm text-ink-muted">{t('footer.ctaSub')}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/doctors"
                className="btn btn-primary group"
              >
                <Stethoscope className="h-4 w-4" />
                {t('footer.ctaDoctor')}
                <Next className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
              </Link>
              <a
                href="tel:123"
                className="btn btn-danger"
              >
                <Siren className="h-4 w-4" />
                {t('footer.ctaEmergency')} <span className="num">123</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* main footer */}
      <div className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-[#06097A] to-[#0A1170] pt-32 text-white">
        <div aria-hidden className="absolute -start-24 top-10 h-72 w-72 rounded-full border-[40px] border-white/[0.04]" />
        <div aria-hidden className="absolute -bottom-32 -end-16 h-96 w-96 rounded-full border-[56px] border-brand-400/10" />
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.06] [background-image:radial-gradient(#90E0EF_1px,transparent_1px)] [background-size:22px_22px]"
        />

        <div className="container-page relative grid gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          {/* brand */}
          <div>
            <Logo light tagline />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/65">{t('footer.about')}</p>
            <ul className="mt-6 grid gap-3 text-sm text-white/75">
              <li className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 ring-1 ring-white/10">
                  <MapPin className="h-4 w-4 text-brand-300" />
                </span>
                {t('footer.location')}
              </li>
              <li>
                <Link to="/contact" className="flex items-center gap-3 transition-colors hover:text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 ring-1 ring-white/10">
                    <Mail className="h-4 w-4 text-brand-300" />
                  </span>
                  {t('footer.writeUs')}
                </Link>
              </li>
              <li>
                <a href="tel:123" className="flex items-center gap-3 transition-colors hover:text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-danger/20 ring-1 ring-danger/30">
                    <Phone className="h-4 w-4 text-[#FF8A8A]" />
                  </span>
                  {t('footer.ambulance')} <span className="num font-semibold text-white">123</span>
                </a>
              </li>
            </ul>
          </div>

          <Column title={t('footer.explore')}>
            {PUBLIC_NAV.map((n) => (
              <FooterLink key={n.to} to={n.to}>
                {t(n.key)}
              </FooterLink>
            ))}
          </Column>

          <Column title={t('footer.company')}>
            <FooterLink to="/about">{t('nav.about')}</FooterLink>
            <FooterLink to="/services">{t('nav.services')}</FooterLink>
            <FooterLink to="/contact">{t('nav.contact')}</FooterLink>
            <FooterLink to="/emergency">{t('nav.emergency')}</FooterLink>
          </Column>

          <Column title={t('footer.providers')}>
            <FooterLink to="/register/provider" icon={Building2}>
              {t('footer.joinProvider')}
            </FooterLink>
            <FooterLink to="/login" icon={LifeBuoy}>
              {t('footer.providerLogin')}
            </FooterLink>
            <li className="mt-2 rounded-2xl bg-white/[0.06] p-4 text-xs leading-relaxed text-white/60 ring-1 ring-white/10">
              {t('footer.providerNote')}
            </li>
          </Column>
        </div>

        {/* bottom bar */}
        <div className="relative border-t border-white/10">
          <div className="container-page flex flex-col items-center justify-between gap-3 py-5 text-xs text-white/50 sm:flex-row">
            <p>{t('footer.rights', { year })}</p>
            <p className="text-center">{t('footer.disclaimer')}</p>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="group inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 font-semibold text-white/80 ring-1 ring-white/10 transition hover:bg-white/15 hover:text-white"
            >
              {t('footer.top')}
              <ArrowUp className="h-3.5 w-3.5 transition-transform duration-300 ease-spring group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
