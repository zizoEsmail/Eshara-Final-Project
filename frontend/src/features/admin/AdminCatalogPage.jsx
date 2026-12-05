import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FlaskConical, Pill, Plus } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { adminService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Badge, Button, Card, ErrorState, Input, Select, Skeleton, Toggle } from '@/components/ui';
import { CardTitle, DashHeader, PillTabs } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';

const EMPTY_MED = { nameAr: '', nameEn: '', genericName: '', strength: '', formAr: '', formEn: '', manufacturer: '', categoryId: '', rx: false };
const EMPTY_TEST = { code: '', nameAr: '', nameEn: '', categoryId: '', prepAr: '', prepEn: '' };

/** Admin adds medicines and lab tests; pharmacies and labs then choose them for their branches. */
export function AdminCatalogPage() {
  const { t, l } = useI18n();
  const qc = useQueryClient();
  const [tab, setTab] = useState('medicines');
  const [m, setM] = useState(EMPTY_MED);
  const [x, setX] = useState(EMPTY_TEST);
  const { data, isLoading } = useQuery({ queryKey: qk.admin('catalog'), queryFn: adminService.catalog });
  const done = () => qc.invalidateQueries();
  const addMed = useMutation({
    mutationFn: () =>
      adminService.addMedicine({
        name: { en: m.nameEn.trim(), ar: m.nameAr.trim() },
        genericName: m.genericName.trim(),
        strength: m.strength.trim(),
        dosageForm: { en: m.formEn.trim(), ar: m.formAr.trim() },
        manufacturer: m.manufacturer.trim(),
        ...(m.categoryId ? { categoryId: Number(m.categoryId) } : {}),
        requiresPrescription: m.rx,
      }),
    onSuccess: () => { setM(EMPTY_MED); done(); },
  });
  const addTest = useMutation({
    mutationFn: () =>
      adminService.addLabTest({
        code: x.code.trim(),
        name: { en: x.nameEn.trim(), ar: x.nameAr.trim() },
        ...(x.categoryId ? { categoryId: Number(x.categoryId) } : {}),
        ...(x.prepEn.trim() || x.prepAr.trim() ? { preparation: { en: x.prepEn.trim(), ar: x.prepAr.trim() } } : {}),
      }),
    onSuccess: () => { setX(EMPTY_TEST); done(); },
  });
  const ok = (v, n = 2) => v.trim().length >= n;
  const medValid = ok(m.nameAr) && ok(m.nameEn) && ok(m.genericName) && ok(m.strength, 1) && ok(m.formAr) && ok(m.formEn) && ok(m.manufacturer);
  const testValid = /^[A-Za-z0-9-]{2,20}$/.test(x.code.trim()) && ok(x.nameAr) && ok(x.nameEn);
  const setMed = (k) => (e) => setM((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));
  const setT = (k) => (e) => setX((s) => ({ ...s, [k]: e.target.value }));

  return (
    <div className="grid gap-5">
      <DashHeader title={t('catalog.title')} subtitle={t('catalog.sub')} />
      <div>
        <PillTabs
          label={t('catalog.title')}
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'medicines', label: t('catalog.medicines'), count: data?.medicines.length },
            { id: 'tests', label: t('catalog.tests'), count: data?.labTests.length },
          ]}
        />
      </div>

      {tab === 'medicines' ? (
        <Card className="p-5">
          <CardTitle title={t('catalog.addMedicine')} />
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input label={t('catalog.nameAr')} value={m.nameAr} onChange={setMed('nameAr')} dir="rtl" />
            <Input label={t('catalog.nameEn')} value={m.nameEn} onChange={setMed('nameEn')} dir="ltr" />
            <Input label={t('catalog.generic')} value={m.genericName} onChange={setMed('genericName')} dir="ltr" />
            <Input label={t('catalog.strength')} value={m.strength} onChange={setMed('strength')} dir="ltr" placeholder="500 mg" />
            <Input label={t('catalog.formAr')} value={m.formAr} onChange={setMed('formAr')} dir="rtl" placeholder="أقراص" />
            <Input label={t('catalog.formEn')} value={m.formEn} onChange={setMed('formEn')} dir="ltr" placeholder="Tablets" />
            <Input label={t('catalog.manufacturer')} value={m.manufacturer} onChange={setMed('manufacturer')} dir="ltr" />
            <Select label={t('catalog.category')} value={m.categoryId} onChange={setMed('categoryId')}>
              <option value="">—</option>
              {(data?.medicineCategories ?? []).map((c) => <option key={c.id} value={c.id}>{l(c.name)}</option>)}
            </Select>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <Toggle checked={m.rx} onChange={setMed('rx')} label={t('catalog.rx')} />
            <Button icon={<Plus className="h-4 w-4" />} disabled={!medValid} loading={addMed.isPending} onClick={() => addMed.mutate()}>{t('admin.add')}</Button>
          </div>
          {addMed.isError && <div className="mt-3"><ErrorState message={apiErrorText(t, addMed.error)} /></div>}
        </Card>
      ) : (
        <Card className="p-5">
          <CardTitle title={t('catalog.addTest')} />
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input label={t('catalog.code')} value={x.code} onChange={setT('code')} dir="ltr" placeholder="CBC" />
            <Input label={t('catalog.nameAr')} value={x.nameAr} onChange={setT('nameAr')} dir="rtl" />
            <Input label={t('catalog.nameEn')} value={x.nameEn} onChange={setT('nameEn')} dir="ltr" />
            <Select label={t('catalog.category')} value={x.categoryId} onChange={setT('categoryId')}>
              <option value="">—</option>
              {(data?.labTestCategories ?? []).map((c) => <option key={c.id} value={c.id}>{l(c.name)}</option>)}
            </Select>
            <Input label={t('catalog.prepAr')} value={x.prepAr} onChange={setT('prepAr')} dir="rtl" className="lg:col-span-2" />
            <Input label={t('catalog.prepEn')} value={x.prepEn} onChange={setT('prepEn')} dir="ltr" className="lg:col-span-2" />
          </div>
          <div className="mt-4 flex justify-end">
            <Button icon={<Plus className="h-4 w-4" />} disabled={!testValid} loading={addTest.isPending} onClick={() => addTest.mutate()}>{t('admin.add')}</Button>
          </div>
          {addTest.isError && <div className="mt-3"><ErrorState message={apiErrorText(t, addTest.error)} /></div>}
        </Card>
      )}

      {isLoading ? <Skeleton className="h-40" /> : tab === 'medicines' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[...(data?.medicines ?? [])].reverse().map((d) => (
            <Card key={d.id} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700"><Pill className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{l(d.name)} <span className="num text-sm font-normal text-ink-muted">{d.strength}</span></span>
                <span className="block truncate text-xs text-ink-muted">{d.genericName} · {l(d.dosageForm)} · {d.manufacturer}</span>
              </span>
              {d.requiresPrescription && <Badge tone="warning">Rx</Badge>}
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[...(data?.labTests ?? [])].reverse().map((d) => (
            <Card key={d.id} className="flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700"><FlaskConical className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1 truncate font-semibold">{l(d.name)}</span>
              <Badge>{d.code}</Badge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
