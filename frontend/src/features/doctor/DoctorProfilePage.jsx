import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, GraduationCap, PencilLine, Briefcase, Building2, MapPin, MessageSquare, Star } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { doctorService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { discoveryService } from '@/services/endpoints/discovery';
import { Button, Card, Rating, Skeleton } from '@/components/ui';
import { AccountActions } from '@/features/account/AccountActions';
import { EditDoctorProfileModal } from './EditDoctorProfileModal';
import { AddBranchButton } from '@/components/shared/AddBranchButton';
import { CardTitle, DashHeader, FeatureCard, IconBubble, MiniStat } from '@/components/shared/PageKit';
import { useDoctorMe } from './useDoctor';
import { doctorPhoto, initialsOf } from '@/components/shared/DoctorAvatar';

export function DoctorProfilePage() {
  const { t, l, fmtMoney, fmtDate, fmtNumber } = useI18n();
  const me = useDoctorMe();
  const reviews = useQuery({ queryKey: qk.doctorReviews, queryFn: doctorService.reviews });
  const specs = useQuery({ queryKey: qk.specialties, queryFn: discoveryService.specialties });
  const [editing, setEditing] = useState(false);
  const d = me.data;
  if (me.isLoading || !d) return <Skeleton className="h-80" />;
  return (
    <div className="grid gap-5">
      <DashHeader
        title={t('dash.profile')}
        subtitle={t('doc.profileSub')}
        actions={
          <>
            <Button size="sm" icon={<PencilLine className="h-4 w-4" />} onClick={() => setEditing(true)}>{t('docProfile.edit')}</Button>
            <AccountActions showEdit={false} />
          </>
        }
      />
      {editing && <EditDoctorProfileModal doctor={d} onClose={() => setEditing(false)} />}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
        <FeatureCard bodyClassName="p-6">
          {doctorPhoto(d.id) ? (
            <img src={doctorPhoto(d.id)} alt="" className="h-20 w-20 rounded-2xl object-cover ring-4 ring-white/25" />
          ) : (
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-white text-2xl font-bold text-brand-800">{initialsOf(l(d.name))}</span>
          )}
          <p className="mt-4 text-xl font-bold">{t('common.dr')} {l(d.name)}</p>
          <p className="text-sm text-white/80">{l(d.title)}</p>
          <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold"><BadgeCheck className="h-3.5 w-3.5" />{t('common.verified')}</span>
          {(d.specialtyIds ?? []).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {d.specialtyIds.map((id) => {
                const s = (specs.data ?? []).find((x) => x.id === id);
                return s ? <span key={id} className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold">{l(s.name)}</span> : null;
              })}
            </div>
          )}
          <p className="mt-4 text-sm leading-relaxed text-white/85">{l(d.bio)}</p>
          {(d.qualifications ?? []).length > 0 && (
            <ul className="mt-4 grid gap-1.5 border-t border-white/15 pt-3">
              {d.qualifications.map((q, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-white/85">
                  <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{l(q.title)} — {l(q.institution)} <span className="num">({q.year})</span></span>
                </li>
              ))}
            </ul>
          )}
        </FeatureCard>
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          <MiniStat icon={Star} tone="primary" label={t('common.rating')} value={fmtNumber(d.rating, 1)} />
          <MiniStat icon={MessageSquare} label={t('doctor.reviews')} value={d.reviewCount} />
          <MiniStat icon={Briefcase} label={t('doctor.experienceYears')} value={d.yearsOfExperience} />
          <MiniStat icon={Building2} label={t('doctor.workplaces')} value={d.workplaces.length} />
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <CardTitle title={t('doctor.workplaces')} action={<AddBranchButton types={['Clinic']} create={doctorService.createClinic} labelKey="clinic.add" withFee variant="outline" />} />
          {d.workplaces.length === 0 && <p className="mt-3 text-sm text-ink-muted">{t('clinic.none')}</p>}
          <ul className="mt-4 grid gap-2">
            {d.workplaces.map((w) => (
              <li key={w.id} className="flex items-center gap-3 rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-3">
                <IconBubble icon={MapPin} />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{l(w.facility?.name)}</span><span className="block truncate text-xs text-ink-muted">{l(w.facility?.address)}</span></span>
                <span className="num font-bold">{fmtMoney(w.consultationFee)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <CardTitle title={t('doctor.reviews')} />
          {(reviews.data ?? []).length === 0 ? <p className="mt-4 text-sm text-ink-muted">{t('doctor.noReviews')}</p> : (
            <ul className="mt-4 grid gap-3">
              {reviews.data.map((r) => (
                <li key={r.id} className="rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-3">
                  <div className="flex items-center justify-between"><span className="text-sm font-semibold">{l(r.patientName)}</span><span className="text-xs text-ink-muted">{fmtDate(r.createdAt, { day: 'numeric', month: 'short' })}</span></div>
                  <Rating value={r.rating} />
                  <p className="mt-1 text-sm text-ink-soft" dir="auto">{r.comment}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
