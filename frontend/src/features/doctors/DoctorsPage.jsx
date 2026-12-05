import { useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageSquareHeart,
  Star,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { CountUp, Link } from '@/components/motion';
import { cn } from '@/components/ui';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { DoctorAvatar } from '@/components/shared/DoctorAvatar';
import { DoctorDiscoveryPage } from './DoctorDiscoveryPage';
import { SpecialtyCarousel } from './SpecialtyCarousel';
import doctorsHero from '@/assets/doctors-hero.webp';

/** Doctors landing (references: hospital / clinic sites) + the live doctor finder. */
export function DoctorsPage() {
  const { t, l, dir, fmtNumber, fmtMoney } = useI18n();
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const [params, setParams] = useSearchParams();
  const rail = useRef(null);
  const all = useQuery({ queryKey: qk.doctors({ sort: 'rating' }), queryFn: () => discoveryService.doctors({ sort: 'rating' }) });
  const specs = useQuery({ queryKey: qk.specialties, queryFn: discoveryService.specialties });
  const doctors = all.data ?? [];
  const ready = Boolean(all.data && specs.data);
  const specName = (d) => l(specs.data?.find((s) => s.id === d.specialtyIds?.[0])?.name);
  const top = doctors.slice(0, 10);
  const activeSpec = Number(params.get('specialty')) || undefined;
  const specCounts = doctors.reduce((acc, d) => {
    (d.specialtyIds ?? []).forEach((id) => (acc[id] = (acc[id] ?? 0) + 1));
    return acc;
  }, {});

  const pickSpecialty = (id) => {
    const next = new URLSearchParams(params);
    if (id && id !== activeSpec) next.set('specialty', String(id));
    else next.delete('specialty');
    setParams(next, { replace: true });
    document.getElementById('doctor-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const scrollRail = (sign) => {
    const el = rail.current;
    if (!el) return;
    const step = el.clientWidth * 0.8 * sign * (dir === 'rtl' ? -1 : 1);
    el.scrollBy({ left: step, behavior: 'smooth' });
  };
  const stats = [
    { icon: Stethoscope, n: doctors.length, k: 'docPage.statDoctors' },
    { icon: CalendarCheck, n: doctors.filter((d) => d.availableToday).length, k: 'docPage.statToday' },
    { icon: Users, n: specs.data?.length ?? 0, k: 'docPage.statSpecs' },
  ];
  const perks = [
    { icon: BadgeCheck, k: 'docPage.p1', tone: 'bg-brand-50 text-brand-700 ring-brand-100' },
    { icon: CalendarCheck, k: 'docPage.p2', tone: 'bg-[#E8F7EF] text-success ring-[#CDEBDC]' },
    { icon: MessageSquareHeart, k: 'docPage.p3', tone: 'bg-[#F1EEFF] text-[#5B4BC4] ring-[#E0DAFB]' },
  ];

  return (
    <>
      {/* ── Hero ── */}
      <section className="relative -mt-[72px] overflow-hidden pt-[72px]">
        <div className="container-page grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-20">
          <div>
            <span className="inline-flex animate-fade-up items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-card ring-1 ring-white backdrop-blur">
              <Heart className="h-3.5 w-3.5" />
              {t('docPage.eyebrow')}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] text-brand-900 sm:text-5xl lg:text-[3.5rem]">
              <span className="line-mask">
                <span className="line-rise [animation-delay:100ms]">{t('docPage.titleA')}</span>
              </span>
              <span className="line-mask">
                <span className="line-rise text-brand-600 [animation-delay:220ms]">{t('docPage.titleB')}</span>
              </span>
            </h1>
            <p className="mt-5 max-w-lg animate-fade-up text-lg text-ink-soft [animation-delay:340ms]">{t('docPage.subtitle')}</p>
            <a
              href="#doctor-list"
              className="btn btn-primary group mt-8 animate-fade-up [animation-delay:440ms]"
            >
              {t('docPage.ctaFind')}
              <ArrowDown className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-y-0.5" />
            </a>
            <dl className="stagger mt-10 flex flex-wrap gap-y-4 divide-brand-200 sm:divide-x sm:rtl:divide-x-reverse">
              {stats.map((s) => (
                <div key={s.k} className="flex items-center gap-3 pe-6 sm:ps-6 sm:first:ps-0">
                  <s.icon className="h-6 w-6 text-brand-600" strokeWidth={1.6} />
                  <div>
                    <dd className="num text-2xl font-bold text-brand-900">{ready ? <CountUp value={s.n} format={fmtNumber} /> : '—'}</dd>
                    <dt className="text-xs text-ink-muted">{t(s.k)}</dt>
                  </div>
                </div>
              ))}
            </dl>
          </div>

          {/* hero photo (supplied by the client) */}
          <div className="hero-map-in relative mx-auto w-full max-w-[34rem]">
            <img src={doctorsHero} alt="" className="block h-auto w-full drop-shadow-[0_30px_40px_rgba(0,119,182,0.18)]" width="1140" height="1014" />
          </div>
        </div>
      </section>

      {/* ── Specialties: picture cards (reference: hospital services row) ── */}
      <section className="reveal container-page pb-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-brand-600">{t('docPage.specEyebrow')}</p>
            <h2 className="mt-1 text-3xl font-extrabold text-brand-900">{t('docPage.specTitle')}</h2>
          </div>
        </div>
        <SpecialtyCarousel specs={specs.data ?? []} counts={specCounts} activeSpec={activeSpec} onPick={pickSpecialty} />
      </section>

      {/* ── Top-rated doctors rail ── */}
      <section className="reveal border-y border-white/70 bg-white/40 py-14 backdrop-blur-sm">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-brand-600">{t('docPage.topEyebrow')}</p>
              <h2 className="mt-2 text-3xl font-extrabold text-brand-900">{t('docPage.topTitle')}</h2>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => scrollRail(-1)} aria-label={t('common.previous')} className="glass grid h-11 w-11 place-items-center rounded-full text-brand-800 transition hover:bg-white">
                {dir === 'rtl' ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
              </button>
              <button type="button" onClick={() => scrollRail(1)} aria-label={t('common.next')} className="glass grid h-11 w-11 place-items-center rounded-full text-brand-800 transition hover:bg-white">
                {dir === 'rtl' ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
              </button>
            </div>
          </div>
          <div ref={rail} className="-mx-2 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-2 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {top.map((d) => (
              <Link key={d.id} to={`/doctors/${d.id}`} className="glass lift group w-56 shrink-0 snap-start overflow-hidden rounded-[22px]">
                <div className="grid h-36 place-items-center bg-gradient-to-br from-brand-100 via-white/60 to-brand-200/70">
                  <span className="transition-transform duration-500 ease-spring group-hover:scale-110">
                    <DoctorAvatar d={d} size="lg" />
                  </span>
                </div>
                <div className="p-4 text-center">
                  <p className="truncate font-bold text-brand-900">
                    {t('common.dr')} {l(d.name)}
                  </p>
                  <p className="truncate text-xs text-ink-muted">{specName(d)}</p>
                  <div className="mt-2 flex items-center justify-center gap-3 text-xs">
                    <span className="flex items-center gap-1 font-semibold text-brand-800">
                      <Star className="h-3.5 w-3.5 fill-[#F5B83D] text-[#F5B83D]" />
                      {d.rating?.toFixed(1)}
                    </span>
                    {d.minFee !== undefined && <span className="text-ink-muted">{fmtMoney(d.minFee)}</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Live finder ── */}
      <section id="doctor-list" className="scroll-mt-24 pt-14">
        <div className="container-page">
          <h2 className="text-3xl font-extrabold text-brand-900">{t('docPage.listTitle')}</h2>
          <p className="mt-2 text-ink-muted">{t('discovery.doctorsSub')}</p>
        </div>
        <DoctorDiscoveryPage embedded />
      </section>

      {/* ── Why book with Hakeem ── */}
      <section className="reveal container-page pb-6">
        <div className="glass grid items-center gap-8 rounded-[28px] p-6 sm:p-10 lg:grid-cols-[1fr_1.2fr]">
          <div className="stagger grid gap-3">
            {perks.map((p) => (
              <div key={p.k} className={cn('flex items-center gap-4 rounded-2xl p-4 ring-1', p.tone)}>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/80 shadow-card">
                  <p.icon className="h-6 w-6" />
                </span>
                <div>
                  <p className="font-bold text-brand-900">{t(p.k)}</p>
                  <p className="text-xs text-ink-muted">{t(`${p.k}b`)}</p>
                </div>
              </div>
            ))}
          </div>
          <div>
            <h2 className="text-3xl font-extrabold leading-tight text-brand-900 sm:text-4xl">{t('docPage.whyTitle')}</h2>
            <p className="mt-3 max-w-lg text-ink-soft">{t('docPage.whySub')}</p>
            <a
              href="#doctor-list"
              className="btn btn-primary group mt-6"
            >
              {t('docPage.ctaBook')}
              <Arrow className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
