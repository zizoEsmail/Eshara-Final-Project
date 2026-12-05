import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpLeft,
  ArrowUpRight,
  BadgeCheck,
  CalendarClock,
  Clock,
  FileText,
  FlaskConical,
  ShieldCheck,
  Home,
  TestTubes,
  Truck,
} from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { CountUp, Link } from '@/components/motion';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { FacilityDiscoveryPage } from '@/features/facilities/FacilityDiscoveryPage';
import { CellSphere, HexCluster } from './LabArt';
import labHero from '@/assets/lab-hero.jpg';

/** Labs landing (references: lab-equipment hero + glassy clinic site) + the live lab finder. */
export function LabsPage() {
  const { t, dir, fmtNumber } = useI18n();
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const ArrowUp = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;
  const labs = useQuery({
    queryKey: qk.facilities({ types: ['Laboratory'] }),
    queryFn: () => discoveryService.facilities({ types: ['Laboratory'] }),
  });
  const list = labs.data ?? [];
  const ready = Boolean(labs.data);
  const stats = [
    { icon: FlaskConical, n: list.length, label: 'labPage.statLabs', sub: 'labPage.statLabsSub' },
    { icon: Truck, n: list.filter((f) => f.homeCollection).length, label: 'labPage.statHome', sub: 'labPage.statHomeSub' },
    { icon: Clock, n: list.filter((f) => f.isOpenNow).length, label: 'labPage.statOpen', sub: 'labPage.statOpenSub' },
  ];
  const trust = [
    { icon: BadgeCheck, k: 'labPage.t1' },
    { icon: Home, k: 'labPage.t2' },
    { icon: FileText, k: 'labPage.t3' },
    { icon: CalendarClock, k: 'labPage.t4' },
  ];
  const services = [
    { icon: TestTubes, k: 'labPage.c1' },
    { icon: Truck, k: 'labPage.c2' },
    { icon: FileText, k: 'labPage.c3' },
  ];

  return (
    <>
      {/* ── Hero ── */}
      <section className="container-page pt-8 lg:pt-12">
        <div className="glass relative overflow-hidden rounded-[32px] p-6 sm:p-10">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <p className="animate-fade-up text-sm font-semibold text-brand-600">{t('labPage.eyebrow')}</p>
              <h1 className="mt-4 text-[2.6rem] font-extrabold leading-[1.02] sm:text-6xl ltr:uppercase ltr:tracking-tight">
                {['l1', 'l2', 'l3', 'l4'].map((k, i) => (
                  <span key={k} className="line-mask">
                    <span
                      className={i % 2 ? 'line-rise text-brand-600' : 'line-rise text-brand-900'}
                      style={{ animationDelay: `${80 + i * 110}ms` }}
                    >
                      {t(`labPage.${k}`)}
                    </span>
                  </span>
                ))}
              </h1>
              <p className="mt-5 max-w-md animate-fade-up text-ink-soft [animation-delay:520ms]">{t('labPage.subtitle')}</p>
              <div className="mt-7 flex animate-fade-up flex-wrap gap-3 [animation-delay:620ms]">
                <a
                  href="#lab-list"
                  className="btn btn-outline group"
                >
                  {t('labPage.ctaFind')}
                  <span className="grid h-8 w-8 place-items-center rounded-full transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
                    <Arrow className="h-4 w-4" />
                  </span>
                </a>
                <Link
                  to="/patient/lab-results"
                  className="btn btn-dark group"
                >
                  {t('labPage.ctaResults')}
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-brand-900 transition-transform duration-300 ease-spring group-hover:rotate-45">
                    <ArrowUp className="h-4 w-4" />
                  </span>
                </Link>
              </div>

              {/* navy stats bar */}
              <dl className="stagger mt-8 grid animate-fade-up grid-cols-1 gap-4 rounded-3xl bg-gradient-to-br from-brand-800 to-[#0A1170] p-5 text-white shadow-glow [animation-delay:720ms] sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-white/15 sm:rtl:divide-x-reverse">
                {stats.map((s) => (
                  <div key={s.label} className="flex items-center gap-3 sm:px-4 sm:first:ps-0 sm:last:pe-0">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20">
                      <s.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <dd className="num text-2xl font-bold leading-none">
                        {ready ? <CountUp value={s.n} format={fmtNumber} /> : '—'}
                      </dd>
                      <dt className="mt-1 text-xs font-semibold">{t(s.label)}</dt>
                      <p className="text-[11px] text-white/60">{t(s.sub)}</p>
                    </div>
                  </div>
                ))}
              </dl>
            </div>

            {/* hero photo (supplied by the client) */}
            <div className="hero-map-in relative">
              <img
                src={labHero}
                alt=""
                width="1137"
                height="1128"
                className="block h-auto w-full rounded-[28px]"
              />
              {/* our own label, sitting in the photo's notch (left-aligned with the cut-out in both languages) */}
              <div
                className="chip-in absolute left-[3.2%] top-[5.4%] flex w-[36%] min-w-[11.5rem] items-center gap-2.5 rounded-[18px] bg-white/95 p-2.5 shadow-[0_14px_30px_-16px_rgba(3,4,94,0.45)] ring-1 ring-white backdrop-blur-md [animation-delay:900ms,1.8s] sm:gap-3 sm:p-3"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-glow sm:h-11 sm:w-11">
                  <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-bold text-brand-900 sm:text-sm">{t('labPage.badge')}</span>
                  <span className="block text-[10px] leading-snug text-ink-muted sm:text-xs">{t('labPage.badgeSub')}</span>
                </span>
              </div>
            </div>
          </div>

          {/* trust row */}
          <ul className="stagger mt-10 grid grid-cols-2 gap-4 border-t border-white/80 pt-6 lg:grid-cols-4 lg:divide-x lg:divide-brand-200/70 lg:rtl:divide-x-reverse">
            {trust.map((x) => (
              <li key={x.k} className="flex items-center justify-center gap-3 text-sm font-medium text-brand-800">
                <x.icon className="h-5 w-5 shrink-0 text-brand-600" strokeWidth={1.7} />
                {t(x.k)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Services: numbered cards ── */}
      <section className="reveal container-page py-14">
        <div className="glass relative overflow-hidden rounded-[32px] p-6 sm:p-10">
          <HexCluster className="pointer-events-none absolute -end-6 -top-6 hidden w-64 animate-[float_9s_ease-in-out_infinite] opacity-90 md:block" />
          <p className="caps-caption">{t('labPage.servicesEyebrow')}</p>
          <h2 className="mt-3 max-w-xl text-3xl font-extrabold leading-tight text-brand-900 sm:text-5xl">{t('labPage.servicesTitle')}</h2>
          <div className="stagger mt-8 grid gap-4 md:grid-cols-3">
            {services.map((s, i) => (
              <div key={s.k} className="lift rounded-[22px] border border-white/80 bg-white/60 p-6 shadow-card backdrop-blur">
                <div className="flex items-start gap-4">
                  <span className="num pt-1 text-xs font-semibold text-ink-muted">0{i + 1}</span>
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-100/80 text-brand-700 ring-1 ring-white">
                    <s.icon className="h-6 w-6" strokeWidth={1.7} />
                  </span>
                </div>
                <div className="mt-5 border-s-2 border-brand-200 ps-4">
                  <h3 className="text-lg font-bold text-brand-900">{t(s.k)}</h3>
                  <p className="mt-1 text-sm text-ink-muted">{t(`${s.k}b`)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Live finder ── */}
      <section id="lab-list" className="scroll-mt-24">
        <div className="container-page">
          <h2 className="text-3xl font-extrabold text-brand-900">{t('labPage.listTitle')}</h2>
          <p className="mt-2 text-ink-muted">{t('discovery.labsSub')}</p>
        </div>
        <FacilityDiscoveryPage kind="labs" embedded />
      </section>

      {/* ── CTA ── */}
      <section className="reveal container-page pb-6">
        <div className="relative grid items-center gap-6 overflow-hidden rounded-[32px] bg-gradient-to-br from-brand-100/90 via-white/70 to-brand-200/70 p-6 shadow-card ring-1 ring-white sm:p-10 md:grid-cols-[1.1fr_1fr]">
          <div>
            <h2 className="text-3xl font-extrabold leading-tight text-brand-900 sm:text-5xl">{t('labPage.ctaTitle')}</h2>
            <p className="mt-3 max-w-md text-ink-soft">{t('labPage.ctaSub')}</p>
            <a
              href="#lab-list"
              className="btn btn-primary group mt-7"
            >
              {t('labPage.ctaBtn')}
              <Arrow className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </a>
          </div>
          <CellSphere className="mx-auto w-56 animate-[float_8s_ease-in-out_infinite] drop-shadow-[0_30px_40px_rgba(0,119,182,0.3)] sm:w-72" />
        </div>
      </section>
    </>
  );
}
