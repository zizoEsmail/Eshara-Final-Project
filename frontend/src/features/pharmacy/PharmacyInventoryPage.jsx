import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Search } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { pharmacyService } from '@/services/endpoints/provider';
import { medicineService } from '@/services/endpoints/medicines';
import { qk } from '@/services/queryKeys';
import { Badge, Button, Card, DataTable, ErrorState, Input, Modal, Select } from '@/components/ui';
import { DashHeader, PillTabs } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';
import { LOW_STOCK } from './PharmacyOverviewPage';

export function PharmacyInventoryPage() {
  const { t, l, fmtMoney, fmtRelative } = useI18n();
  const qc = useQueryClient();
  const branches = useQuery({ queryKey: qk.pharmacyBranches, queryFn: pharmacyService.branches });
  const [branch, setBranch] = useState(null);
  useEffect(() => { if (!branch && branches.data?.length) setBranch(branches.data[0].id); }, [branches.data, branch]);
  const inv = useQuery({ queryKey: qk.pharmacyInventory(branch), queryFn: () => pharmacyService.inventory(branch), enabled: Boolean(branch) });
  const meds = useQuery({ queryKey: qk.medicines(''), queryFn: () => medicineService.search('') });
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ medicineId: '', quantity: 0, price: 0 });

  const done = () => { qc.invalidateQueries(); setEdit(null); setAdding(false); };
  const save = useMutation({ mutationFn: () => pharmacyService.updateInventory(edit.id, { quantity: Number(form.quantity), price: Number(form.price) }), onSuccess: done });
  const add = useMutation({ mutationFn: () => pharmacyService.addInventory(branch, { medicineId: Number(form.medicineId), quantity: Number(form.quantity), price: Number(form.price) }), onSuccess: done });
  const open = (row) => { setForm({ medicineId: row?.medicineId ?? '', quantity: row?.quantity ?? 0, price: row?.price ?? 0 }); save.reset(); add.reset(); if (row) setEdit(row); else setAdding(true); };

  const term = q.trim().toLowerCase();
  const rows = (inv.data ?? []).filter((r) => !term || `${r.medicine?.name.en} ${r.medicine?.name.ar} ${r.medicine?.genericName}`.toLowerCase().includes(term));
  const listed = new Set((inv.data ?? []).map((r) => r.medicineId));
  const mut = edit ? save : add;

  return (
    <div className="grid gap-5">
      <DashHeader title={t('pharm.inventory')} subtitle={t('pharm.inventorySub')} actions={<Button icon={<Plus className="h-4 w-4" />} disabled={!branch} onClick={() => open(null)}>{t('pharm.addMedicine')}</Button>} />
      <div className="flex flex-wrap items-center gap-3">
        {(branches.data?.length ?? 0) > 0 && <PillTabs tabs={branches.data.map((b) => ({ id: b.id, label: l(b.name) }))} value={branch} onChange={setBranch} label={t('pharm.branches')} />}
        <div className="ms-auto w-full sm:w-72"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('common.search')} leading={<Search className="h-4 w-4" />} aria-label={t('common.search')} /></div>
      </div>
      <Card className="overflow-hidden">
        <DataTable
          loading={inv.isLoading}
          rows={rows}
          empty={t('common.noResults')}
          columns={[
            { key: 'name', header: t('doc.medicine'), render: (r) => <span><span className="block font-semibold">{l(r.medicine?.name)}</span><span className="text-xs text-ink-muted">{r.medicine?.manufacturer}</span></span> },
            { key: 'qty', header: t('pharm.onHand'), render: (r) => <span className="num">{r.quantity}</span> },
            { key: 'res', header: t('pharm.reserved'), render: (r) => <span className="num text-ink-muted">{r.reservedQuantity}</span> },
            { key: 'avail', header: t('pharm.available'), render: (r) => { const a = r.quantity - r.reservedQuantity; return <Badge tone={a === 0 ? 'danger' : a <= LOW_STOCK ? 'warning' : 'success'}>{a}</Badge>; } },
            { key: 'price', header: t('common.price'), render: (r) => <span className="num font-semibold">{fmtMoney(r.price)}</span> },
            { key: 'upd', header: t('pharm.updated'), render: (r) => <span className="text-xs text-ink-muted">{fmtRelative(r.updatedAt)}</span> },
            { key: 'act', header: '', className: 'text-end', render: (r) => <Button size="sm" variant="outline" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => open(r)}>{t('pharm.edit')}</Button> },
          ]}
        />
      </Card>
      <Modal open={Boolean(edit) || adding} onClose={() => { setEdit(null); setAdding(false); }} title={edit ? l(edit.medicine?.name) : t('pharm.addMedicine')}>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
          {adding && (
            <Select label={t('doc.medicine')} value={form.medicineId} onChange={(e) => setForm({ ...form, medicineId: e.target.value })}>
              <option value="">—</option>
              {(meds.data ?? []).filter((m) => !listed.has(m.id)).map((m) => <option key={m.id} value={m.id}>{l(m.name)} · {m.manufacturer}</option>)}
            </Select>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input label={t('pharm.onHand')} type="number" min={edit?.reservedQuantity ?? 0} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} hint={edit ? t('pharm.minReserved', { n: edit.reservedQuantity }) : undefined} />
            <Input label={`${t('common.price')} (${t('common.egp')})`} type="number" min={1} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          </div>
          {mut.isError && <ErrorState message={apiErrorText(t, mut.error)} />}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => { setEdit(null); setAdding(false); }}>{t('common.cancel')}</Button>
            <Button type="submit" loading={mut.isPending} disabled={adding && !form.medicineId}>{t('common.save')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
