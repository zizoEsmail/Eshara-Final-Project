import { BadgeCheck, Banknote, Languages, Lock, MapPinned } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { Card } from '@/components/ui';
import { PageHeader } from '@/components/shared/PageHeader';
import { CardTitle, FeatureCard, IconBubble } from '@/components/shared/PageKit';

export function AboutPage() {
  const { t } = useI18n();
  const principles = [
    { icon: BadgeCheck, k: t('about.p1') },
    { icon: Banknote, k: t('about.p2') },
    { icon: Lock, k: t('about.p3') },
    { icon: Languages, k: t('about.p4') },
  ];
  return (
    <div className="container-page py-10">
      <PageHeader title={t('about.title')} subtitle={t('brand.tagline')} />
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <FeatureCard bodyClassName="p-6">
          <IconBubble icon={MapPinned} tone="onDark" />
          <p className="mt-4 text-lg leading-relaxed">{t('about.body1')}</p>
        </FeatureCard>
        <Card className="p-6 text-ink-soft leading-relaxed">{t('about.body2')}</Card>
        <Card className="p-6 text-ink-soft leading-relaxed">{t('about.body3')}</Card>
      </div>
      <CardTitle title={t('about.principles')} className="mb-3 mt-10" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {principles.map((p) => (
          <Card key={p.k} className="flex items-center gap-3 p-4">
            <IconBubble icon={p.icon} tone="primary" />
            <span className="font-semibold text-brand-800">{p.k}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
