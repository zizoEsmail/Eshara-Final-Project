import { Link } from '@/components/motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, CalendarClock, ListOrdered, Star } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { doctorService } from '@/services/endpoints/provider';
import { Card, Skeleton, cn } from '@/components/ui';
import { CardTitle, DashHeader, DetailsPill, FeatureCard, MiniStat } from '@/components/shared/PageKit';
import { AppointmentStatusBadge } from '@/components/shared/StatusBadges';
import { dateKey } from '@/utils/time';
import { greetingKey } from '@/features/admin/AdminOverviewPage';
import { useDoctorAppointments, useDoctorMe } from './useDoctor';

const STATUSES = ['Available', 'InConsultation', 'Busy', 'Offline'];
const DOT = { Available: 'bg-success', InConsultation: 'bg-warning', Busy: 'bg-danger', Offline: 'bg-white/50' };

export function DoctorOverviewPage() {
  const { t, l, lang, fmtTime, fmtNumber, fmtRelative } = useI18n();
  const qc = useQueryClient();
  const me = useDoctorMe();
  const appts = useDoctorAppointments();
  const setStatus = useMutation({ mutationFn: doctorService.setStatus, onSuccess: () => qc.invalidateQueries() });
  const d = me.data;
  const all = appts.data ?? [];
  const today = dateKey(new Date());
  const todays = all.filter((a) => dateKey(new Date(a.start)) === today && a.status !== 'Cancelled');
  const upcoming = all.filter((a) => a.status === 'Confirmed' && new Date(a.start) > new Date());
  const waiting = all.filter((a) => a.status === 'CheckedIn');
  const facilityName = (fid) => l(d?.workplaces.find((w) => w.facilityId === fid)?.facility?.name);

  return (
    <div className="grid gap-5">
      <DashHeader title={`${t(greetingKey())}${lang === 'ar' ? '،' : ','}`} accent={d ? `${t('common.dr')} ${l(d.name).split(' ')[0]}!` : ''} subtitle={d && l(d.title)} />
      <div className="grid gap-4 lg:grid-cols-3">
        <FeatureCard bodyClassName="p-5">
          <p className="text-sm text-white/75">{t('doc.myStatus')}</p>
          {me.isLoading ? <Skeleton className="mt-3 h-20 bg-white/10" /> : (
            <>
              <p className="mt-1 flex items-center gap-2 text-2xl font-bold">
                <span className={cn('h-3 w-3 rounded-full', DOT[d.status])} />
                {t(`doctorStatus.${d.status}`)}
              </p>
              <p className="text-xs text-white/70">{t('doctor.statusNote', { time: fmtRelative(d.statusUpdatedAt) })}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {STATUSES.map((s) => (
                  <button key={s} onClick={() => setStatus.mutate(s)} disabled={setStatus.isPending}
                    className={cn('rounded-full px-3 py-2 text-xs font-semibold transition', d.status === s ? 'bg-white text-brand-800' : 'bg-white/10 text-white hover:bg-white/20')}>
                    {t(`doctorStatus.${s}`)}
                  </button>
                ))}
              </div>
            </>
          )}
        </FeatureCard>
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          <MiniStat icon={CalendarCheck} label={t('doc.today')} value={todays.length} />
          <MiniStat icon={ListOrdered} label={t('doc.waiting')} value={waiting.length} />
          <MiniStat icon={CalendarClock} label={t('dash.upcoming')} value={upcoming.length} />
          <MiniStat icon={Star} label={t('common.rating')} value={d ? fmtNumber(d.rating, 1) : '—'} />
        </div>
      </div>
      <Card className="p-5">
        <CardTitle title={t('doc.todaySchedule')} action={<DetailsPill to="/doctor/queue">{t('doc.openQueue')}</DetailsPill>} />
        {appts.isLoading ? <Skeleton className="mt-4 h-24" /> : todays.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">{t('doc.noToday')}</p>
        ) : (
          <ul className="mt-4 grid gap-2">
            {todays.map((a) => (
              <li key={a.id} className="flex items-center gap-4 rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-3">
                <span className="num w-16 shrink-0 font-bold text-brand-700">{fmtTime(a.start)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{l(a.patientName)}</span>
                  <span className="block truncate text-xs text-ink-muted">{facilityName(a.facilityId)}</span>
                </span>
                <AppointmentStatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        )}
        <Link to="/doctor/appointments" className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:underline">{t('common.viewAll')}</Link>
      </Card>
    </div>
  );
}
