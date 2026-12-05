import { useParams } from 'react-router-dom';
import { Link } from '@/components/motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, Building2, Star, MessageSquare, Award, Briefcase, Clock, GraduationCap, Heart, MapPin } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { discoveryService } from '@/services/endpoints/discovery';
import { patientService } from '@/services/endpoints/patient';
import { qk } from '@/services/queryKeys';
import { useGeolocation } from '@/hooks/useGeolocation';
import { Badge, ButtonLink, Card, CardHeader, EmptyState, ErrorState, Rating, Skeleton, cn } from '@/components/ui';
import { DistanceTag, DoctorStatusBadge, OpenBadge, VerifiedBadge } from '@/components/shared/StatusBadges';
import { DoctorAvatar, doctorPhoto, initialsOf } from '@/components/shared/DoctorAvatar';
import { facilityPath } from '@/components/shared/FacilityCard';
import { ReviewList } from '@/components/shared/ReviewList';
import { MapView } from '@/components/maps/MapView';
import { FeatureCard, MiniStat } from '@/components/shared/PageKit';
import { distanceKm } from '@/utils/geo';
import { fmtClock } from '@/utils/time';
export function DoctorDetailsPage() {
  const id = Number(useParams().id);
  const { t, l, fmtMoney, fmtRelative, locale, dict } = useI18n();
  const { hasRole, isAuthenticated } = useAuth();
  const geo = useGeolocation();
  const qc = useQueryClient();
  const doctor = useQuery({ queryKey: qk.doctor(id), queryFn: () => discoveryService.doctor(id, geo.origin) });
  const facilities = useQuery({ queryKey: qk.facilities({ all: true }), queryFn: () => discoveryService.facilities({}) });
  const specs = useQuery({ queryKey: qk.specialties, queryFn: discoveryService.specialties });
  const favs = useQuery({ queryKey: qk.favorites, queryFn: patientService.favorites, enabled: hasRole('Patient') });
  const toggleFav = useMutation({
    mutationFn: () => patientService.toggleFavorite({ doctorId: id }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.favorites }),
  });
  if (doctor.isLoading)
    return (
      <div className="container-page grid gap-4 py-8">
        <Skeleton className="h-40" />
        <Skeleton className="h-72" />
      </div>
    );
  if (doctor.isError || !doctor.data)
    return (
      <div className="container-page py-12">
        <ErrorState message={t('doctor.notFound')} />
      </div>
    );
  const d = doctor.data;
  const isFav = favs.data?.some((f) => f.doctorId === id);
  const workplaces = d.assignments.map((a) => ({ a, f: facilities.data?.find((f) => f.id === a.facilityId) }));
  const bookHref = (assignmentId) =>
    isAuthenticated ? `/book/${d.id}${assignmentId ? `?w=${assignmentId}` : ''}` : `/login?next=/book/${d.id}`;
  return (
    <div className="container-page py-8">
      <FeatureCard bodyClassName="flex flex-col gap-6 p-6 md:flex-row md:items-start">
        {doctorPhoto(d.id) ? (
          <span style={{ viewTransitionName: `doctor-${d.id}` }} className="h-28 w-28 shrink-0 overflow-hidden rounded-3xl bg-white ring-4 ring-white/25">
            <img src={doctorPhoto(d.id)} alt={l(d.name)} className="h-full w-full object-cover" />
          </span>
        ) : (
          <span
            style={{ viewTransitionName: `doctor-${d.id}` }}
            className="grid h-24 w-24 shrink-0 place-items-center rounded-3xl bg-white text-3xl font-bold text-brand-800"
          >
            {initialsOf(l(d.name))}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold sm:text-[28px]">
              {t('common.dr')} {l(d.name)}
            </h1>
            {d.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">
                <BadgeCheck className="h-3.5 w-3.5" />
                {t('common.verified')}
              </span>
            )}
          </div>
          <p className="mt-1 text-white/80">{l(d.title)}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {d.specialtyIds.map((sid) => (
              <span key={sid} className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                {l(specs.data?.find((x) => x.id === sid)?.name)}
              </span>
            ))}
            <span className="rounded-full bg-white px-2.5 py-1">
              <DoctorStatusBadge status={d.status} />
            </span>
          </div>
          <p className="mt-3 text-xs text-white/70">{t('doctor.statusNote', { time: fmtRelative(d.statusUpdatedAt) })}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 md:items-end">
          <p className="text-sm text-white/75">{t('doctor.fee')}</p>
          <p className="num text-3xl font-light">
            {t('common.from')} <span className="font-bold">{fmtMoney(d.minFee)}</span>
          </p>
          <div className="flex gap-2">
            {hasRole('Patient') && (
              <button
                onClick={() => toggleFav.mutate()}
                aria-pressed={isFav}
                className={cn(
                  'grid h-10 w-10 place-items-center rounded-full transition',
                  isFav ? 'bg-white text-danger' : 'bg-white/15 text-white hover:bg-white/25',
                )}
                aria-label={t('dash.favorites')}
              >
                <Heart className={cn('h-5 w-5', isFav && 'fill-current')} />
              </button>
            )}
            <ButtonLink to={bookHref()} className="!bg-white !text-brand-800 hover:!bg-brand-100">
              {t('doctor.book')}
            </ButtonLink>
          </div>
        </div>
      </FeatureCard>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={Building2} label={t('doctor.workplaces')} value={d.assignments.length} />
        <MiniStat icon={Briefcase} label={t('doctor.experienceYears')} value={d.yearsOfExperience} />
        <MiniStat icon={Star} label={t('common.rating')} value={d.rating.toFixed(1)} />
        <MiniStat icon={MessageSquare} label={t('doctor.reviews')} value={d.reviewCount} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader title={t('doctor.workplaces')} />
            <ul className="divide-y divide-line">
              {workplaces.map(({ a, f }) => (
                <li key={a.id} className="grid gap-4 p-5 md:grid-cols-[1fr_auto]">
                  <div className="min-w-0">
                    {f ? (
                      <>
                        <Link to={facilityPath(f)} className="font-semibold hover:text-brand-700">
                          {l(f.name)}
                        </Link>
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-muted">
                          <MapPin className="h-3.5 w-3.5" />
                          {l(f.address)}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <OpenBadge f={f} />
                          <DistanceTag km={distanceKm(geo.origin, f.location)} />
                        </div>
                      </>
                    ) : (
                      <Skeleton className="h-12" />
                    )}
                    <div className="mt-4">
                      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                        <Clock className="h-3.5 w-3.5" />
                        {t('doctor.schedule')}
                      </p>
                      <div className="grid grid-cols-7 gap-1 text-center text-xs">
                        {dict.daysShort.map((dn, i) => {
                          const s = a.schedules.filter((x) => x.dayOfWeek === i);
                          return (
                            <div
                              key={dn}
                              className={cn(
                                'rounded-xl px-1 py-2',
                                s.length ? 'bg-gradient-to-b from-brand-600 to-brand-800 text-white' : 'bg-canvas text-ink-muted',
                              )}
                            >
                              <p className="font-semibold">{dn}</p>
                              {s.map((x) => (
                                <p key={x.start} className="num mt-0.5 text-[10.5px] leading-tight" dir="ltr">
                                  {fmtClock(x.start, locale)}
                                  <br />
                                  {fmtClock(x.end, locale)}
                                </p>
                              ))}
                              {!s.length && <p className="mt-0.5">—</p>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-row items-center justify-between gap-3 md:flex-col md:items-end md:justify-start">
                    <p className="num text-lg font-bold">{fmtMoney(a.consultationFee)}</p>
                    <ButtonLink to={bookHref(a.id)} size="sm" variant="secondary">
                      {t('doctor.bookAt')}
                    </ButtonLink>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title={t('doctor.reviews')} />
            <div className="p-5">
              <ReviewList target={{ doctorId: id }} />
            </div>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card className="p-5">
            <h3 className="font-semibold">{t('doctor.about')}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{l(d.bio)}</p>
          </Card>
          <Card className="p-5">
            <h3 className="flex items-center gap-2 font-semibold">
              <GraduationCap className="h-4 w-4 text-teal-600" />
              {t('doctor.qualifications')}
            </h3>
            {d.qualifications.length ? (
              <ul className="mt-3 grid gap-3">
                {d.qualifications.map((q) => (
                  <li key={q.title.en} className="flex gap-3 text-sm">
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                    <div>
                      <p className="font-medium">{l(q.title)}</p>
                      <p className="text-ink-muted">
                        {l(q.institution)} · <span className="num">{q.year}</span>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="—" />
            )}
          </Card>
          <Card className="h-72 overflow-hidden p-1.5">
            <MapView
              points={workplaces
                .filter((w) => w.f)
                .map(({ f }) => ({ id: f.id, position: f.location, type: f.type, label: l(f.name) }))}
              origin={geo.origin}
              showOrigin={geo.isReal}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
