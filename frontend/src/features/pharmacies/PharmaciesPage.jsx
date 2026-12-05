import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Boxes,
  ChevronLeft,
  ChevronRight,
  Clock,
  Handshake,
  PackageCheck,
  Pill,
  Repeat2,
  Search,
  Store,
} from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { CountUp, Link } from '@/components/motion';
import { ButtonLink, cn } from '@/components/ui';
import { discoveryService } from '@/services/endpoints/discovery';
import { medicineService } from '@/services/endpoints/medicines';
import { qk } from '@/services/queryKeys';
import { FacilityDiscoveryPage } from '@/features/facilities/FacilityDiscoveryPage';
import { Bottle, Helix, Molecule, Vials } from './PharmacyArt';
import pharmacyHero from '@/assets/pharmacy-hero.webp';

/** Pharmacies landing (reference: glassy pharma research site) + the live branch finder. */
export function PharmaciesPage() {
  const { t, dir, fmtNumber } = useI18n();
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const Chevron = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const pharmacies = useQuery({
    queryKey: qk.facilities({ types: ['Pharmacy'] }),
    queryFn: () => discoveryService.facilities({ types: ['Pharmacy'] }),
  });
  const medicines = useQuery({ queryKey: qk.medicines(''), queryFn: () => medicineService.search('') });
  const list = pharmacies.data ?? [];
  const stats = [
    { icon: Store, label: t('pharmaPage.statBranches'), n: pharmacies.data ? list.length : undefined },
    { icon: Clock, label: t('pharmaPage.stat24'), n: pharmacies.data ? list.filter((f) => f.is24Hours).length : undefined },
    { icon: Pill, label: t('pharmaPage.statMedicines'), n: medicines.data?.length },
  ];
  const services = [
    { art: Molecule, icon: Search, title: 'pharmaPage.s1', body: 'pharmaPage.s1b', to: '/medicines' },
    { art: Bottle, icon: PackageCheck, title: 'pharmaPage.s2', body: 'pharmaPage.s2b', to: '/medicines' },
    { art: Vials, icon: Repeat2, title: 'pharmaPage.s3', body: 'pharmaPage.s3b', to: '/medicines' },
  ];
  const steps = [
    { icon: Search, k: 'pharmaPage.step1' },
    { icon: Store, k: 'pharmaPage.step2' },
    { icon: BadgeCheck, k: 'pharmaPage.step3' },
    { icon: PackageCheck, k: 'pharmaPage.step4' },
  ];

  return (
    <>
      {/* ── Hero ── */}
      <section className="relative -mt-[72px] overflow-hidden pt-[72px]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(46rem_26rem_at_85%_30%,rgba(144,224,239,0.75),transparent),radial-gradient(30rem_20rem_at_10%_90%,rgba(202,240,248,0.9),transparent)]"
        />
        {/* soft dotted wave like the reference */}
        <svg aria-hidden viewBox="0 0 1200 200" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full opacity-40" preserveAspectRatio="none">
          <path d="M0 140 C200 80 400 190 600 130 S1000 60 1200 120" fill="none" stroke="#90E0EF" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />
          <path d="M0 170 C250 110 450 200 650 150 S1000 100 1200 150" fill="none" stroke="#00B4D8" strokeWidth="2" strokeDasharray="2 10" strokeLinecap="round" opacity="0.6" />
        </svg>
        <div className="container-page relative grid items-center gap-8 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-20">
          <div>
            <span className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-white/80 bg-white/60 px-3 py-1 text-xs font-semibold text-brand-700 shadow-card backdrop-blur">
              <Pill className="h-3.5 w-3.5" />
              {t('pharmaPage.eyebrow')}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] text-brand-900 sm:text-5xl lg:text-[3.6rem]">
              <span className="line-mask">
                <span className="line-rise [animation-delay:100ms]">{t('pharmaPage.titleA')}</span>
              </span>
              <span className="line-mask">
                <span className="line-rise text-brand-600 [animation-delay:220ms]">{t('pharmaPage.titleB')}</span>
              </span>
            </h1>
            <p className="mt-5 max-w-lg animate-fade-up text-lg text-ink-soft [animation-delay:360ms]">{t('pharmaPage.subtitle')}</p>
            <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [animation-delay:460ms]">
              <ButtonLink to="/medicines" size="lg" className="group">
                {t('pharmaPage.ctaFind')}
                <Arrow className="h-5 w-5 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
              </ButtonLink>
              <a
                href="#pharmacy-list"
                className="btn btn-outline btn-lg"
              >
                {t('pharmaPage.ctaNearby')}
              </a>
            </div>
            <dl className="stagger mt-10 grid max-w-lg grid-cols-3 gap-3">
              {stats.map((s) => (
                <div key={s.label} className="glass rounded-2xl p-3">
                  <s.icon className="h-4 w-4 text-brand-600" />
                  <dd className="num mt-2 text-2xl font-semibold text-brand-800">
                    {s.n === undefined ? '—' : <CountUp value={s.n} format={fmtNumber} />}
                  </dd>
                  <dt className="text-xs text-ink-muted">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>

          {/* hero photo (supplied by the client), edges fade into the page */}
          <div className="hero-map-in relative mx-auto w-full max-w-2xl">
            <img
              src={pharmacyHero}
              alt=""
              width="1020"
              height="681"
              className="block h-auto w-full animate-[float_7s_ease-in-out_infinite] drop-shadow-[0_30px_40px_rgba(0,119,182,0.15)]"
            />
          </div>
        </div>
      </section>

      {/* ── Services ── */}
      <section className="reveal container-page py-14">
        <h2 className="text-3xl font-extrabold text-brand-900">{t('pharmaPage.servicesTitle')}</h2>
        <div className="stagger mt-6 grid gap-5 md:grid-cols-3">
          {services.map((s) => (
            <Link key={s.title} to={s.to} className="glass lift group block overflow-hidden rounded-[22px]">
              <div className="relative grid h-40 place-items-center overflow-hidden bg-gradient-to-br from-brand-100 via-white/70 to-brand-200/70">
                <div aria-hidden className="absolute -start-6 -top-6 h-24 w-24 rounded-full bg-white/60 blur-2xl" />
                <s.art className="relative h-32 w-auto transition-transform duration-500 ease-spring group-hover:-translate-y-1 group-hover:scale-105" />
              </div>
              <div className="flex items-center gap-4 border-t border-white/80 p-5">
                <s.icon className="h-7 w-7 shrink-0 text-brand-700" strokeWidth={1.6} />
                <span className="h-9 w-px bg-brand-200" />
                <div className="min-w-0">
                  <h3 className="font-bold text-brand-900">{t(s.title)}</h3>
                  <p className="mt-0.5 text-sm text-ink-muted">{t(s.body)}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── From search to pickup ── */}
      <section className="reveal relative overflow-hidden border-y border-white/70 bg-gradient-to-r from-brand-50/80 via-white/60 to-brand-100/70 py-12 backdrop-blur-sm">
        <svg aria-hidden viewBox="0 0 1200 160" className="pointer-events-none absolute inset-0 h-full w-full opacity-50" preserveAspectRatio="none">
          <path d="M0 110 C300 40 600 160 900 80 S1150 60 1200 70 V160 H0 Z" fill="#CAF0F8" />
        </svg>
        <div className="container-page relative">
          <h2 className="text-3xl font-extrabold text-brand-900">{t('pharmaPage.stepsTitle')}</h2>
          <ol className="stagger mt-8 grid grid-cols-2 gap-6 md:flex md:items-center md:justify-between">
            {steps.map((s, i) => (
              <li key={s.k} className="flex items-center gap-4 md:flex-1">
                <div className="flex flex-1 flex-col items-center text-center">
                  <span className="glass-strong grid h-16 w-16 place-items-center rounded-full text-brand-700 transition-transform duration-500 ease-spring hover:scale-110">
                    <s.icon className="h-7 w-7" strokeWidth={1.6} />
                  </span>
                  <span className="mt-3 font-bold text-brand-900">{t(s.k)}</span>
                  <span className="mt-1 text-xs text-ink-muted">{t(`${s.k}b`)}</span>
                </div>
                {i < steps.length - 1 && <Chevron className="hidden h-6 w-6 shrink-0 text-brand-400 md:block" />}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Live finder ── */}
      <section id="pharmacy-list" className="scroll-mt-24 pt-14">
        <div className="container-page">
          <h2 className="text-3xl font-extrabold text-brand-900">{t('pharmaPage.listTitle')}</h2>
          <p className="mt-2 text-ink-muted">{t('discovery.pharmaciesSub')}</p>
        </div>
        <FacilityDiscoveryPage kind="pharmacies" embedded />
      </section>

      {/* ── Partner CTA ── */}
      <section className="reveal container-page pb-6">
        <div className="glass relative grid items-center gap-8 overflow-hidden rounded-[28px] p-6 sm:p-10 md:grid-cols-[auto_1fr_1fr]">
          <Helix className="hidden h-56 w-auto animate-[float_8s_ease-in-out_infinite] md:block" />
          <h2 className="text-3xl font-extrabold leading-tight text-brand-900 sm:text-4xl">{t('pharmaPage.ctaTitle')}</h2>
          <div className="grid gap-3 md:border-s md:border-brand-200 md:ps-8">
            {['pharmaPage.b1', 'pharmaPage.b2', 'pharmaPage.b3'].map((k, i) => {
              const Icon = [Boxes, PackageCheck, Repeat2][i];
              return (
                <div key={k} className="flex items-center gap-3 rounded-2xl bg-white/60 px-4 py-3 text-sm font-medium text-brand-800 ring-1 ring-white/80">
                  <Icon className="h-5 w-5 text-brand-600" />
                  {t(k)}
                </div>
              );
            })}
            <div className="mt-2 flex flex-wrap gap-3">
              <ButtonLink to="/register/provider" className={cn('group flex-1')}>
                <Handshake className="h-4 w-4" />
                {t('pharmaPage.ctaJoin')}
              </ButtonLink>
              <ButtonLink to="/contact" variant="outline">
                {t('nav.contact')}
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
