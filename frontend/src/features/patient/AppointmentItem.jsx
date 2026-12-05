import { Link } from '@/components/motion';
import { MapPin } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { AppointmentStatusBadge } from '@/components/shared/StatusBadges';
import { usePatientLookups } from './usePatientLookups';
export function AppointmentItem({ a, actions }) {
  const { t, l, fmtDate, fmtTime, fmtMoney } = useI18n();
  const { doctor, facility } = usePatientLookups();
  const d = doctor(a.doctorId);
  const f = facility(a.facilityId);
  return (
    <div className="flex flex-wrap items-center gap-4 px-5 py-4">
      <div
        className={
          a.status === 'Confirmed'
            ? 'w-16 shrink-0 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 py-2 text-center text-white'
            : 'w-16 shrink-0 rounded-2xl bg-brand-50 py-2 text-center text-brand-800'
        }
      >
        <p className="text-[11px] font-semibold">{fmtDate(a.start, { month: 'short' })}</p>
        <p className="num text-xl font-extrabold leading-none">{new Date(a.start).getDate()}</p>
        <p className="num mt-0.5 text-[11px]">{fmtTime(a.start)}</p>
      </div>
      <div className="min-w-0 flex-1">
        <Link to={`/doctors/${a.doctorId}`} className="font-semibold text-brand-800 hover:text-brand-600">
          {t('common.dr')} {l(d?.name)}
        </Link>
        <p className="flex items-center gap-1 text-sm text-ink-muted">
          <MapPin className="h-3.5 w-3.5" />
          {l(f?.name)}
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          <AppointmentStatusBadge status={a.status} />
          <span className="num text-xs text-ink-muted">{fmtMoney(a.fee)}</span>
        </div>
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}
