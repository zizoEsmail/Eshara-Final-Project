import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, MapPin, ShoppingBag } from 'lucide-react';
import { Link } from '@/components/motion';
import { useI18n } from '@/i18n/I18nProvider';
import { patientService } from '@/services/endpoints/patient';
import { useGeolocation } from '@/hooks/useGeolocation';
import { Alert, Badge, Button, ErrorState, Modal, Skeleton } from '@/components/ui';
import { apiErrorText } from '@/utils/apiError';

/** One click: the pharmacies that have the most of this prescription in stock now, nearest first. */
export function ReservePrescriptionButton({ prescription }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" icon={<ShoppingBag className="h-4 w-4" />} onClick={() => setOpen(true)}>{t('rxReserve.button')}</Button>
      {open && <ReserveModal prescription={prescription} onClose={() => setOpen(false)} />}
    </>
  );
}

function ReserveModal({ prescription, onClose }) {
  const { t, l, fmtMoney, fmtNumber } = useI18n();
  const qc = useQueryClient();
  const geo = useGeolocation();
  const medName = (id) => l(prescription.items.find((i) => i.medicineId === id)?.medicine?.name);
  const q = useQuery({
    queryKey: ['rxPharmacies', prescription.id, geo.origin.lat, geo.origin.lng],
    queryFn: () => patientService.pharmaciesForPrescription(prescription.id, geo.origin),
  });
  const reserve = useMutation({
    mutationFn: (facilityId) => patientService.reservePrescription(prescription.id, facilityId),
    onSuccess: () => qc.invalidateQueries(),
  });
  const total = q.data?.medicineIds.length ?? prescription.items.length;

  return (
    <Modal open onClose={onClose} title={t('rxReserve.title')}>
      <div className="grid max-h-[70vh] gap-3 overflow-y-auto pe-1">
        {reserve.isSuccess ? (
          <>
            <Alert tone="success">{t('rxReserve.done', { n: reserve.data.reserved.length })}</Alert>
            {reserve.data.missing.length > 0 && <p className="text-sm text-ink-muted">{t('rxReserve.missing')}: {reserve.data.missing.map(medName).join('، ')}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={onClose}>{t('common.close')}</Button>
              <Link to="/patient/reservations" className="btn btn-primary btn-sm">{t('rxReserve.view')}</Link>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-ink-muted">{t('rxReserve.hint')}</p>
            {geo.state !== 'granted' && (
              <button type="button" onClick={geo.request} className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-brand-700 hover:underline">
                <MapPin className="h-3.5 w-3.5" />{t('common.useMyLocation')}
              </button>
            )}
            {q.isLoading ? <Skeleton className="h-40" /> : q.isError ? <ErrorState message={apiErrorText(t, q.error)} /> : q.data.items.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-muted">{t('rxReserve.none')}</p>
            ) : (
              <ul className="grid gap-2">
                {q.data.items.map((r) => {
                  const full = r.available.length === total;
                  return (
                    <li key={r.facility.id} className="rounded-2xl bg-white/55 p-3 ring-1 ring-white/70">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{l(r.facility.name)}</p>
                          <p className="text-xs text-ink-muted"><span className="num">{fmtNumber(r.distanceKm, 1)}</span> {t('common.km')} · {r.isOpenNow ? t('common.open') : t('common.closed')}</p>
                        </div>
                        <Badge tone={full ? 'success' : 'warning'}>{t('rxReserve.coverage', { a: r.available.length, b: total })}</Badge>
                      </div>
                      {r.missing.length > 0 && <p className="mt-1.5 text-xs text-ink-muted">{t('rxReserve.missing')}: {r.missing.map(medName).join('، ')}</p>}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="num text-sm font-bold">{fmtMoney(r.total)}</span>
                        <Button size="sm" icon={<CheckCircle2 className="h-4 w-4" />} loading={reserve.isPending && reserve.variables === r.facility.id} disabled={reserve.isPending} onClick={() => reserve.mutate(r.facility.id)}>
                          {t('rxReserve.reserveHere')}
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {reserve.isError && <ErrorState message={apiErrorText(t, reserve.error)} />}
          </>
        )}
      </div>
    </Modal>
  );
}
