import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/i18n/I18nProvider';
import { facilityService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Card, DataTable } from '@/components/ui';
import { DashHeader, PillTabs } from '@/components/shared/PageKit';
import { AppointmentStatusBadge } from '@/components/shared/StatusBadges';
import { dateKey } from '@/utils/time';

export function FacilityAppointmentsPage() {
  const { t, l, fmtDate, fmtTime, fmtMoney } = useI18n();
  const appts = useQuery({ queryKey: qk.facilityAppointments, queryFn: facilityService.appointments });
  const docs = useQuery({ queryKey: ['facility', 'allDoctors'], queryFn: facilityService.allDoctors });
  const [tab, setTab] = useState('today');
  const all = appts.data ?? [];
  const today = dateKey(new Date());
  const groups = {
    today: all.filter((a) => dateKey(new Date(a.start)) === today),
    upcoming: all.filter((a) => new Date(a.start) > new Date() && dateKey(new Date(a.start)) !== today),
    all,
  };
  const doctorName = (id) => l(docs.data?.find((d) => d.id === id)?.name);
  return (
    <div className="grid gap-5">
      <DashHeader title={t('dash.appointments')} subtitle={t('fac.apptsSub')} />
      <div><PillTabs tabs={[{ id: 'today', label: t('doc.today'), count: groups.today.length }, { id: 'upcoming', label: t('dash.upcoming'), count: groups.upcoming.length }, { id: 'all', label: t('dash.all'), count: all.length }]} value={tab} onChange={setTab} label={t('dash.appointments')} /></div>
      <Card className="overflow-hidden">
        <DataTable
          loading={appts.isLoading}
          rows={groups[tab]}
          empty={t('dash.noAppointments')}
          columns={[
            { key: 'when', header: t('common.date'), render: (a) => <span className="num">{fmtDate(a.start, { day: 'numeric', month: 'short' })} · {fmtTime(a.start)}</span> },
            { key: 'patient', header: t('roles.Patient'), render: (a) => <span className="font-semibold">{l(a.patientName)}</span> },
            { key: 'doctor', header: t('nav.doctors'), render: (a) => `${t('common.dr')} ${doctorName(a.doctorId)}` },
            { key: 'fee', header: t('doctor.fee'), render: (a) => <span className="num">{fmtMoney(a.fee)}</span> },
            { key: 'status', header: t('common.status'), render: (a) => <AppointmentStatusBadge status={a.status} /> },
          ]}
        />
      </Card>
    </div>
  );
}
