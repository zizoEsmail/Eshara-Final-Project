import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { doctorService } from '@/services/endpoints/provider';
import { medicineService } from '@/services/endpoints/medicines';
import { qk } from '@/services/queryKeys';
import { Button, Card, EmptyState, ErrorState, Input, Modal, Select, Skeleton, Textarea } from '@/components/ui';
import { DashHeader, IconBubble } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';
import { useDoctorAppointments } from './useDoctor';

const emptyItem = () => ({ medicineId: '', dosage: '', frequency: '', durationDays: 7 });

export function DoctorPrescriptionsPage() {
  const { t, l, fmtDate } = useI18n();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const rx = useQuery({ queryKey: qk.doctorPrescriptions, queryFn: doctorService.prescriptions });
  const meds = useQuery({ queryKey: qk.medicines(''), queryFn: () => medicineService.search('') });
  const appts = useDoctorAppointments();
  const eligible = (appts.data ?? []).filter((a) => a.status === 'InProgress' || a.status === 'Completed').reverse();
  const [open, setOpen] = useState(false);
  const [apptId, setApptId] = useState('');
  const [items, setItems] = useState([emptyItem()]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const a = params.get('appt');
    if (a) { setApptId(a); setOpen(true); }
  }, [params]);

  const create = useMutation({
    mutationFn: () => doctorService.createPrescription({
      appointmentId: Number(apptId),
      notes: notes.trim(),
      items: items.filter((i) => i.medicineId).map((i) => ({ medicineId: Number(i.medicineId), dosage: i.dosage, frequency: { en: i.frequency, ar: i.frequency }, durationDays: Number(i.durationDays) })),
    }),
    onSuccess: () => { qc.invalidateQueries(); close(); },
  });
  const close = () => { setOpen(false); setItems([emptyItem()]); setNotes(''); setApptId(''); create.reset(); if (params.get('appt')) setParams({}, { replace: true }); };
  const med = (id) => meds.data?.find((m) => m.id === id);
  const valid = apptId && items.some((i) => i.medicineId && i.dosage.trim() && i.frequency.trim());

  return (
    <div className="grid gap-5">
      <DashHeader title={t('dash.prescriptions')} subtitle={t('doc.rxSub')} actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>{t('doc.newRx')}</Button>} />
      {rx.isLoading ? <Skeleton className="h-40" /> : (rx.data ?? []).length === 0 ? <EmptyState icon={<FileText className="h-5 w-5" />} title={t('doc.noRx')} /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rx.data.map((p) => (
            <Card key={p.id} className="p-5">
              <div className="flex items-start gap-3">
                <IconBubble icon={FileText} tone="primary" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{l(p.patientName)}</p>
                  <p className="text-xs text-ink-muted">{fmtDate(p.issuedAt, { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                </div>
              </div>
              <ul className="mt-4 grid gap-2">
                {p.items.map((i, k) => (
                  <li key={k} className="rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-2.5 text-sm">
                    <span className="font-semibold">{l(med(i.medicineId)?.name)}</span>
                    <span className="block text-xs text-ink-muted">{i.dosage} · {l(i.frequency)} · {t('doc.days', { n: i.durationDays })}</span>
                  </li>
                ))}
              </ul>
              {p.notes && <p className="mt-3 text-sm text-ink-soft">{l(p.notes)}</p>}
            </Card>
          ))}
        </div>
      )}
      <Modal open={open} onClose={close} title={t('doc.newRx')}>
        <div className="grid gap-4">
          <Select label={t('doc.patientVisit')} value={apptId} onChange={(e) => setApptId(e.target.value)}>
            <option value="">—</option>
            {eligible.map((a) => <option key={a.id} value={a.id}>{l(a.patientName)} · {fmtDate(a.start, { day: 'numeric', month: 'short' })}</option>)}
          </Select>
          {items.map((it, i) => (
            <div key={i} className="grid gap-2 rounded-2xl bg-white/55 ring-1 ring-white/70 p-3">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Select label={t('doc.medicine')} value={it.medicineId} onChange={(e) => setItems((s) => s.map((x, j) => (j === i ? { ...x, medicineId: e.target.value } : x)))}>
                    <option value="">—</option>
                    {(meds.data ?? []).map((m) => <option key={m.id} value={m.id}>{l(m.name)} · {m.manufacturer}</option>)}
                  </Select>
                </div>
                {items.length > 1 && <button className="mb-2 rounded-full p-1.5 text-ink-muted hover:text-danger" onClick={() => setItems((s) => s.filter((_, j) => j !== i))} aria-label={t('common.clear')}><Trash2 className="h-4 w-4" /></button>}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Input label={t('doc.dosage')} value={it.dosage} onChange={(e) => setItems((s) => s.map((x, j) => (j === i ? { ...x, dosage: e.target.value } : x)))} />
                <Input label={t('doc.frequency')} value={it.frequency} onChange={(e) => setItems((s) => s.map((x, j) => (j === i ? { ...x, frequency: e.target.value } : x)))} />
                <Input label={t('doc.duration')} type="number" min={1} value={it.durationDays} onChange={(e) => setItems((s) => s.map((x, j) => (j === i ? { ...x, durationDays: e.target.value } : x)))} />
              </div>
            </div>
          ))}
          <Button variant="outline" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setItems((s) => [...s, emptyItem()])}>{t('doc.addItem')}</Button>
          <Textarea label={t('doc.notes')} value={notes} onChange={(e) => setNotes(e.target.value)} />
          {create.isError && <ErrorState message={apiErrorText(t, create.error)} />}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={close}>{t('common.cancel')}</Button>
            <Button disabled={!valid} loading={create.isPending} onClick={() => create.mutate()}>{t('doc.issue')}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
