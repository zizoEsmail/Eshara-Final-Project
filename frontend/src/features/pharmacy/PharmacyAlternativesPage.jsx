import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftRight, Plus, ShieldCheck } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { pharmacyService } from '@/services/endpoints/provider';
import { medicineService } from '@/services/endpoints/medicines';
import { qk } from '@/services/queryKeys';
import { Alert, Badge, Button, Card, ErrorState, Select, Skeleton } from '@/components/ui';
import { CardTitle, DashHeader } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';

export function PharmacyAlternativesPage() {
  const { t, l } = useI18n();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: qk.pharmacyAlternatives, queryFn: pharmacyService.alternatives });
  const meds = useQuery({ queryKey: qk.medicines(''), queryFn: () => medicineService.search('') });
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const add = useMutation({ mutationFn: () => pharmacyService.addAlternative(Number(a), Number(b)), onSuccess: () => { setA(''); setB(''); qc.invalidateQueries(); } });
  const toggle = useMutation({ mutationFn: (p) => pharmacyService.setAlternativeVerified(p.medicineId, p.alternativeId, !p.verified), onSuccess: () => qc.invalidateQueries() });
  const label = (m) => `${l(m.name)} · ${m.manufacturer}`;
  return (
    <div className="grid gap-5">
      <DashHeader title={t('pharm.alternatives')} subtitle={t('pharm.altSub')} />
      <Alert icon={<ShieldCheck className="mt-0.5 h-4 w-4" />}>{t('pharm.altRule')}</Alert>
      <Card className="p-5">
        <CardTitle title={t('pharm.addAlternative')} />
        <form className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Select label={t('doc.medicine')} value={a} onChange={(e) => setA(e.target.value)}>
            <option value="">—</option>
            {(meds.data ?? []).map((m) => <option key={m.id} value={m.id}>{label(m)}</option>)}
          </Select>
          <Select label={t('pharm.alternative')} value={b} onChange={(e) => setB(e.target.value)}>
            <option value="">—</option>
            {(meds.data ?? []).filter((m) => String(m.id) !== a).map((m) => <option key={m.id} value={m.id}>{label(m)}</option>)}
          </Select>
          <Button type="submit" icon={<Plus className="h-4 w-4" />} disabled={!a || !b} loading={add.isPending}>{t('admin.add')}</Button>
        </form>
        {add.isError && <div className="mt-3"><ErrorState message={apiErrorText(t, add.error)} /></div>}
      </Card>
      {isLoading ? <Skeleton className="h-32" /> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {(data ?? []).map((p) => (
            <Card key={`${p.medicineId}-${p.alternativeId}`} className="flex flex-wrap items-center gap-3 p-4">
              <span className="min-w-0 flex-1 text-sm">
                <span className="block font-semibold">{label(p.medicine)}</span>
                <span className="flex items-center gap-1.5 text-ink-muted"><ArrowLeftRight className="h-3.5 w-3.5" />{label(p.alternative)}</span>
              </span>
              <Badge tone={p.verified ? 'success' : 'neutral'}>{p.verified ? t('pharm.reviewed') : t('pharm.notShown')}</Badge>
              <Button size="sm" variant="outline" onClick={() => toggle.mutate(p)}>{p.verified ? t('admin.hide') : t('admin.publish')}</Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
