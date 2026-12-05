import { Star } from 'lucide-react';
import { cn } from './cn';

export function StarInput({ value, onChange, label }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} onClick={() => onChange(n)} className="p-0.5" aria-label={String(n)}>
          <Star className={cn('h-7 w-7 transition', n <= value ? 'fill-amber-400 text-amber-400' : 'text-line')} />
        </button>
      ))}
    </div>
  );
}
