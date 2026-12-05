import { AddBranchButton } from '@/components/shared/AddBranchButton';
import { useQueries, useQuery } from '@tanstack/react-query';
import { AlertTriangle, Clock, PackageCheck, Store } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { pharmacyService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Card, Skeleton } from '@/components/ui';
import { CardTitle, DashHeader, DetailsPill, MiniStat } from '@/components/shared/PageKit';
import { ReservationStatusBadge } from '@/components/shared/StatusBadges';
import { greetingKey } from '@/features/admin/AdminOverviewPage';

export const LOW_STOCK = 5;

export function PharmacyOverviewPage() {
  const { t, l, lang, fmtRelative } = useI18n();
  const { user } = useAuth();
  const branches = useQuery({ queryKey: qk.pharmacyBranches, queryFn: pharmacyService.branches });
  const res = useQuery({ queryKey: qk.pharmacyReservations, queryFn: pharmacyService.reservations });
  const inv = useQueries({ queries: (branches.data ?? []).map((b) => ({ queryKey: qk.pharmacyInventory(b.id), queryFn: () => pharmacyService.inventory(b.id) })) });
  const rows = inv.flatMap((q, i) => (q.data ?? []).map((r) => ({ ...r, branch: branches.data[i] })));
  const low = rows.filter((r) => r.quantity - r.reservedQuantity <= LOW_STOCK);
  const pending = (res.data ?? []).filter((r) => r.status === 'Pending' || r.status === 'Ready');

  return (
    <div className="grid gap-5">
      <DashHeader title={`${t(greetingKey())}${lang === 'ar' ? '،' : ','}`} accent={`${l(user?.fullName).split(' ')[0]}!`} subtitle={t('roles.Pharmacist')} actions={<AddBranchButton types={['Pharmacy']} create={pharmacyService.createBranch} />} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={Clock} tone="primary" label={t('pharm.toPrepare')} value={pending.length} />
        <MiniStat icon={AlertTriangle} label={t('pharm.lowStock')} value={low.length} />
        <MiniStat icon={PackageCheck} label={t('pharm.items')} value={rows.length} />
        <MiniStat icon={Store} label={t('pharm.branches')} value={branches.data?.length ?? '—'} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <CardTitle title={t('pharm.toPrepare')} action={<DetailsPill to="/pharmacy/reservations" />} />
          {res.isLoading ? <Skeleton className="mt-4 h-24" /> : pending.length === 0 ? <p className="mt-4 text-sm text-ink-muted">{t('dash.noReservations')}</p> : (
            <ul className="mt-4 grid gap-2">
              {pending.slice(0, 5).map((r) => (
                <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-2.5">
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold"><span className="num">{r.quantity} ×</span> {l(r.medicine?.name)}</span><span className="block text-xs text-ink-muted">{l(r.patientName)} · {fmtRelative(r.createdAt)}</span></span>
                  <ReservationStatusBadge status={r.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-5">
          <CardTitle title={t('pharm.lowStock')} action={<DetailsPill to="/pharmacy/inventory" />} />
          {low.length === 0 ? <p className="mt-4 text-sm text-ink-muted">{t('pharm.noLow')}</p> : (
            <ul className="mt-4 grid gap-2">
              {low.slice(0, 6).map((r) => (
                <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-2.5 text-sm">
                  <span className="min-w-0 flex-1 truncate font-semibold">{l(r.medicine?.name)}</span>
                  <span className="truncate text-xs text-ink-muted">{l(r.branch?.name)}</span>
                  <span className="num rounded-full bg-warning/10 px-2 py-0.5 text-xs font-bold text-warning">{r.quantity - r.reservedQuantity}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
