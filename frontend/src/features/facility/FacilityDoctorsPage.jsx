import { useState } from 'react';
import { Link } from '@/components/motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { facilityService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Button, Card, DataTable, ErrorState, Input, Modal, Select } from '@/components/ui';
import { DashHeader } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';

export function FacilityDoctorsPage() {
  const { t, l, fmtMoney, dict } = useI18n();
  const qc = useQueryClient();
  const rows = useQuery({ queryKey: qk.facilityDoctors, queryFn: facilityService.doctors });
  const list = useQuery({ queryKey: qk.facilityList, queryFn: facilityService.facilities });
  const allDocs = useQuery({ queryKey: ['facility', 'allDoctors'], queryFn: facilityService.allDoctors });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ facilityId: '', doctorId: '', fee: 300 });
  const done = () => { qc.invalidateQueries(); setOpen(false); };
  const assign = useMutation({ mutationFn: () => facilityService.assignDoctor(Number(form.facilityId), Number(form.doctorId), Number(form.fee)), onSuccess: done });
  const remove = useMutation({ mutationFn: (id) => facilityService.removeAssignment(id), onSuccess: () => qc.invalidateQueries() });
  return (
    <div className="grid gap-5">
      <DashHeader title={t('nav.doctors')} subtitle={t('fac.doctorsSub')} actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => { setForm({ facilityId: list.data?.[0]?.id ?? '', doctorId: '', fee: 300 }); assign.reset(); setOpen(true); }}>{t('fac.assign')}</Button>} />
      {remove.isError && <ErrorState message={apiErrorText(t, remove.error)} />}
      <Card className="overflow-hidden">
        <DataTable
          loading={rows.isLoading}
          rows={rows.data ?? []}
          rowKey={(r) => r.assignment.id}
          empty={t('common.noResults')}
          columns={[
            { key: 'doc', header: t('nav.doctors'), render: (r) => <Link to={`/doctors/${r.doctor.id}`} className="font-semibold hover:text-brand-600">{t('common.dr')} {l(r.doctor.name)}</Link> },
            { key: 'fac', header: t('fac.facility'), render: (r) => l(r.facility?.name) },
            { key: 'fee', header: t('doctor.fee'), render: (r) => <span className="num">{fmtMoney(r.assignment.consultationFee)}</span> },
            { key: 'days', header: t('doctor.schedule'), render: (r) => <span className="text-xs text-ink-muted">{[...new Set(r.assignment.schedules.map((s) => s.dayOfWeek))].sort().map((d) => dict.daysShort[d]).join(' · ') || t('doctor.noSchedule')}</span> },
            { key: 'act', header: '', className: 'text-end', render: (r) => <Button size="sm" variant="danger" icon={<Trash2 className="h-3.5 w-3.5" />} loading={remove.isPending && remove.variables === r.assignment.id} onClick={() => remove.mutate(r.assignment.id)}>{t('fac.unassign')}</Button> },
          ]}
        />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title={t('fac.assign')}>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); assign.mutate(); }}>
          <Select label={t('fac.facility')} value={form.facilityId} onChange={(e) => setForm({ ...form, facilityId: e.target.value })}>
            {(list.data ?? []).map((f) => <option key={f.id} value={f.id}>{l(f.name)}</option>)}
          </Select>
          <Select label={t('nav.doctors')} value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
            <option value="">—</option>
            {(allDocs.data ?? []).map((d) => <option key={d.id} value={d.id}>{t('common.dr')} {l(d.name)} · {l(d.title)}</option>)}
          </Select>
          <Input label={`${t('doctor.fee')} (${t('common.egp')})`} type="number" min={1} value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value })} />
          <p className="text-xs text-ink-muted">{t('fac.assignHint')}</p>
          {assign.isError && <ErrorState message={apiErrorText(t, assign.error)} />}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button type="submit" disabled={!form.doctorId || !form.facilityId} loading={assign.isPending}>{t('fac.assign')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
