import { useState } from 'react';
import { Link } from '@/components/motion';
import { MapPin } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { Button, Card, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { PatientRecordButton } from './PatientRecordModal';
import { DashHeader, PillTabs } from '@/components/shared/PageKit';
import { AppointmentStatusBadge } from '@/components/shared/StatusBadges';
import { dateKey } from '@/utils/time';
import { apiErrorText } from '@/utils/apiError';
import { useApptStatus, useDoctorAppointments, useDoctorMe } from './useDoctor';

/** Next allowed actions per status (validated again by the service). */
export const NEXT = {
  Confirmed: [['CheckedIn', 'doc.checkIn', 'secondary'], ['NoShow', 'doc.noShow', 'outline'], ['Cancelled', 'dash.cancelAppt', 'danger']],
  CheckedIn: [['InProgress', 'doc.start', 'primary'], ['NoShow', 'doc.noShow', 'outline']],
  InProgress: [['Completed', 'doc.complete', 'primary']],
};

export function DoctorAppointmentsPage() {
  const { t, l, fmtDate, fmtTime, fmtMoney } = useI18n();
  const [tab, setTab] = useState('today');
  const me = useDoctorMe();
  const { data, isLoading } = useDoctorAppointments();
  const change = useApptStatus();
  const all = data ?? [];
  const today = dateKey(new Date());
  const now = new Date();
  const groups = {
    today: all.filter((a) => dateKey(new Date(a.start)) === today),
    upcoming: all.filter((a) => new Date(a.start) > now && dateKey(new Date(a.start)) !== today),
    past: all.filter((a) => new Date(a.start) < now && dateKey(new Date(a.start)) !== today).reverse(),
  };
  const tabs = [
    { id: 'today', label: t('doc.today'), count: groups.today.length },
    { id: 'upcoming', label: t('dash.upcoming'), count: groups.upcoming.length },
    { id: 'past', label: t('dash.past'), count: groups.past.length },
  ];
  const facilityName = (fid) => l(me.data?.workplaces.find((w) => w.facilityId === fid)?.facility?.name);

  return (
    <div className="grid gap-5">
      <DashHeader title={t('dash.appointments')} subtitle={t('doc.apptsSub')} />
      <div><PillTabs tabs={tabs} value={tab} onChange={setTab} label={t('dash.appointments')} /></div>
      {change.isError && <ErrorState message={apiErrorText(t, change.error)} />}
      {isLoading ? <Skeleton className="h-40" /> : groups[tab].length === 0 ? <EmptyState title={t('dash.noAppointments')} /> : (
        <Card className="divide-y divide-line">
          {groups[tab].map((a) => (
            <div key={a.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <div className={a.status === 'Confirmed' || a.status === 'CheckedIn' || a.status === 'InProgress' ? 'w-16 shrink-0 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 py-2 text-center text-white' : 'w-16 shrink-0 rounded-2xl bg-brand-50 py-2 text-center text-brand-800'}>
                <p className="text-[11px] font-semibold">{fmtDate(a.start, { month: 'short' })}</p>
                <p className="num text-xl font-extrabold leading-none">{new Date(a.start).getDate()}</p>
                <p className="num mt-0.5 text-[11px]">{fmtTime(a.start)}</p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{l(a.patientName)}</p>
                <p className="flex items-center gap-1 text-sm text-ink-muted"><MapPin className="h-3.5 w-3.5" />{facilityName(a.facilityId)}</p>
                <div className="mt-1.5 flex items-center gap-2"><AppointmentStatusBadge status={a.status} /><span className="num text-xs text-ink-muted">{fmtMoney(a.fee)}</span></div>
                {a.notes && <p className="mt-1.5 text-xs text-ink-muted">“{a.notes}”</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {a.status !== 'Cancelled' && <PatientRecordButton patientId={a.patientId} patientName={a.patientName} />}
                {(NEXT[a.status] ?? []).map(([status, label, variant]) => (
                  <Button key={status} size="sm" variant={variant} loading={change.isPending && change.variables?.id === a.id && change.variables?.status === status} onClick={() => change.mutate({ id: a.id, status })}>
                    {t(label)}
                  </Button>
                ))}
                {(a.status === 'InProgress' || a.status === 'Completed') && (
                  <Link to={`/doctor/prescriptions?appt=${a.id}`} className="inline-flex h-8 items-center rounded-full border border-line px-3 text-xs font-semibold text-brand-700 hover:bg-brand-50">{t('doc.writeRx')}</Link>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
