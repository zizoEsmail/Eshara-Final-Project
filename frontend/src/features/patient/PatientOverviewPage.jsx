import { Link } from '@/components/motion';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Clock, Mail, MapPin, Phone, Pill, Plus, User } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { patientService } from '@/services/endpoints/patient';
import { medicineService } from '@/services/endpoints/medicines';
import { qk } from '@/services/queryKeys';
import { ButtonLink, Card, Skeleton, cn } from '@/components/ui';
import { DoctorAvatar } from '@/components/shared/DoctorAvatar';
import { AppointmentStatusBadge } from '@/components/shared/StatusBadges';
import { usePatientLookups } from './usePatientLookups';
import { CardTitle, DetailsPill } from '@/components/shared/PageKit';

const HOLD_HOURS = 24;

export function PatientOverviewPage() {
  const { t, l, lang, locale, fmtNumber, fmtDate, fmtTime, fmtMoney } = useI18n();
  const { user } = useAuth();
  const { doctor, facility } = usePatientLookups();
  const appts = useQuery({ queryKey: qk.appointments, queryFn: patientService.appointments });
  const res = useQuery({ queryKey: qk.reservations, queryFn: patientService.reservations });
  const favs = useQuery({ queryKey: qk.favorites, queryFn: patientService.favorites });
  const meds = useQuery({ queryKey: qk.medicines(''), queryFn: () => medicineService.search('') });

  const now = new Date();
  const all = appts.data ?? [];
  const upcoming = all.filter((a) => a.status === 'Confirmed' && new Date(a.start) > now).sort((a, b) => a.start.localeCompare(b.start));
  const next = upcoming[0];
  const nextDoc = next && doctor(next.doctorId);
  const nextFac = next && facility(next.facilityId);

  const completed = all.filter((a) => a.status === 'Completed').length;
  const finished = all.filter((a) => a.status === 'Completed' || a.status === 'NoShow').length;
  const attendance = finished ? Math.round((completed / finished) * 100) : null;

  const activeRes = (res.data ?? []).filter((r) => r.status === 'Pending' || r.status === 'Ready');

  // Visits per month, last 6 months (cancelled excluded)
  const months = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1));
  const counts = months.map((m) => all.filter((a) => {
    const d = new Date(a.start);
    return a.status !== 'Cancelled' && d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth();
  }).length);
  const maxCount = Math.max(4, ...counts);
  const avg = counts.reduce((s, c) => s + c, 0) / counts.length;

  // Doctors: favorites first, then doctors from past/upcoming visits
  const doctorIds = [...new Set([...(favs.data ?? []).filter((f) => f.doctorId).map((f) => f.doctorId), ...all.map((a) => a.doctorId)])].slice(0, 4);

  const hour = now.getHours();
  const greet = hour < 12 ? t('dash.goodMorning') : hour < 18 ? t('dash.goodAfternoon') : t('dash.goodEvening');
  const firstName = l(user?.fullName).split(' ')[0];

  return (
    <div className="grid gap-5">
      {/* Greeting */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-brand-800 sm:text-[28px]">
          {greet}{lang === 'ar' ? '، ' : ', '}<span className="text-brand-600">{firstName}</span>!
        </h1>
        <ButtonLink to="/doctors" icon={<Plus className="h-4 w-4" />}>{t('dash.bookNow')}</ButtonLink>
      </div>

      {/* Row 1 */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* Upcoming */}
        <Card className="p-5">
          <CardTitle title={t('dash.upcoming')} action={<DetailsPill to="/patient/appointments" />} />
          <p className="num mt-4 text-4xl font-light text-brand-800">{fmtNumber(upcoming.length)}</p>
          <ul className="mt-3 grid gap-2">
            {upcoming.slice(0, 2).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2 text-xs">
                <span className="truncate font-medium text-brand-800">{t('common.dr')} {l(doctor(a.doctorId)?.name)}</span>
                <span className="num shrink-0 text-ink-muted">{fmtDate(a.start, { day: 'numeric', month: 'short' })}</span>
              </li>
            ))}
            {!appts.isLoading && upcoming.length === 0 && <li className="text-xs text-ink-muted">{t('dash.noUpcoming')}</li>}
          </ul>
        </Card>

        {/* Next visit — highlighted blue card */}
        <div className="relative flex flex-col overflow-hidden rounded-[20px] bg-gradient-to-br from-brand-600 to-brand-800 p-5 text-white shadow-pop">
          <div aria-hidden className="absolute -end-12 -top-12 h-36 w-36 rounded-full border-[18px] border-white/10" />
          <div className="relative flex items-center justify-between">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-white/15"><CalendarDays className="h-5 w-5" /></span>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700">{t('dash.nextVisit')}</span>
          </div>
          {appts.isLoading ? <Skeleton className="mt-4 h-24 bg-white/10" /> : next ? (
            <div className="relative mt-4">
              <p className="text-lg font-bold">{t('common.dr')} {l(nextDoc?.name)}</p>
              <p className="text-sm text-white/75">{l(nextDoc?.title)}</p>
              <div className="mt-3 grid gap-1.5 text-sm text-white/85">
                <span className="flex items-center gap-2"><Clock className="h-4 w-4" /><span className="num">{fmtDate(next.start, { weekday: 'long', day: 'numeric', month: 'short' })} · {fmtTime(next.start)}</span></span>
                <span className="flex items-center gap-2"><MapPin className="h-4 w-4" /><span className="truncate">{l(nextFac?.name)}</span></span>
              </div>
            </div>
          ) : (
            <p className="relative mt-4 text-sm text-white/85">{t('dash.noUpcoming')}</p>
          )}
          <div className="relative mt-auto flex gap-1.5 pt-5" aria-hidden>
            <span className="h-1 w-8 rounded-full bg-white" />
            <span className="h-1 w-8 rounded-full bg-white/30" />
            <span className="h-1 w-8 rounded-full bg-white/30" />
          </div>
        </div>

        {/* Attendance */}
        <Card className="p-5">
          <CardTitle title={t('dash.attendance')} />
          <div className="mt-4 flex items-end gap-3">
            <p className="num text-4xl font-light text-brand-800">{attendance === null ? '—' : `${attendance}%`}</p>
            <span className="mb-1.5 rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">{fmtNumber(completed)} ✓</span>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-brand-100">
            <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600 rtl:bg-gradient-to-l" style={{ width: `${attendance ?? 0}%` }} />
          </div>
          <p className="mt-2 text-xs text-ink-muted">{t('dash.attendanceHint')}</p>
        </Card>

        {/* Reservations progress */}
        <Card className="p-5">
          <CardTitle title={t('dash.reservations')} action={<DetailsPill to="/patient/reservations" />} />
          {res.isLoading ? <Skeleton className="mt-4 h-20" /> : activeRes.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">{t('dash.noReservations')}</p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {activeRes.slice(0, 3).map((r) => {
                const hoursLeft = Math.max(0, (new Date(r.expiresAt) - now) / 3600000);
                const pct = Math.min(100, (hoursLeft / HOLD_HOURS) * 100);
                return (
                  <li key={r.id} className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700"><Pill className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-brand-800">{l(meds.data?.find((m) => m.id === r.medicineId)?.name)}</span>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-brand-100">
                        <span className="block h-full rounded-full bg-brand-600" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="mt-1 block text-[11px] text-ink-muted">{t('dash.timeLeft', { h: fmtNumber(Math.ceil(hoursLeft)) })}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Row 2 */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* My information */}
        <Card className="p-5">
          <CardTitle title={t('dash.myInfo')} action={<DetailsPill to="/patient/profile" />} />
          <div className="mt-4 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-100 text-base font-bold text-brand-800">{firstName.charAt(0)}</span>
            <span className="min-w-0">
              <span className="block truncate font-semibold text-brand-800">{l(user?.fullName)}</span>
              <span className="block text-xs text-ink-muted">{t('roles.Patient')}</span>
            </span>
          </div>
          <dl className="mt-4 grid gap-3 border-t border-line pt-4 text-sm">
            {[
              { icon: Phone, label: t('common.phone'), value: user?.phone, ltr: true },
              { icon: Mail, label: t('auth.email'), value: user?.email, ltr: true },
              { icon: User, label: t('dash.appointments'), value: fmtNumber(all.length) },
            ].map((row) => (
              <div key={row.label} className="flex items-start gap-2.5">
                <row.icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                <div className="min-w-0">
                  <dt className="text-xs text-ink-muted">{row.label}</dt>
                  <dd className="truncate font-medium text-brand-800" dir={row.ltr ? 'ltr' : undefined}>{row.value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </Card>

        {/* Visits chart */}
        <Card className="p-5 md:col-span-2">
          <CardTitle
            title={t('dash.visitsChart')}
            action={<span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">{t('dash.last6Months')}</span>}
          />
          <div className="relative mt-5 h-48">
            {/* average line */}
            <div className="absolute inset-x-0 border-t-2 border-dashed border-brand-300" style={{ bottom: `${(avg / maxCount) * 100}%` }}>
              <span className="absolute -top-5 end-0 text-[11px] font-medium text-ink-muted">{t('dash.average')} {fmtNumber(avg, 1)}</span>
            </div>
            <div className="flex h-full items-end gap-3 sm:gap-5">
              {counts.map((c, i) => {
                const isCurrent = i === counts.length - 1;
                const isMax = c === Math.max(...counts) && c > 0;
                return (
                  <div key={i} className="flex h-full flex-1 flex-col justify-end">
                    {c > 0 && <span className="num mb-1 text-center text-xs font-semibold text-brand-800">{c}</span>}
                    <div
                      className={cn('rounded-t-xl transition-all', isCurrent || isMax ? 'bg-gradient-to-t from-brand-600 to-brand-400' : 'bg-brand-100')}
                      style={{ height: `${Math.max(4, (c / maxCount) * 100)}%` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-2 flex gap-3 sm:gap-5">
            {months.map((m) => (
              <span key={m.toISOString()} className="flex-1 text-center text-xs text-ink-muted">
                {new Intl.DateTimeFormat(locale, { month: 'short' }).format(m)}
              </span>
            ))}
          </div>
        </Card>

        {/* My doctors */}
        <Card className="p-5">
          <CardTitle title={t('dash.myDoctors')} action={<DetailsPill to="/patient/favorites" />} />
          {doctorIds.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">{t('dash.noDoctors')}</p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {doctorIds.map((id) => {
                const d = doctor(id);
                if (!d) return <Skeleton key={id} className="h-12" />;
                const f = facility(d.assignments[0]?.facilityId);
                const lastAppt = all.find((a) => a.doctorId === id);
                return (
                  <li key={id}>
                    <Link to={`/doctors/${id}`} className="flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-brand-50">
                      <span className="origin-center scale-[0.65] -m-2.5"><DoctorAvatar d={d} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-brand-800">{t('common.dr')} {l(d.name)}</span>
                        <span className="block truncate text-xs text-ink-muted">{l(f?.name)}</span>
                      </span>
                      {lastAppt && <AppointmentStatusBadge status={lastAppt.status} />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {next && <p className="mt-4 border-t border-line pt-3 text-xs text-ink-muted">{t('doctor.fee')}: <span className="num font-semibold text-brand-800">{fmtMoney(next.fee)}</span></p>}
        </Card>
      </div>
    </div>
  );
}
