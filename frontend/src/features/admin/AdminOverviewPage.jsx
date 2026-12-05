import { Link } from '@/components/motion';
import { useQuery } from '@tanstack/react-query';
import { Building2, CalendarDays, Flag, ShieldCheck, Stethoscope, Users } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { adminService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Card, Skeleton } from '@/components/ui';
import { CardTitle, DashHeader, DetailsPill, MiniStat } from '@/components/shared/PageKit';

export function greetingKey() {
  const h = new Date().getHours();
  return h < 12 ? 'dash.goodMorning' : h < 18 ? 'dash.goodAfternoon' : 'dash.goodEvening';
}

export function AdminOverviewPage() {
  const { t, l, lang, fmtRelative } = useI18n();
  const { user } = useAuth();
  const stats = useQuery({ queryKey: qk.admin('stats'), queryFn: adminService.stats });
  const ver = useQuery({ queryKey: qk.admin('verifications'), queryFn: adminService.verifications });
  const logs = useQuery({ queryKey: qk.admin('audit'), queryFn: adminService.auditLogs });
  const s = stats.data;
  const pending = (ver.data ?? []).filter((v) => v.status === 'Pending');

  return (
    <div className="grid gap-5">
      <DashHeader title={`${t(greetingKey())}${lang === 'ar' ? '،' : ','}`} accent={`${l(user?.fullName).split(' ')[0]}!`} subtitle={t('roles.Admin')} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={ShieldCheck} tone="primary" label={t('admin.pending')} value={s?.pendingVerifications ?? '—'} />
        <MiniStat icon={Users} label={t('admin.users')} value={s?.users ?? '—'} />
        <MiniStat icon={Stethoscope} label={t('nav.doctors')} value={s?.doctors ?? '—'} />
        <MiniStat icon={Building2} label={t('admin.facilities')} value={s?.facilities ?? '—'} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <CardTitle title={t('admin.pending')} action={<DetailsPill to="/admin/verifications" />} />
          {ver.isLoading ? <Skeleton className="mt-4 h-24" /> : pending.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">{t('admin.noPending')}</p>
          ) : (
            <ul className="mt-4 grid gap-2">
              {pending.map((v) => (
                <li key={v.id}>
                  <Link to="/admin/verifications" className="flex items-center justify-between gap-3 rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-3 hover:bg-brand-50">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{l(v.user?.fullName)}</span>
                      <span className="block text-xs text-ink-muted">{t(`roles.${v.role}`)} · {l(v.organizationName)}</span>
                    </span>
                    <span className="shrink-0 text-xs text-ink-muted">{fmtRelative(v.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-5">
          <CardTitle title={t('admin.audit')} action={<DetailsPill to="/admin/audit-logs" />} />
          <ul className="mt-4 grid gap-2">
            {(logs.data ?? []).slice(0, 5).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-2.5 text-sm">
                <span className="min-w-0 truncate"><span className="font-semibold">{t(`admin.actions.${a.action}`)}</span> · <span className="text-ink-muted">{a.entity}</span></span>
                <span className="shrink-0 text-xs text-ink-muted">{fmtRelative(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <MiniStat icon={CalendarDays} label={t('dash.appointments')} value={s?.appointments ?? '—'} />
        <MiniStat icon={ShieldCheck} label={t('dash.reservations')} value={s?.reservations ?? '—'} />
        <MiniStat icon={Flag} label={t('admin.reported')} value={s?.reportedReviews ?? '—'} />
      </div>
    </div>
  );
}
