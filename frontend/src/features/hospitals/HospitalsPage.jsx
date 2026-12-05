import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Heart,
  Hospital,
  Layers,
  MapPinned,
  Navigation,
  Phone,
  Siren,
  Star,
  Stethoscope,
} from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { CountUp, Link } from '@/components/motion';
import { ButtonLink } from '@/components/ui';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { specialtyIcon } from '@/components/shared/specialtyIcon';
import { FacilityDiscoveryPage } from '@/features/facilities/FacilityDiscoveryPage';
import hospitalHeroLtr from '@/assets/hospital-hero.jpg';
import hospitalHeroRtl from '@/assets/hospital-hero-rtl.jpg';

/** Hospitals landing (references: modern hospital websites) + the live hospital finder. */
export function HospitalsPage() {
  const { t, l, dir, fmtNumber } = useI18n();
  // the building faces the text: mirrored (lettering removed) for right-to-left layouts
  const hospitalHero = dir === 'rtl' ? hospitalHeroRtl : hospitalHeroLtr;
  const hospitals = useQuery({
    queryKey: qk.facilities({ types: ['Hospital'] }),
    queryFn: () => discoveryService.facilities({ types: ['Hospital'] }),
  });
  const specs = useQuery({ queryKey: qk.specialties, queryFn: discoveryService.specialties });
  const list = hospitals.data ?? [];
  const ready = Boolean(hospitals.data);
  const deptCount = new Set(list.flatMap((h) => (h.departments ?? []).map((d) => d.name.en))).size;
  const avgRating = list.length ? list.reduce((s, h) => s + (h.rating ?? 0), 0) / list.length : 0;
  const stats = [
    { icon: Hospital, n: list.length, k: 'hospPage.statHospitals' },
    { icon: Siren, n: list.filter((h) => h.hasEmergency).length, k: 'hospPage.statEmergency' },
    { icon: Layers, n: deptCount, k: 'hospPage.statDepartments' },
    { icon: Star, n: avgRating, k: 'hospPage.statRating', rating: true },
  ];
  const features = [
    { icon: Siren, k: 'hospPage.f1' },
    { icon: Building2, k: 'hospPage.f2' },
    { icon: BadgeCheck, k: 'hospPage.f3' },
    { icon: Navigation, k: 'hospPage.f4' },
  ];
  const checks = ['hospPage.c1', 'hospPage.c2', 'hospPage.c3', 'hospPage.c4'];

  return (
    <>
      {/* ── Hero ── */}
      <section className="relative -mt-[72px] pt-[72px]">
        <div className="relative overflow-hidden bg-[#EEF4FB]">
          <img
            src={hospitalHero}
            alt=""
            className="hero-map-in absolute inset-y-0 end-0 hidden h-full w-[62%] object-cover object-left lg:block rtl:object-right"
          />
          {/* fade the building into the page on the text side */}
          <div
            aria-hidden
            className="absolute inset-y-0 start-0 hidden w-[62%] bg-gradient-to-r from-[#EEF4FB] from-55% to-transparent lg:block rtl:bg-gradient-to-l"
          />
          <div aria-hidden className="absolute inset-x-0 bottom-0 hidden h-24 bg-gradient-to-t from-[#EEF4FB] to-transparent lg:block" />
          <div className="container-page relative grid min-h-[520px] items-center py-14 lg:grid-cols-[1fr_1fr]">
            <div className="max-w-xl">
              <span className="inline-flex animate-fade-up items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-card ring-1 ring-white backdrop-blur">
                <Heart className="h-3.5 w-3.5" />
                {t('hospPage.eyebrow')}
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] text-brand-900 sm:text-5xl lg:text-[3.5rem]">
                <span className="line-mask">
                  <span className="line-rise [animation-delay:100ms]">{t('hospPage.titleA')}</span>
                </span>
                <span className="line-mask">
                  <span className="line-rise text-brand-600 [animation-delay:220ms]">{t('hospPage.titleB')}</span>
                </span>
              </h1>
              <p className="mt-5 animate-fade-up text-lg text-ink-soft [animation-delay:340ms]">{t('hospPage.subtitle')}</p>
              <div className="mt-8 flex animate-fade-up flex-wrap items-center gap-3 [animation-delay:440ms]">
                <a
                  href="#hospital-list"
                  className="btn btn-primary group"
                >
                  <MapPinned className="h-4 w-4" />
                  {t('hospPage.ctaFind')}
                  <ArrowDown className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-y-0.5" />
                </a>
                <Link
                  to="/emergency"
                  className="btn btn-danger"
                >
                  <Siren className="h-4 w-4" />
                  {t('nav.emergency')}
                </Link>
              </div>
            </div>
            {/* mobile: show the building below the text */}
            <div className="mt-10 overflow-hidden rounded-[28px] shadow-pop lg:hidden">
              <img src={hospitalHero} alt="" className="block h-64 w-full object-cover" />
            </div>
          </div>
        </div>

        {/* stats card overlapping the hero */}
        <div className="container-page relative -mt-10 lg:-mt-16">
          <dl className="glass-strong stagger grid grid-cols-2 gap-4 rounded-[24px] p-5 lg:grid-cols-4 lg:divide-x lg:divide-brand-100 lg:p-6 lg:rtl:divide-x-reverse">
            {stats.map((s) => (
              <div key={s.k} className="flex items-center gap-3 lg:px-5 lg:first:ps-0">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-white">
                  <s.icon className="h-5 w-5" />
                </span>
                <div>
                  <dd className="num text-2xl font-bold text-brand-900">
                    {!ready ? '—' : s.rating ? avgRating.toFixed(1) : <CountUp value={s.n} format={fmtNumber} />}
                  </dd>
                  <dt className="text-xs text-ink-muted">{t(s.k)}</dt>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Departments as circles ── */}
      <section className="reveal container-page py-16 text-center">
        <p className="text-sm font-semibold text-brand-600">{t('hospPage.specEyebrow')}</p>
        <h2 className="mt-2 text-3xl font-extrabold text-brand-900">{t('hospPage.specTitle')}</h2>
        <div className="stagger mt-10 flex flex-wrap justify-center gap-x-6 gap-y-8">
          {(specs.data ?? []).slice(0, 10).map((s) => {
            const Icon = specialtyIcon(s.icon);
            return (
              <Link key={s.id} to={`/doctors?specialty=${s.id}`} className="group flex w-24 flex-col items-center gap-3">
                <span className="grid h-20 w-20 place-items-center rounded-full bg-white/80 text-brand-700 shadow-card ring-1 ring-white transition duration-300 ease-spring group-hover:-translate-y-1 group-hover:bg-gradient-to-br group-hover:from-brand-600 group-hover:to-brand-800 group-hover:text-white group-hover:shadow-glow">
                  <Icon className="h-8 w-8" strokeWidth={1.5} />
                </span>
                <span className="text-sm font-medium text-brand-900">{l(s.name)}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── Why: checklist + feature tiles ── */}
      <section className="reveal border-y border-white/70 bg-white/40 py-14 backdrop-blur-sm">
        <div className="container-page grid items-center gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="text-sm font-semibold text-brand-600">{t('hospPage.whyEyebrow')}</p>
            <h2 className="mt-2 text-3xl font-extrabold leading-tight text-brand-900">
              {t('hospPage.whyTitleA')} <span className="text-brand-600">{t('hospPage.whyTitleB')}</span>
            </h2>
            <ul className="stagger mt-6 grid gap-3">
              {checks.map((k) => (
                <li key={k} className="flex items-center gap-3 text-ink-soft">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-600" />
                  {t(k)}
                </li>
              ))}
            </ul>
          </div>
          <div className="stagger grid grid-cols-2 gap-4">
            {features.map((f) => (
              <div key={f.k} className="glass lift rounded-[22px] p-5 text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                  <f.icon className="h-7 w-7" strokeWidth={1.5} />
                </span>
                <h3 className="mt-3 font-bold text-brand-900">{t(f.k)}</h3>
                <p className="mt-1 text-xs text-ink-muted">{t(`${f.k}b`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Live finder ── */}
      <section id="hospital-list" className="scroll-mt-24 pt-14">
        <div className="container-page">
          <h2 className="text-3xl font-extrabold text-brand-900">{t('hospPage.listTitle')}</h2>
          <p className="mt-2 text-ink-muted">{t('discovery.hospitalsSub')}</p>
        </div>
        <FacilityDiscoveryPage kind="hospitals" embedded />
      </section>

      {/* ── Emergency banner ── */}
      <section className="reveal container-page pb-6">
        <div className="relative grid items-center gap-6 overflow-hidden rounded-[28px] bg-gradient-to-r from-brand-800 via-brand-700 to-brand-600 p-6 text-white shadow-glow sm:p-10 md:grid-cols-[1fr_auto] rtl:bg-gradient-to-l">
          <div aria-hidden className="absolute -end-16 -top-16 h-64 w-64 rounded-full border-[36px] border-white/10" />
          <div className="relative">
            <h2 className="text-3xl font-extrabold">{t('hospPage.ctaTitle')}</h2>
            <p className="mt-2 max-w-lg text-white/80">{t('hospPage.ctaSub')}</p>
          </div>
          <div className="relative flex items-center gap-4 rounded-2xl bg-white p-4 text-brand-900 shadow-pop">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-danger/10 text-danger">
              <Phone className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs text-ink-muted">{t('hospPage.ambulance')}</p>
              <a href="tel:123" className="num text-3xl font-extrabold text-brand-800">123</a>
            </div>
            <ButtonLink to="/emergency" variant="danger" className="ms-2">
              <Stethoscope className="h-4 w-4" />
              {t('hospPage.ctaBtn')}
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
