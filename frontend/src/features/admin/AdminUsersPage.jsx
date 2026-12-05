import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { adminService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Badge, Button, Card, DataTable, ErrorState, Input } from '@/components/ui';
import { DashHeader, PillTabs } from '@/components/shared/PageKit';
import { apiErrorText } from '@/utils/apiError';

const ROLES = ['Patient', 'Doctor', 'FacilityManager', 'Pharmacist', 'LabManager', 'Admin'];

export function AdminUsersPage() {
  const { t, l } = useI18n();
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const [role, setRole] = useState('all');
  const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({ queryKey: qk.admin('users'), queryFn: adminService.users });
  const toggle = useMutation({ mutationFn: ({ id, active }) => adminService.setUserActive(id, active), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }) });
  const all = data ?? [];
  const term = q.trim().toLowerCase();
  const rows = all
    .filter((u) => role === 'all' || u.roles.includes(role))
    .filter((u) => !term || `${u.fullName.en} ${u.fullName.ar} ${u.email}`.toLowerCase().includes(term));
  const tabs = [{ id: 'all', label: t('dash.all'), count: all.length }, ...ROLES.map((r) => ({ id: r, label: t(`roles.${r}`), count: all.filter((u) => u.roles.includes(r)).length }))];

  return (
    <div className="grid gap-5">
      <DashHeader title={t('admin.users')} subtitle={t('admin.usersSub')} />
      <div className="flex flex-wrap items-center gap-3">
        <PillTabs tabs={tabs} value={role} onChange={setRole} label={t('admin.users')} />
        <div className="ms-auto w-full sm:w-72"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('common.search')} leading={<Search className="h-4 w-4" />} aria-label={t('common.search')} /></div>
      </div>
      {toggle.isError && <ErrorState message={apiErrorText(t, toggle.error)} />}
      <Card className="overflow-hidden">
        <DataTable
          loading={isLoading}
          rows={rows}
          empty={t('common.noResults')}
          columns={[
            { key: 'name', header: t('admin.name'), render: (u) => <span className="font-semibold">{l(u.fullName)}</span> },
            { key: 'email', header: t('auth.email'), render: (u) => <span dir="ltr">{u.email}</span> },
            { key: 'roles', header: t('admin.role'), render: (u) => u.roles.map((r) => t(`roles.${r}`)).join('، ') },
            { key: 'ver', header: t('admin.verification'), render: (u) => (u.verificationStatus ? <Badge tone={u.verificationStatus === 'Approved' ? 'success' : u.verificationStatus === 'Rejected' ? 'danger' : 'warning'}>{t(`admin.vs.${u.verificationStatus}`)}</Badge> : '—') },
            { key: 'status', header: t('common.status'), render: (u) => <Badge tone={u.isActive === false ? 'neutral' : 'success'}>{u.isActive === false ? t('admin.disabled') : t('admin.active')}</Badge> },
            {
              key: 'act', header: '', className: 'text-end',
              render: (u) => u.id !== me?.id && (
                <Button size="sm" variant={u.isActive === false ? 'secondary' : 'danger'} loading={toggle.isPending && toggle.variables?.id === u.id} onClick={() => toggle.mutate({ id: u.id, active: u.isActive === false })}>
                  {u.isActive === false ? t('admin.activate') : t('admin.deactivate')}
                </Button>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
