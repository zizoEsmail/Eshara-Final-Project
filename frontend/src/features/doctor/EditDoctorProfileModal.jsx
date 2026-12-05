import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { doctorService } from '@/services/endpoints/provider';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { Button, ErrorState, Input, Modal, Select, Textarea } from '@/components/ui';
import { apiErrorText } from '@/utils/apiError';

const YEAR = new Date().getFullYear();
const blankQual = () => ({ title: { en: '', ar: '' }, institution: { en: '', ar: '' }, year: YEAR });

/** The doctor edits the public parts of their profile. Name & verification stay with the admin. */
export function EditDoctorProfileModal({ doctor, onClose }) {
  const { t, l } = useI18n();
  const qc = useQueryClient();
  const specs = useQuery({ queryKey: qk.specialties, queryFn: discoveryService.specialties });
  const [f, setF] = useState({
    titleAr: doctor.title?.ar ?? '',
    titleEn: doctor.title?.en ?? '',
    bioAr: doctor.bio?.ar ?? '',
    bioEn: doctor.bio?.en ?? '',
    gender: doctor.gender === 'female' ? 'female' : 'male',
    years: String(doctor.yearsOfExperience ?? 0),
    specialtyIds: doctor.specialtyIds ?? [],
    quals: (doctor.qualifications ?? []).map((q) => ({ ...q, title: { ...q.title }, institution: { ...q.institution } })),
  });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const toggleSpec = (id) =>
    setF((x) => ({ ...x, specialtyIds: x.specialtyIds.includes(id) ? x.specialtyIds.filter((s) => s !== id) : x.specialtyIds.length >= 5 ? x.specialtyIds : [...x.specialtyIds, id] }));
  const setQual = (i, path, value) =>
    setF((x) => {
      const quals = x.quals.map((q, k) => {
        if (k !== i) return q;
        const [a, b] = path.split('.');
        return b ? { ...q, [a]: { ...q[a], [b]: value } } : { ...q, [a]: value };
      });
      return { ...x, quals };
    });

  const save = useMutation({
    mutationFn: () =>
      doctorService.updateProfile({
        title: { en: f.titleEn.trim(), ar: f.titleAr.trim() },
        bio: { en: f.bioEn.trim(), ar: f.bioAr.trim() },
        gender: f.gender,
        yearsOfExperience: Number(f.years),
        specialtyIds: f.specialtyIds,
        qualifications: f.quals.map((q) => ({
          title: { en: q.title.en.trim(), ar: q.title.ar.trim() },
          institution: { en: q.institution.en.trim(), ar: q.institution.ar.trim() },
          year: Number(q.year),
        })),
      }),
    onSuccess: () => {
      qc.invalidateQueries();
      onClose();
    },
  });

  const ok2 = (v) => v.trim().length >= 2;
  const years = Number(f.years);
  const qualsOk = f.quals.every((q) => ok2(q.title.en) && ok2(q.title.ar) && ok2(q.institution.en) && ok2(q.institution.ar) && Number(q.year) >= 1950 && Number(q.year) <= YEAR);
  const valid = ok2(f.titleAr) && ok2(f.titleEn) && Number.isInteger(years) && years >= 0 && years <= 70 && f.specialtyIds.length > 0 && qualsOk;

  return (
    <Modal open onClose={onClose} title={t('docProfile.edit')}>
      <div className="grid max-h-[70vh] gap-4 overflow-y-auto pe-1">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label={t('docProfile.titleAr')} value={f.titleAr} onChange={set('titleAr')} dir="rtl" />
          <Input label={t('docProfile.titleEn')} value={f.titleEn} onChange={set('titleEn')} dir="ltr" />
          <Select label={t('docProfile.gender')} value={f.gender} onChange={set('gender')}>
            <option value="male">{t('docProfile.male')}</option>
            <option value="female">{t('docProfile.female')}</option>
          </Select>
          <Input label={t('doctor.experienceYears')} type="number" min={0} max={70} value={f.years} onChange={set('years')} dir="ltr" />
        </div>
        <Textarea label={t('docProfile.bioAr')} value={f.bioAr} onChange={set('bioAr')} dir="rtl" />
        <Textarea label={t('docProfile.bioEn')} value={f.bioEn} onChange={set('bioEn')} dir="ltr" />

        <div>
          <p className="mb-2 text-sm font-medium text-ink-soft">{t('docProfile.specialties')} <span className="text-xs text-ink-muted">({t('docProfile.pickUpTo')})</span></p>
          <div className="flex flex-wrap gap-2">
            {(specs.data ?? []).map((s) => {
              const on = f.specialtyIds.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSpec(s.id)}
                  aria-pressed={on}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${on ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white/70 text-brand-800 ring-line hover:bg-brand-50'}`}
                >
                  {l(s.name)}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-medium text-ink-soft">{t('docProfile.qualifications')}</p>
            {f.quals.length < 10 && (
              <Button size="sm" variant="ghost" icon={<Plus className="h-4 w-4" />} onClick={() => setF((x) => ({ ...x, quals: [...x.quals, blankQual()] }))}>{t('docProfile.addQual')}</Button>
            )}
          </div>
          <div className="grid gap-3">
            {f.quals.map((q, i) => (
              <div key={i} className="grid gap-2 rounded-2xl bg-white/55 p-3 ring-1 ring-white/70 sm:grid-cols-2">
                <Input label={t('docProfile.qualTitleAr')} value={q.title.ar} onChange={(e) => setQual(i, 'title.ar', e.target.value)} dir="rtl" />
                <Input label={t('docProfile.qualTitleEn')} value={q.title.en} onChange={(e) => setQual(i, 'title.en', e.target.value)} dir="ltr" />
                <Input label={t('docProfile.instAr')} value={q.institution.ar} onChange={(e) => setQual(i, 'institution.ar', e.target.value)} dir="rtl" />
                <Input label={t('docProfile.instEn')} value={q.institution.en} onChange={(e) => setQual(i, 'institution.en', e.target.value)} dir="ltr" />
                <div className="flex items-end gap-2 sm:col-span-2">
                  <Input label={t('docProfile.year')} type="number" min={1950} max={YEAR} value={q.year} onChange={(e) => setQual(i, 'year', e.target.value)} dir="ltr" className="w-32" />
                  <Button size="sm" variant="ghost" icon={<Trash2 className="h-4 w-4" />} onClick={() => setF((x) => ({ ...x, quals: x.quals.filter((_, k) => k !== i) }))}>{t('docProfile.remove')}</Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-ink-muted">{t('docProfile.nameLocked')}</p>
        {save.isError && <ErrorState message={apiErrorText(t, save.error)} />}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button disabled={!valid} loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>
        </div>
      </div>
    </Modal>
  );
}
