import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Apple,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Citrus,
  Coins,
  Droplet,
  FileCheck2,
  HeartPulse,
  LockKeyhole,
  PackageSearch,
  Pill,
  Repeat2,
  Search,
  ShieldPlus,
  Store,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { CountUp, Link } from '@/components/motion';
import { cn } from '@/components/ui';
import { medicineService } from '@/services/endpoints/medicines';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { MedicineSearchPage } from './MedicineSearchPage';
import heroImg from '@/assets/medicines/medicines-hero.jpg';
import aboutImg from '@/assets/medicines/medicines-about.jpg';

/** Category id → icon (categories come from the API). */
const CAT_ICON = { 1: Thermometer, 2: ShieldPlus, 3: HeartPulse, 4: Droplet, 5: Apple, 6: Wind, 7: Citrus };

const scrollToSearch = () => document.getElementById('medicine-search')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

/** Medicines landing (references: pharmaceutical company sites) + the live medicine search. */
export function MedicinesPage() {
  const { t, l, dir, fmtNumber } = useI18n();
  const Next = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const [params, setParams] = useSearchParams();
  const [term, setTerm] = useState(params.get('q') ?? '');
  const meds = useQuery({ queryKey: qk.medicines(''), queryFn: () => medicineService.search('') });
  const cats = useQuery({ queryKey: ['medicine-categories'], queryFn: medicineService.categories });
  const pharmacies = useQuery({
    queryKey: qk.facilities({ types: ['Pharmacy'] }),
    queryFn: () => discoveryService.facilities({ types: ['Pharmacy'] }),
  });
  const list = meds.data ?? [];
  const activeCat = Number(params.get('cat')) || undefined;

  const setParam = (pairs) => {
    const next = new URLSearchParams(params);
    Object.entries(pairs).forEach(([k, v]) => (v ? next.set(k, String(v)) : next.delete(k)));
    setParams(next, { replace: true });
  };
  const submit = (e) => {
    e.preventDefault();
    setParam({ q: term.trim(), m: '' });
    scrollToSearch();
  };
  const pickCat = (id) => {
    setParam({ cat: id === activeCat ? '' : id, m: '' });
    scrollToSearch();
  };

  const features = [
    { icon: PackageSearch, k: 'medPage.f1' },
    { icon: Repeat2, k: 'medPage.f2' },
    { icon: Store, k: 'medPage.f3' },
    { icon: FileCheck2, k: 'medPage.f4' },
  ];
  const checks = ['medPage.c1', 'medPage.c2', 'medPage.c3', 'medPage.c4'];
  const promises = [
    { icon: BadgeCheck, k: 'medPage.p1' },
    { icon: PackageSearch, k: 'medPage.p2' },
    { icon: Coins, k: 'medPage.p3' },
    { icon: LockKeyhole, k: 'medPage.p4' },
  ];

  return (
    <>
      {/* ── Hero ── */}
      <section className="relative -mt-[72px] pt-[72px]">
        <div className="relative overflow-hidden bg-[#EEF4FB]">
          <img
            src={heroImg}
            alt=""
            className="hero-map-in absolute inset-y-0 end-0 hidden h-full w-[min(52%,820px)] object-cover object-[60%_center] lg:block"
          />
          <div
            aria-hidden
            className="absolute inset-y-0 start-0 hidden w-[calc(100%_-_min(52%,820px)_+_12%)] bg-gradient-to-r from-[#EEF4FB] from-75% to-transparent lg:block rtl:bg-gradient-to-l"
          />
          <div aria-hidden className="absolute inset-x-0 bottom-0 hidden h-24 bg-gradient-to-t from-[#EEF4FB] to-transparent lg:block" />
          <div className="container-page relative grid min-h-[540px] items-center pb-24 pt-12 lg:grid-cols-2">
            <div className="max-w-xl">
              <span className="inline-flex animate-fade-up items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-card ring-1 ring-white backdrop-blur">
                <Pill className="h-3.5 w-3.5" />
                {t('medPage.eyebrow')}
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] text-brand-900 sm:text-5xl lg:text-[3.4rem]">
                <span className="line-mask">
                  <span className="line-rise [animation-delay:100ms]">{t('medPage.titleA')}</span>
                </span>
                <span className="line-mask">
                  <span className="line-rise text-brand-600 [animation-delay:220ms]">{t('medPage.titleB')}</span>
                </span>
              </h1>
              <p className="mt-5 animate-fade-up text-lg text-ink-soft [animation-delay:340ms]">{t('medPage.subtitle')}</p>

              <form onSubmit={submit} className="glass-strong mt-7 flex animate-fade-up items-center gap-2 rounded-2xl p-2 [animation-delay:440ms]">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
                  <input
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                    placeholder={t('medicine.placeholder')}
                    aria-label={t('common.search')}
                    className="h-12 w-full rounded-xl bg-white/60 pe-3 ps-11 text-[15px] shadow-inset outline-none placeholder:text-ink-muted focus:ring-4 focus:ring-brand-200/50"
                  />
                </div>
                <button type="submit" className="btn btn-dark">
                  {t('common.search')}
                </button>
              </form>
              <div className="mt-5 flex animate-fade-up flex-wrap gap-3 [animation-delay:540ms]">
                <button
                  type="button"
                  onClick={scrollToSearch}
                  className="btn btn-dark group"
                >
                  {t('medPage.ctaBrowse')}
                  <Next className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                </button>
                <Link
                  to="/pharmacies"
                  className="btn btn-outline group"
                >
                  {t('nav.pharmacies')}
                  <Next className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                </Link>
              </div>
            </div>
            <div className="mt-10 overflow-hidden rounded-[24px] shadow-pop lg:hidden">
              <img src={heroImg} alt="" className="block h-56 w-full object-cover" />
            </div>
          </div>
        </div>

        {/* features card overlapping the hero */}
        <div className="container-page relative -mt-16">
          <div className="glass-strong stagger grid gap-6 rounded-[22px] p-6 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-brand-100 lg:rtl:divide-x-reverse">
            {features.map((f) => (
              <div key={f.k} className="text-center lg:px-4">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-white">
                  <f.icon className="h-6 w-6" strokeWidth={1.6} />
                </span>
                <h3 className="mt-3 font-bold text-brand-900">{t(f.k)}</h3>
                <p className="mx-auto mt-1.5 max-w-[15rem] text-sm leading-relaxed text-ink-muted">{t(`${f.k}b`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── About ── */}
      <section className="reveal container-page grid items-center gap-12 py-20 lg:grid-cols-2">
        <div>
          <p className="flex items-center gap-3 text-xs font-semibold text-brand-600 ltr:uppercase ltr:tracking-[0.18em]">
            {t('medPage.aboutEyebrow')}
            <span className="h-px w-8 bg-brand-600" />
          </p>
          <h2 className="mt-3 text-3xl font-extrabold leading-tight text-brand-900 sm:text-4xl">
            {t('medPage.aboutTitleA')}
            <br />
            {t('medPage.aboutTitleB')}
          </h2>
          <p className="mt-4 max-w-lg leading-relaxed text-ink-soft">{t('medPage.aboutSub')}</p>
          <ul className="stagger mt-6 grid gap-3">
            {checks.map((k) => (
              <li key={k} className="flex items-center gap-3 text-ink-soft">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-700" />
                {t(k)}
              </li>
            ))}
          </ul>
          <Link
            to="/pharmacies"
            className="btn btn-dark group mt-8"
          >
            {t('medPage.aboutBtn')}
            <Next className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
          </Link>
        </div>
        <div className="relative pb-10 lg:pb-0">
          <div className="overflow-hidden rounded-[22px] shadow-pop">
            <img src={aboutImg} alt="" loading="lazy" className="block aspect-[4/3] w-full object-cover transition-transform duration-[1.2s] ease-soft hover:scale-[1.03]" />
          </div>
          <div className="chip-in absolute -bottom-2 start-0 flex items-center gap-4 rounded-2xl bg-gradient-to-br from-brand-800 to-[#0A1170] px-6 py-5 text-white shadow-[0_24px_40px_-20px_rgba(3,4,94,0.8)] [animation-delay:400ms,1.4s] sm:-start-8 lg:-bottom-8">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-white/10 ring-1 ring-white/25">
              <Pill className="h-6 w-6" />
            </span>
            <div>
              <p className="num text-3xl font-bold leading-none">{meds.data ? <CountUp value={list.length} format={fmtNumber} /> : '—'}</p>
              <p className="mt-1 text-sm text-white/80">{t('medPage.statMeds')}</p>
            </div>
            <span className="mx-1 h-10 w-px bg-white/20" />
            <div>
              <p className="num text-3xl font-bold leading-none">
                {pharmacies.data ? <CountUp value={pharmacies.data.length} format={fmtNumber} /> : '—'}
              </p>
              <p className="mt-1 text-sm text-white/80">{t('medPage.statPharm')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Categories ── */}
      <section className="reveal bg-[#F2F7FD] py-16">
        <div className="container-page text-center">
          <p className="flex items-center justify-center gap-3 text-xs font-semibold text-brand-600 ltr:uppercase ltr:tracking-[0.18em]">
            {t('medPage.catEyebrow')}
            <span className="h-px w-8 bg-brand-600" />
          </p>
          <h2 className="mt-3 text-3xl font-extrabold text-brand-900">{t('medPage.catTitle')}</h2>
          <div className="stagger mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {(cats.data ?? []).map((c) => {
              const Icon = CAT_ICON[c.id] ?? Pill;
              const n = list.filter((m) => m.categoryId === c.id).length;
              const on = activeCat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => pickCat(c.id)}
                  aria-pressed={on}
                  className={cn('lift group rounded-[20px] bg-white px-3 py-6 shadow-card ring-1', on ? 'ring-2 ring-brand-500' : 'ring-white')}
                >
                  <span
                    className={cn(
                      'mx-auto grid h-16 w-16 place-items-center rounded-full transition duration-300 ease-spring group-hover:scale-110',
                      on ? 'bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-glow' : 'bg-brand-50 text-brand-700',
                    )}
                  >
                    <Icon className="h-7 w-7" strokeWidth={1.6} />
                  </span>
                  <span className="mt-4 block text-sm font-bold leading-snug text-brand-900">{l(c.name)}</span>
                  <span className="mt-1 block text-xs text-ink-muted">{t('medPage.catCount', { n: fmtNumber(n) })}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setParam({ cat: '', m: '' });
              scrollToSearch();
            }}
            className="btn btn-dark group mt-10"
          >
            {t('medPage.viewAll')}
            <Next className="h-4 w-4 transition-transform duration-300 ease-spring group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
          </button>
        </div>
      </section>

      {/* ── Live search ── */}
      <section id="medicine-search" className="scroll-mt-24 pt-14">
        <div className="container-page">
          <h2 className="text-3xl font-extrabold text-brand-900">{t('medicine.title')}</h2>
          <p className="mt-2 text-ink-muted">{t('medicine.sub')}</p>
        </div>
        <div className="mt-6">
          <MedicineSearchPage embedded />
        </div>
      </section>

      {/* ── Commitments banner ── */}
      <section className="reveal">
        <div className="relative overflow-hidden bg-gradient-to-r from-[#0A1170] via-brand-800 to-brand-700 rtl:bg-gradient-to-l">
          <img src={aboutImg} alt="" aria-hidden loading="lazy" className="absolute inset-y-0 end-0 h-full w-1/2 object-cover opacity-15 mix-blend-luminosity" />
          <div className="container-page relative grid items-center gap-10 py-12 text-white lg:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="text-xs font-semibold text-brand-200 ltr:uppercase ltr:tracking-[0.18em]">{t('medPage.promiseEyebrow')}</p>
              <div className="stagger mt-6 grid grid-cols-2 gap-6 sm:grid-cols-4">
                {promises.map((p) => (
                  <div key={p.k} className="text-center">
                    <span className="mx-auto grid h-20 w-20 place-items-center rounded-full border-2 border-dashed border-white/40 bg-white/10 ring-4 ring-white/10 transition duration-500 ease-spring hover:rotate-12">
                      <p.icon className="h-8 w-8" strokeWidth={1.6} />
                    </span>
                    <p className="mt-3 text-sm font-semibold">{t(p.k)}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:border-s lg:border-white/20 lg:ps-10">
              <h2 className="text-2xl font-extrabold leading-snug sm:text-3xl">
                {t('medPage.promiseTitleA')}
                <br />
                {t('medPage.promiseTitleB')}
              </h2>
              <p className="mt-3 text-white/80">{t('medPage.promiseSub')}</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
