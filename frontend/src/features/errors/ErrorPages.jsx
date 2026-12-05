import { RotateCw, SearchX, ShieldOff, TriangleAlert } from 'lucide-react';
import { useRouteError } from 'react-router-dom';
import { AmbientBackground } from '@/components/layout/AmbientBackground';
import { useI18n } from '@/i18n/I18nProvider';
import { Button, ButtonLink } from '@/components/ui';
function ErrorScreen({ icon, title, body }) {
  const { t } = useI18n();
  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <div className="glass grid h-16 w-16 place-items-center rounded-full text-brand-600">{icon}</div>
      <h1 className="mt-5 text-2xl font-bold">{title}</h1>
      <p className="mt-2 max-w-md text-ink-muted">{body}</p>
      <ButtonLink to="/" className="mt-6">
        {t('errors.goHome')}
      </ButtonLink>
    </div>
  );
}
export function NotFoundPage() {
  const { t } = useI18n();
  return <ErrorScreen icon={<SearchX className="h-7 w-7" />} title={t('errors.notFound')} body={t('errors.notFoundBody')} />;
}
export function ForbiddenPage() {
  const { t } = useI18n();
  return <ErrorScreen icon={<ShieldOff className="h-7 w-7" />} title={t('errors.forbidden')} body={t('errors.forbiddenBody')} />;
}
/** Friendly fallback for unexpected runtime errors in any route (instead of React Router's raw dev screen). */
export function RouteErrorPage() {
  const { t } = useI18n();
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <AmbientBackground />
      <div className="glass grid h-16 w-16 place-items-center rounded-full text-brand-600">
        <TriangleAlert className="h-7 w-7" />
      </div>
      <h1 className="mt-5 text-2xl font-bold text-brand-800">{t('errors.unexpected')}</h1>
      <p className="mt-2 max-w-md text-ink-muted">{t('errors.unexpectedBody')}</p>
      {/* development only: show the real error so it can be reported (never shown in production builds) */}
      {import.meta.env.DEV && error && (
        <pre className="mt-4 max-h-40 max-w-2xl overflow-auto whitespace-pre-wrap rounded-2xl bg-white/70 px-4 py-3 text-start text-xs text-danger ring-1 ring-danger/20" dir="ltr">
          {String(error?.message ?? error?.statusText ?? error)}
          {error?.stack ? `\n\n${String(error.stack).split('\n').slice(1, 4).join('\n')}` : ''}
        </pre>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={() => window.location.reload()}>
          <RotateCw className="h-4 w-4" />
          {t('errors.reload')}
        </Button>
        <ButtonLink to="/" variant="outline">
          {t('errors.goHome')}
        </ButtonLink>
      </div>
    </div>
  );
}
