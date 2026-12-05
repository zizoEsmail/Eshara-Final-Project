import { Link } from '@/components/motion';
import { CalendarCheck, MapPin } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { Badge, ButtonLink, Card, Rating, cn } from '@/components/ui';
import { DistanceTag, DoctorStatusBadge } from './StatusBadges';
import { DoctorAvatar } from './DoctorAvatar';
export function DoctorCard({ d, specialtyName, facilityNames, active, onHover }) {
  const { t, l, fmtMoney } = useI18n();
  return (
    <Card
      className={cn('lift p-4 hover:bg-white/75', active && 'bg-white/80 ring-2 ring-brand-300/60')}
      onMouseEnter={() => onHover?.(d.id)}
      onMouseLeave={() => onHover?.(null)}
    >
      <div className="flex gap-4">
        <DoctorAvatar d={d} morph />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link to={`/doctors/${d.id}`} className="font-semibold text-ink hover:text-brand-700">
                {t('common.dr')} {l(d.name)}
              </Link>
              <p className="text-sm text-ink-muted">{l(d.title)}</p>
            </div>
            <DistanceTag km={d.nearestDistanceKm} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge tone="brand">{specialtyName}</Badge>
            <DoctorStatusBadge status={d.status} />
            {d.availableToday && (
              <Badge tone="success" icon={<CalendarCheck className="h-3 w-3" />}>
                {t('discovery.availableToday')}
              </Badge>
            )}
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-sm text-ink-soft">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" />
            <span className="line-clamp-2">{facilityNames.join(' · ')}</span>
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="flex items-center gap-4">
          <Rating value={d.rating} count={d.reviewCount} />
          <span className="text-sm text-ink-muted">
            {t('common.from')} <span className="num font-bold text-ink">{fmtMoney(d.minFee)}</span>
          </span>
        </div>
        <ButtonLink to={`/doctors/${d.id}`} size="sm">
          {t('doctor.book')}
        </ButtonLink>
      </div>
    </Card>
  );
}
