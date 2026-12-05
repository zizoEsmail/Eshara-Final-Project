import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarOff, Plus, Save, Trash2 } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { doctorService } from '@/services/endpoints/provider';
import { Alert, Button, Card, ErrorState, Input, Select, Skeleton } from '@/components/ui';
import { CardTitle, DashHeader, PillTabs } from '@/components/shared/PageKit';
import { dateKey } from '@/utils/time';
import { apiErrorText } from '@/utils/apiError';
import { useDoctorMe } from './useDoctor';

const SLOTS = [10, 15, 20, 30, 45, 60];

export function DoctorSchedulePage() {
  const { t, l, dict, fmtDate } = useI18n();
  const qc = useQueryClient();
  const me = useDoctorMe();
  const workplaces = me.data?.workplaces ?? [];
  const [assignmentId, setAssignmentId] = useState(null);
  const current = workplaces.find((w) => w.id === assignmentId);
  const [fee, setFee] = useState(0);
  const [slot, setSlot] = useState(20);
  const [schedules, setSchedules] = useState([]);
  const [saved, setSaved] = useState(false);
  const [ov, setOv] = useState({ date: dateKey(new Date()), type: 'off', start: '10:00', end: '14:00', reason: '' });

  useEffect(() => { if (!assignmentId && workplaces.length) setAssignmentId(workplaces[0].id); }, [workplaces, assignmentId]);
  useEffect(() => {
    if (current) { setFee(current.consultationFee); setSlot(current.slotMinutes); setSchedules(current.schedules.map((s) => ({ ...s }))); setSaved(false); }
  }, [current?.id]);

  const done = () => qc.invalidateQueries();
  const save = useMutation({ mutationFn: () => doctorService.updateAssignment(assignmentId, { consultationFee: Number(fee), slotMinutes: Number(slot), schedules }), onSuccess: () => { setSaved(true); done(); } });
  const addOv = useMutation({
    mutationFn: () => doctorService.addOverride(assignmentId, ov.type === 'off' ? { date: ov.date, isUnavailable: true, reason: ov.reason } : { date: ov.date, isUnavailable: false, start: ov.start, end: ov.end, reason: ov.reason }),
    onSuccess: done,
  });
  const delOv = useMutation({ mutationFn: (date) => doctorService.removeOverride(assignmentId, date), onSuccess: done });

  const update = (i, patch) => { setSchedules((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x))); setSaved(false); };

  if (me.isLoading) return <Skeleton className="h-80" />;
  return (
    <div className="grid gap-5">
      <DashHeader title={t('doc.schedules')} subtitle={t('doc.schedulesSub')} actions={
        <Button icon={<Save className="h-4 w-4" />} loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>
      } />
      {workplaces.length > 1 && <div><PillTabs tabs={workplaces.map((w) => ({ id: w.id, label: l(w.facility?.name) }))} value={assignmentId} onChange={setAssignmentId} label={t('doctor.workplaces')} /></div>}
      {save.isError && <ErrorState message={apiErrorText(t, save.error)} />}
      {saved && <Alert tone="success">{t('doc.saved')}</Alert>}
      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <Card className="p-5">
          <CardTitle title={t('doc.settings')} />
          <div className="mt-4 grid gap-4">
            <Input label={`${t('doctor.fee')} (${t('common.egp')})`} type="number" min={1} value={fee} onChange={(e) => { setFee(e.target.value); setSaved(false); }} />
            <Select label={t('doc.slotLength')} value={slot} onChange={(e) => { setSlot(Number(e.target.value)); setSaved(false); }}>
              {SLOTS.map((m) => <option key={m} value={m}>{m} {t('common.minutes')}</option>)}
            </Select>
          </div>
        </Card>
        <Card className="p-5">
          <CardTitle title={t('doctor.schedule')} />
          <ul className="mt-4 grid gap-2">
            {dict.days.map((dn, day) => {
              const rows = schedules.map((s, i) => ({ ...s, i })).filter((s) => s.dayOfWeek === day);
              return (
                <li key={dn} className="flex flex-wrap items-center gap-2 rounded-2xl bg-white/55 ring-1 ring-white/70 px-3 py-2">
                  <span className="w-24 shrink-0 text-sm font-semibold">{dn}</span>
                  {rows.length === 0 && <span className="text-xs text-ink-muted">{t('doctor.noSchedule')}</span>}
                  {rows.map((r) => (
                    <span key={r.i} className="flex items-center gap-1 rounded-full bg-white px-2 py-1 ring-1 ring-line">
                      <input type="time" value={r.start} onChange={(e) => update(r.i, { start: e.target.value })} className="num rounded bg-transparent text-xs outline-none" dir="ltr" aria-label={t('doc.from')} />
                      <span className="text-ink-muted">–</span>
                      <input type="time" value={r.end} onChange={(e) => update(r.i, { end: e.target.value })} className="num rounded bg-transparent text-xs outline-none" dir="ltr" aria-label={t('doc.to')} />
                      <button onClick={() => { setSchedules((s) => s.filter((_, j) => j !== r.i)); setSaved(false); }} className="rounded-full p-0.5 text-ink-muted hover:text-danger" aria-label={t('common.clear')}><Trash2 className="h-3.5 w-3.5" /></button>
                    </span>
                  ))}
                  <button onClick={() => { setSchedules((s) => [...s, { dayOfWeek: day, start: '10:00', end: '14:00' }]); setSaved(false); }} className="ms-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">
                    <Plus className="h-3.5 w-3.5" />{t('doc.addHours')}
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
      <Card className="p-5">
        <CardTitle title={t('doc.overrides')} />
        <p className="mt-1 text-sm text-ink-muted">{t('doc.overridesSub')}</p>
        <form className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_1.5fr_auto] lg:items-end" onSubmit={(e) => { e.preventDefault(); addOv.mutate(); }}>
          <Input label={t('common.date')} type="date" dir="ltr" value={ov.date} min={dateKey(new Date())} onChange={(e) => setOv({ ...ov, date: e.target.value })} />
          <Select label={t('admin.type')} value={ov.type} onChange={(e) => setOv({ ...ov, type: e.target.value })}>
            <option value="off">{t('doc.dayOff')}</option>
            <option value="extra">{t('doc.extraHours')}</option>
          </Select>
          <Input label={t('doc.from')} type="time" dir="ltr" disabled={ov.type === 'off'} value={ov.start} onChange={(e) => setOv({ ...ov, start: e.target.value })} />
          <Input label={t('doc.to')} type="time" dir="ltr" disabled={ov.type === 'off'} value={ov.end} onChange={(e) => setOv({ ...ov, end: e.target.value })} />
          <Input label={t('admin.reason')} value={ov.reason} onChange={(e) => setOv({ ...ov, reason: e.target.value })} />
          <Button type="submit" icon={<Plus className="h-4 w-4" />} loading={addOv.isPending}>{t('admin.add')}</Button>
        </form>
        {addOv.isError && <div className="mt-3"><ErrorState message={apiErrorText(t, addOv.error)} /></div>}
        <ul className="mt-4 grid gap-2">
          {(current?.overrides ?? []).length === 0 && <li className="text-sm text-ink-muted">{t('doc.noOverrides')}</li>}
          {(current?.overrides ?? []).map((o) => (
            <li key={o.date} className="flex items-center gap-3 rounded-2xl bg-white/55 ring-1 ring-white/70 px-4 py-2.5 text-sm">
              <CalendarOff className="h-4 w-4 text-brand-700" />
              <span className="font-semibold">{fmtDate(o.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              <span className="text-ink-muted">{o.isUnavailable ? t('doc.dayOff') : `${t('doc.extraHours')} ${o.start}–${o.end}`}{o.reason ? ` · ${o.reason}` : ''}</span>
              <button onClick={() => delOv.mutate(o.date)} className="ms-auto rounded-full p-1 text-ink-muted hover:text-danger" aria-label={t('common.clear')}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
