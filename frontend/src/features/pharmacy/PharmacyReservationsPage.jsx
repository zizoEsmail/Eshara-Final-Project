import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pill } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { pharmacyService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Button, Card, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { DashHeader, IconBubble, PillTabs } from '@/components/shared/PageKit';
import { ReservationStatusBadge } from '@/components/shared/StatusBadges';
import { apiErrorText } from '@/utils/apiError';

const ACTIONS = {
  Pending: [['Ready', 'pharm.markReady', 'primary'], ['Cancelled', 'common.cancel', 'danger']],
  Ready: [['Collected', 'pharm.markCollected', 'primary'], ['Cancelled', 'common.cancel', 'danger']],
};

export function PharmacyReservationsPage() {
  const { t, l, fmtMoney, fmtRelative } = useI18n();
  const qc = useQueryClient();
  const [tab, setTab] = useState('open');
  const { data, isLoading } = useQuery({ queryKey: qk.pharmacyReservations, queryFn: pharmacyService.reservations });
  const change = useMutation({ mutationFn: ({ id, status }) => pharmacyService.setReservationStatus(id, status), onSuccess: () => qc.invalidateQueries() });
  const all = data ?? [];
  const open = all.filter((r) => r.status === 'Pending' || r.status === 'Ready');
  const list = tab === 'open' ? open : all;
  return (
    <div className="grid gap-5">
      <DashHeader title={t('dash.reservations')} subtitle={t('pharm.resSub')} />
      <div><PillTabs tabs={[{ id: 'open', label: t('pharm.open'), count: open.length }, { id: 'all', label: t('dash.all'), count: all.length }]} value={tab} onChange={setTab} label={t('dash.reservations')} /></div>
      {change.isError && <ErrorState message={apiErrorText(t, change.error)} />}
      {isLoading ? <Skeleton className="h-40" /> : list.length === 0 ? <EmptyState title={t('dash.noReservations')} /> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((r) => (
            <Card key={r.id} className="p-5">
              <div className="flex items-start gap-3">
                <IconBubble icon={Pill} tone={ACTIONS[r.status] ? 'primary' : 'light'} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold"><span className="num">{r.quantity} ×</span> {l(r.medicine?.name)}</p>
                    <ReservationStatusBadge status={r.status} />
                  </div>
                  <p className="text-sm text-ink-muted">{l(r.patientName)} · {fmtRelative(r.createdAt)}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
                <span className="num font-bold">{fmtMoney(r.unitPrice * r.quantity)}</span>
                <div className="flex gap-2">
                  {(ACTIONS[r.status] ?? []).map(([status, label, variant]) => (
                    <Button key={status} size="sm" variant={variant} loading={change.isPending && change.variables?.id === r.id && change.variables?.status === status} onClick={() => change.mutate({ id: r.id, status })}>{t(label)}</Button>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
