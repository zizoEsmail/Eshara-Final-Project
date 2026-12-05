import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Flag } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthProvider';
import { patientService } from '@/services/endpoints/patient';
import { useI18n } from '@/i18n/I18nProvider';
import { discoveryService } from '@/services/endpoints/discovery';
import { qk } from '@/services/queryKeys';
import { Rating, Skeleton } from '@/components/ui';
export function ReviewList({ target }) {
  const { t, l, fmtDate } = useI18n();
  const { isAuthenticated } = useAuth();
  const [reported, setReported] = useState([]);
  const report = async (id) => { try { await patientService.reportReview(id); setReported((r) => [...r, id]); } catch { /* ignore */ } };
  const { data, isLoading } = useQuery({ queryKey: qk.reviews(target), queryFn: () => discoveryService.reviews(target) });
  if (isLoading) return <Skeleton className="h-20" />;
  if (!data?.length) return <p className="text-sm text-ink-muted">{t('doctor.noReviews')}</p>;
  return (
    <ul className="grid gap-4">
      {data.map((r) => (
        <li key={r.id} className="border-b border-line pb-4 last:border-0 last:pb-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">{l(r.patientName)}</span>
            <span className="text-xs text-ink-muted">
              {fmtDate(r.createdAt, { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
          <div className="mt-1">
            <Rating value={r.rating} />
          </div>
          <p className="mt-1.5 text-sm text-ink-soft" dir="auto">
            {r.comment}
          </p>
          {isAuthenticated && (
            reported.includes(r.id) ? (
              <span className="mt-1 inline-block text-xs text-ink-muted">{t('pat.reportedThanks')}</span>
            ) : (
              <button onClick={() => report(r.id)} className="mt-1 inline-flex items-center gap-1 text-xs text-ink-muted hover:text-danger">
                <Flag className="h-3 w-3" />{t('pat.report')}
              </button>
            )
          )}
        </li>
      ))}
    </ul>
  );
}
