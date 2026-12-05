import { useState } from 'react';
import { CountUp, Indicator, Link, useIndicator, useNavigate } from '@/components/motion';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpLeft,
  ArrowUpRight,
  MapPinned,
  Pill,
  Search,
  Stethoscope,
  ArrowLeft,
  ArrowRight,
  Clock,
  Heart,
  HeartPulse,
  ShieldCheck,
} from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { DEFAULT_ORIGIN as TANTA_CENTER } from '@/utils/geo';
import { ButtonLink, Card, Skeleton, cn } from '@/components/ui';
import { FacilityCard } from '@/components/shared/FacilityCard';
import { DoctorAvatar } from '@/components/shared/DoctorAvatar';
import { MapView } from '@/components/maps/MapView';
import svcCheckups from '@/assets/home/svc-checkups.jpg';
import svcDiagnostics from '@/assets/home/svc-diagnostics.jpg';
import svcPharmacy from '@/assets/home/svc-pharmacy.jpg';
import doctorCta from '@/assets/home/doctor-cta.webp';
const HOME_SERVICES = [
  { k: 's1', to: '/doctors', icon: Stethoscope, img: svcCheckups },
  { k: 's2', to: '/labs', icon: HeartPulse, img: svcDiagnostics },
  { k: 's3', to: '/pharmacies', icon: Pill, img: svcPharmacy },
];
const HOME_FEATURES = [
  { k: 'f1', icon: ShieldCheck, tone: 'bg-[#EAF3FF] ring-[#D9E9FF]', iconTone: 'text-brand-600' },
  { k: 'f2', icon: Clock, tone: 'bg-[#EAF7EE] ring-[#D5EEDD]', iconTone: 'text-success' },
  { k: 'f3', icon: Heart, tone: 'bg-[#F1EEFC] ring-[#E3DDF8]', iconTone: 'text-[#6D4BC9]' },
];
export function LandingPage() {
  const { t, l, dir, fmtNumber } = useI18n();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [scope, setScope] = useState('doctors');
  const [scopeRef, scopeRect] = useIndicator([scope]);
  const Arrow = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;
  const Next = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const [titleA, ...titleB] = t('landing.title').split(/(?<=[،,])\s*/);
  const { data: nearby, isLoading } = useQuery({
    queryKey: qk.facilities({ landing: true }),
    queryFn: () => discoveryService.facilities({ origin: TANTA_CENTER, openNow: true, radiusKm: 5 }),
  });
  const { data: specs } = useQuery({ queryKey: qk.specialties, queryFn: discoveryService.specialties });
  const { data: allFacilities } = useQuery({
    queryKey: qk.facilities({ all: true }),
    queryFn: () => discoveryService.facilities({}),
  });
  const { data: allDoctors } = useQuery({ queryKey: qk.doctors({ all: true }), queryFn: () => discoveryService.doctors({}) });
  const openCount = (allFacilities ?? []).filter((f) => f.isOpenNow).length;
  const featuredDoctor = (allDoctors ?? []).find((d) => d.availableToday && d.status === 'Available');
  const stats = [
    { n: allDoctors?.length, k: 'landing.stats.doctors' },
    { n: allFacilities?.length, k: 'landing.stats.facilities' },
    { n: allFacilities?.filter((f) => f.type === 'Pharmacy').length, k: 'landing.stats.pharmacies' },
    { n: specs?.length, k: 'landing.stats.specialties' },
  ];
  const submit = (e) => {
    e.preventDefault();
    const term = encodeURIComponent(q.trim());
    nav(scope === 'doctors' ? `/doctors?q=${term}` : scope === 'medicines' ? `/medicines?q=${term}` : `/hospitals?q=${term}`);
  };
  const scopes = [
    { id: 'doctors', k: 'nav.doctors' },
    { id: 'medicines', k: 'nav.medicines' },
    { id: 'facilities', k: 'nav.hospitals' },
  ];
  return (
    <>
      {/* Hero */}
      <section className="relative -mt-[72px] overflow-hidden pt-[72px]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_26rem_at_90%_-10%,#90E0EF,transparent),radial-gradient(36rem_22rem_at_0%_100%,#CAF0F8,transparent)] opacity-70"
        />
        <div className="container-page relative grid items-center gap-10 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <span className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
              <MapPinned className="h-3.5 w-3.5" />
              {t('landing.eyebrow')}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] text-brand-900 sm:text-5xl lg:text-[3.4rem]">
              <span className="line-mask">
                <span className="line-rise [animation-delay:120ms]">{titleA}</span>
              </span>
              {titleB.length > 0 && (
                <span className="line-mask">
                  <span className="line-rise font-light text-brand-600 [animation-delay:240ms]">{titleB.join(' ')}</span>
                </span>
              )}
            </h1>
            <p className="mt-5 max-w-xl animate-fade-up text-lg text-ink-soft [animation-delay:380ms]">{t('landing.subtitle')}</p>

            <form onSubmit={submit} className="glass-strong mt-8 animate-fade-up rounded-[28px] p-2 transition-shadow duration-500 focus-within:shadow-glow [animation-delay:480ms]">
              <div ref={scopeRef} className="relative flex gap-1 px-1 pb-2" role="tablist" aria-label={t('landing.searchIn')}>
                <Indicator rect={scopeRect} className="bg-brand-800 shadow-glow" />
                {scopes.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={scope === s.id}
                    onClick={() => setScope(s.id)}
                    className={cn(
                      'relative z-10 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors duration-300',
                      scope === s.id ? 'text-white' : 'text-ink-muted hover:bg-white/70',
                    )}
                  >
                    {t(s.k)}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={t('landing.searchPlaceholder')}
                    className="h-12 w-full rounded-full bg-white/60 pe-4 ps-12 text-[15px] shadow-inset outline-none placeholder:text-ink-muted focus:ring-4 focus:ring-brand-200/50"
                    aria-label={t('common.search')}
                  />
                </div>
                <button
                  type="submit"
                  aria-label={t('common.search')}
                  className="btn-shine group grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-glow transition duration-300 ease-spring hover:scale-105 active:scale-95"
                >
                  <Search className="h-5 w-5 transition-transform duration-300 ease-spring group-hover:rotate-12" />
                </button>
              </div>
            </form>

            <div className="mt-4 flex animate-fade-up flex-wrap items-center gap-2 text-sm [animation-delay:600ms]">
              <span className="text-ink-muted">{t('landing.quick')}:</span>
              {specs?.slice(0, 5).map((s) => (
                <Link
                  key={s.id}
                  to={`/doctors?specialty=${s.id}`}
                  className="glass rounded-full px-3 py-1 text-ink-soft transition duration-300 ease-spring hover:-translate-y-0.5 hover:bg-white/85 hover:text-brand-700"
                >
                  {l(s.name)}
                </Link>
              ))}
            </div>
          </div>

          <div className="hero-map-in relative hidden h-[440px] lg:block">
            <Card className="absolute inset-0 z-10 overflow-hidden !rounded-[28px] p-1.5">
              <MapView
                className="h-full w-full"
                points={(allFacilities ?? [])
                  .filter((f) => !f.parentFacilityId)
                  .map((f) => ({ id: f.id, position: f.location, type: f.type, label: l(f.name) }))}
                origin={TANTA_CENTER}
              />
            </Card>
            <span className="chip-in absolute end-5 top-5 z-[30] inline-flex [animation-delay:900ms,1.6s] items-center gap-2 rounded-full bg-white/85 px-3.5 py-2 text-xs font-semibold text-brand-800 shadow-pop backdrop-blur-md">
              <span className="live-dot h-2 w-2 rounded-full bg-success" />
              <span className="num">
                <CountUp value={openCount} format={fmtNumber} />
              </span> {t('common.open')}
            </span>
            {featuredDoctor && (
              <Link
                to={`/doctors/${featuredDoctor.id}`}
                className="chip-in group absolute -bottom-5 start-6 z-[30] flex items-center gap-3 rounded-2xl border border-white/70 bg-white/85 py-2.5 pe-2.5 ps-3 shadow-pop backdrop-blur-md transition-colors hover:bg-white [animation-delay:1.1s,2.2s]"
              >
                <span className="scale-[0.7] -m-2.5"><DoctorAvatar d={featuredDoctor} morph /></span>
                <span className="text-sm">
                  <span className="block font-semibold text-brand-800">{t('common.dr')} {l(featuredDoctor.name)}</span>
                  <span className="flex items-center gap-1.5 text-xs font-medium text-success">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" />
                    {t('discovery.availableToday')}
                  </span>
                </span>
                <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-800 text-white transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1"><Arrow className="h-4 w-4" /></span>
              </Link>
            )}
          </div>
        </div>
        <div className="stagger container-page relative grid grid-cols-2 gap-px overflow-hidden border-t border-line sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.k} className="py-5 text-center">
              <p className="num text-4xl font-light text-brand-800">{s.n === undefined ? '—' : <CountUp value={s.n} format={fmtNumber} />}</p>
              <p className="text-sm text-ink-muted">{t(s.k)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Services (reference: "We offer a wide range of unique services") */}
      <section className="reveal bg-[#F2F7FD] py-16">
        <div className="container-page">
          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-end">
            <div>
              <p className="flex items-center gap-3 text-xs font-semibold text-brand-600 ltr:uppercase ltr:tracking-[0.18em]">
                <span className="h-px w-8 bg-brand-600" />
                {t('home2.svcEyebrow')}
              </p>
              <h2 className="mt-3 max-w-xl text-3xl font-extrabold leading-tight text-brand-900 sm:text-[2.6rem]">{t('home2.svcTitle')}</h2>
            </div>
            <p className="max-w-sm text-ink-soft lg:justify-self-end">{t('home2.svcSub')}</p>
          </div>
          <div className="stagger mt-10 grid gap-6 md:grid-cols-3">
            {HOME_SERVICES.map((s) => (
              <Link key={s.k} to={s.to} className="lift group flex flex-col rounded-[22px] bg-white p-5 shadow-card ring-1 ring-white">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-600">
                  <s.icon className="h-7 w-7" strokeWidth={1.8} />
                </span>
                <h3 className="mt-4 text-lg font-bold text-brand-900">{t(`home2.${s.k}`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t(`home2.${s.k}b`)}</p>
                <div className="relative mt-5 overflow-hidden rounded-2xl">
                  <img src={s.img} alt="" loading="lazy" className="aspect-[17/10] w-full object-cover transition-transform duration-700 ease-soft group-hover:scale-105" />
                  <span className="absolute bottom-3 end-3 grid h-10 w-10 place-items-center rounded-full bg-brand-600 text-white shadow-glow ring-4 ring-white/70 transition-transform duration-300 ease-spring group-hover:scale-110">
                    <Next className="h-5 w-5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link
              to="/services"
              className="btn btn-primary group"
            >
              {t('home2.seeMore')}
              <Next className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* Why Hakeem (reference: feature pills + heading + doctor) */}
      <section className="reveal overflow-hidden pt-14">
        <div className="container-page grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr_1fr]">
          <div className="stagger grid gap-4">
            {HOME_FEATURES.map((f) => (
              <div key={f.k} className={cn('flex items-center gap-4 rounded-[26px] p-4 ring-1', f.tone)}>
                <span className={cn('grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white shadow-card', f.iconTone)}>
                  <f.icon className="h-6 w-6" strokeWidth={1.8} />
                </span>
                <div>
                  <p className="font-bold text-brand-900">{t(`home2.${f.k}`)}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{t(`home2.${f.k}b`)}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="pb-14 lg:pb-0">
            <h2 className="text-3xl font-extrabold leading-tight text-brand-900 sm:text-4xl">{t('home2.whyTitle')}</h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-soft">{t('home2.whySub')}</p>
            <Link
              to="/about"
              className="btn btn-primary group mt-7"
            >
              {t('home2.learnMore')}
              <Next className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </Link>
          </div>
          <div className="relative self-end">
            <img src={doctorCta} alt="" loading="lazy" className="mx-auto block w-full max-w-md drop-shadow-[0_30px_40px_rgba(0,119,182,0.15)]" />
          </div>
        </div>
      </section>

      {/* Open nearby */}
      <section className="reveal container-page py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-brand-900">{t('landing.nearbyTitle')}</h2>
          <ButtonLink to="/hospitals" variant="outline" size="sm">
            {t('common.viewAll')}
          </ButtonLink>
        </div>
        <div className="stagger mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-44" />)
            : nearby?.slice(0, 6).map((f) => (
                <div key={f.id} className="relative">
                  <FacilityCard f={f} />
                </div>
              ))}
        </div>
      </section>

      {/* Providers CTA */}
      <section className="reveal container-page mt-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 to-brand-800 px-8 py-12 text-white sm:px-12">
          <div aria-hidden className="absolute -end-20 -top-20 h-72 w-72 rounded-full border-[36px] border-brand-400/20" />
          <div className="relative max-w-xl">
            <h2 className="text-2xl font-bold sm:text-3xl">{t('landing.providerTitle')}</h2>
            <p className="mt-3 text-white/75">{t('landing.providerSub')}</p>
            <ButtonLink to="/register/provider" variant="teal" size="lg" className="group mt-6 pe-2">
              {t('landing.providerCta')}
              <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-800 text-white transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
                <Arrow className="h-4 w-4" />
              </span>
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
