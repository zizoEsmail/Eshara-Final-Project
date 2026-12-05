import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileUp, MapPin, Truck } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { labService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Badge, Button, Card, EmptyState, ErrorState, FieldWrap, Modal, Skeleton, Textarea } from '@/components/ui';
import { DashHeader, IconBubble, PillTabs } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';

const TONE = { Requested: 'warning', SampleCollected: 'brand', Processing: 'teal', Ready: 'success', Cancelled: 'neutral' };
export function LabStatusBadge({ status }) {
  const { t } = useI18n();
  return <Badge tone={TONE[status]}>{t(`lab.status.${status}`)}</Badge>;
}
const NEXT = { Requested: [['SampleCollected', 'lab.collect'], ['Cancelled', 'common.cancel']], SampleCollected: [['Processing', 'lab.process']] };
const MAX = 5 * 1024 * 1024; // same limit as the server

export function LabOrdersPage({ home = false }) {
  const { t, l, fmtDate, fmtTime, fmtMoney } = useI18n();
  const qc = useQueryClient();
  const [tab, setTab] = useState('open');
  const [uploading, setUploading] = useState(null);
  const [file, setFile] = useState(null);
  const [summary, setSummary] = useState('');
  const { data, isLoading } = useQuery({ queryKey: qk.labOrdersManage, queryFn: labService.orders });
  const change = useMutation({ mutationFn: ({ id, status }) => labService.setOrderStatus(id, status), onSuccess: () => qc.invalidateQueries() });
  const upload = useMutation({
    mutationFn: () => labService.uploadResult(uploading.id, { file, summary }),
    onSuccess: () => { qc.invalidateQueries(); setUploading(null); setFile(null); setSummary(''); },
  });
  const all = (data ?? []).filter((o) => !home || o.isHomeCollection);
  const open = all.filter((o) => !['Ready', 'Cancelled'].includes(o.status));
  const list = tab === 'open' ? open : all;
  const fileOk = file && file.size <= MAX && ['application/pdf', 'image/jpeg', 'image/png'].includes(file.type);

  return (
    <div className="grid gap-5">
      <DashHeader title={home ? t('dash.homeServices') : t('lab.orders')} subtitle={home ? t('lab.homeSub') : t('lab.ordersSub')} />
      <div><PillTabs tabs={[{ id: 'open', label: t('pharm.open'), count: open.length }, { id: 'all', label: t('dash.all'), count: all.length }]} value={tab} onChange={setTab} label={t('lab.orders')} /></div>
      {change.isError && <ErrorState message={apiErrorText(t, change.error)} />}
      {isLoading ? <Skeleton className="h-40" /> : list.length === 0 ? <EmptyState title={t('lab.noOrders')} /> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((o) => (
            <Card key={o.id} className="p-5">
              <div className="flex items-start gap-3">
                <IconBubble icon={o.isHomeCollection ? Truck : FileUp} tone={open.includes(o) ? 'primary' : 'light'} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2"><p className="font-semibold">{l(o.patientName)}</p><LabStatusBadge status={o.status} /></div>
                  <p className="num text-xs text-ink-muted">{fmtDate(o.scheduledAt, { weekday: 'short', day: 'numeric', month: 'short' })} · {fmtTime(o.scheduledAt)}</p>
                  {o.isHomeCollection && o.address && <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted"><MapPin className="h-3.5 w-3.5" />{l(o.address)}</p>}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {o.tests.map((x) => <span key={x?.id} className="rounded-full bg-canvas px-2.5 py-1 text-xs font-medium">{l(x?.name)}</span>)}
              </div>
              {o.result && <p className="mt-3 rounded-xl bg-success/5 px-3 py-2 text-xs text-success">{o.result.fileName}</p>}
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
                <span className="num font-bold">{fmtMoney(o.items.reduce((s, i) => s + i.price, 0))}</span>
                <div className="flex flex-wrap gap-2">
                  {(NEXT[o.status] ?? []).map(([status, label]) => (
                    <Button key={status} size="sm" variant={status === 'Cancelled' ? 'danger' : 'secondary'} loading={change.isPending && change.variables?.id === o.id && change.variables?.status === status} onClick={() => change.mutate({ id: o.id, status })}>{t(label)}</Button>
                  ))}
                  {o.status === 'Processing' && <Button size="sm" icon={<FileUp className="h-4 w-4" />} onClick={() => { setUploading(o); upload.reset(); }}>{t('lab.uploadResult')}</Button>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={Boolean(uploading)} onClose={() => setUploading(null)} title={t('lab.uploadResult')}>
        <div className="grid gap-4">
          <FieldWrap label={t('lab.resultFile')} hint={t('lab.fileHint')} error={file && !fileOk ? t('auth.v.file') : undefined}>
            <input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:font-semibold file:text-brand-700" />
          </FieldWrap>
          <Textarea label={t('lab.summary')} value={summary} onChange={(e) => setSummary(e.target.value)} />
          {upload.isError && <ErrorState message={apiErrorText(t, upload.error)} />}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setUploading(null)}>{t('common.cancel')}</Button>
            <Button disabled={!fileOk} loading={upload.isPending} onClick={() => upload.mutate()}>{t('lab.release')}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
