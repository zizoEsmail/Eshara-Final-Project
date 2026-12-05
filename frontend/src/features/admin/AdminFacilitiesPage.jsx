import { useState } from 'react';
import { Link } from '@/components/motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useI18n } from '@/i18n/I18nProvider';
import { adminService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Badge, Button, Card, DataTable } from '@/components/ui';
import { DashHeader, PillTabs } from '@/components/shared/PageKit';
import { facilityPath } from '@/components/shared/FacilityCard';

const TYPES = ['Hospital', 'Clinic', 'OutpatientClinic', 'Laboratory', 'Pharmacy'];

export function AdminFacilitiesPage() {
  const { t, l } = useI18n();
  const qc = useQueryClient();
  const [type, setType] = useState('all');
  const { data, isLoading } = useQuery({ queryKey: qk.admin('facilities'), queryFn: adminService.facilities });
  const setStatus = useMutation({ mutationFn: ({ id, status }) => adminService.setFacilityStatus(id, status), onSuccess: () => qc.invalidateQueries() });
  const all = data ?? [];
  const rows = all.filter((f) => type === 'all' || f.type === type);
  const tabs = [{ id: 'all', label: t('dash.all'), count: all.length }, ...TYPES.map((ty) => ({ id: ty, label: t(`facilityType.${ty}`), count: all.filter((f) => f.type === ty).length }))];
  return (
    <div className="grid gap-5">
      <DashHeader title={t('admin.facilities')} subtitle={t('admin.facilitiesSub')} />
      <div><PillTabs tabs={tabs} value={type} onChange={setType} label={t('admin.facilities')} /></div>
      <Card className="overflow-hidden">
        <DataTable
          loading={isLoading}
          rows={rows}
          empty={t('common.noResults')}
          columns={[
            { key: 'name', header: t('admin.name'), render: (f) => <Link to={facilityPath(f)} className="font-semibold hover:text-brand-600">{l(f.name)}</Link> },
            { key: 'type', header: t('admin.type'), render: (f) => t(`facilityType.${f.type}`) },
            { key: 'city', header: t('admin.city'), render: (f) => l(f.city) },
            { key: 'status', header: t('common.status'), render: (f) => <Badge tone={f.status === 'Suspended' ? 'danger' : 'success'}>{f.status === 'Suspended' ? t('admin.suspended') : t('admin.active')}</Badge> },
            {
              key: 'act', header: '', className: 'text-end',
              render: (f) => (
                <Button size="sm" variant={f.status === 'Suspended' ? 'secondary' : 'danger'} loading={setStatus.isPending && setStatus.variables?.id === f.id} onClick={() => setStatus.mutate({ id: f.id, status: f.status === 'Suspended' ? 'Active' : 'Suspended' })}>
                  {f.status === 'Suspended' ? t('admin.activate') : t('admin.suspend')}
                </Button>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
