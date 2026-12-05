import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { labService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Button, Card, DataTable, ErrorState, Toggle } from '@/components/ui';
import { DashHeader, PillTabs } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';

export function LabTestsPage() {
  const { t, l } = useI18n();
  const qc = useQueryClient();
  const branches = useQuery({ queryKey: qk.labBranches, queryFn: labService.branches });
  const [branch, setBranch] = useState(null);
  useEffect(() => { if (!branch && branches.data?.length) setBranch(branches.data[0].id); }, [branches.data, branch]);
  const tests = useQuery({ queryKey: qk.labTestsManage(branch), queryFn: () => labService.tests(branch), enabled: Boolean(branch) });
  const [draft, setDraft] = useState({});
  useEffect(() => { setDraft({}); }, [branch]);
  const save = useMutation({ mutationFn: ({ testId, row }) => labService.saveTest(branch, testId, row), onSuccess: (_, v) => { setDraft((d) => { const n = { ...d }; delete n[v.testId]; return n; }); qc.invalidateQueries(); } });
  const row = (r) => ({ offered: r.offered, price: r.price, turnaroundHours: r.turnaroundHours, homeCollection: r.homeCollection, ...draft[r.test.id] });
  const set = (id, patch) => setDraft((d) => ({ ...d, [id]: { ...d[id], ...patch } }));
  const numInput = (r, key) => (
    <input type="number" min={1} value={row(r)[key]} onChange={(e) => set(r.test.id, { [key]: Number(e.target.value) })} className="field-input num w-24 py-1.5" disabled={!row(r).offered} />
  );
  return (
    <div className="grid gap-5">
      <DashHeader title={t('lab.tests')} subtitle={t('lab.testsSub')} />
      {(branches.data?.length ?? 0) > 0 && <div><PillTabs tabs={branches.data.map((b) => ({ id: b.id, label: l(b.name) }))} value={branch} onChange={setBranch} label={t('pharm.branches')} /></div>}
      {save.isError && <ErrorState message={apiErrorText(t, save.error)} />}
      <Card className="overflow-hidden">
        <DataTable
          loading={tests.isLoading}
          rows={tests.data ?? []}
          rowKey={(r) => r.test.id}
          empty={t('facility.noTests')}
          columns={[
            { key: 'name', header: t('lab.test'), render: (r) => <span><span className="block font-semibold">{l(r.test.name)}</span><span className="font-mono text-xs text-ink-muted">{r.test.code}</span></span> },
            { key: 'offered', header: t('lab.offered'), render: (r) => <Toggle checked={row(r).offered} onChange={(v) => set(r.test.id, { offered: v })} label="" /> },
            { key: 'price', header: `${t('common.price')} (${t('common.egp')})`, render: (r) => numInput(r, 'price') },
            { key: 'tat', header: t('lab.turnaroundH'), render: (r) => numInput(r, 'turnaroundHours') },
            { key: 'home', header: t('discovery.homeCollection'), render: (r) => <Toggle checked={row(r).homeCollection} onChange={(v) => set(r.test.id, { homeCollection: v })} label="" /> },
            { key: 'act', header: '', className: 'text-end', render: (r) => draft[r.test.id] && <Button size="sm" icon={<Save className="h-3.5 w-3.5" />} loading={save.isPending && save.variables?.testId === r.test.id} onClick={() => save.mutate({ testId: r.test.id, row: row(r) })}>{t('common.save')}</Button> },
          ]}
        />
      </Card>
    </div>
  );
}
