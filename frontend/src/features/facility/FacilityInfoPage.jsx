import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { facilityService } from '@/services/endpoints/provider';
import { Alert, Button, Card, ErrorState, Input, Skeleton, Textarea } from '@/components/ui';
import { CardTitle, DashHeader, PillTabs } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';
import { useManagedFacility } from './useFacility';

export function FacilityInfoPage() {
  const { t, l } = useI18n();
  const qc = useQueryClient();
  const { list, id, setId, facility: f } = useManagedFacility();
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(false);
  const [dep, setDep] = useState({ en: '', ar: '' });
  useEffect(() => {
    if (f) setForm({ nameAr: f.name.ar, nameEn: f.name.en, addrAr: f.address.ar, addrEn: f.address.en, phone: f.phone, descAr: f.description?.ar ?? '', descEn: f.description?.en ?? '' });
    setSaved(false);
  }, [f?.id]);
  const done = () => qc.invalidateQueries();
  const save = useMutation({
    mutationFn: () => facilityService.updateFacility(id, {
      name: { ar: form.nameAr, en: form.nameEn }, address: { ar: form.addrAr, en: form.addrEn }, phone: form.phone,
      description: form.descAr || form.descEn ? { ar: form.descAr, en: form.descEn } : undefined,
    }),
    onSuccess: () => { setSaved(true); done(); },
  });
  const addDep = useMutation({ mutationFn: () => facilityService.addDepartment(id, dep), onSuccess: () => { setDep({ en: '', ar: '' }); done(); } });
  const delDep = useMutation({ mutationFn: (depId) => facilityService.removeDepartment(id, depId), onSuccess: done });
  const field = (k, label, dir) => <Input label={label} dir={dir} value={form[k]} onChange={(e) => { setForm({ ...form, [k]: e.target.value }); setSaved(false); }} />;

  if (list.isLoading || !form) return <Skeleton className="h-80" />;
  return (
    <div className="grid gap-5">
      <DashHeader title={t('fac.info')} subtitle={t('fac.infoSub')} actions={<Button icon={<Save className="h-4 w-4" />} loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>} />
      {(list.data?.length ?? 0) > 1 && <div><PillTabs tabs={list.data.map((x) => ({ id: x.id, label: l(x.name) }))} value={id} onChange={setId} label={t('fac.facilities')} /></div>}
      {save.isError && <ErrorState message={apiErrorText(t, save.error)} />}
      {saved && <Alert tone="success">{t('doc.saved')}</Alert>}
      <Card className="p-5">
        <CardTitle title={t('fac.details')} />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {field('nameAr', t('admin.nameAr'), 'rtl')}
          {field('nameEn', t('admin.nameEn'), 'ltr')}
          {field('addrAr', `${t('common.address')} (ع)`, 'rtl')}
          {field('addrEn', `${t('common.address')} (EN)`, 'ltr')}
          {field('phone', t('common.phone'), 'ltr')}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Textarea label={`${t('fac.description')} (ع)`} dir="rtl" value={form.descAr} onChange={(e) => setForm({ ...form, descAr: e.target.value })} />
          <Textarea label={`${t('fac.description')} (EN)`} dir="ltr" value={form.descEn} onChange={(e) => setForm({ ...form, descEn: e.target.value })} />
        </div>
      </Card>
      <Card className="p-5">
        <CardTitle title={t('facility.departments')} />
        <form className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); addDep.mutate(); }}>
          <Input label={t('admin.nameAr')} dir="rtl" value={dep.ar} onChange={(e) => setDep({ ...dep, ar: e.target.value })} />
          <Input label={t('admin.nameEn')} dir="ltr" value={dep.en} onChange={(e) => setDep({ ...dep, en: e.target.value })} />
          <Button type="submit" icon={<Plus className="h-4 w-4" />} disabled={!dep.en.trim() || !dep.ar.trim()} loading={addDep.isPending}>{t('admin.add')}</Button>
        </form>
        {addDep.isError && <div className="mt-3"><ErrorState message={apiErrorText(t, addDep.error)} /></div>}
        <div className="mt-4 flex flex-wrap gap-2">
          {f.departments.length === 0 && <span className="text-sm text-ink-muted">—</span>}
          {f.departments.map((d) => (
            <span key={d.id} className="inline-flex items-center gap-2 rounded-full bg-brand-50 py-1.5 pe-1.5 ps-4 text-sm font-semibold text-brand-800">
              {l(d.name)}
              <button onClick={() => delDep.mutate(d.id)} className="rounded-full p-1 text-ink-muted hover:bg-white hover:text-danger" aria-label={t('common.clear')}><Trash2 className="h-3.5 w-3.5" /></button>
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}
