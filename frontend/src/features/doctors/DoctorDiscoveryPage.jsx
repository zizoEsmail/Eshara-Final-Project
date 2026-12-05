import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, Layers, Stethoscope, List, Map as MapIcon, Search } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useDebounced } from '@/hooks/useDebounced';
import { Card, EmptyState, ErrorState, Input, Select, Skeleton, Toggle, cn } from '@/components/ui';
import { PageHeader } from '@/components/shared/PageHeader';
import { MiniStat, PillTabs } from '@/components/shared/PageKit';
import { LocationBar } from '@/components/shared/LocationBar';
import { DoctorCard } from '@/components/shared/DoctorCard';
import { MapView } from '@/components/maps/MapView';
const RADII = [0, 2, 5, 10, 25];
export function DoctorDiscoveryPage({ embedded = false }) {
  const { t, l, fmtMoney } = useI18n();
  const [params, setParams] = useSearchParams();
  const geo = useGeolocation();
  const [hover, setHover] = useState(null);
  const [mobileView, setMobileView] = useState('list');
  const q = params.get('q') ?? '';
  const specialtyId = Number(params.get('specialty')) || undefined;
  const [availableToday, setAvailableToday] = useState(false);
  const [gender, setGender] = useState('');
  const [maxFee, setMaxFee] = useState(0);
  const [radiusKm, setRadius] = useState(0);
  const [sort, setSort] = useState('distance');
  const dq = useDebounced(q);
  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };
  const query = {
    q: dq || undefined,
    specialtyId,
    availableToday,
    gender: gender || undefined,
    maxFee: maxFee || undefined,
    radiusKm: radiusKm || undefined,
    sort,
    origin: geo.origin,
  };
  const doctors = useQuery({ queryKey: qk.doctors(query), queryFn: () => discoveryService.doctors(query) });
  const specs = useQuery({ queryKey: qk.specialties, queryFn: discoveryService.specialties });
  const facilities = useQuery({ queryKey: qk.facilities({ all: true }), queryFn: () => discoveryService.facilities({}) });
  const facilityById = useMemo(() => new Map((facilities.data ?? []).map((f) => [f.id, f])), [facilities.data]);
  const specName = (id) => l(specs.data?.find((s) => s.id === id)?.name);
  /** One marker per doctor workplace. */
  const points = useMemo(
    () =>
      (doctors.data ?? []).flatMap((d) =>
        d.assignments
          .map((a) => {
            const f = facilityById.get(a.facilityId);
            return f
              ? {
                  id: `${d.id}-${a.id}`,
                  position: f.location,
                  type: 'Doctor',
                  label: `${t('common.dr')} ${l(d.name)}`,
                  sublabel: l(f.name),
                }
              : null;
          })
          .filter((p) => p !== null),
      ),
    [doctors.data, facilityById, l, t],
  );
  const activeId = hover ? points.find((p) => String(p.id).startsWith(`${hover}-`))?.id : null;
  return (
    <div className={embedded ? 'container-page pb-14' : 'container-page py-8'}>
      {!embedded && <PageHeader title={t('discovery.doctorsTitle')} subtitle={t('discovery.doctorsSub')} />}
      {!embedded && (
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <MiniStat icon={Stethoscope} tone="primary" label={t('nav.doctors')} value={doctors.data ? doctors.data.length : '—'} />
        <MiniStat icon={CalendarCheck} label={t('discovery.availableToday')} value={doctors.data ? doctors.data.filter((d) => d.availableToday).length : '—'} />
        <MiniStat icon={Layers} label={t('landing.stats.specialties')} value={specs.data ? specs.data.length : '—'} />
      </div>
      )}

      <Card className="mt-4 grid gap-3 p-4 md:grid-cols-[2fr_1.3fr_1fr_1fr] lg:grid-cols-[2fr_1.3fr_1fr_1fr_1fr]">
        <Input
          aria-label={t('common.search')}
          placeholder={t('discovery.searchDoctors')}
          value={q}
          onChange={(e) => setParam('q', e.target.value)}
          leading={<Search className="h-4 w-4" />}
        />
        <Select
          aria-label={t('discovery.specialty')}
          value={specialtyId ?? ''}
          onChange={(e) => setParam('specialty', e.target.value)}
        >
          <option value="">{t('discovery.anySpecialty')}</option>
          {specs.data?.map((s) => (
            <option key={s.id} value={s.id}>
              {l(s.name)}
            </option>
          ))}
        </Select>
        <Select aria-label={t('discovery.maxFee')} value={maxFee} onChange={(e) => setMaxFee(Number(e.target.value))}>
          <option value={0}>
            {t('discovery.maxFee')}: {t('discovery.any')}
          </option>
          {[200, 300, 400].map((v) => (
            <option key={v} value={v}>
              ≤ {fmtMoney(v)}
            </option>
          ))}
        </Select>
        <Select aria-label={t('common.radius')} value={radiusKm} onChange={(e) => setRadius(Number(e.target.value))}>
          {RADII.map((r) => (
            <option key={r} value={r}>
              {r ? `≤ ${r} ${t('common.km')}` : t('common.anyRadius')}
            </option>
          ))}
        </Select>
        <Select aria-label={t('common.sortBy')} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="distance">
            {t('common.sortBy')}: {t('common.distance')}
          </option>
          <option value="rating">
            {t('common.sortBy')}: {t('common.rating')}
          </option>
          <option value="price">
            {t('common.sortBy')}: {t('common.price')}
          </option>
        </Select>
        <div className="flex flex-wrap items-center gap-4 md:col-span-full">
          <Toggle checked={availableToday} onChange={setAvailableToday} label={t('discovery.availableToday')} />
          <PillTabs
            label={t('discovery.gender')}
            value={gender}
            onChange={setGender}
            tabs={[
              { id: '', label: t('discovery.any') },
              { id: 'female', label: t('discovery.female') },
              { id: 'male', label: t('discovery.male') },
            ]}
          />
          <div className="ms-auto min-w-[16rem] flex-1 md:flex-none">
            <LocationBar state={geo.state} onRequest={geo.request} />
          </div>
        </div>
      </Card>

      <div className="mt-4 flex items-center justify-between">
        <p className="text-sm text-ink-muted" aria-live="polite">
          {doctors.data && t('discovery.results', { n: doctors.data.length })}
        </p>
        <div className="lg:hidden">
          <PillTabs
            label={t('common.map')}
            value={mobileView}
            onChange={setMobileView}
            tabs={[
              { id: 'list', label: <><List className="h-4 w-4" />{t('common.list')}</> },
              { id: 'map', label: <><MapIcon className="h-4 w-4" />{t('common.map')}</> },
            ]}
          />
        </div>
      </div>

      <div className="mt-3 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className={cn('stagger grid content-start gap-3', mobileView === 'map' && 'hidden lg:grid')}>
          {doctors.isError && (
            <ErrorState message={t('errors.generic')} onRetry={() => doctors.refetch()} retryLabel={t('common.retry')} />
          )}
          {doctors.isLoading && Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-48" />)}
          {doctors.data?.length === 0 && <EmptyState title={t('common.noResults')} />}
          {doctors.data?.map((d) => (
            <DoctorCard
              key={d.id}
              d={d}
              active={hover === d.id}
              onHover={setHover}
              specialtyName={specName(d.specialtyIds[0])}
              facilityNames={d.assignments.map((a) => l(facilityById.get(a.facilityId)?.name))}
            />
          ))}
        </div>
        <div className={cn('lg:block', mobileView === 'list' && 'hidden')}>
          <Card className="sticky top-20 h-[70vh] overflow-hidden p-1.5 lg:h-[calc(100vh-7rem)]">
            <MapView
              points={points}
              origin={geo.origin}
              showOrigin={geo.isReal}
              originLabel={t('common.yourLocation')}
              activeId={activeId}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
