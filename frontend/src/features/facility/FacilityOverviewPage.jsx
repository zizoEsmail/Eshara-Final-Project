import { AddBranchButton } from '@/components/shared/AddBranchButton';
import { useQuery } from '@tanstack/react-query';
import { Building2, CalendarDays, ShieldCheck, Stethoscope } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { facilityService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Badge, Card } from '@/components/ui';
import { CardTitle, DashHeader, DetailsPill, FeatureCard, MiniStat } from '@/components/shared/PageKit';
import { greetingKey } from '@/features/admin/AdminOverviewPage';
import { dateKey } from '@/utils/time';

export function FacilityOverviewPage() {
  const { t, l, lang, fmtDate } = useI18n();
  const { user } = useAuth();
  const list = useQuery({ queryKey: qk.facilityList, queryFn: facilityService.facilities });
  const docs = useQuery({ queryKey: qk.facilityDoctors, queryFn: facilityService.doctors });
  const appts = useQuery({ queryKey: qk.facilityAppointments, queryFn: facilityService.appointments });
  const ver = useQuery({ queryKey: qk.myVerification, queryFn: facilityService.verification });
  const today = dateKey(new Date());
  const v = ver.data?.[0];
  return (
    <div className="grid gap-5">
      <DashHeader title={`${t(greetingKey())}${lang === 'ar' ? '،' : ','}`} accent={`${l(user?.fullName).split(' ')[0]}!`} subtitle={t('roles.FacilityManager')} actions={<AddBranchButton types={['Hospital', 'Clinic']} create={facilityService.createBranch} />} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={CalendarDays} tone="primary" label={t('doc.today')} value={(appts.data ?? []).filter((a) => dateKey(new Date(a.start)) === today && a.status !== 'Cancelled').length} />
        <MiniStat icon={Stethoscope} label={t('nav.doctors')} value={docs.data?.length ?? '—'} />
        <MiniStat icon={Building2} label={t('fac.facilities')} value={list.data?.length ?? '—'} />
        <MiniStat icon={CalendarDays} label={t('dash.upcoming')} value={(appts.data ?? []).filter((a) => a.status === 'Confirmed' && new Date(a.start) > new Date()).length} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <FeatureCard bodyClassName="p-5">
          <ShieldCheck className="h-6 w-6" />
          <p className="mt-3 text-sm text-white/75">{t('admin.verification')}</p>
          <p className="text-xl font-bold">{t(`admin.vs.${user?.verificationStatus ?? 'Pending'}`)}</p>
          {v && <p className="mt-2 text-xs text-white/70">{v.licenseNumber} · {fmtDate(v.createdAt, { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
        </FeatureCard>
        <Card className="p-5 lg:col-span-2">
          <CardTitle title={t('fac.facilities')} action={<DetailsPill to="/facility/info" />} />
          <ul className="mt-4 grid gap-2">
            {(list.data ?? []).map((f) => (
              <li key={f.id} className="flex items-center gap-3 rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-3">
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{l(f.name)}</span><span className="block truncate text-xs text-ink-muted">{l(f.address)}</span></span>
                <Badge tone={f.status === 'Suspended' ? 'danger' : 'success'}>{f.status === 'Suspended' ? t('admin.suspended') : t('admin.active')}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
