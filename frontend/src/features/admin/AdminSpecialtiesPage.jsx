import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Stethoscope } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { adminService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Button, Card, ErrorState, Input, Skeleton } from '@/components/ui';
import { CardTitle, DashHeader, IconBubble } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';

export function AdminSpecialtiesPage() {
  const { t, l } = useI18n();
  const qc = useQueryClient();
  const [en, setEn] = useState('');
  const [ar, setAr] = useState('');
  const { data, isLoading } = useQuery({ queryKey: qk.admin('specialties'), queryFn: adminService.specialties });
  const add = useMutation({
    mutationFn: () => adminService.addSpecialty({ en, ar }),
    onSuccess: () => { setEn(''); setAr(''); qc.invalidateQueries(); },
  });
  return (
    <div className="grid gap-5">
      <DashHeader title={t('admin.specialties')} subtitle={t('admin.specialtiesSub')} />
      <Card className="p-5">
        <CardTitle title={t('admin.addSpecialty')} />
        <form className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Input label={t('admin.nameAr')} dir="rtl" value={ar} onChange={(e) => setAr(e.target.value)} />
          <Input label={t('admin.nameEn')} dir="ltr" value={en} onChange={(e) => setEn(e.target.value)} />
          <Button type="submit" icon={<Plus className="h-4 w-4" />} disabled={!en.trim() || !ar.trim()} loading={add.isPending}>{t('admin.add')}</Button>
        </form>
        {add.isError && <div className="mt-3"><ErrorState message={apiErrorText(t, add.error)} /></div>}
      </Card>
      {isLoading ? <Skeleton className="h-40" /> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {(data ?? []).map((s) => (
            <Card key={s.id} className="flex items-center gap-3 p-4">
              <IconBubble icon={Stethoscope} tone="primary" />
              <span className="font-semibold">{l(s.name)}</span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
