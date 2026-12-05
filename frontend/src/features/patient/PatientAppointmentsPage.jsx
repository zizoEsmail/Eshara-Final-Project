import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/types';
import { useI18n } from '@/i18n/I18nProvider';
import { patientService } from '@/services/endpoints/patient';
import { qk } from '@/services/queryKeys';
import { Button, ButtonLink, Card, EmptyState, ErrorState, Modal, Skeleton, cn } from '@/components/ui';
import { CalendarCheck, CalendarClock, CalendarX, Plus } from 'lucide-react';
import { SlotPicker } from '@/features/appointments/SlotPicker';
import { AppointmentItem } from './AppointmentItem';
import { usePatientLookups } from './usePatientLookups';
import { DashHeader, MiniStat, PillTabs } from '@/components/shared/PageKit';
import { RateVisitModal } from './RateVisitModal';
export function PatientAppointmentsPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [tab, setTab] = useState('upcoming');
  const [cancelling, setCancelling] = useState(null);
  const [rescheduling, setRescheduling] = useState(null);
  const [rating, setRating] = useState(null);
  const reviewed = useQuery({ queryKey: qk.reviewedIds, queryFn: patientService.reviewedAppointmentIds });
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: qk.appointments, queryFn: patientService.appointments });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: qk.appointments });
    qc.invalidateQueries({ queryKey: qk.notifications });
    qc.invalidateQueries({ queryKey: ['slots'] });
  };
  const cancel = useMutation({
    mutationFn: (id) => patientService.cancel(id),
    onSuccess: () => {
      refresh();
      setCancelling(null);
    },
  });
  const now = Date.now();
  const isUpcoming = (a) => a.status === 'Confirmed' && new Date(a.start).getTime() > now;
  const list = (data ?? [])
    .filter((a) => (tab === 'all' ? true : tab === 'upcoming' ? isUpcoming(a) : !isUpcoming(a)))
    .sort((a, b) => (tab === 'upcoming' ? a.start.localeCompare(b.start) : b.start.localeCompare(a.start)));
  const all = data ?? [];
  const upcomingCount = all.filter(isUpcoming).length;
  const tabs = [
    { id: 'upcoming', label: t('dash.upcoming'), count: upcomingCount },
    { id: 'past', label: t('dash.past'), count: all.length - upcomingCount },
    { id: 'all', label: t('dash.all'), count: all.length },
  ];
  return (
    <div className="grid gap-5">
      <DashHeader
        title={t('dash.appointments')}
        subtitle={t('dash.apptsSub')}
        actions={<ButtonLink to="/doctors" icon={<Plus className="h-4 w-4" />}>{t('dash.bookNow')}</ButtonLink>}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <MiniStat icon={CalendarClock} tone="primary" label={t('dash.upcoming')} value={upcomingCount} />
        <MiniStat icon={CalendarCheck} label={t('apptStatus.Completed')} value={all.filter((a) => a.status === 'Completed').length} />
        <MiniStat icon={CalendarX} label={t('apptStatus.Cancelled')} value={all.filter((a) => a.status === 'Cancelled').length} />
      </div>
      <div><PillTabs tabs={tabs} value={tab} onChange={setTab} label={t('dash.appointments')} /></div>
      {isError && <ErrorState message={t('errors.generic')} onRetry={() => refetch()} retryLabel={t('common.retry')} />}
      {isLoading ? (
        <Skeleton className="h-40" />
      ) : list.length === 0 ? (
        <EmptyState title={t('dash.noAppointments')} />
      ) : (
        <Card className="divide-y divide-line">
          {list.map((a) => (
            <AppointmentItem
              key={a.id}
              a={a}
              actions={
                a.status === 'Completed' ? (
                  (reviewed.data ?? []).includes(a.id) ? (
                    <span className="text-xs font-semibold text-success">{t('pat.reviewed')}</span>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => setRating(a)}>{t('pat.rateVisit')}</Button>
                  )
                ) : isUpcoming(a) && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => setRescheduling(a)}>
                      {t('booking.reschedule')}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setCancelling(a)}>
                      {t('dash.cancelAppt')}
                    </Button>
                  </>
                )
              }
            />
          ))}
        </Card>
      )}

      <Modal open={Boolean(cancelling)} onClose={() => setCancelling(null)} title={t('dash.cancelAppt')}>
        <p className="text-ink-soft">{t('dash.cancelConfirm')}</p>
        {cancel.isError && (
          <div className="mt-3">
            <ErrorState message={t('errors.generic')} />
          </div>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setCancelling(null)}>
            {t('common.back')}
          </Button>
          <Button variant="danger" loading={cancel.isPending} onClick={() => cancelling && cancel.mutate(cancelling.id)}>
            {t('dash.cancelAppt')}
          </Button>
        </div>
      </Modal>

      <RateVisitModal appointment={rating} onClose={() => setRating(null)} />
      <RescheduleModal
        appt={rescheduling}
        onClose={() => setRescheduling(null)}
        onDone={() => {
          refresh();
          setRescheduling(null);
        }}
      />
    </div>
  );
}
function RescheduleModal({ appt, onClose, onDone }) {
  const { t } = useI18n();
  const { doctor } = usePatientLookups();
  const [start, setStart] = useState(null);
  const qc = useQueryClient();
  const assignment = appt ? doctor(appt.doctorId)?.assignments.find((a) => a.id === appt.assignmentId) : undefined;
  const m = useMutation({
    mutationFn: () => patientService.reschedule(appt.id, start),
    onSuccess: () => {
      setStart(null);
      onDone();
    },
    onError: () => {
      setStart(null);
      qc.invalidateQueries({ queryKey: ['slots'] });
    },
  });
  const close = () => {
    setStart(null);
    m.reset();
    onClose();
  };
  return (
    <Modal open={Boolean(appt)} onClose={close} title={t('booking.rescheduleTitle')}>
      {assignment ? <SlotPicker assignment={assignment} value={start} onChange={setStart} /> : <Skeleton className="h-40" />}
      {m.isError && (
        <div className="mt-3">
          <ErrorState
            message={
              m.error instanceof ApiError && m.error.code === 'APPOINTMENT_CONFLICT' ? t('booking.conflict') : t('errors.generic')
            }
          />
        </div>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={close}>
          {t('common.cancel')}
        </Button>
        <Button disabled={!start} loading={m.isPending} onClick={() => m.mutate()}>
          {t('common.confirm')}
        </Button>
      </div>
    </Modal>
  );
}
