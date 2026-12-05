import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Flag } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { adminService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Badge, Button, Card, EmptyState, Rating, Skeleton } from '@/components/ui';
import { DashHeader, PillTabs } from '@/components/shared/PageKit';

export function AdminReviewsPage() {
  const { t, l, fmtDate } = useI18n();
  const qc = useQueryClient();
  const [tab, setTab] = useState('all');
  const { data, isLoading } = useQuery({ queryKey: qk.admin('reviews'), queryFn: adminService.reviews });
  const setStatus = useMutation({ mutationFn: ({ id, status }) => adminService.setReviewStatus(id, status), onSuccess: () => qc.invalidateQueries() });
  const all = data ?? [];
  const list = tab === 'reported' ? all.filter((r) => r.reported) : tab === 'hidden' ? all.filter((r) => r.status === 'Hidden') : all;
  const tabs = [
    { id: 'all', label: t('dash.all'), count: all.length },
    { id: 'reported', label: t('admin.reported'), count: all.filter((r) => r.reported).length },
    { id: 'hidden', label: t('admin.hidden'), count: all.filter((r) => r.status === 'Hidden').length },
  ];
  return (
    <div className="grid gap-5">
      <DashHeader title={t('admin.reviews')} subtitle={t('admin.reviewsSub')} />
      <div><PillTabs tabs={tabs} value={tab} onChange={setTab} label={t('admin.reviews')} /></div>
      {isLoading ? <Skeleton className="h-40" /> : list.length === 0 ? <EmptyState title={t('doctor.noReviews')} /> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((r) => (
            <Card key={r.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{l(r.patientName)}</p>
                  <p className="text-xs text-ink-muted">{r.doctor ? `${t('common.dr')} ${l(r.doctor.name)}` : l(r.facility?.name)} · {fmtDate(r.createdAt, { day: 'numeric', month: 'short' })}</p>
                </div>
                <div className="flex gap-1.5">
                  {r.reported && <Badge tone="warning" icon={<Flag className="h-3 w-3" />}>{t('admin.reported')}</Badge>}
                  {r.status === 'Hidden' && <Badge>{t('admin.hidden')}</Badge>}
                </div>
              </div>
              <div className="mt-2"><Rating value={r.rating} /></div>
              <p className="mt-2 text-sm text-ink-soft" dir="auto">{r.comment}</p>
              <div className="mt-4 flex justify-end border-t border-line pt-3">
                {r.status === 'Hidden' ? (
                  <Button size="sm" variant="secondary" icon={<Eye className="h-4 w-4" />} onClick={() => setStatus.mutate({ id: r.id, status: 'Published' })}>{t('admin.publish')}</Button>
                ) : (
                  <Button size="sm" variant="danger" icon={<EyeOff className="h-4 w-4" />} onClick={() => setStatus.mutate({ id: r.id, status: 'Hidden' })}>{t('admin.hide')}</Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
