import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Megaphone, UserCheck } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { doctorService } from '@/services/endpoints/provider';
import { Button, Card, ErrorState, Skeleton, cn } from '@/components/ui';
import { PatientRecordButton } from './PatientRecordModal';
import { CardTitle, DashHeader, FeatureCard, PillTabs } from '@/components/shared/PageKit';
import { addDays, dateKey, startOfDay } from '@/utils/time';
import { apiErrorText } from '@/utils/apiError';
import { useApptStatus, useDoctorAppointments, useDoctorMe } from './useDoctor';

export function DoctorQueuePage() {
  const { t, l, fmtTime, fmtDate, fmtNumber, dir } = useI18n();
  const qc = useQueryClient();
  const me = useDoctorMe();
  const { data, isLoading } = useDoctorAppointments();
  const change = useApptStatus();
  const [day, setDay] = useState(() => startOfDay(new Date()));
  const [assignmentId, setAssignmentId] = useState(null);
  const workplaces = me.data?.workplaces ?? [];
  useEffect(() => {
    if (!assignmentId && workplaces.length) {
      // default to the workplace that has appointments on the chosen day, else the first one
      const withAppts = workplaces.find((w) => (data ?? []).some((a) => a.assignmentId === w.id && dateKey(new Date(a.start)) === dateKey(day)));
      setAssignmentId((withAppts ?? workplaces[0]).id);
    }
  }, [workplaces, data, day, assignmentId]);
  const callNext = useMutation({ mutationFn: () => doctorService.callNext(assignmentId, dateKey(day)), onSuccess: () => qc.invalidateQueries() });

  const list = (data ?? []).filter((a) => a.assignmentId === assignmentId && dateKey(new Date(a.start)) === dateKey(day)).sort((a, b) => a.start.localeCompare(b.start));
  const inRoom = list.find((a) => a.status === 'InProgress');
  const waiting = list.filter((a) => a.status === 'CheckedIn');
  const notArrived = list.filter((a) => a.status === 'Confirmed');
  const done = list.filter((a) => a.status === 'Completed' || a.status === 'NoShow');
  const slot = workplaces.find((w) => w.id === assignmentId)?.slotMinutes ?? 20;
  const Prev = dir === 'rtl' ? ChevronRight : ChevronLeft;
  const Next = dir === 'rtl' ? ChevronLeft : ChevronRight;

  return (
    <div className="grid gap-5">
      <DashHeader title={t('doc.queue')} subtitle={t('doc.queueSub')} actions={
        <Button icon={<Megaphone className="h-4 w-4" />} disabled={!waiting.length && !inRoom} loading={callNext.isPending} onClick={() => callNext.mutate()}>{t('doc.callNext')}</Button>
      } />
      <div className="flex flex-wrap items-center gap-3">
        {workplaces.length > 1 && <PillTabs tabs={workplaces.map((w) => ({ id: w.id, label: l(w.facility?.name) }))} value={assignmentId} onChange={setAssignmentId} label={t('doctor.workplaces')} />}
        <div className="ms-auto flex items-center gap-1 rounded-full bg-white p-1 shadow-card ring-1 ring-line">
          <button className="rounded-full p-1.5 hover:bg-brand-50" onClick={() => setDay((d) => addDays(d, -1))} aria-label="previous day"><Prev className="h-4 w-4" /></button>
          <span className="px-2 text-sm font-semibold">{fmtDate(day, { weekday: 'long', day: 'numeric', month: 'short' })}</span>
          <button className="rounded-full p-1.5 hover:bg-brand-50" onClick={() => setDay((d) => addDays(d, 1))} aria-label="next day"><Next className="h-4 w-4" /></button>
        </div>
      </div>
      {(callNext.isError || change.isError) && <ErrorState message={apiErrorText(t, callNext.error ?? change.error)} />}
      {isLoading || me.isLoading ? <Skeleton className="h-60" /> : (
        <div className="grid gap-4 lg:grid-cols-3">
          <FeatureCard bodyClassName="p-5">
            <p className="text-sm text-white/75">{t('doc.inRoom')}</p>
            {inRoom ? (
              <>
                <p className="mt-2 text-2xl font-bold">{l(inRoom.patientName)}</p>
                <p className="num text-sm text-white/75">{fmtTime(inRoom.start)}</p>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <Button className="!bg-white !text-brand-800" size="sm" onClick={() => change.mutate({ id: inRoom.id, status: 'Completed' })}>{t('doc.complete')}</Button>
                  <PatientRecordButton patientId={inRoom.patientId} patientName={inRoom.patientName} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25" />
                </div>
              </>
            ) : <p className="mt-2 text-white/80">{t('doc.roomEmpty')}</p>}
            <p className="mt-6 text-xs text-white/70">{t('doc.waitingCount', { n: waiting.length })}</p>
          </FeatureCard>
          <Card className="p-5">
            <CardTitle title={t('doc.waiting')} />
            <ol className="mt-4 grid gap-2">
              {waiting.length === 0 && <li className="text-sm text-ink-muted">{t('doc.noWaiting')}</li>}
              {waiting.map((a, i) => (
                <li key={a.id} className={cn('flex items-center gap-3 rounded-2xl px-3 py-2.5', i === 0 ? 'bg-brand-50 ring-1 ring-brand-100' : 'bg-canvas')}>
                  <span className="num grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-700 text-sm font-bold text-white">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{l(a.patientName)}</span>
                    <span className="block text-xs text-ink-muted">{t('doc.eta', { n: fmtNumber((i + (inRoom ? 1 : 0)) * slot) })}</span>
                  </span>
                  <span className="num text-xs text-ink-muted">{fmtTime(a.start)}</span>
                  <PatientRecordButton patientId={a.patientId} patientName={a.patientName} className="grid h-8 shrink-0 place-items-center rounded-full px-2 text-xs font-semibold text-brand-700 hover:bg-brand-100" />
                </li>
              ))}
            </ol>
          </Card>
          <Card className="p-5">
            <CardTitle title={t('doc.notArrived')} />
            <ul className="mt-4 grid gap-2">
              {notArrived.length === 0 && <li className="text-sm text-ink-muted">—</li>}
              {notArrived.map((a) => (
                <li key={a.id} className="flex items-center gap-3 rounded-2xl bg-white/55 ring-1 ring-white/70 px-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{l(a.patientName)}</span>
                    <span className="num block text-xs text-ink-muted">{fmtTime(a.start)}</span>
                  </span>
                  <Button size="sm" variant="secondary" icon={<UserCheck className="h-3.5 w-3.5" />} onClick={() => change.mutate({ id: a.id, status: 'CheckedIn' })}>{t('doc.checkIn')}</Button>
                </li>
              ))}
            </ul>
            {done.length > 0 && <p className="mt-4 border-t border-line pt-3 text-xs text-ink-muted">{t('doc.doneCount', { n: done.length })}</p>}
          </Card>
        </div>
      )}
    </div>
  );
}
