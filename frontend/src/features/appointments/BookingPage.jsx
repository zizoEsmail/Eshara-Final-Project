import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, CheckCircle2, MapPin } from 'lucide-react';
import { ApiError } from '@/types';
import { useI18n } from '@/i18n/I18nProvider';
import { discoveryService } from '@/services/endpoints/discovery';
import { patientService } from '@/services/endpoints/patient';
import { qk } from '@/services/queryKeys';
import { Button, ButtonLink, Card, CardHeader, ErrorState, Skeleton, Textarea, cn } from '@/components/ui';
import { DoctorAvatar } from '@/components/shared/DoctorAvatar';
import { SlotPicker } from './SlotPicker';
import { DashHeader } from '@/components/shared/PageKit';
export function BookingPage() {
  const doctorId = Number(useParams().doctorId);
  const [params] = useSearchParams();
  const { t, l, fmtMoney, fmtDate, fmtTime } = useI18n();
  const qc = useQueryClient();
  const doctor = useQuery({ queryKey: qk.doctor(doctorId), queryFn: () => discoveryService.doctor(doctorId) });
  const facilities = useQuery({ queryKey: qk.facilities({ all: true }), queryFn: () => discoveryService.facilities({}) });
  const [assignmentId, setAssignmentId] = useState(Number(params.get('w')) || null);
  const [start, setStart] = useState(null);
  const [notes, setNotes] = useState('');
  const [booked, setBooked] = useState(null);
  const book = useMutation({
    mutationFn: () => patientService.book({ assignmentId: assignment.id, start: start, notes: notes.trim() || undefined }),
    onSuccess: (a) => {
      setBooked(a);
      qc.invalidateQueries({ queryKey: qk.appointments });
      qc.invalidateQueries({ queryKey: qk.notifications });
      qc.invalidateQueries({ queryKey: ['slots'] });
    },
    onError: (e) => {
      if (e instanceof ApiError && e.code === 'APPOINTMENT_CONFLICT') {
        setStart(null);
        qc.invalidateQueries({ queryKey: ['slots'] });
      }
    },
  });
  if (doctor.isLoading)
    return (
      <div className="container-page py-8">
        <Skeleton className="h-96" />
      </div>
    );
  if (!doctor.data)
    return (
      <div className="container-page py-12">
        <ErrorState message={t('doctor.notFound')} />
      </div>
    );
  const d = doctor.data;
  const assignment =
    d.assignments.find((a) => a.id === assignmentId) ?? (d.assignments.length === 1 ? d.assignments[0] : undefined);
  const facility = facilities.data?.find((f) => f.id === assignment?.facilityId);
  if (booked) {
    return (
      <div className="container-page max-w-xl py-16 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-2xl font-bold">{t('booking.success')}</h1>
        <p className="mt-2 text-ink-muted">{t('booking.successBody')}</p>
        <Card className="mt-6 p-5 text-start">
          <p className="font-semibold">
            {t('common.dr')} {l(d.name)}
          </p>
          <p className="text-sm text-ink-muted">{l(facility?.name)}</p>
          <p className="mt-2 num font-semibold text-brand-700">
            {fmtDate(booked.start, { weekday: 'long', day: 'numeric', month: 'long' })} · {fmtTime(booked.start)}
          </p>
        </Card>
        <ButtonLink to="/patient/appointments" className="mt-6">
          {t('booking.viewAppointments')}
        </ButtonLink>
      </div>
    );
  }
  const conflict = book.error instanceof ApiError && book.error.code === 'APPOINTMENT_CONFLICT';
  return (
    <div className="container-page py-8">
      <DashHeader title={t('booking.title')} accent={`${t('common.dr')} ${l(d.name)}`} subtitle={l(d.title)} />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader title={t('booking.chooseWorkplace')} />
            <div className="grid gap-2 p-5" role="radiogroup">
              {d.assignments.map((a) => {
                const f = facilities.data?.find((x) => x.id === a.facilityId);
                const sel = assignment?.id === a.id;
                return (
                  <button
                    key={a.id}
                    role="radio"
                    aria-checked={sel}
                    onClick={() => {
                      setAssignmentId(a.id);
                      setStart(null);
                    }}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border p-4 text-start transition',
                      sel ? 'border-brand-600 bg-brand-50/60 ring-2 ring-brand-100' : 'border-line hover:border-brand-300',
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-5 w-5 shrink-0 place-items-center rounded-full border-2',
                        sel ? 'border-brand-700' : 'border-line',
                      )}
                    >
                      {sel && <span className="h-2.5 w-2.5 rounded-full bg-brand-700" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{l(f?.name)}</span>
                      <span className="flex items-center gap-1 text-sm text-ink-muted">
                        <MapPin className="h-3.5 w-3.5" />
                        {l(f?.address)}
                      </span>
                    </span>
                    <span className="num font-bold">{fmtMoney(a.consultationFee)}</span>
                  </button>
                );
              })}
            </div>
          </Card>
          {assignment && (
            <Card className="p-5">
              <SlotPicker key={assignment.id} assignment={assignment} value={start} onChange={setStart} />
              <div className="mt-5">
                <Textarea label={t('booking.notes')} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
              </div>
            </Card>
          )}
        </div>

        <Card className="h-fit overflow-hidden lg:sticky lg:top-20">
          <div className="bg-gradient-to-br from-brand-600 to-brand-800 px-5 py-4 text-white">
            <h3 className="text-[15px] font-semibold">{t('booking.summary')}</h3>
          </div>
          <div className="grid gap-4 p-5">
            <div className="flex items-center gap-3">
              <DoctorAvatar d={d} />
              <div>
                <p className="font-semibold">
                  {t('common.dr')} {l(d.name)}
                </p>
                <p className="text-sm text-ink-muted">{l(d.title)}</p>
              </div>
            </div>
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">{t('booking.chooseWorkplace')}</dt>
                <dd className="text-end font-medium">{l(facility?.name) || '—'}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">{t('common.date')}</dt>
                <dd className="num font-medium">
                  {start ? fmtDate(start, { weekday: 'short', day: 'numeric', month: 'short' }) : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">{t('common.time')}</dt>
                <dd className="num font-medium">{start ? fmtTime(start) : '—'}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-line pt-2">
                <dt className="font-semibold">{t('doctor.fee')}</dt>
                <dd className="num font-bold text-brand-800">{assignment ? fmtMoney(assignment.consultationFee) : '—'}</dd>
              </div>
            </dl>
            {book.isError && <ErrorState message={conflict ? t('booking.conflict') : t('errors.generic')} />}
            <Button
              size="lg"
              icon={<CalendarCheck className="h-4 w-4" />}
              disabled={!assignment || !start}
              loading={book.isPending}
              onClick={() => book.mutate()}
            >
              {t('booking.confirmBtn')}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
