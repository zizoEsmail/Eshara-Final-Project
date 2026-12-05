import { useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  FlaskConical,
  Heart,
  Phone,
  Pill,
  ScanLine,
  ShieldCheck,
  Siren,
  Star,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { CountUp, Link } from '@/components/motion';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { FacilityDiscoveryPage } from '@/features/facilities/FacilityDiscoveryPage';
import hero from '@/assets/clinics/hero.jpg';
import svcSpecialist from '@/assets/clinics/svc-specialist.jpg';
import svcInpatient from '@/assets/clinics/svc-inpatient.jpg';
import svcRadiology from '@/assets/clinics/svc-radiology.jpg';
import svcLab from '@/assets/clinics/svc-lab.jpg';
import svcPharmacy from '@/assets/clinics/svc-pharmacy.jpg';
import doc1 from '@/assets/clinics/doc-1.jpg';
import doc2 from '@/assets/clinics/doc-2.jpg';
import doc3 from '@/assets/clinics/doc-3.jpg';
import doc4 from '@/assets/clinics/doc-4.jpg';
import facIcu from '@/assets/clinics/fac-icu.jpg';
import facVip from '@/assets/clinics/fac-vip.jpg';
import facOr from '@/assets/clinics/fac-or.jpg';
import facLab from '@/assets/clinics/fac-lab.jpg';
import facAmbulance from '@/assets/clinics/fac-ambulance.jpg';
import newsHeart from '@/assets/clinics/news-heart.jpg';
import newsVaccine from '@/assets/clinics/news-vaccine.jpg';
import newsFood from '@/assets/clinics/news-food.jpg';
import newsElderly from '@/assets/clinics/news-elderly.jpg';

const CLINIC_TYPES = ['Clinic', 'OutpatientClinic'];
/** photo slots for the doctors row, matched to doctors of the same gender */
const DOC_PHOTOS = [
  { img: doc1, gender: 'male' },
  { img: doc2, gender: 'female' },
  { img: doc3, gender: 'male' },
  { img: doc4, gender: 'female' },
];
const SERVICES = [
  { k: 's1', img: svcSpecialist, icon: Stethoscope, href: '#clinic-list' },
  { k: 's2', img: svcInpatient, icon: BedDouble, to: '/hospitals' },
  { k: 's3', img: facAmbulance, icon: Siren, to: '/emergency' },
  { k: 's4', img: svcRadiology, icon: ScanLine, to: '/hospitals' },
  { k: 's5', img: svcLab, icon: FlaskConical, to: '/labs' },
  { k: 's6', img: svcPharmacy, icon: Pill, to: '/pharmacies' },
];
const FACILITIES = [
  { k: 'fac1', img: facIcu },
  { k: 'fac2', img: facVip },
  { k: 'fac3', img: facOr },
  { k: 'fac4', img: facLab },
  { k: 'fac5', img: facAmbulance },
];
const TIPS = [
  { k: 'n1', img: newsHeart, spec: 1, date: '2026-11-28' },
  { k: 'n2', img: newsVaccine, spec: 2, date: '2026-11-24' },
  { k: 'n3', img: newsFood, spec: 3, date: '2026-11-19' },
  { k: 'n4', img: newsElderly, spec: 3, date: '2026-11-15' },
];

function SectionHead({ title, link }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h2 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">{title}</h2>
      {link}
    </div>
  );
}

