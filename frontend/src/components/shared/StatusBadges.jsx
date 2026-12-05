import { BadgeCheck, Clock } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { Badge, Dot } from '@/components/ui';
export function OpenBadge({ f }) {
  const { t } = useI18n();
  if (f.is24Hours && f.isOpenNow)
    return (
      <Badge tone="success" icon={<Dot tone="success" />}>
        {t('common.open24')}
      </Badge>
    );
  return f.isOpenNow ? (
    <Badge tone="success" icon={<Dot tone="success" />}>
      {t('common.open')}
    </Badge>
  ) : (
    <Badge tone="neutral" icon={<Clock className="h-3 w-3" />}>
      {t('common.closed')}
    </Badge>
  );
}
const DOC_TONE = { Available: 'success', InConsultation: 'warning', Busy: 'danger', Offline: 'neutral' };
export function DoctorStatusBadge({ status }) {
  const { t } = useI18n();
  return (
    <Badge tone={DOC_TONE[status]} icon={<Dot tone={DOC_TONE[status]} />}>
      {t(`doctorStatus.${status}`)}
    </Badge>
  );
}
const APPT_TONE = {
  Confirmed: 'brand',
  CheckedIn: 'teal',
  InProgress: 'warning',
  Completed: 'success',
  Cancelled: 'neutral',
  NoShow: 'danger',
};
export function AppointmentStatusBadge({ status }) {
  const { t } = useI18n();
  return <Badge tone={APPT_TONE[status]}>{t(`apptStatus.${status}`)}</Badge>;
}
const RES_TONE = { Pending: 'warning', Ready: 'teal', Collected: 'success', Cancelled: 'neutral', Expired: 'neutral' };
export function ReservationStatusBadge({ status }) {
  const { t } = useI18n();
  return <Badge tone={RES_TONE[status]}>{t(`resStatus.${status}`)}</Badge>;
}
export function VerifiedBadge() {
  const { t } = useI18n();
  return (
    <Badge tone="teal" icon={<BadgeCheck className="h-3.5 w-3.5" />}>
      {t('common.verified')}
    </Badge>
  );
}
export function DistanceTag({ km }) {
  const { t, fmtNumber } = useI18n();
  if (km === undefined) return null;
  return (
    <span className="num text-xs font-semibold text-ink-soft">
      {fmtNumber(km, km < 10 ? 1 : 0)} {t('common.km')}
    </span>
  );
}
