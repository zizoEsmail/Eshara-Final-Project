import { useQuery } from '@tanstack/react-query';
import { Bell, CalendarDays, Heart, Mail, Phone, Pill, ShieldCheck, User } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { patientService } from '@/services/endpoints/patient';
import { qk } from '@/services/queryKeys';
import { Card } from '@/components/ui';
import { CardTitle, DashHeader, MiniStat } from '@/components/shared/PageKit';
import { AccountActions } from '@/features/account/AccountActions';

export function ProfilePage() {
  const { t, l } = useI18n();
  const { user } = useAuth();
  const appts = useQuery({ queryKey: qk.appointments, queryFn: patientService.appointments });
  const res = useQuery({ queryKey: qk.reservations, queryFn: patientService.reservations });
  const favs = useQuery({ queryKey: qk.favorites, queryFn: patientService.favorites });
  const notes = useQuery({ queryKey: qk.notifications, queryFn: patientService.notifications });
  if (!user) return null;
  const name = l(user.fullName);

  const rows = [
    { icon: User, label: t('auth.fullNameAr'), value: user.fullName.ar, dir: 'rtl' },
    { icon: User, label: t('auth.fullNameEn'), value: user.fullName.en, dir: 'ltr' },
    { icon: Mail, label: t('auth.email'), value: user.email, dir: 'ltr' },
    { icon: Phone, label: t('common.phone'), value: user.phone, dir: 'ltr' },
  ];

  return (
    <div className="grid gap-5">
      <DashHeader title={t('dash.profile')} subtitle={t('dash.profileSub')} actions={<AccountActions />} />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Identity card */}
        <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-brand-600 to-brand-800 p-6 text-white shadow-pop">
          <div aria-hidden className="absolute -end-12 -top-12 h-40 w-40 rounded-full border-[20px] border-white/10" />
          <span className="relative grid h-16 w-16 place-items-center rounded-full bg-white text-2xl font-bold text-brand-800">{name.charAt(0)}</span>
          <p className="relative mt-4 text-xl font-bold">{name}</p>
          <p className="relative mt-1 text-sm text-white/75" dir="ltr">{user.email}</p>
          <div className="relative mt-5 flex flex-wrap gap-2">
            {user.roles.map((r) => (
              <span key={r} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t(`roles.${r}`)}
              </span>
            ))}
          </div>
        </div>

        {/* Contact details */}
        <Card className="p-5 lg:col-span-2">
          <CardTitle title={t('dash.contactInfo')} />
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {rows.map((r) => (
              <div key={r.label} className="flex items-start gap-3 rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-brand-700 ring-1 ring-line">
                  <r.icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs text-ink-muted">{r.label}</dt>
                  <dd className="truncate font-semibold text-brand-800" dir={r.dir}>{r.value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      {/* Activity */}
      <div>
        <CardTitle title={t('dash.activity')} className="mb-3" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MiniStat icon={CalendarDays} label={t('dash.appointments')} value={appts.data?.length ?? '—'} />
          <MiniStat icon={Pill} label={t('dash.reservations')} value={res.data?.length ?? '—'} />
          <MiniStat icon={Heart} label={t('dash.favorites')} value={favs.data?.length ?? '—'} />
          <MiniStat icon={Bell} label={t('dash.notifications')} value={notes.data?.length ?? '—'} />
        </div>
      </div>
    </div>
  );
}
