import { Link } from '@/components/motion';
import { useQuery } from '@tanstack/react-query';
import { Info, Navigation, Phone, PhoneCall, Siren } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { useGeolocation } from '@/hooks/useGeolocation';
import { Alert, Card, ErrorState, Skeleton, buttonClass } from '@/components/ui';
import { LocationBar } from '@/components/shared/LocationBar';
import { DistanceTag, OpenBadge } from '@/components/shared/StatusBadges';
import { facilityPath } from '@/components/shared/FacilityCard';
import { MapView } from '@/components/maps/MapView';
import { directionsUrl } from '@/utils/geo';
export function EmergencyPage() {
  const { t, l } = useI18n();
  const geo = useGeolocation();
  const query = { emergency: true, origin: geo.origin };
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: qk.facilities(query),
    queryFn: () => discoveryService.facilities(query),
  });
  return (
    <div>
      <section className="border-b border-danger/15 bg-danger/[0.04]">
        <div className="container-page flex flex-wrap items-center gap-6 py-8">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-danger text-white">
            <Siren className="h-7 w-7" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold text-ink sm:text-3xl">{t('emergency.title')}</h1>
            <p className="mt-1 text-ink-muted">{t('emergency.sub')}</p>
          </div>
          <a href="tel:123" className={buttonClass('primary', 'lg', '!bg-danger hover:!bg-[#a63232]')}>
            <PhoneCall className="h-5 w-5" />
            {t('emergency.ambulance')}
          </a>
        </div>
      </section>
      <div className="container-page py-6">
        <Alert icon={<Info className="mt-0.5 h-4 w-4" />}>{t('emergency.capacityNote')}</Alert>
        <div className="mt-4">
          <LocationBar state={geo.state} onRequest={geo.request} />
        </div>
        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="grid content-start gap-3">
            {isError && <ErrorState message={t('errors.generic')} onRetry={() => refetch()} retryLabel={t('common.retry')} />}
            {isLoading && Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-36" />)}
            {data?.map((f, i) => (
              <Card key={f.id} className={i === 0 ? 'border-danger/30 p-5' : 'p-5'}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link to={facilityPath(f)} className="text-lg font-semibold hover:text-brand-700">
                      {l(f.name)}
                    </Link>
                    <p className="text-sm text-ink-muted">{l(f.address)}</p>
                  </div>
                  <DistanceTag km={f.distanceKm} />
                </div>
                <div className="mt-2">
                  <OpenBadge f={f} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {f.emergencyPhone && (
                    <a href={`tel:${f.emergencyPhone.replace(/\s/g, '')}`} className={buttonClass('danger')}>
                      <Phone className="h-4 w-4" />
                      {t('emergency.callNow')}{' '}
                      <span dir="ltr" className="num">
                        {f.emergencyPhone}
                      </span>
                    </a>
                  )}
                  <a href={directionsUrl(f.location)} target="_blank" rel="noreferrer" className={buttonClass('outline')}>
                    <Navigation className="h-4 w-4" />
                    {t('common.directions')}
                  </a>
                </div>
              </Card>
            ))}
          </div>
          <Card className="h-[60vh] overflow-hidden p-1.5 lg:sticky lg:top-20">
            <MapView
              points={(data ?? []).map((f) => ({
                id: f.id,
                position: f.location,
                type: f.type,
                label: l(f.name),
                sublabel: f.emergencyPhone,
              }))}
              origin={geo.origin}
              showOrigin={geo.isReal}
              originLabel={t('common.yourLocation')}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
