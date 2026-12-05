import { Link } from '@/components/motion';
import { Building2, FlaskConical, Hospital, MapPin, Phone, Pill, Siren, Stethoscope, Truck } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { Badge, Card, Rating, cn } from '@/components/ui';
import { DistanceTag, OpenBadge, VerifiedBadge } from './StatusBadges';
export const FACILITY_ICON = {
  Hospital,
  Clinic: Stethoscope,
  OutpatientClinic: Building2,
  Laboratory: FlaskConical,
  Pharmacy: Pill,
};
export function facilityPath(f) {
  const seg = {
    Hospital: 'hospitals',
    Clinic: 'clinics',
    OutpatientClinic: 'clinics',
    Laboratory: 'labs',
    Pharmacy: 'pharmacies',
  }[f.type];
  return `/${seg}/${f.id}`;
}
export function FacilityCard({ f, active, onHover, parentName }) {
  const { t, l } = useI18n();
  const Icon = FACILITY_ICON[f.type];
  return (
    <Card
      className={cn(
        'lift group relative p-4 hover:bg-white/75',
        active && 'bg-white/80 ring-2 ring-brand-300/60',
      )}
      onMouseEnter={() => onHover?.(f.id)}
      onMouseLeave={() => onHover?.(null)}
    >
      <div className="flex gap-3.5">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link to={facilityPath(f)} className="font-semibold text-ink after:absolute after:inset-0 group-hover:text-brand-700">
              <span className="line-clamp-1">{l(f.name)}</span>
            </Link>
            <DistanceTag km={f.distanceKm} />
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            {t(`facilityType.${f.type}`)}
            {parentName && <> · {t('discovery.partOf', { name: parentName })}</>}
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-soft">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
            <span className="line-clamp-1">{l(f.address)}</span>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <OpenBadge f={f} />
            {f.verified && <VerifiedBadge />}
            {f.hasEmergency && (
              <Badge tone="danger" icon={<Siren className="h-3 w-3" />}>
                {t('discovery.emergency24')}
              </Badge>
            )}
            {f.homeCollection && (
              <Badge tone="teal" icon={<Truck className="h-3 w-3" />}>
                {t('discovery.homeCollection')}
              </Badge>
            )}
            <span className="ms-auto">
              <Rating value={f.rating} count={f.reviewCount} />
            </span>
          </div>
        </div>
      </div>
      <a
        href={`tel:${f.phone.replace(/\s/g, '')}`}
        className="relative z-10 mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline"
        dir="ltr"
      >
        <Phone className="h-3.5 w-3.5" />
        {f.phone}
      </a>
    </Card>
  );
}
