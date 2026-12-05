import { Link } from '@/components/motion';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileText, FileUp, Pill, Search, Trash2 } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { patientService } from '@/services/endpoints/patient';
import { qk } from '@/services/queryKeys';
import { Badge, Button, Card, EmptyState, ErrorState, FieldWrap, Input, Modal, Skeleton } from '@/components/ui';
import { CardTitle } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';
import { ReservePrescriptionButton } from './ReservePrescriptionButton';
import { DashHeader, IconBubble, MiniStat } from '@/components/shared/PageKit';

export function PatientPrescriptionsPage() {
  const { t, l, fmtDate } = useI18n();
  const { data, isLoading } = useQuery({ queryKey: qk.prescriptions, queryFn: patientService.prescriptions });
  const all = data ?? [];
  return (
    <div className="grid gap-5">
      <DashHeader title={t('dash.prescriptions')} subtitle={t('pat.rxSub')} />
      <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
        <MiniStat icon={FileText} tone="primary" label={t('pat.activeRx')} value={all.filter((p) => p.status === 'Active').length} />
        <MiniStat icon={Pill} label={t('pat.items')} value={all.reduce((s, p) => s + p.items.length, 0)} />
      </div>
      <UploadedPrescriptions />
      {isLoading ? <Skeleton className="h-40" /> : all.length === 0 ? <EmptyState icon={<FileText className="h-5 w-5" />} title={t('pat.noRx')} /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {all.map((p) => (
            <Card key={p.id} className="p-5">
              <div className="flex items-start gap-3">
                <IconBubble icon={FileText} tone="primary" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{t('common.dr')} {l(p.doctor?.name)}</p>
                    <Badge tone={p.status === 'Active' ? 'success' : 'neutral'}>{t(`pat.rxStatus.${p.status}`)}</Badge>
                  </div>
                  <p className="text-xs text-ink-muted">{l(p.doctor?.title)} · {fmtDate(p.issuedAt, { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                </div>
              </div>
              <ul className="mt-4 grid gap-2">
                {p.items.map((i, k) => (
                  <li key={k} className="flex items-center gap-3 rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{l(i.medicine?.name)}</span>
                      <span className="block text-xs text-ink-muted">{i.dosage} · {l(i.frequency)} · {t('doc.days', { n: i.durationDays })}</span>
                    </span>
                    <Link to={`/medicines?m=${i.medicineId}`} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">
                      <Search className="h-3.5 w-3.5" />{t('pat.findIt')}
                    </Link>
                  </li>
                ))}
              </ul>
              {p.notes && <p className="mt-3 text-sm text-ink-soft">{l(p.notes)}</p>}
              {p.status === 'Active' && <div className="mt-4 flex justify-end border-t border-line pt-3"><ReservePrescriptionButton prescription={p} /></div>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

const MAX = 5 * 1024 * 1024;
const TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

/** Photos / PDFs of paper prescriptions the patient keeps in Hakeem (private to them). */
function UploadedPrescriptions() {
  const { t, fmtDate } = useI18n();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [note, setNote] = useState('');
  const list = useQuery({ queryKey: qk.prescriptionUploads, queryFn: patientService.prescriptionUploads });
  const upload = useMutation({
    mutationFn: () => patientService.uploadPrescription({ file, note: note.trim() }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.prescriptionUploads });
      setOpen(false);
      setFile(null);
      setNote('');
    },
  });
  const remove = useMutation({ mutationFn: (id) => patientService.deletePrescriptionUpload(id), onSuccess: () => qc.invalidateQueries({ queryKey: qk.prescriptionUploads }) });
  const download = useMutation({ mutationFn: (d) => patientService.downloadPrescriptionUpload(d) });
  const fileOk = file && file.size <= MAX && TYPES.includes(file.type);
  const items = list.data ?? [];

  return (
    <Card className="p-5">
      <CardTitle
        title={t('rxUpload.title')}
        action={<Button size="sm" icon={<FileUp className="h-4 w-4" />} onClick={() => { upload.reset(); setOpen(true); }}>{t('rxUpload.upload')}</Button>}
      />
      <p className="mt-1 text-sm text-ink-muted">{t('rxUpload.sub')}</p>
      {list.isLoading ? <Skeleton className="mt-4 h-16" /> : items.length === 0 ? (
        <p className="mt-4 text-sm text-ink-muted">{t('rxUpload.empty')}</p>
      ) : (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {items.map((d) => (
            <li key={d.id} className="flex items-center gap-3 rounded-2xl bg-white/55 px-4 py-2.5 ring-1 ring-white/70">
              <IconBubble icon={FileText} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold" dir="auto">{d.fileName}</span>
                <span className="block truncate text-xs text-ink-muted" dir="auto">{fmtDate(d.createdAt, { day: 'numeric', month: 'short', year: 'numeric' })}{d.note ? ` · ${d.note}` : ''}</span>
              </span>
              <button type="button" aria-label={t('rxUpload.download')} title={t('rxUpload.download')} onClick={() => download.mutate(d)} className="grid h-9 w-9 place-items-center rounded-full text-brand-700 hover:bg-brand-50">
                <Download className="h-4 w-4" />
              </button>
              <button type="button" aria-label={t('rxUpload.delete')} title={t('rxUpload.delete')} disabled={remove.isPending} onClick={() => { if (window.confirm(t('rxUpload.confirmDelete'))) remove.mutate(d.id); }} className="grid h-9 w-9 place-items-center rounded-full text-danger hover:bg-danger/10">
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {download.isError && <p className="mt-2 text-xs text-danger">{t('pat.downloadFailed')}</p>}
      <Modal open={open} onClose={() => setOpen(false)} title={t('rxUpload.upload')}>
        <div className="grid gap-4">
          <FieldWrap label={t('rxUpload.file')} hint={t('lab.fileHint')} error={file && !fileOk ? t('auth.v.file') : undefined}>
            <input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:font-semibold file:text-brand-700" />
          </FieldWrap>
          <Input label={t('rxUpload.note')} placeholder={t('rxUpload.notePh')} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
          {upload.isError && <ErrorState message={apiErrorText(t, upload.error)} />}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button disabled={!fileOk} loading={upload.isPending} onClick={() => upload.mutate()}>{t('rxUpload.save')}</Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}
