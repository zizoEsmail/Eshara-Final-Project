import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { facilityService } from '@/services/endpoints/provider';
import { Alert, Button, Card, ErrorState, Skeleton, Toggle } from '@/components/ui';
import { DashHeader, PillTabs } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';
import { useManagedFacility } from './useFacility';

export function FacilityHoursPage() {
  const { t, l, dict } = useI18n();
  const qc = useQueryClient();
  const { list, id, setId, facility: f } = useManagedFacility();
  const [is24, setIs24] = useState(false);
  const [hours, setHours] = useState([]);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (f) {
      setIs24(f.is24Hours);
      setHours(Array.from({ length: 7 }, (_, d) => f.hours.find((h) => h.dayOfWeek === d) ?? { dayOfWeek: d, open: '09:00', close: '17:00', isClosed: true }));
      setSaved(false);
    }
  }, [f?.id]);
  const save = useMutation({ mutationFn: () => facilityService.updateHours(id, { is24Hours: is24, hours }), onSuccess: () => { setSaved(true); qc.invalidateQueries(); } });
  const set = (d, patch) => { setHours((h) => h.map((x) => (x.dayOfWeek === d ? { ...x, ...patch } : x))); setSaved(false); };
  if (list.isLoading || !f) return <Skeleton className="h-80" />;
  return (
    <div className="grid gap-5">
      <DashHeader title={t('facility.hours')} subtitle={t('fac.hoursSub')} actions={<Button icon={<Save className="h-4 w-4" />} loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>} />
      {(list.data?.length ?? 0) > 1 && <div><PillTabs tabs={list.data.map((x) => ({ id: x.id, label: l(x.name) }))} value={id} onChange={setId} label={t('fac.facilities')} /></div>}
      {save.isError && <ErrorState message={apiErrorText(t, save.error)} />}
      {saved && <Alert tone="success">{t('doc.saved')}</Alert>}
      <Card className="p-5">
        <Toggle checked={is24} onChange={(v) => { setIs24(v); setSaved(false); }} label={t('common.open24')} />
        <ul className={`mt-4 grid gap-2 ${is24 ? 'pointer-events-none opacity-50' : ''}`}>
          {hours.map((h) => (
            <li key={h.dayOfWeek} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-2.5">
              <span className="w-24 text-sm font-semibold">{dict.days[h.dayOfWeek]}</span>
              <Toggle checked={!h.isClosed} onChange={(v) => set(h.dayOfWeek, { isClosed: !v })} label={h.isClosed ? t('common.closed') : t('fac.openDay')} />
              {!h.isClosed && (
                <span className="ms-auto flex items-center gap-2" dir="ltr">
                  <input type="time" value={h.open} onChange={(e) => set(h.dayOfWeek, { open: e.target.value })} className="field-input num w-32 py-1.5" />
                  <span className="text-ink-muted">–</span>
                  <input type="time" value={h.close} onChange={(e) => set(h.dayOfWeek, { close: e.target.value })} className="field-input num w-32 py-1.5" />
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-ink-muted">{t('fac.overnightHint')}</p>
      </Card>
    </div>
  );
}