/** Clinics landing (reference: modern hospital site) + the live clinic finder. */
export function ClinicsPage() {
  const { t, l, dir, fmtNumber, fmtDate } = useI18n();
  const Next = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const rail = useRef(null);
  const clinics = useQuery({
    queryKey: qk.facilities({ types: CLINIC_TYPES }),
    queryFn: () => discoveryService.facilities({ types: CLINIC_TYPES }),
  });
  const doctors = useQuery({ queryKey: qk.doctors({ sort: 'rating' }), queryFn: () => discoveryService.doctors({ sort: 'rating' }) });
  const specs = useQuery({ queryKey: qk.specialties, queryFn: discoveryService.specialties });
  const list = clinics.data ?? [];
  const clinicIds = useMemo(() => new Set(list.map((c) => c.id)), [list]);
  const clinicDoctors = (doctors.data ?? []).filter((d) => d.assignments.some((a) => clinicIds.has(a.facilityId)));
  const ready = Boolean(clinics.data && doctors.data);
  const avg = list.length ? list.reduce((s, c) => s + (c.rating ?? 0), 0) / list.length : 0;
  const specName = (d) => l(specs.data?.find((s) => s.id === d.specialtyIds?.[0])?.name);

  // pair each photo with the best-rated clinic doctor of the same gender
  const featured = useMemo(() => {
    const used = new Set();
    return DOC_PHOTOS.map((p) => {
      const d = clinicDoctors.find((x) => x.gender === p.gender && !used.has(x.id));
      if (d) used.add(d.id);
      return d ? { ...p, d } : null;
    }).filter(Boolean);
  }, [clinicDoctors]);

  const stats = [
    { icon: Building2, n: list.length, k: 'clinicPage.statClinics' },
    { icon: Clock, n: list.filter((c) => c.isOpenNow).length, k: 'clinicPage.statOpen' },
    { icon: Users, n: clinicDoctors.length, k: 'clinicPage.statDoctors' },
    { icon: Star, n: avg, k: 'clinicPage.statRating', rating: true },
  ];
  const scrollRail = (sign) => rail.current?.scrollBy({ left: rail.current.clientWidth * 0.8 * sign * (dir === 'rtl' ? -1 : 1), behavior: 'smooth' });
  const linkMore = (to, k) => (
    <Link to={to} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-800">
      {t(k)}
      <Next className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
    </Link>
  );

  return (
    <>
      {/* ── Hero ── */}
      <section className="relative -mt-[72px] pt-[72px]">
        <div className="relative overflow-hidden bg-[#EEF4FB]">
          <img
            src={hero}
            alt=""
            className="hero-map-in absolute inset-y-0 end-0 hidden h-full w-[min(56%,900px)] object-cover object-[30%_center] lg:block"
          />
          <div
            aria-hidden
            className="absolute inset-y-0 start-0 hidden w-[calc(100%_-_min(56%,900px)_+_14%)] bg-gradient-to-r from-[#EEF4FB] from-75% to-transparent lg:block rtl:bg-gradient-to-l"
          />
          <div aria-hidden className="absolute inset-x-0 bottom-0 hidden h-28 bg-gradient-to-t from-[#EEF4FB] to-transparent lg:block" />
          <div className="container-page relative grid min-h-[560px] items-center pb-28 pt-12 lg:grid-cols-2">
            <div className="max-w-xl">
              <span className="inline-flex animate-fade-up items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-card ring-1 ring-white backdrop-blur">
                <Heart className="h-3.5 w-3.5" />
                {t('clinicPage.eyebrow')}
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.15] text-brand-900 sm:text-5xl lg:text-[3.3rem]">
                <span className="line-mask">
                  <span className="line-rise [animation-delay:100ms]">{t('clinicPage.titleA')}</span>
                </span>
                <span className="line-mask">
                  <span className="line-rise [animation-delay:200ms]">
                    {t('clinicPage.titleB')} <span className="text-brand-600">{t('clinicPage.titleBlue')}</span>
                  </span>
                </span>
                <span className="line-mask">
                  <span className="line-rise [animation-delay:300ms]">{t('clinicPage.titleC')}</span>
                </span>
              </h1>
              <p className="mt-5 animate-fade-up text-lg text-ink-soft [animation-delay:420ms]">{t('clinicPage.subtitle')}</p>
              <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [animation-delay:520ms]">
                <a href="#clinic-list" className="btn btn-primary group">
                  {t('clinicPage.ctaFind')}
                  <ArrowDown className="btn-arrow" />
                </a>
                <Link to="/doctors" className="btn btn-outline">
                  {t('clinicPage.ctaBook')}
                  <CalendarDays />
                </Link>
              </div>
            </div>
            <div className="mt-10 overflow-hidden rounded-[24px] shadow-pop lg:hidden">
              <img src={hero} alt="" className="block h-60 w-full object-cover" />
            </div>
          </div>
        </div>

        {/* stats card */}
        <div className="container-page relative -mt-20">
          <dl className="glass-strong stagger mx-auto grid max-w-5xl grid-cols-2 gap-5 rounded-[24px] p-5 lg:grid-cols-4 lg:p-6">
            {stats.map((s) => (
              <div key={s.k} className="flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-white">
                  <s.icon className="h-5 w-5" />
                </span>
                <div>
                  <dd className="num text-2xl font-bold text-brand-900">
                    {!ready ? '—' : s.rating ? avg.toFixed(1) : <CountUp value={s.n} format={fmtNumber} />}
                  </dd>
                  <dt className="text-xs text-ink-muted">{t(s.k)}</dt>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Services ── */}
      <section className="reveal container-page pt-16">
        <div className="rounded-[28px] bg-white/70 p-5 shadow-card ring-1 ring-white backdrop-blur sm:p-7">
          <SectionHead title={t('clinicPage.svcTitle')} link={linkMore('/services', 'clinicPage.svcAll')} />
          <div className="stagger mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {SERVICES.map((s) => {
              const body = (
                <>
                  <span className="block overflow-hidden rounded-[14px]">
                    <img src={s.img} alt="" loading="lazy" className="block aspect-[4/3] w-full object-cover transition-transform duration-700 ease-soft group-hover:scale-110" />
                  </span>
                  <span className="relative z-10 mx-auto -mt-6 grid h-12 w-12 place-items-center rounded-full bg-white text-brand-700 shadow-card ring-4 ring-white transition duration-300 ease-spring group-hover:bg-gradient-to-br group-hover:from-brand-600 group-hover:to-brand-800 group-hover:text-white">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <span className="block px-2 pb-3 pt-2 text-sm font-bold text-brand-900">{t(`clinicPage.${s.k}`)}</span>
                </>
              );
              const cls = 'lift group block rounded-[18px] bg-white p-1.5 text-center shadow-card ring-1 ring-white';
              return s.href ? (
                <a key={s.k} href={s.href} className={cls}>
                  {body}
                </a>
              ) : (
                <Link key={s.k} to={s.to} className={cls}>
                  {body}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Doctors ── */}
      <section className="reveal container-page pt-10">
        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 rounded-[28px] bg-white/70 p-5 shadow-card ring-1 ring-white backdrop-blur sm:p-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)]">
          <div>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">{t('clinicPage.docEyebrow')}</span>
            <h2 className="mt-4 text-2xl font-extrabold leading-snug text-brand-900 sm:text-3xl">{t('clinicPage.docTitle')}</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{t('clinicPage.docSub')}</p>
            <Link to="/doctors" className="btn btn-primary group mt-6">
              {t('clinicPage.docAll')}
              <Next className="btn-arrow" />
            </Link>
          </div>
          <div className="relative min-w-0">
            <div ref={rail} className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {featured.map(({ img, d }) => (
                <Link key={d.id} to={`/doctors/${d.id}`} className="lift group w-[11.5rem] shrink-0 snap-start overflow-hidden rounded-[20px] bg-white shadow-card ring-1 ring-white sm:w-[13rem]">
                  <span className="block overflow-hidden bg-brand-50">
                    <img src={img} alt="" loading="lazy" className="block aspect-square w-full object-cover object-top transition-transform duration-700 ease-soft group-hover:scale-105" />
                  </span>
                  <span className="block p-3 text-center">
                    <span className="block truncate text-sm font-bold text-brand-900">
                      {t('common.dr')} {l(d.name)}
                    </span>
                    <span className="block truncate text-xs text-ink-muted">{specName(d)}</span>
                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-800">
                      <Star className="h-3.5 w-3.5 fill-[#F5B83D] text-[#F5B83D]" />
                      {d.rating?.toFixed(1)}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
            <button type="button" onClick={() => scrollRail(-1)} aria-label={t('common.previous')} className="absolute -start-4 top-1/3 hidden h-10 w-10 place-items-center rounded-full bg-white text-brand-800 shadow-pop transition hover:scale-105 sm:grid">
              {dir === 'rtl' ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
            </button>
            <button type="button" onClick={() => scrollRail(1)} aria-label={t('common.next')} className="absolute -end-4 top-1/3 hidden h-10 w-10 place-items-center rounded-full bg-white text-brand-800 shadow-pop transition hover:scale-105 sm:grid">
              {dir === 'rtl' ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </section>

      {/* ── Facilities (navy band) ── */}
      <section className="reveal mt-10 bg-gradient-to-r from-brand-900 via-[#06097A] to-[#0B2A8C] py-10 text-white rtl:bg-gradient-to-l">
        <div className="container-page grid items-center gap-8 lg:grid-cols-[0.8fr_2fr]">
          <div>
            <h2 className="text-2xl font-extrabold leading-snug sm:text-3xl">{t('clinicPage.facTitle')}</h2>
            <p className="mt-3 text-sm text-white/70">{t('clinicPage.facSub')}</p>
          </div>
          <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {FACILITIES.map((f) => (
              <figure key={f.k} className="group relative overflow-hidden rounded-[16px] ring-1 ring-white/25">
                <img src={f.img} alt="" loading="lazy" className="block aspect-[4/3] w-full object-cover transition-transform duration-700 ease-soft group-hover:scale-110" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-900/90 to-brand-900/0 px-2 pb-2 pt-6 text-center text-xs font-semibold">
                  {t(`clinicPage.${f.k}`)}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ── Live finder ── */}
      <section id="clinic-list" className="scroll-mt-24 pt-14">
        <div className="container-page">
          <h2 className="text-3xl font-extrabold text-brand-900">{t('clinicPage.listTitle')}</h2>
          <p className="mt-2 text-ink-muted">{t('discovery.clinicsSub')}</p>
        </div>
        <FacilityDiscoveryPage kind="clinics" embedded />
      </section>

      {/* ── Health tips ── */}
      <section className="reveal container-page">
        <SectionHead title={t('clinicPage.tipsTitle')} link={linkMore('/doctors', 'clinicPage.tipsAll')} />
        <div className="stagger mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TIPS.map((n) => (
            <Link key={n.k} to={`/doctors?specialty=${n.spec}`} className="lift group overflow-hidden rounded-[20px] bg-white shadow-card ring-1 ring-white">
              <span className="block overflow-hidden">
                <img src={n.img} alt="" loading="lazy" className="block aspect-[16/7] w-full object-cover transition-transform duration-700 ease-soft group-hover:scale-105" />
              </span>
              <span className="block p-4">
                <span className="inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">{t(`clinicPage.${n.k}tag`)}</span>
                <span className="mt-2 block font-bold leading-snug text-brand-900">{t(`clinicPage.${n.k}`)}</span>
                <span className="mt-2 block text-xs text-ink-muted">{fmtDate(n.date)}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Help CTA ── */}
      <section className="reveal container-page pb-6 pt-14">
        <div className="relative grid items-center gap-6 overflow-hidden rounded-[28px] bg-gradient-to-r from-brand-800 via-[#0A1F9C] to-brand-700 p-6 text-white shadow-glow sm:p-10 lg:grid-cols-[1.3fr_1fr] rtl:bg-gradient-to-l">
          <img src={facAmbulance} alt="" aria-hidden loading="lazy" className="absolute inset-y-0 end-1/3 hidden h-full w-1/3 object-cover opacity-20 mix-blend-luminosity lg:block" />
          <div className="relative">
            <h2 className="text-3xl font-extrabold">{t('clinicPage.ctaTitle')}</h2>
            <p className="mt-2 text-white/75">{t('clinicPage.ctaSub')}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                { icon: Siren, k: 'clinicPage.chip1' },
                { icon: ShieldCheck, k: 'clinicPage.chip2' },
                { icon: Building2, k: 'clinicPage.chip3' },
              ].map((c) => (
                <span key={c.k} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold ring-1 ring-white/20">
                  <c.icon className="h-4 w-4" />
                  {t(c.k)}
                </span>
              ))}
            </div>
          </div>
          <div className="relative rounded-[22px] bg-white p-5 text-brand-900 shadow-pop">
            <div className="flex items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                <Phone className="h-7 w-7" />
              </span>
              <div>
                <p className="text-sm text-ink-muted">{t('clinicPage.callUs')}</p>
                <a href="tel:123" className="num text-3xl font-extrabold text-brand-800">
                  123
                </a>
              </div>
            </div>
            <Link to="/doctors" className="group mt-4 flex items-center justify-between rounded-2xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-800 transition hover:bg-brand-100">
              {t('clinicPage.bookNow')}
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-r from-brand-700 to-brand-800 text-white">
                <Next className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
