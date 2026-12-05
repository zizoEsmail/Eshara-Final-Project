import { AddBranchButton } from '@/components/shared/AddBranchButton';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, FlaskConical, Truck, FileCheck2 } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { labService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Card, Skeleton } from '@/components/ui';
import { CardTitle, DashHeader, DetailsPill, MiniStat } from '@/components/shared/PageKit';
import { greetingKey } from '@/features/admin/AdminOverviewPage';
import { LabStatusBadge } from './LabOrdersPage';

export function LabOverviewPage() {
  const { t, l, lang, fmtDate } = useI18n();
  const { user } = useAuth();
  const branches = useQuery({ queryKey: qk.labBranches, queryFn: labService.branches });
  const orders = useQuery({ queryKey: qk.labOrdersManage, queryFn: labService.orders });
  const all = orders.data ?? [];
  const open = all.filter((o) => !['Ready', 'Cancelled'].includes(o.status));
  return (
    <div className="grid gap-5">
      <DashHeader title={`${t(greetingKey())}${lang === 'ar' ? '،' : ','}`} accent={`${l(user?.fullName).split(' ')[0]}!`} subtitle={t('roles.LabManager')} actions={<AddBranchButton types={['Laboratory']} create={labService.createBranch} />} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={ClipboardList} tone="primary" label={t('lab.openOrders')} value={open.length} />
        <MiniStat icon={Truck} label={t('dash.homeServices')} value={open.filter((o) => o.isHomeCollection).length} />
        <MiniStat icon={FileCheck2} label={t('lab.released')} value={all.filter((o) => o.status === 'Ready').length} />
        <MiniStat icon={FlaskConical} label={t('pharm.branches')} value={branches.data?.length ?? '—'} />
      </div>
      <Card className="p-5">
        <CardTitle title={t('lab.openOrders')} action={<DetailsPill to="/lab/orders" />} />
        {orders.isLoading ? <Skeleton className="mt-4 h-24" /> : open.length === 0 ? <p className="mt-4 text-sm text-ink-muted">{t('lab.noOrders')}</p> : (
          <ul className="mt-4 grid gap-2">
            {open.slice(0, 6).map((o) => (
              <li key={o.id} className="flex items-center gap-3 rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-2.5">
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{l(o.patientName)}</span><span className="block truncate text-xs text-ink-muted">{o.tests.map((x) => x?.code).join(' · ')} · {fmtDate(o.scheduledAt, { day: 'numeric', month: 'short' })}</span></span>
                {o.isHomeCollection && <Truck className="h-4 w-4 text-brand-600" />}
                <LabStatusBadge status={o.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
