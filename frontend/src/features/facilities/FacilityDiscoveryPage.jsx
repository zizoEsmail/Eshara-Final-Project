import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useNavigate } from '@/components/motion';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, Building2, Clock, FlaskConical, Hospital, List, Map as MapIcon, Pill, Search, Siren, Truck } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useDebounced } from '@/hooks/useDebounced';
import { ButtonLink, Card, EmptyState, ErrorState, Input, Select, Skeleton, Toggle, cn } from '@/components/ui';
import { PageHeader } from '@/components/shared/PageHeader';
import { MiniStat, PillTabs } from '@/components/shared/PageKit';
import { LocationBar } from '@/components/shared/LocationBar';
import { FacilityCard, facilityPath } from '@/components/shared/FacilityCard';
import { MapView } from '@/components/maps/MapView';
const CONFIG = {
  hospitals: { types: ['Hospital'], title: 'discovery.hospitalsTitle', sub: 'discovery.hospitalsSub' },
  clinics: { types: ['Clinic', 'OutpatientClinic'], title: 'discovery.clinicsTitle', sub: 'discovery.clinicsSub' },
  labs: { types: ['Laboratory'], title: 'discovery.labsTitle', sub: 'discovery.labsSub' },
  pharmacies: { types: ['Pharmacy'], title: 'discovery.pharmaciesTitle', sub: 'discovery.pharmaciesSub' },
};
const RADII = [0, 2, 5, 10, 25];
const KIND_ICON = { hospitals: Hospital, clinics: Building2, labs: FlaskConical, pharmacies: Pill };
const EXTRA = {
  hospitals: { icon: Siren, label: 'discovery.emergency24', test: (f) => f.hasEmergency },
  clinics: { icon: BadgeCheck, label: 'common.verified', test: (f) => f.verified },
  labs: { icon: Truck, label: 'discovery.homeCollection', test: (f) => f.homeCollection },
  pharmacies: { icon: Clock, label: 'common.open24', test: (f) => f.is24Hours },
};
export function FacilityDiscoveryPage({ kind, embedded = false }) {
  const cfg = CONFIG[kind];
  const { t, l } = useI18n();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const geo = useGeolocation();
  const [hover, setHover] = useState(null);
  const [selected, setSelected] = useState(null);
  const [mobileView, setMobileView] = useState('list');
  const [openNow, setOpenNow] = useState(false);
  const [emergency, setEmergency] = useState(false);
  const [homeCollection, setHomeCollection] = useState(false);
  const [radiusKm, setRadius] = useState(0);
  const q = params.get('q') ?? '';
  const dq = useDebounced(q);
  const query = {
    types: cfg.types,
    q: dq || undefined,
    origin: geo.origin,
    openNow,
    radiusKm: radiusKm || undefined,
    emergency: kind === 'hospitals' && emergency ? true : undefined,
    homeCollection: kind === 'labs' && homeCollection ? true : undefined,
  };
  const list = useQuery({ queryKey: qk.facilities(query), queryFn: () => discoveryService.facilities(query) });
  const all = useQuery({ queryKey: qk.facilities({ all: true }), queryFn: () => discoveryService.facilities({}) });
  const parentName = (id) => (id ? l(all.data?.find((f) => f.id === id)?.name) : undefined);
  const points = useMemo(
    () =>
      (list.data ?? []).map((f) => ({
        id: f.id,
        position: f.location,
        type: f.type,
        label: l(f.name),
        sublabel: l(f.address),
      })),
    [list.data, l],
  );
  const setQ = (v) => {
    const next = new URLSearchParams(params);
    if (v) next.set('q', v);
    else next.delete('q');
    setParams(next, { replace: true });
  };
  return (
    <div className={embedded ? 'container-page pb-14' : 'container-page py-8'}>
      {!embedded && (
      <PageHeader
        title={t(cfg.title)}
        subtitle={t(cfg.sub)}
        actions={
          kind === 'pharmacies' ? (
            <ButtonLink to="/medicines" variant="teal" icon={<Pill className="h-4 w-4" />}>
              {t('medicine.title')}
            </ButtonLink>
          ) : undefined
        }
      />
      )}

      {!embedded && (
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <MiniStat icon={KIND_ICON[kind]} tone="primary" label={t(cfg.title)} value={list.data ? list.data.length : '—'} />
        <MiniStat icon={Clock} label={t('common.open')} value={list.data ? list.data.filter((f) => f.isOpenNow).length : '—'} />
        <MiniStat
          icon={EXTRA[kind].icon}
          label={t(EXTRA[kind].label)}
          value={list.data ? list.data.filter(EXTRA[kind].test).length : '—'}
        />
      </div>
      )}
      <Card className="mt-4 grid gap-3 p-4 md:grid-cols-[2fr_1fr]">
        <Input
          aria-label={t('common.search')}
          placeholder={t('discovery.searchFacilities')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          leading={<Search className="h-4 w-4" />}
        />
        <Select aria-label={t('common.radius')} value={radiusKm} onChange={(e) => setRadius(Number(e.target.value))}>
          {RADII.map((r) => (
            <option key={r} value={r}>
              {r ? `≤ ${r} ${t('common.km')}` : t('common.anyRadius')}
            </option>
          ))}
        </Select>
        <div className="flex flex-wrap items-center gap-4 md:col-span-full">
          <Toggle checked={openNow} onChange={setOpenNow} label={t('common.openNowOnly')} />
          {kind === 'hospitals' && <Toggle checked={emergency} onChange={setEmergency} label={t('discovery.emergency24')} />}
          {kind === 'labs' && (
            <Toggle checked={homeCollection} onChange={setHomeCollection} label={t('discovery.homeCollection')} />
          )}
          <div className="ms-auto min-w-[16rem] flex-1 md:flex-none">
            <LocationBar state={geo.state} onRequest={geo.request} />
          </div>
        </div>
      </Card>

      <div className="mt-4 flex items-center justify-between">
        <p className="text-sm text-ink-muted" aria-live="polite">
          {list.data && t('discovery.results', { n: list.data.length })}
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

      <div className="mt-3 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className={cn('stagger grid content-start gap-3', mobileView === 'map' && 'hidden lg:grid')}>
          {list.isError && (
            <ErrorState message={t('errors.generic')} onRetry={() => list.refetch()} retryLabel={t('common.retry')} />
          )}
          {list.isLoading && Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-40" />)}
          {list.data?.length === 0 && <EmptyState title={t('common.noResults')} />}
          {list.data?.map((f) => (
            <div key={f.id} id={`facility-${f.id}`}>
              <FacilityCard
                f={f}
                active={hover === f.id || selected === f.id}
                onHover={setHover}
                parentName={parentName(f.parentFacilityId)}
              />
            </div>
          ))}
        </div>
        <div className={cn('lg:block', mobileView === 'list' && 'hidden')}>
          <Card className="sticky top-20 h-[70vh] overflow-hidden p-1.5 lg:h-[calc(100vh-7rem)]">
            <MapView
              points={points}
              origin={geo.origin}
              showOrigin={geo.isReal}
              originLabel={t('common.yourLocation')}
              activeId={hover ?? selected}
              onSelect={(id) => {
                setSelected(Number(id));
                document.getElementById(`facility-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              renderPopup={(p) => (
                <div className="min-w-[170px]">
                  <p className="font-semibold text-ink">{p.label}</p>
                  <p className="text-xs text-ink-muted">{p.sublabel}</p>
                  <button
                    className="mt-1.5 text-xs font-semibold text-brand-600"
                    onClick={() => nav(facilityPath({ id: Number(p.id), type: p.type }))}
                  >
                    {t('common.viewDetails')}
                  </button>
                </div>
              )}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
