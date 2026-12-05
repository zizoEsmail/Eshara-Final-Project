import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { KeyRound, PencilLine } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { Alert, Button, ErrorState, Input, Modal } from '@/components/ui';
import { apiErrorText } from '@/utils/apiError';

const EG_MOBILE = /^01[0125]\d{8}$/;
const STRONG = (p) => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);

/** "Edit details" + "Change password" for the signed-in user (any role). */
export function AccountActions({ showEdit = true }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(null); // 'edit' | 'password' | null
  return (
    <>
      {showEdit && <Button size="sm" variant="outline" icon={<PencilLine className="h-4 w-4" />} onClick={() => setOpen('edit')}>{t('account.editInfo')}</Button>}
      <Button size="sm" variant="ghost" icon={<KeyRound className="h-4 w-4" />} onClick={() => setOpen('password')}>{t('account.changePassword')}</Button>
      {open === 'edit' && <EditContactModal onClose={() => setOpen(null)} />}
      {open === 'password' && <ChangePasswordModal onClose={() => setOpen(null)} />}
    </>
  );
}

function EditContactModal({ onClose }) {
  const { t } = useI18n();
  const { user, updateProfile } = useAuth();
  const [f, setF] = useState({ fullNameAr: user.fullName.ar, fullNameEn: user.fullName.en, phone: user.phone ?? '' });
  const save = useMutation({ mutationFn: () => updateProfile({ ...f, phone: f.phone.trim() }), onSuccess: onClose });
  const nameOk = (v) => v.trim().length >= 3;
  const valid = nameOk(f.fullNameAr) && nameOk(f.fullNameEn) && EG_MOBILE.test(f.phone.trim());
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  return (
    <Modal open onClose={onClose} title={t('account.editInfo')}>
      <div className="grid gap-4">
        <Input label={t('auth.fullNameAr')} value={f.fullNameAr} onChange={set('fullNameAr')} dir="rtl" error={!nameOk(f.fullNameAr) ? t('account.nameMin') : undefined} />
        <Input label={t('auth.fullNameEn')} value={f.fullNameEn} onChange={set('fullNameEn')} dir="ltr" error={!nameOk(f.fullNameEn) ? t('account.nameMin') : undefined} />
        <Input label={t('common.phone')} value={f.phone} onChange={set('phone')} dir="ltr" inputMode="tel" error={f.phone && !EG_MOBILE.test(f.phone.trim()) ? t('account.phoneInvalid') : undefined} />
        <p className="text-xs text-ink-muted">{t('account.emailLocked')}</p>
        {save.isError && <ErrorState message={apiErrorText(t, save.error)} />}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button disabled={!valid} loading={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>
        </div>
      </div>
    </Modal>
  );
}

function ChangePasswordModal({ onClose }) {
  const { t } = useI18n();
  const { changePassword } = useAuth();
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const save = useMutation({ mutationFn: () => changePassword({ currentPassword: f.current, newPassword: f.next }) });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const mismatch = f.confirm && f.next !== f.confirm;
  const valid = f.current && STRONG(f.next) && f.next === f.confirm;
  const wrong = save.error?.code === 'WRONG_PASSWORD' || save.error?.response?.data?.code === 'WRONG_PASSWORD';
  return (
    <Modal open onClose={onClose} title={t('account.changePassword')}>
      {save.isSuccess ? (
        <div className="grid gap-4">
          <Alert tone="success">{t('account.passwordChanged')}</Alert>
          <div className="flex justify-end"><Button onClick={onClose}>{t('common.close')}</Button></div>
        </div>
      ) : (
        <div className="grid gap-4">
          <Input type="password" autoComplete="current-password" label={t('account.currentPassword')} value={f.current} onChange={set('current')} dir="ltr" />
          <Input type="password" autoComplete="new-password" label={t('account.newPassword')} value={f.next} onChange={set('next')} dir="ltr" error={f.next && !STRONG(f.next) ? t('account.weak') : undefined} />
          <Input type="password" autoComplete="new-password" label={t('auth.confirmPassword')} value={f.confirm} onChange={set('confirm')} dir="ltr" error={mismatch ? t('account.mismatch') : undefined} />
          {save.isError && <ErrorState message={wrong ? t('account.wrongCurrent') : apiErrorText(t, save.error)} />}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
            <Button disabled={!valid} loading={save.isPending} onClick={() => save.mutate()}>{t('account.changePassword')}</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
