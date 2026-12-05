import { LocateFixed, MapPin } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { Button } from '@/components/ui';
/** Tells the user exactly what distances are measured from. */
export function LocationBar({ state, onRequest }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
      <MapPin className="h-4 w-4 text-teal-600" aria-hidden />
      <span className="flex-1">
        {state === 'granted'
          ? t('common.yourLocation')
          : state === 'denied'
            ? t('common.locationDenied')
            : t('common.locationDefault')}
      </span>
      {state !== 'granted' && (
        <Button
          size="sm"
          variant="outline"
          onClick={onRequest}
          loading={state === 'locating'}
          icon={<LocateFixed className="h-3.5 w-3.5" />}
        >
          {state === 'locating' ? t('common.locating') : t('common.useMyLocation')}
        </Button>
      )}
    </div>
  );
}
