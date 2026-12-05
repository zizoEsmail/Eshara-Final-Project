import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/i18n/I18nProvider';
import { adminService } from '@/services/endpoints/provider';
import { qk } from '@/services/queryKeys';
import { Card, DataTable } from '@/components/ui';
import { DashHeader } from '@/components/shared/PageKit';

export function AdminAuditPage() {
  const { t, l, fmtDate, fmtTime } = useI18n();
  const { data, isLoading } = useQuery({ queryKey: qk.admin('audit'), queryFn: adminService.auditLogs });
  return (
    <div className="grid gap-5">
      <DashHeader title={t('admin.audit')} subtitle={t('admin.auditSub')} />
      <Card className="overflow-hidden">
        <DataTable
          loading={isLoading}
          rows={data ?? []}
          empty={t('common.noResults')}
          columns={[
            { key: 'when', header: t('common.date'), render: (a) => <span className="num">{fmtDate(a.createdAt, { day: 'numeric', month: 'short', year: 'numeric' })} · {fmtTime(a.createdAt)}</span> },
            { key: 'user', header: t('admin.by'), render: (a) => l(a.user) || a.userId },
            { key: 'action', header: t('admin.action'), render: (a) => <span className="font-semibold">{t(`admin.actions.${a.action}`)}</span> },
            { key: 'entity', header: t('admin.entity'), render: (a) => <span className="text-ink-muted">{a.entity}</span> },
          ]}
        />
      </Card>
    </div>
  );
}
