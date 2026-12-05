import { Link } from '@/components/motion';
import { Building2, FlaskConical, Hospital, Pill, Siren, Stethoscope } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { Card, cn } from '@/components/ui';
import { PageHeader } from '@/components/shared/PageHeader';
import { IconBubble } from '@/components/shared/PageKit';

const ITEMS = [
  { to: '/doctors', title: 'nav.doctors', body: 'landing.svc.doctors', icon: Stethoscope },
  { to: '/hospitals', title: 'nav.hospitals', body: 'landing.svc.hospitals', icon: Hospital },
  { to: '/clinics', title: 'nav.clinics', body: 'landing.svc.clinics', icon: Building2 },
  { to: '/labs', title: 'nav.labs', body: 'landing.svc.labs', icon: FlaskConical },
  { to: '/pharmacies', title: 'nav.pharmacies', body: 'landing.svc.pharmacies', icon: Pill },
  { to: '/emergency', title: 'nav.emergency', body: 'landing.svc.emergency', icon: Siren },
];

export function ServicesPage() {
  const { t } = useI18n();
  return (
    <div className="container-page py-10">
      <PageHeader title={t('landing.servicesTitle')} subtitle={t('landing.servicesSub')} />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map((s, i) => {
          const featured = i === 0;
          return (
            <Link key={s.to} to={s.to} className="group">
              <Card
                className={cn(
                  'lift h-full p-6',
                  featured && 'border-transparent bg-gradient-to-br from-brand-600 to-brand-800 text-white',
                )}
              >
                <IconBubble icon={s.icon} tone={featured ? 'onDark' : 'primary'} />
                <h2 className={cn('mt-4 text-lg font-semibold', featured ? 'text-white' : 'text-brand-800')}>{t(s.title)}</h2>
                <p className={cn('mt-1.5 text-sm', featured ? 'text-white/80' : 'text-ink-muted')}>{t(s.body)}</p>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
