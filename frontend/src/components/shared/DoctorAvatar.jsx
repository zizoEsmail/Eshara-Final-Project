import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/components/ui';

// Portrait photos live in src/assets/doctors/doctor-<id>.webp (fictional doctors, illustrative photos).
// A doctor without a photo — e.g. one who registered through the site — shows initials instead.
const PHOTOS = Object.fromEntries(
  Object.entries(import.meta.glob('@/assets/doctors/doctor-*.webp', { eager: true, import: 'default' })).map(([path, src]) => [
    Number(/doctor-(\d+)\.webp$/.exec(path)[1]),
    src,
  ]),
);
export const doctorPhoto = (id) => PHOTOS[id];

export const initialsOf = (name) =>
  String(name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('');

/** Doctor photo (or initials) in a rounded square. */
export function DoctorAvatar({ d, size = 'md', morph = false, className }) {
  const { l } = useI18n();
  const src = doctorPhoto(d.id);
  const box = cn('shrink-0 overflow-hidden rounded-2xl', size === 'lg' ? 'h-24 w-24 text-3xl' : 'h-16 w-16 text-xl', className);
  const style = morph ? { viewTransitionName: `doctor-${d.id}` } : undefined;
  if (src)
    return (
      <div style={style} className={cn(box, 'bg-brand-50 ring-1 ring-white')} aria-hidden>
        <img src={src} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" />
      </div>
    );
  return (
    <div
      style={style}
      className={cn(box, 'grid place-items-center font-bold', d.gender === 'female' ? 'bg-teal-50 text-teal-700' : 'bg-brand-50 text-brand-700')}
      aria-hidden
    >
      {initialsOf(l(d.name))}
    </div>
  );
}
