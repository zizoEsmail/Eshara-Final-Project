import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from '@/components/motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, Star, MessageSquare, Clock, Info, MapPin, Navigation, Phone, Search, Siren, Truck } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { patientService } from '@/services/endpoints/patient';
import { apiErrorText } from '@/utils/apiError';
import { discoveryService } from '@/services/endpoints/discovery';
import { medicineService } from '@/services/endpoints/medicines';
import { qk } from '@/services/queryKeys';
import { useGeolocation } from '@/hooks/useGeolocation';
import { Alert, Badge, Button, Card, CardHeader, ErrorState, Input, Rating, Skeleton, Toggle, buttonClass, cn } from '@/components/ui';
import { DistanceTag, OpenBadge, VerifiedBadge } from '@/components/shared/StatusBadges';
import { FACILITY_ICON, FacilityCard, facilityPath } from '@/components/shared/FacilityCard';
import { DoctorCard } from '@/components/shared/DoctorCard';
import { ReviewList } from '@/components/shared/ReviewList';
import { MapView } from '@/components/maps/MapView';
import { FeatureCard, MiniStat } from '@/components/shared/PageKit';
import { directionsUrl } from '@/utils/geo';
import { fmtClock } from '@/utils/time';
export function FacilityDetailsPage() {
  const id = Number(useParams().id);
  const { t, l, dict, locale } = useI18n();
  const geo = useGeolocation();
  const fq = useQuery({ queryKey: [...qk.facility(id), geo.origin], queryFn: () => discoveryService.facility(id, geo.origin) });
  const f = fq.data;
  const isLab = f?.type === 'Laboratory';
  const isPharmacy = f?.type === 'Pharmacy';
  const hasDoctors = f && ['Hospital', 'Clinic', 'OutpatientClinic'].includes(f.type);
  const doctors = useQuery({
    queryKey: qk.doctors({ facilityId: id }),
    queryFn: async () => {
      // A hospital's doctors work in its outpatient clinics (children), so include them.
      const ids = [id, ...(f?.children.map((c) => c.id) ?? [])];
      const lists = await Promise.all(ids.map((fid) => discoveryService.doctors({ facilityId: fid })));
      return [...new Map(lists.flat().map((d) => [d.id, d])).values()];
    },
    enabled: Boolean(hasDoctors),
  });
  const specs = useQuery({ queryKey: qk.specialties, queryFn: discoveryService.specialties });
  const all = useQuery({ queryKey: qk.facilities({ all: true }), queryFn: () => discoveryService.facilities({}) });
  if (fq.isLoading)
    return (
      <div className="container-page grid gap-4 py-8">
        <Skeleton className="h-40" />
        <Skeleton className="h-80" />
      </div>
    );
  if (fq.isError || !f)
    return (
      <div className="container-page py-12">
        <ErrorState message={t('facility.notFound')} />
      </div>
    );
  const Icon = FACILITY_ICON[f.type];
  const today = new Date().getDay();
  return (
    <div className="container-page py-8">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <FeatureCard bodyClassName="p-6">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white text-brand-800">
              <Icon className="h-7 w-7" />
            </span>
            <div className="min-w-0">
              <p className="text-sm text-white/75">{t(`facilityType.${f.type}`)}</p>
              <h1 className="text-2xl font-bold sm:text-[28px]">{l(f.name)}</h1>
              {f.parent && (
                <p className="mt-1 text-sm text-white/75">
                  {t('discovery.partOf', { name: '' })}
                  <Link to={facilityPath(f.parent)} className="font-semibold text-white underline-offset-2 hover:underline">
                    {l(f.parent.name)}
                  </Link>
                </p>
              )}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white px-1.5 py-1"><OpenBadge f={f} /></span>
            {f.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">
                <BadgeCheck className="h-3.5 w-3.5" />
                {t('common.verified')}
              </span>
            )}
            {f.hasEmergency && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">
                <Siren className="h-3.5 w-3.5" />
                {t('discovery.emergency24')}
              </span>
            )}
            {f.homeCollection && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">
                <Truck className="h-3.5 w-3.5" />
                {t('discovery.homeCollection')}
              </span>
            )}
          </div>
          {f.description && <p className="mt-4 max-w-2xl text-white/85">{l(f.description)}</p>}
          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <div className="flex gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white/70" />
              <div>
                <dt className="sr-only">{t('common.address')}</dt>
                <dd>{l(f.address)}</dd>
              </div>
            </div>
            <div className="flex gap-2">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-white/70" />
              <div>
                <dt className="sr-only">{t('common.phone')}</dt>
                <dd dir="ltr" className="text-start">
                  <a className="font-semibold hover:underline" href={`tel:${f.phone.replace(/\s/g, '')}`}>{f.phone}</a>
                </dd>
              </div>
            </div>
            {f.emergencyPhone && (
              <div className="flex gap-2">
                <Siren className="mt-0.5 h-4 w-4 shrink-0 text-[#FFB4B4]" />
                <div>
                  <dt className="text-white/70">{t('facility.emergencyLine')}</dt>
                  <dd dir="ltr" className="text-start">
                    <a className="font-semibold text-[#FFB4B4] hover:underline" href={`tel:${f.emergencyPhone.replace(/\s/g, '')}`}>
                      {f.emergencyPhone}
                    </a>
                  </dd>
                </div>
              </div>
            )}
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={`tel:${f.phone.replace(/\s/g, '')}`} className={buttonClass('primary', 'md', '!bg-white !text-brand-800 hover:!bg-brand-100')}>
              <Phone className="h-4 w-4" />
              {t('common.call')}
            </a>
            <a href={directionsUrl(f.location)} target="_blank" rel="noreferrer" className={buttonClass('ghost', 'md', '!text-white bg-white/15 hover:!bg-white/25')}>
              <Navigation className="h-4 w-4" />
              {t('common.directions')}
            </a>
          </div>
        </FeatureCard>
        <Card className="h-64 overflow-hidden p-1.5 lg:h-auto">
          <MapView
            points={[{ id: f.id, position: f.location, type: f.type, label: l(f.name) }]}
            origin={geo.origin}
            showOrigin={geo.isReal}
            className="h-full w-full"
          />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={Star} label={t('common.rating')} value={f.rating.toFixed(1)} />
        <MiniStat icon={MessageSquare} label={t('doctor.reviews')} value={f.reviewCount} />
        <MiniStat icon={Navigation} label={t('common.distance')} value={f.distanceKm === undefined ? '—' : `${f.distanceKm.toFixed(1)} ${t('common.km')}`} />
        <MiniStat icon={Clock} label={t('facility.hours')} value={f.is24Hours ? '24/7' : f.isOpenNow ? t('common.open') : t('common.closed')} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-6">
          {f.departments.length > 0 && (
            <Card>
              <CardHeader title={t('facility.departments')} />
              <div className="flex flex-wrap gap-2 p-5">
                {f.departments.map((d) => (
                  <Badge key={d.id} tone="brand" className="!px-3 !py-1 !text-sm">
                    {l(d.name)}
                  </Badge>
                ))}
              </div>
            </Card>
          )}
          {f.children.length > 0 && (
            <Card>
              <CardHeader title={t('facility.internal')} />
              <div className="grid gap-3 p-5 md:grid-cols-2">
                {f.children.map((c) => (
                  <FacilityCard key={c.id} f={c} />
                ))}
              </div>
            </Card>
          )}
          {hasDoctors && (
            <Card>
              <CardHeader title={t('facility.doctors')} />
              <div className="grid gap-3 p-5">
                {doctors.isLoading && <Skeleton className="h-40" />}
                {doctors.data?.length === 0 && <p className="text-sm text-ink-muted">{t('common.noResults')}</p>}
                {doctors.data?.map((d) => (
                  <DoctorCard
                    key={d.id}
                    d={d}
                    specialtyName={l(specs.data?.find((s) => s.id === d.specialtyIds[0])?.name)}
                    facilityNames={d.assignments.map((a) => l(all.data?.find((x) => x.id === a.facilityId)?.name))}
                  />
                ))}
              </div>
            </Card>
          )}
          {isLab && <LabTests facilityId={f.id} />}
          {isPharmacy && <BranchStock facilityId={f.id} />}
          <Card>
            <CardHeader title={t('doctor.reviews')} />
            <div className="p-5">
              <ReviewList target={{ facilityId: f.id }} />
            </div>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader title={t('facility.hours')} />
          <div className="p-5">
            {f.followsParentHours && (
              <div className="mb-3">
                <Alert icon={<Info className="mt-0.5 h-4 w-4" />}>{t('facility.parentClosedNote')}</Alert>
              </div>
            )}
            {f.is24Hours ? (
              <p className="flex items-center gap-2 font-semibold text-success">
                <Clock className="h-4 w-4" />
                {t('common.open24')}
              </p>
            ) : (
              <table className="w-full text-sm">
                <tbody>
                  {dict.days.map((dn, i) => {
                    const h = f.hours.find((x) => x.dayOfWeek === i);
                    return (
                      <tr
                        key={dn}
                        className={cn('border-b border-line last:border-0', i === today && 'font-semibold text-brand-700')}
                      >
                        <td className="py-2">{dn}</td>
                        <td className="num py-2 text-end" dir="ltr">
                          {!h || h.isClosed ? (
                            <span className="text-ink-muted">{t('common.closed')}</span>
                          ) : (
                            `${fmtClock(h.open, locale)} – ${fmtClock(h.close, locale)}`
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
function LabTests({ facilityId }) {
  const { t, l, fmtMoney } = useI18n();
  const [q, setQ] = useState('');
  const { hasRole, isAuthenticated } = useAuth();
  const isPatient = hasRole('Patient');
  const qc = useQueryClient();
  const [picked, setPicked] = useState([]);
  const [home, setHome] = useState(false);
  const [when, setWhen] = useState(() => { const d = new Date(Date.now() + 86400000); d.setHours(9, 0, 0, 0); return toLocalInput(d); });
  const [address, setAddress] = useState('');
  const [done, setDone] = useState(false);
  const request = useMutation({
    mutationFn: () => patientService.requestLabTests({ facilityId, testIds: picked, homeCollection: home, scheduledAt: new Date(when).toISOString(), address }),
    onSuccess: () => { setDone(true); setPicked([]); qc.invalidateQueries({ queryKey: qk.labOrders }); },
  });
  const { data, isLoading } = useQuery({
    queryKey: qk.labTests(facilityId),
    queryFn: () => discoveryService.labTests(facilityId),
  });
  const rows = useMemo(
    () =>
      (data?.tests ?? []).filter(
        (r) => !q || `${r.test.name.en} ${r.test.name.ar} ${r.test.code}`.toLowerCase().includes(q.toLowerCase()),
      ),
    [data, q],
  );
  return (
    <Card>
      <CardHeader
        title={t('facility.tests')}
        action={
          <div className="w-48">
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('facility.searchTests')}
              leading={<Search className="h-4 w-4" />}
              aria-label={t('facility.searchTests')}
            />
          </div>
        }
      />
      {isLoading ? (
        <div className="p-5">
          <Skeleton className="h-40" />
        </div>
      ) : rows.length === 0 ? (
        <p className="p-5 text-sm text-ink-muted">{t('facility.noTests')}</p>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.testId} className="flex items-center gap-4 px-5 py-3">
              {isPatient && (
                <input
                  type="checkbox"
                  className="h-4 w-4 shrink-0 rounded border-line text-brand-600"
                  checked={picked.includes(r.testId)}
                  onChange={(e) => { setDone(false); setPicked((p) => (e.target.checked ? [...p, r.testId] : p.filter((x) => x !== r.testId))); }}
                  aria-label={l(r.test.name)}
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {l(r.test.name)} <span className="font-mono text-xs text-ink-muted">{r.test.code}</span>
                </p>
                <p className="text-xs text-ink-muted">
                  {l(data?.categories.find((c) => c.id === r.test.categoryId)?.name)} ·{' '}
                  {t('facility.turnaround', { n: r.turnaroundHours })}
                  {r.test.preparation && <> · {l(r.test.preparation)}</>}
                </p>
              </div>
              {r.homeCollection && <Truck className="h-4 w-4 text-teal-600" aria-label={t('discovery.homeCollection')} />}
              <span className="num shrink-0 font-bold">{fmtMoney(r.price)}</span>
            </li>
          ))}
        </ul>
      )}
      {!isPatient && (data?.tests?.length ?? 0) > 0 && (
        <div className="border-t border-line px-5 py-4 text-sm text-ink-muted">
          {isAuthenticated ? t('pat.patientsOnly') : <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="font-semibold text-brand-600 hover:underline">{t('pat.loginToRequest')}</Link>}
        </div>
      )}
      {isPatient && done && (
        <div className="border-t border-line px-5 py-4"><Alert tone="success">{t('pat.requestSent')} <Link to={home ? '/patient/home-services' : '/patient/lab-results'} className="font-semibold underline">{t('common.viewDetails')}</Link></Alert></div>
      )}
      {isPatient && picked.length > 0 && (() => {
        const sel = (data?.tests ?? []).filter((r) => picked.includes(r.testId));
        const canHome = sel.every((r) => r.homeCollection);
        const total = sel.reduce((s, r) => s + r.price, 0);
        return (
          <div className="grid gap-3 border-t border-line bg-brand-50/50 px-5 py-4">
            <div className="flex flex-wrap items-end gap-3">
              <Input label={t('pat.when')} type="datetime-local" dir="ltr" value={when} onChange={(e) => setWhen(e.target.value)} className="w-56" />
              {canHome && <Toggle checked={home} onChange={setHome} label={t('discovery.homeCollection')} />}
            </div>
            {home && canHome && <Input label={t('common.address')} value={address} onChange={(e) => setAddress(e.target.value)} />}
            {request.isError && <ErrorState message={apiErrorText(t, request.error)} />}
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">{t('pat.selected', { n: sel.length })} · <span className="num font-bold">{fmtMoney(total)}</span></span>
              <Button loading={request.isPending} disabled={home && canHome && !address.trim()} onClick={() => { if (!canHome) setHome(false); request.mutate(); }}>{t('pat.requestTests')}</Button>
            </div>
          </div>
        );
      })()}
    </Card>
  );
}
function BranchStock({ facilityId }) {
  const { t, l, fmtMoney, fmtRelative } = useI18n();
  const { data, isLoading } = useQuery({
    queryKey: ['branchStock', facilityId],
    queryFn: () => medicineService.branchStock(facilityId),
  });
  return (
    <Card>
      <CardHeader title={t('nav.medicines')} />
      {isLoading ? (
        <div className="p-5">
          <Skeleton className="h-40" />
        </div>
      ) : !data?.length ? (
        <p className="px-5 py-6 text-sm text-ink-muted">{t('branch.noStock')}</p>
      ) : (
        <ul className="divide-y divide-line">
          {data?.map((r) => (
            <li key={r.medicine.id} className="flex items-center gap-4 px-5 py-3">
              <div className="min-w-0 flex-1">
                <Link to={`/medicines?m=${r.medicine.id}`} className="font-medium hover:text-brand-700">
                  {l(r.medicine.name)}
                </Link>
                <p className="text-xs text-ink-muted">
                  {r.medicine.manufacturer} · {t('medicine.lastUpdate', { time: fmtRelative(r.updatedAt) })}
                </p>
              </div>
              {r.available > 0 ? (
                <Badge tone="success">{t('medicine.inStock', { n: r.available })}</Badge>
              ) : (
                <Badge>{t('medicine.outOfStock')}</Badge>
              )}
              <span className="num w-20 shrink-0 text-end font-bold">{fmtMoney(r.price)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** yyyy-MM-ddTHH:mm in local time for <input type="datetime-local">. */
function toLocalInput(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
