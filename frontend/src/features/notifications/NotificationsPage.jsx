import { useState } from 'react';
import { Link } from '@/components/motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, BellDot, CalendarDays, CheckCheck, FlaskConical, Home, Pill, ShieldCheck, User } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { patientService } from '@/services/endpoints/patient';
import { qk } from '@/services/queryKeys';
import { Button, Card, EmptyState, Skeleton, cn } from '@/components/ui';
import { DashHeader, MiniStat, PillTabs } from '@/components/shared/PageKit';

const ICON = {
  Appointment: CalendarDays,
  LabResult: FlaskConical,
  Reservation: Pill,
  HomeService: Home,
  Verification: ShieldCheck,
  Account: User,
};

export function NotificationsPage() {
  const { t, l, fmtRelative } = useI18n();
  const qc = useQueryClient();
  const [tab, setTab] = useState('all');
  const { data, isLoading } = useQuery({ queryKey: qk.notifications, queryFn: patientService.notifications });
  const invalidate = () => qc.invalidateQueries({ queryKey: qk.notifications });
  const markAll = useMutation({ mutationFn: patientService.markAllRead, onSuccess: invalidate });
  const markOne = useMutation({ mutationFn: patientService.markRead, onSuccess: invalidate });

  const all = data ?? [];
  const unread = all.filter((n) => !n.isRead);
  const list = tab === 'unread' ? unread : all;
  const tabs = [
    { id: 'all', label: t('dash.all'), count: all.length },
    { id: 'unread', label: t('dash.unreadTab'), count: unread.length },
  ];

  return (
    <div className="grid gap-5">
      <DashHeader
        title={t('dash.notifications')}
        subtitle={t('dash.notifSub')}
        actions={
          unread.length > 0 && (
            <Button variant="outline" icon={<CheckCheck className="h-4 w-4" />} loading={markAll.isPending} onClick={() => markAll.mutate()}>
              {t('dash.markAllRead')}
            </Button>
          )
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
        <MiniStat icon={BellDot} tone="primary" label={t('dash.unread')} value={unread.length} />
        <MiniStat icon={Bell} label={t('dash.all')} value={all.length} />
      </div>
      <div><PillTabs tabs={tabs} value={tab} onChange={setTab} label={t('dash.notifications')} /></div>

      {isLoading ? (
        <Skeleton className="h-40" />
      ) : list.length === 0 ? (
        <EmptyState icon={<Bell className="h-5 w-5" />} title={t('dash.noNotifications')} />
      ) : (
        <Card className="overflow-hidden p-2">
          <ul className="grid gap-1.5">
            {list.map((n) => {
              const Icon = ICON[n.category] ?? Bell;
              const body = (
                <div className={cn('flex gap-4 rounded-2xl px-4 py-3.5 transition hover:bg-brand-50', !n.isRead && 'bg-brand-50/70 ring-1 ring-brand-100')}>
                  <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full', n.isRead ? 'bg-canvas text-ink-muted' : 'bg-gradient-to-br from-brand-600 to-brand-800 text-white')}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className={cn('text-sm text-brand-800', n.isRead ? 'font-medium' : 'font-bold')}>{l(n.title)}</p>
                      <span className="shrink-0 text-xs text-ink-muted">{fmtRelative(n.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-ink-muted">{l(n.body)}</p>
                  </div>
                  {!n.isRead && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-hidden />}
                </div>
              );
              const onClick = () => !n.isRead && markOne.mutate(n.id);
              return (
                <li key={n.id}>
                  {n.link ? (
                    <Link to={n.link} onClick={onClick} className="block">{body}</Link>
                  ) : (
                    <button onClick={onClick} className="block w-full text-start">{body}</button>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
