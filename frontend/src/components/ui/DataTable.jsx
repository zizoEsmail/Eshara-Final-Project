import { cn } from './cn';
import { Skeleton } from './Feedback';

/**
 * Simple responsive table. columns: [{ key, header, render?(row), className? }]
 */
export function DataTable({ columns, rows, rowKey = (r) => r.id, empty, loading }) {
  if (loading) return <Skeleton className="m-4 h-32" />;
  if (!rows?.length) return <p className="px-5 py-8 text-center text-sm text-ink-muted">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/70 bg-white/40">
            {columns.map((c) => (
              <th key={c.key} className={cn('whitespace-nowrap px-4 py-3 text-start text-xs font-semibold text-ink-muted', c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={rowKey(r)} className="border-b border-line last:border-0 hover:bg-brand-50/40">
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-3 align-middle text-brand-800', c.className)}>
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
