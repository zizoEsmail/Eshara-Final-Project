import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { contactService } from '@/services/endpoints/contact';
import { Button, Card, ErrorState, Input, Select, Textarea } from '@/components/ui';
import { PageHeader } from '@/components/shared/PageHeader';
import { CardTitle, FeatureCard, IconBubble } from '@/components/shared/PageKit';

const schema = z.object({
  name: z.string().trim().min(3, 'auth.v.name'),
  email: z.string().trim().email('auth.v.email'),
  topic: z.enum(['general', 'booking', 'provider', 'technical']),
  message: z.string().trim().min(10, 'contact.v.message'),
});

export function ContactPage() {
  const { t, l } = useI18n();
  const { user } = useAuth();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: user ? l(user.fullName) : '', email: user?.email ?? '', topic: 'general', message: '' },
  });
  const err = (k) => (k ? t(k) : undefined);

  const onSubmit = handleSubmit(async (v) => {
    setError(false);
    try {
      await contactService.send(v);
      setSent(true);
      reset({ ...v, message: '' });
    } catch {
      setError(true);
    }
  });

  const info = [
    { icon: Phone, label: t('common.phone'), value: '040 333 4400', href: 'tel:0403334400', ltr: true },
    { icon: Mail, label: t('auth.email'), value: 'support@hakeem.app', href: 'mailto:support@hakeem.app', ltr: true },
    { icon: MapPin, label: t('common.address'), value: t('contact.address') },
    { icon: Clock, label: t('contact.hoursLabel'), value: t('contact.hours') },
  ];

  return (
    <div className="container-page py-10">
      <PageHeader title={t('contact.title')} subtitle={t('contact.sub')} />
      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <FeatureCard bodyClassName="grid gap-4 p-6">
          {info.map((i) => (
            <div key={i.label} className="flex items-start gap-3">
              <IconBubble icon={i.icon} tone="onDark" />
              <div className="min-w-0">
                <p className="text-xs text-white/70">{i.label}</p>
                {i.href ? (
                  <a href={i.href} className="font-semibold hover:underline" dir={i.ltr ? 'ltr' : undefined}>{i.value}</a>
                ) : (
                  <p className="font-semibold">{i.value}</p>
                )}
              </div>
            </div>
          ))}
        </FeatureCard>

        <Card className="p-6">
          <CardTitle title={t('contact.formTitle')} />
          {sent ? (
            <div className="grid place-items-center py-12 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-success/10 text-success"><CheckCircle2 className="h-7 w-7" /></span>
              <p className="mt-4 text-lg font-semibold text-brand-800">{t('contact.sentTitle')}</p>
              <p className="mt-1 text-sm text-ink-muted">{t('contact.sentBody')}</p>
              <Button variant="outline" className="mt-5" onClick={() => setSent(false)}>{t('contact.another')}</Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="mt-4 grid gap-4" noValidate>
              {error && <ErrorState message={t('errors.generic')} />}
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label={t('contact.name')} error={err(errors.name?.message)} {...register('name')} />
                <Input label={t('auth.email')} type="email" dir="ltr" error={err(errors.email?.message)} {...register('email')} />
              </div>
              <Select label={t('contact.topic')} {...register('topic')}>
                {['general', 'booking', 'provider', 'technical'].map((k) => (
                  <option key={k} value={k}>{t(`contact.topics.${k}`)}</option>
                ))}
              </Select>
              <Textarea label={t('contact.message')} rows={5} error={err(errors.message?.message)} {...register('message')} />
              <div className="flex justify-end">
                <Button type="submit" loading={isSubmitting} icon={<Send className="h-4 w-4 rtl:-scale-x-100" />}>{t('contact.send')}</Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
