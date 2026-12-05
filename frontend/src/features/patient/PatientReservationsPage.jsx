import { useState } from 'react';
import { Link } from '@/components/motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, Pill, Wallet } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { patientService } from '@/services/endpoints/patient';
import { medicineService } from '@/services/endpoints/medicines';
import { qk } from '@/services/queryKeys';
import { Button, ButtonLink, Card, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { ReservationStatusBadge } from '@/components/shared/StatusBadges';
import { facilityPath } from '@/components/shared/FacilityCard';
import { usePatientLookups } from './usePatientLookups';
import { RateFacilityButton } from './RateFacilityButton';
import { DashHeader, MiniStat, PillTabs } from '@/components/shared/PageKit';

const HOLD_HOURS = 24;
const isActive = (r) => r.status === 'Pending' || r.status === 'Ready';

export function PatientReservationsPage() {
  const { t, l, fmtMoney, fmtNumber, fmtDate } = useI18n();
  const qc = useQueryClient();
  const { facility } = usePatientLookups();
  const [tab, setTab] = useState('active');
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: qk.reservations, queryFn: patientService.reservations });
  const meds = useQuery({ queryKey: qk.medicines(''), queryFn: () => medicineService.search('') });
  const cancel = useMutation({
    mutationFn: (id) => patientService.cancelReservation(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.reservations });
      qc.invalidateQueries({ queryKey: ['medicineAvailability'] });
    },
  });

  const all = data ?? [];
  const active = all.filter(isActive);
  const list = tab === 'active' ? active : all;
  const now = Date.now();
  const tabs = [
    { id: 'active', label: t('dash.activeReservations'), count: active.length },
    { id: 'all', label: t('dash.all'), count: all.length },
  ];

  return (
    <div className="grid gap-5">
      <DashHeader
        title={t('dash.reservations')}
        subtitle={t('dash.resSub')}
        actions={<ButtonLink to="/medicines" icon={<Pill className="h-4 w-4" />}>{t('medicine.title')}</ButtonLink>}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <MiniStat icon={Clock} tone="primary" label={t('dash.activeReservations')} value={active.length} />
        <MiniStat icon={CheckCircle2} label={t('resStatus.Collected')} value={all.filter((r) => r.status === 'Collected').length} />
        <MiniStat icon={Wallet} label={t('dash.totalReserved')} value={fmtMoney(active.reduce((s, r) => s + r.unitPrice * r.quantity, 0))} />
      </div>
      <div><PillTabs tabs={tabs} value={tab} onChange={setTab} label={t('dash.reservations')} /></div>

      {isError && <ErrorState message={t('errors.generic')} onRetry={() => refetch()} retryLabel={t('common.retry')} />}
      {isLoading ? (
        <Skeleton className="h-40" />
      ) : list.length === 0 ? (
        <EmptyState title={t('dash.noReservations')} action={<ButtonLink to="/medicines">{t('medicine.title')}</ButtonLink>} />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((r) => {
            const f = facility(r.facilityId);
            const m = meds.data?.find((x) => x.id === r.medicineId);
            const on = isActive(r);
            const hoursLeft = Math.max(0, (new Date(r.expiresAt).getTime() - now) / 3600000);
            return (
              <Card key={r.id} className="p-5">
                <div className="flex items-start gap-4">
                  <span className={on ? 'grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white' : 'grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700'}>
                    <Pill className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-brand-800">
                        <span className="num">{r.quantity} ×</span> {l(m?.name)}
                      </p>
                      <ReservationStatusBadge status={r.status} />
                    </div>
                    {f && (
                      <Link to={facilityPath(f)} className="text-sm text-ink-muted hover:text-brand-700">
                        {l(f.name)}
                      </Link>
                    )}
                  </div>
                </div>
                {on && (
                  <div className="mt-4">
                    <div className="h-1.5 overflow-hidden rounded-full bg-brand-100">
                      <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, (hoursLeft / HOLD_HOURS) * 100)}%` }} />
                    </div>
                    <p className="mt-1.5 text-xs text-ink-muted">{t('dash.timeLeft', { h: fmtNumber(Math.ceil(hoursLeft)) })}</p>
                  </div>
                )}
                {r.status === 'Collected' && <div className="mt-3 flex justify-end"><RateFacilityButton facilityId={r.facilityId} labelKey="rateFacility.ratePharmacy" /></div>}
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
                  <span className="text-xs text-ink-muted">{fmtDate(r.createdAt, { day: 'numeric', month: 'short' })}</span>
                  <div className="flex items-center gap-3">
                    <span className="num font-bold text-brand-800">{fmtMoney(r.unitPrice * r.quantity)}</span>
                    {on && (
                      <Button size="sm" variant="danger" loading={cancel.isPending && cancel.variables === r.id} onClick={() => cancel.mutate(r.id)}>
                        {t('dash.cancelReservation')}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
