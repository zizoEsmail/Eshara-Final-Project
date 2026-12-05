import { useState } from 'react';
import { Link } from '@/components/motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileCheck2, FlaskConical, MapPin, Truck } from 'lucide-react';
import { downloadPrivateFile } from '@/services/api/download';
import { RateFacilityButton } from './RateFacilityButton';
import { useI18n } from '@/i18n/I18nProvider';
import { patientService } from '@/services/endpoints/patient';
import { qk } from '@/services/queryKeys';
import { Button, ButtonLink, Card, EmptyState, Modal, Skeleton } from '@/components/ui';
import { DashHeader, IconBubble, MiniStat } from '@/components/shared/PageKit';
import { facilityPath } from '@/components/shared/FacilityCard';
import { LabStatusBadge } from '@/features/lab/LabOrdersPage';

/** Lab results (all orders) or home services (home-collection orders only). */
export function PatientLabOrdersPage({ home = false }) {
  const { t, l, fmtDate, fmtTime, fmtMoney } = useI18n();
  const qc = useQueryClient();
  const [viewing, setViewing] = useState(null);
  const download = useMutation({ mutationFn: (o) => downloadPrivateFile(`/lab-orders/${o.id}/result`, o.result?.fileName) });
  const { data, isLoading } = useQuery({ queryKey: qk.labOrders, queryFn: patientService.labOrders });
  const cancel = useMutation({ mutationFn: (id) => patientService.cancelLabOrder(id), onSuccess: () => qc.invalidateQueries() });
  const all = (data ?? []).filter((o) => !home || o.isHomeCollection);
  return (
    <div className="grid gap-5">
      <DashHeader
        title={home ? t('dash.homeServices') : t('dash.labResults')}
        subtitle={home ? t('pat.homeSub') : t('pat.labSub')}
        actions={<ButtonLink to="/labs" icon={<FlaskConical className="h-4 w-4" />}>{t('pat.requestTests')}</ButtonLink>}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <MiniStat icon={home ? Truck : FlaskConical} tone="primary" label={t('lab.openOrders')} value={all.filter((o) => !['Ready', 'Cancelled'].includes(o.status)).length} />
        <MiniStat icon={FileCheck2} label={t('lab.released')} value={all.filter((o) => o.status === 'Ready').length} />
        <MiniStat icon={FlaskConical} label={t('dash.all')} value={all.length} />
      </div>
      {isLoading ? <Skeleton className="h-40" /> : all.length === 0 ? <EmptyState icon={<FlaskConical className="h-5 w-5" />} title={t('lab.noOrders')} action={<ButtonLink to="/labs">{t('pat.requestTests')}</ButtonLink>} /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {all.map((o) => (
            <Card key={o.id} className="p-5">
              <div className="flex items-start gap-3">
                <IconBubble icon={o.isHomeCollection ? Truck : FlaskConical} tone={o.status === 'Ready' ? 'primary' : 'light'} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    {o.facility ? <Link to={facilityPath(o.facility)} className="font-semibold hover:text-brand-600">{l(o.facility.name)}</Link> : <span />}
                    <LabStatusBadge status={o.status} />
                  </div>
                  <p className="num text-xs text-ink-muted">{fmtDate(o.scheduledAt, { weekday: 'short', day: 'numeric', month: 'short' })} · {fmtTime(o.scheduledAt)}</p>
                  {o.isHomeCollection && o.address && <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted"><MapPin className="h-3.5 w-3.5" />{l(o.address)}</p>}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">{o.tests.map((x) => <span key={x?.id} className="rounded-full bg-canvas px-2.5 py-1 text-xs font-medium">{l(x?.name)}</span>)}</div>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
                <span className="num font-bold">{fmtMoney(o.items.reduce((s, i) => s + i.price, 0))}</span>
                <div className="flex gap-2">
                  {o.status === 'Requested' && <Button size="sm" variant="danger" loading={cancel.isPending && cancel.variables === o.id} onClick={() => cancel.mutate(o.id)}>{t('common.cancel')}</Button>}
                  {o.status === 'Ready' && <RateFacilityButton facilityId={o.facilityId} labelKey="rateFacility.rateLab" />}
                  {o.result && <Button size="sm" icon={<FileCheck2 className="h-4 w-4" />} onClick={() => setViewing(o)}>{t('pat.viewResult')}</Button>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={t('pat.viewResult')}>
        {viewing?.result && (
          <div className="grid gap-3">
            <p className="text-sm text-ink-muted">{l(viewing.facility?.name)} · {fmtDate(viewing.result.releasedAt, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <p className="rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-3 text-sm leading-relaxed">{l(viewing.result.summary)}</p>
            <p className="flex items-center gap-2 text-sm"><FileCheck2 className="h-4 w-4 text-brand-600" /><span dir="ltr">{viewing.result.fileName}</span></p>
            {viewing.result.hasFile ? (
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm" icon={<Download className="h-4 w-4" />} loading={download.isPending} onClick={() => download.mutate(viewing)}>{t('pat.downloadResult')}</Button>
                {download.isError && <span className="text-xs text-danger">{t('pat.downloadFailed')}</span>}
              </div>
            ) : (
              <p className="text-xs text-ink-muted">{t('pat.fileNote')}</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
