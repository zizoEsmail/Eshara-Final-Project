import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link, useNavigate } from '@/components/motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileWarning, Info, Pill, Search, ShieldCheck, Store, Tablets, X } from 'lucide-react';
import { ApiError } from '@/types';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { medicineService } from '@/services/endpoints/medicines';
import { patientService } from '@/services/endpoints/patient';
import { qk } from '@/services/queryKeys';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useDebounced } from '@/hooks/useDebounced';
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Skeleton,
  cn,
} from '@/components/ui';
import { PageHeader } from '@/components/shared/PageHeader';
import { FeatureCard, MiniStat } from '@/components/shared/PageKit';
import { LocationBar } from '@/components/shared/LocationBar';
import { DistanceTag, OpenBadge } from '@/components/shared/StatusBadges';
import { facilityPath } from '@/components/shared/FacilityCard';
import { MapView } from '@/components/maps/MapView';
export function MedicineSearchPage({ embedded = false }) {
  const { t, l } = useI18n();
  const [params, setParams] = useSearchParams();
  const geo = useGeolocation();
  const q = params.get('q') ?? '';
  const selectedId = Number(params.get('m')) || null;
  const catId = Number(params.get('cat')) || null;
  const dq = useDebounced(q);
  const [reserveRow, setReserveRow] = useState(null);
  const [hover, setHover] = useState(null);
  const update = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };
  const results = useQuery({ queryKey: qk.medicines(dq), queryFn: () => medicineService.search(dq) });
  const medicine = useQuery({
    queryKey: qk.medicine(selectedId ?? 0),
    queryFn: () => medicineService.get(selectedId),
    enabled: Boolean(selectedId),
  });
  const availability = useQuery({
    queryKey: qk.medicineAvailability(selectedId ?? 0, geo.origin),
    queryFn: () => medicineService.availability(selectedId, geo.origin),
    enabled: Boolean(selectedId),
  });
  const alternatives = useQuery({
    queryKey: qk.alternatives(selectedId ?? 0),
    queryFn: () => medicineService.alternatives(selectedId),
    enabled: Boolean(selectedId),
  });
  const inStock = (availability.data ?? []).filter((r) => r.available > 0);
  const cats = useQuery({ queryKey: ['medicine-categories'], queryFn: medicineService.categories, enabled: Boolean(catId) });
  const catName = l(cats.data?.find((c) => c.id === catId)?.name);
  const shown = catId ? (results.data ?? []).filter((m) => m.categoryId === catId) : results.data;
  const points = useMemo(
    () =>
      inStock.map((r) => ({
        id: r.facility.id,
        position: r.facility.location,
        type: r.facility.type,
        label: l(r.facility.name),
        sublabel: `${r.available}`,
      })),
    [inStock, l],
  );
  return (
    <div className={embedded ? 'container-page pb-14' : 'container-page py-8'}>
      {!embedded && <PageHeader title={t('medicine.title')} subtitle={t('medicine.sub')} />}
      {!embedded && (
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <MiniStat icon={Tablets} tone="primary" label={t('nav.medicines')} value={results.data ? results.data.length : '—'} />
        <MiniStat icon={Store} label={t('nav.pharmacies')} value={selectedId && availability.data ? availability.data.length : '—'} />
        <MiniStat icon={CheckCircle2} label={t('medicine.branchesInStock')} value={selectedId && availability.data ? inStock.length : '—'} />
      </div>
      )}
      <div className="mt-4 grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="grid content-start gap-3">
          {catId && (
            <button
              type="button"
              onClick={() => update('cat', '')}
              className="inline-flex items-center gap-2 justify-self-start rounded-full bg-gradient-to-r from-brand-600 to-brand-800 py-1.5 pe-2 ps-4 text-xs font-semibold text-white shadow-glow rtl:bg-gradient-to-l"
              aria-label={t('common.clear')}
            >
              {catName || '…'}
              <X className="h-4 w-4 rounded-full bg-white/20 p-0.5" />
            </button>
          )}
          <Input
            value={q}
            onChange={(e) => update('q', e.target.value)}
            placeholder={t('medicine.placeholder')}
            leading={<Search className="h-4 w-4" />}
            aria-label={t('common.search')}
            autoFocus={!embedded}
          />
          <Card className="overflow-hidden">
            {results.isLoading ? (
              <div className="p-4">
                <Skeleton className="h-40" />
              </div>
            ) : shown?.length === 0 ? (
              <p className="p-4 text-sm text-ink-muted">{t('common.noResults')}</p>
            ) : (
              <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto" role="listbox" aria-label={t('nav.medicines')}>
                {shown?.map((m) => (
                  <li key={m.id}>
                    <button
                      role="option"
                      aria-selected={selectedId === m.id}
                      onClick={() => update('m', String(m.id))}
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-3 text-start transition',
                        selectedId === m.id ? 'bg-gradient-to-r from-brand-600 to-brand-800 text-white rtl:bg-gradient-to-l' : 'hover:bg-canvas',
                      )}
                    >
                      <Pill
                        className={cn('mt-0.5 h-4 w-4 shrink-0', selectedId === m.id ? 'text-white' : 'text-ink-muted')}
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">{l(m.name)}</span>
                        <span className={cn('block text-xs', selectedId === m.id ? 'text-white/75' : 'text-ink-muted')}>
                          {m.genericName} · {l(m.dosageForm)} · {m.manufacturer}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="grid content-start gap-4">
          {!selectedId ? (
            <EmptyState icon={<Pill className="h-5 w-5" />} title={t('medicine.pick')} />
          ) : medicine.isError ? (
            <ErrorState message={t('errors.generic')} />
          ) : (
            <>
              <FeatureCard bodyClassName="p-5">
                {medicine.data ? (
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-brand-800">
                        <Pill className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-xl font-bold">{l(medicine.data.name)}</h2>
                        <p className="text-sm text-white/75">
                          {medicine.data.genericName} {medicine.data.strength} · {l(medicine.data.dosageForm)} · {medicine.data.manufacturer}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {medicine.data.requiresPrescription && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">
                          <FileWarning className="h-3.5 w-3.5" />
                          {t('medicine.rx')}
                        </span>
                      )}
                      {availability.data && (
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-800">
                          {t('medicine.availableAt', { n: inStock.length })}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <Skeleton className="h-12 bg-white/10" />
                )}
                <div className="mt-4 rounded-xl bg-white/95 px-3 py-2">
                  <LocationBar state={geo.state} onRequest={geo.request} />
                </div>
              </FeatureCard>

              <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
                <Card>
                  {availability.isLoading ? (
                    <div className="p-5">
                      <Skeleton className="h-48" />
                    </div>
                  ) : availability.data?.length === 0 ? (
                    <p className="p-5 text-sm text-ink-muted">{t('medicine.none')}</p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {availability.data?.map((r) => (
                        <AvailabilityRow
                          key={r.inventoryId}
                          r={r}
                          active={hover === r.facility.id}
                          onHover={setHover}
                          onReserve={() => setReserveRow(r)}
                        />
                      ))}
                    </ul>
                  )}
                </Card>
                <Card className="h-80 overflow-hidden p-1.5 xl:sticky xl:top-20 xl:h-[28rem]">
                  <MapView
                    points={points}
                    origin={geo.origin}
                    showOrigin={geo.isReal}
                    activeId={hover}
                    originLabel={t('common.yourLocation')}
                  />
                </Card>
              </div>

              {alternatives.data && alternatives.data.length > 0 && (
                <Card>
                  <CardHeader title={t('medicine.alternatives')} />
                  <div className="p-5">
                    <Alert icon={<ShieldCheck className="mt-0.5 h-4 w-4" />}>{t('medicine.altNote')}</Alert>
                    <ul className="mt-3 grid gap-2">
                      {alternatives.data.map((a) => (
                        <li key={a.id}>
                          <button
                            onClick={() => update('m', String(a.id))}
                            className="flex w-full items-center justify-between rounded-lg border border-line px-4 py-3 text-start text-sm hover:border-brand-300"
                          >
                            <span>
                              <span className="font-semibold">{l(a.name)}</span>{' '}
                              <span className="text-ink-muted">· {a.manufacturer}</span>
                            </span>
                            <span className="text-brand-600">{t('common.viewDetails')}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Card>
              )}
            </>
          )}
        </div>
      </div>

      <ReserveModal row={reserveRow} medicineName={l(medicine.data?.name)} onClose={() => setReserveRow(null)} />
    </div>
  );
}
function AvailabilityRow({ r, active, onHover, onReserve }) {
  const { t, l, fmtMoney, fmtRelative } = useI18n();
  return (
    <li
      className={cn('flex flex-wrap items-center gap-3 px-5 py-4 transition', active && 'bg-brand-50/60')}
      onMouseEnter={() => onHover(r.facility.id)}
      onMouseLeave={() => onHover(null)}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Link to={facilityPath(r.facility)} className="font-semibold hover:text-brand-700">
            {l(r.facility.name)}
          </Link>
          <DistanceTag km={r.facility.distanceKm} />
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <OpenBadge f={r.facility} />
          {r.available > 0 ? (
            <Badge tone="success">{t('medicine.inStock', { n: r.available })}</Badge>
          ) : (
            <Badge>{t('medicine.outOfStock')}</Badge>
          )}
          <span className="text-xs text-ink-muted">{t('medicine.lastUpdate', { time: fmtRelative(r.updatedAt) })}</span>
        </div>
      </div>
      <span className="num text-lg font-bold">{fmtMoney(r.price)}</span>
      <Button size="sm" variant="teal" disabled={r.available === 0} onClick={onReserve}>
        {t('medicine.reserve')}
      </Button>
    </li>
  );
}
function ReserveModal({ row, medicineName, onClose }) {
  const { t, l, fmtMoney } = useI18n();
  const { hasRole, isAuthenticated } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);
  const reserve = useMutation({
    mutationFn: () => patientService.reserve({ inventoryId: row.inventoryId, quantity: qty }),
    onSuccess: () => {
      setDone(true);
      qc.invalidateQueries({ queryKey: ['medicineAvailability'] });
      qc.invalidateQueries({ queryKey: ['branchStock'] });
      qc.invalidateQueries({ queryKey: qk.reservations });
      qc.invalidateQueries({ queryKey: qk.notifications });
    },
  });
  const close = () => {
    setQty(1);
    setDone(false);
    reserve.reset();
    onClose();
  };
  const errMsg =
    reserve.error instanceof ApiError && reserve.error.code === 'INSUFFICIENT_STOCK'
      ? t('medicine.exceeds', { n: row?.available ?? 0 })
      : reserve.error
        ? t('errors.generic')
        : null;
  return (
    <Modal open={Boolean(row)} onClose={close} title={row ? t('medicine.reserveTitle', { name: l(row.facility.name) }) : ''}>
      {row &&
        (done ? (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
            <p className="mt-3 font-semibold">{t('medicine.reserved')}</p>
            <ButtonLink to="/patient/reservations" className="mt-5" onClick={close}>
              {t('dash.reservations')}
            </ButtonLink>
          </div>
        ) : !isAuthenticated || !hasRole('Patient') ? (
          <div className="grid gap-4">
            <Alert icon={<Info className="mt-0.5 h-4 w-4" />}>{t('booking.loginRequired')}</Alert>
            <Button onClick={() => nav(`/login?next=${encodeURIComponent(location.pathname + location.search)}`)}>
              {t('nav.login')}
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            <p className="font-semibold">{medicineName}</p>
            <div className="flex items-end gap-3">
              <Input
                label={t('medicine.quantity')}
                type="number"
                min={1}
                max={row.available}
                value={qty}
                className="w-28"
                onChange={(e) => setQty(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                hint={t('medicine.inStock', { n: row.available })}
              />
              <div className="pb-6 text-sm text-ink-muted">
                × {fmtMoney(row.price)} = <span className="num font-bold text-ink">{fmtMoney(row.price * qty)}</span>
              </div>
            </div>
            {qty > row.available && <p className="field-error">{t('medicine.exceeds', { n: row.available })}</p>}
            {errMsg && <ErrorState message={errMsg} />}
            <p className="text-xs text-ink-muted">{t('medicine.holdNote')}</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={close}>
                {t('common.cancel')}
              </Button>
              <Button variant="teal" loading={reserve.isPending} disabled={qty > row.available} onClick={() => reserve.mutate()}>
                {t('medicine.reserveBtn')}
              </Button>
            </div>
          </div>
        ))}
    </Modal>
  );
}
