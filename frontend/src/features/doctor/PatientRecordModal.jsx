import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CalendarDays, Download, FileText, FlaskConical, Lock, Phone, Pill } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { doctorService } from '@/services/endpoints/provider';
import { Badge, Button, ErrorState, Modal, Skeleton } from '@/components/ui';
import { PillTabs } from '@/components/shared/PageKit';
import { AppointmentStatusBadge } from '@/components/shared/StatusBadges';
import { LabStatusBadge } from '@/features/lab/LabOrdersPage';
import { apiErrorText } from '@/utils/apiError';

/** "Patient file" button + modal. The server only allows patients who booked with this doctor. */
export function PatientRecordButton({ patientId, patientName, className }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (!patientId) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className ?? 'inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-xs font-semibold text-brand-700 hover:bg-brand-50'}
      >
        <FileText className="h-3.5 w-3.5" />
        {t('record.open')}
      </button>
      {open && <PatientRecordModal patientId={patientId} patientName={patientName} onClose={() => setOpen(false)} />}
    </>
  );
}

function PatientRecordModal({ patientId, patientName, onClose }) {
  const { t, l, fmtDate, fmtTime } = useI18n();
  const [tab, setTab] = useState('rx');
  const q = useQuery({ queryKey: ['patientRecord', patientId], queryFn: () => doctorService.patientRecord(patientId) });
  const file = useMutation({ mutationFn: ({ kind, item }) => doctorService.downloadPatientFile(patientId, kind, item) });
  const d = q.data;
  const title = `${t('record.title')} — ${l(d?.patient?.name ?? patientName) ?? ''}`;

  return (
    <Modal open onClose={onClose} title={title}>
      <div className="grid max-h-[70vh] gap-4 overflow-y-auto pe-1">
        <p className="flex items-center gap-2 rounded-2xl bg-brand-50/70 px-3 py-2 text-xs text-brand-800"><Lock className="h-3.5 w-3.5 shrink-0" />{t('record.privacy')}</p>
        {q.isLoading ? <Skeleton className="h-40" /> : q.isError ? <ErrorState message={apiErrorText(t, q.error)} /> : (
          <>
            {d.patient.phone && (
              <p className="flex items-center gap-2 text-sm text-ink-soft"><Phone className="h-4 w-4 text-brand-600" /><span dir="ltr">{d.patient.phone}</span></p>
            )}
            <PillTabs
              label={t('record.title')}
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'rx', label: t('record.prescriptions'), count: d.prescriptions.length },
                { id: 'lab', label: t('record.labs'), count: d.labOrders.length },
                { id: 'visits', label: t('record.visits'), count: d.appointments.length },
                { id: 'files', label: t('record.files'), count: d.documents.length },
              ]}
            />
            {tab === 'rx' && (d.prescriptions.length === 0 ? <Empty /> : (
              <ul className="grid gap-3">
                {d.prescriptions.map((p) => (
                  <li key={p.id} className="rounded-2xl bg-white/55 p-3 ring-1 ring-white/70">
                    <p className="text-sm font-semibold">{t('common.dr')} {l(p.doctor?.name)} <span className="font-normal text-ink-muted">· {fmtDate(p.issuedAt, { day: 'numeric', month: 'short', year: 'numeric' })}</span></p>
                    <ul className="mt-2 grid gap-1">
                      {p.items.map((i, k) => (
                        <li key={k} className="flex items-center gap-2 text-sm"><Pill className="h-3.5 w-3.5 text-brand-600" /><span className="font-medium">{l(i.medicine?.name)}</span><span className="text-xs text-ink-muted">{i.dosage} · {l(i.frequency)} · {t('doc.days', { n: i.durationDays })}</span></li>
                      ))}
                    </ul>
                    {p.notes && <p className="mt-2 text-xs text-ink-muted">{l(p.notes)}</p>}
                  </li>
                ))}
              </ul>
            ))}
            {tab === 'lab' && (d.labOrders.length === 0 ? <Empty /> : (
              <ul className="grid gap-3">
                {d.labOrders.map((o) => (
                  <li key={o.id} className="rounded-2xl bg-white/55 p-3 ring-1 ring-white/70">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-2 text-sm font-semibold"><FlaskConical className="h-4 w-4 text-brand-600" />{(o.tests ?? []).map((x) => l(x?.name)).join('، ')}</p>
                      <LabStatusBadge status={o.status} />
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">{l(o.facility?.name)} · {fmtDate(o.createdAt, { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    {o.result && <p className="mt-2 text-sm">{l(o.result.summary)}</p>}
                    {o.result?.hasFile && (
                      <Button className="mt-2" size="sm" variant="ghost" icon={<Download className="h-4 w-4" />} loading={file.isPending && file.variables?.item?.id === o.id} onClick={() => file.mutate({ kind: 'lab', item: o })}>{t('pat.downloadResult')}</Button>
                    )}
                  </li>
                ))}
              </ul>
            ))}
            {tab === 'visits' && (
              <ul className="grid gap-2">
                {d.appointments.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 rounded-2xl bg-white/55 px-3 py-2 ring-1 ring-white/70">
                    <CalendarDays className="h-4 w-4 text-brand-600" />
                    <span className="flex-1 text-sm">{fmtDate(a.start, { day: 'numeric', month: 'short', year: 'numeric' })} · <span className="num">{fmtTime(a.start)}</span></span>
                    <AppointmentStatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
            )}
            {tab === 'files' && (d.documents.length === 0 ? <Empty /> : (
              <ul className="grid gap-2">
                {d.documents.map((x) => (
                  <li key={x.id} className="flex items-center gap-3 rounded-2xl bg-white/55 px-3 py-2 ring-1 ring-white/70">
                    <FileText className="h-4 w-4 text-brand-600" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium" dir="auto">{x.fileName}</span>{x.note && <span className="block truncate text-xs text-ink-muted" dir="auto">{x.note}</span>}</span>
                    <Badge>{fmtDate(x.createdAt, { day: 'numeric', month: 'short' })}</Badge>
                    <button type="button" aria-label={t('rxUpload.download')} onClick={() => file.mutate({ kind: 'doc', item: x })} className="grid h-8 w-8 place-items-center rounded-full text-brand-700 hover:bg-brand-50"><Download className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            ))}
            {file.isError && <ErrorState message={apiErrorText(t, file.error)} />}
          </>
        )}
      </div>
    </Modal>
  );
}

function Empty() {
  const { t } = useI18n();
  return <p className="py-4 text-center text-sm text-ink-muted">{t('record.empty')}</p>;
}
