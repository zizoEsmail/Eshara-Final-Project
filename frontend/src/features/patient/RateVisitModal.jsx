import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useI18n } from '@/i18n/I18nProvider';
import { patientService } from '@/services/endpoints/patient';
import { Button, ErrorState, Modal, StarInput, Textarea } from '@/components/ui';
import { apiErrorText } from '@/utils/apiError';

export function RateVisitModal({ appointment, onClose }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const submit = useMutation({
    mutationFn: () => patientService.submitReview({ appointmentId: appointment.id, rating, comment }),
    onSuccess: () => { qc.invalidateQueries(); setComment(''); onClose(); },
  });
  return (
    <Modal open={Boolean(appointment)} onClose={onClose} title={t('pat.rateVisit')}>
      <div className="grid gap-4">
        <StarInput value={rating} onChange={setRating} label={t('common.rating')} />
        <Textarea label={t('pat.comment')} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />
        {submit.isError && <ErrorState message={apiErrorText(t, submit.error)} />}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button disabled={comment.trim().length < 3} loading={submit.isPending} onClick={() => submit.mutate()}>{t('pat.submitReview')}</Button>
        </div>
      </div>
    </Modal>
  );
}
