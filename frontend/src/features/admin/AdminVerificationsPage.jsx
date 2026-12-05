import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileText, ShieldCheck, XCircle } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { adminService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Badge, Button, Card, EmptyState, ErrorState, Modal, Skeleton, Textarea } from '@/components/ui';
import { DashHeader, PillTabs } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';
import { USE_MOCKS } from '@/services/api/client';
import { downloadPrivateFile } from '@/services/api/download';

const TONE = { Pending: 'warning', Approved: 'success', Rejected: 'danger' };

export function AdminVerificationsPage() {
  const { t, l, fmtDate } = useI18n();
  const qc = useQueryClient();
  const [tab, setTab] = useState('Pending');
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const { data, isLoading } = useQuery({ queryKey: qk.admin('verifications'), queryFn: adminService.verifications });
  const decide = useMutation({
    mutationFn: ({ id, approve, reason: r }) => adminService.decide(id, approve, r),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      setRejecting(null);
      setReason('');
    },
  });
  const all = data ?? [];
  const list = tab === 'all' ? all : all.filter((v) => v.status === tab);
  const tabs = ['Pending', 'Approved', 'Rejected'].map((s) => ({ id: s, label: t(`admin.vs.${s}`), count: all.filter((v) => v.status === s).length }));
  tabs.push({ id: 'all', label: t('dash.all'), count: all.length });

  return (
    <div className="grid gap-5">
      <DashHeader title={t('admin.verifications')} subtitle={t('admin.verificationsSub')} />
      <div><PillTabs tabs={tabs} value={tab} onChange={setTab} label={t('admin.verifications')} /></div>
      {decide.isError && !rejecting && <ErrorState message={apiErrorText(t, decide.error)} />}
      {isLoading ? <Skeleton className="h-40" /> : list.length === 0 ? <EmptyState icon={<ShieldCheck className="h-5 w-5" />} title={t('admin.noPending')} /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((v) => (
            <Card key={v.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{l(v.user?.fullName)}</p>
                  <p className="text-sm text-ink-muted" dir="ltr">{v.user?.email}</p>
                </div>
                <Badge tone={TONE[v.status]}>{t(`admin.vs.${v.status}`)}</Badge>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-xs text-ink-muted">{t('auth.providerRole')}</dt><dd className="font-medium">{t(`roles.${v.role}`)}</dd></div>
                <div><dt className="text-xs text-ink-muted">{t('auth.licenseNo')}</dt><dd className="font-medium" dir="ltr">{v.licenseNumber}</dd></div>
                <div className="col-span-2"><dt className="text-xs text-ink-muted">{t('auth.orgName')}</dt><dd className="font-medium">{l(v.organizationName)}</dd></div>
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                {v.documents.map((d) => (
                  USE_MOCKS ? (
                    <span key={d} className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-xs font-medium" dir="ltr"><FileText className="h-3.5 w-3.5" />{d}</span>
                  ) : (
                    <button
                      key={d}
                      type="button"
                      onClick={() => downloadPrivateFile(`/admin/verifications/${v.id}/documents/${encodeURIComponent(d)}`, d).catch(() => {})}
                      className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-xs font-medium text-brand-700 transition hover:bg-brand-50"
                      dir="ltr"
                    >
                      <FileText className="h-3.5 w-3.5" />{d}
                    </button>
                  )
                ))}
              </div>
              {v.rejectionReason && <p className="mt-3 rounded-xl bg-danger/5 px-3 py-2 text-sm text-danger">{v.rejectionReason}</p>}
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
                <span className="text-xs text-ink-muted">{fmtDate(v.createdAt, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                {v.status === 'Pending' && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="danger" icon={<XCircle className="h-4 w-4" />} onClick={() => setRejecting(v)}>{t('admin.reject')}</Button>
                    <Button size="sm" icon={<CheckCircle2 className="h-4 w-4" />} loading={decide.isPending && decide.variables?.id === v.id && decide.variables?.approve} onClick={() => decide.mutate({ id: v.id, approve: true })}>{t('admin.approve')}</Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={Boolean(rejecting)} onClose={() => setRejecting(null)} title={t('admin.reject')}>
        <Textarea label={t('admin.reason')} value={reason} onChange={(e) => setReason(e.target.value)} />
        {decide.isError && <div className="mt-3"><ErrorState message={apiErrorText(t, decide.error)} /></div>}
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setRejecting(null)}>{t('common.cancel')}</Button>
          <Button variant="danger" disabled={!reason.trim()} loading={decide.isPending} onClick={() => decide.mutate({ id: rejecting.id, approve: false, reason })}>{t('admin.reject')}</Button>
        </div>
      </Modal>
    </div>
  );
}
