import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Building2, Heart, Stethoscope } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { patientService } from '@/services/endpoints/patient';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { ButtonLink, EmptyState, Skeleton } from '@/components/ui';
import { DoctorCard } from '@/components/shared/DoctorCard';
import { FacilityCard } from '@/components/shared/FacilityCard';
import { usePatientLookups } from './usePatientLookups';
import { DashHeader, MiniStat, PillTabs } from '@/components/shared/PageKit';

export function PatientFavoritesPage() {
  const { t, l } = useI18n();
  const { doctor, facility } = usePatientLookups();
  const [tab, setTab] = useState('all');
  const favs = useQuery({ queryKey: qk.favorites, queryFn: patientService.favorites });
  const specs = useQuery({ queryKey: qk.specialties, queryFn: discoveryService.specialties });

  const all = favs.data ?? [];
  const docs = all.filter((f) => f.doctorId);
  const places = all.filter((f) => f.facilityId);
  const list = tab === 'doctors' ? docs : tab === 'places' ? places : all;
  const tabs = [
    { id: 'all', label: t('dash.all'), count: all.length },
    { id: 'doctors', label: t('nav.doctors'), count: docs.length },
    { id: 'places', label: t('dash.placesTab'), count: places.length },
  ];

  return (
    <div className="grid gap-5">
      <DashHeader
        title={t('dash.favorites')}
        subtitle={t('dash.favSub')}
        actions={<ButtonLink to="/doctors" icon={<Stethoscope className="h-4 w-4" />}>{t('dash.findDoctor')}</ButtonLink>}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <MiniStat icon={Heart} tone="primary" label={t('dash.favorites')} value={all.length} />
        <MiniStat icon={Stethoscope} label={t('nav.doctors')} value={docs.length} />
        <MiniStat icon={Building2} label={t('dash.placesTab')} value={places.length} />
      </div>
      <div><PillTabs tabs={tabs} value={tab} onChange={setTab} label={t('dash.favorites')} /></div>

      {favs.isLoading ? (
        <Skeleton className="h-40" />
      ) : list.length === 0 ? (
        <EmptyState icon={<Heart className="h-5 w-5" />} title={t('dash.noFavorites')} />
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {list.map((fv) => {
            if (fv.doctorId) {
              const d = doctor(fv.doctorId);
              return d ? (
                <DoctorCard
                  key={fv.id}
                  d={d}
                  specialtyName={l(specs.data?.find((s) => s.id === d.specialtyIds[0])?.name)}
                  facilityNames={d.assignments.map((a) => l(facility(a.facilityId)?.name))}
                />
              ) : (
                <Skeleton key={fv.id} className="h-40" />
              );
            }
            const f = facility(fv.facilityId);
            return f ? <FacilityCard key={fv.id} f={f} /> : <Skeleton key={fv.id} className="h-40" />;
          })}
        </div>
      )}
    </div>
  );
}
