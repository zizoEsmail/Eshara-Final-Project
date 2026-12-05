import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Star } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { patientService } from '@/services/endpoints/patient';
import { Button, ErrorState, Modal, StarInput, Textarea } from '@/components/ui';
import { apiErrorText } from '@/utils/apiError';

const KEY = ['reviewedFacilityIds'];

/** "Rate this pharmacy / lab" — shown after the patient used the place; the server checks eligibility. */
export function RateFacilityButton({ facilityId, labelKey = 'rateFacility.rate' }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const done = useQuery({ queryKey: KEY, queryFn: patientService.reviewedFacilityIds });
  const submit = useMutation({
    mutationFn: () => patientService.submitFacilityReview({ facilityId, rating, comment: comment.trim() }),
    onSuccess: () => {
      qc.invalidateQueries();
      setOpen(false);
      setComment('');
    },
  });
  if (!facilityId || !done.data) return null;
  if (done.data.includes(facilityId))
    return <span className="inline-flex items-center gap-1 text-xs font-semibold text-success"><CheckCircle2 className="h-3.5 w-3.5" />{t('rateFacility.done')}</span>;
  return (
    <>
      <Button size="sm" variant="ghost" icon={<Star className="h-4 w-4" />} onClick={() => { submit.reset(); setOpen(true); }}>{t(labelKey)}</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t(labelKey)}>
        <div className="grid gap-4">
          <StarInput value={rating} onChange={setRating} label={t('common.rating')} />
          <Textarea label={t('pat.comment')} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />
          {submit.isError && <ErrorState message={apiErrorText(t, submit.error)} />}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button disabled={comment.trim().length < 3} loading={submit.isPending} onClick={() => submit.mutate()}>{t('pat.submitReview')}</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
