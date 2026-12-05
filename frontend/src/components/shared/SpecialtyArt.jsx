/**
 * Small illustrated scenes, one per specialty (original SVG in the brand palette).
 * Used as the "photo" area of specialty cards.
 */
import { useId } from 'react';

/** Real photos dropped into src/assets/specialties/<slug>.(jpg|png|webp) replace the drawings automatically. */
const PHOTOS = import.meta.glob('../../assets/specialties/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' });
export const SPECIALTY_SLUG = {
  Cardiology: 'cardiology',
  Pediatrics: 'pediatrics',
  'Internal Medicine': 'internal-medicine',
  Dermatology: 'dermatology',
  Orthopedics: 'orthopedics',
  'Obstetrics & Gynecology': 'obgyn',
  ENT: 'ent',
  Ophthalmology: 'ophthalmology',
  Dentistry: 'dentistry',
  Neurology: 'neurology',
  Urology: 'urology',
  Endocrinology: 'endocrinology',
  'Chest Diseases': 'chest',
  Psychiatry: 'psychiatry',
  'General Surgery': 'general-surgery',
};
const photoFor = (name) => {
  const slug = SPECIALTY_SLUG[name];
  if (!slug) return undefined;
  const key = Object.keys(PHOTOS).find((k) => k.split('/').pop().replace(/\.\w+$/, '') === slug);
  return key ? PHOTOS[key] : undefined;
};

const C = { navy: '#03045E', blue: '#0077B6', sky: '#00B4D8', light: '#90E0EF', pale: '#CAF0F8', white: '#FFFFFF' };

function Defs({ id }) {
  return (
    <defs>
      <linearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#F4FBFE" />
        <stop offset="1" stopColor="#CDEBF6" />
      </linearGradient>
      <radialGradient id={`${id}glow`} cx="0.5" cy="0.45" r="0.55">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}main`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#48CAE4" />
        <stop offset="0.55" stopColor="#0096C7" />
        <stop offset="1" stopColor="#0077B6" />
      </linearGradient>
      <linearGradient id={`${id}deep`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#0077B6" />
        <stop offset="1" stopColor="#03045E" />
      </linearGradient>
      <linearGradient id={`${id}white`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#DCE8F2" />
      </linearGradient>
      <linearGradient id={`${id}warm`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#F3D9C2" />
        <stop offset="1" stopColor="#D9AE8C" />
      </linearGradient>
    </defs>
  );
}

/* Each scene draws inside a 200×120 box. u(n) → url(#id+n) */
const SCENES = {
  Cardiology: (u) => (
    <>
      <path d="M100 98 C60 74 52 50 64 38 C76 26 92 32 100 44 C108 32 124 26 136 38 C148 50 140 74 100 98 Z" fill={u('main')} />
      <path d="M76 42 C70 46 68 54 72 60" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.7" />
      <polyline points="10,70 62,70 72,54 84,88 96,40 108,78 116,70 190,70" fill="none" stroke={C.navy} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
    </>
  ),
  Pediatrics: (u) => (
    <>
      <circle cx="78" cy="44" r="11" fill={u('warm')} />
      <circle cx="122" cy="44" r="11" fill={u('warm')} />
      <circle cx="100" cy="58" r="26" fill={u('warm')} />
      <ellipse cx="100" cy="92" rx="30" ry="20" fill={u('warm')} />
      <ellipse cx="100" cy="66" rx="10" ry="7" fill="#F7E6D6" />
      <circle cx="91" cy="54" r="3" fill={C.navy} />
      <circle cx="109" cy="54" r="3" fill={C.navy} />
      <circle cx="100" cy="64" r="3" fill="#6B4A36" />
      <rect x="82" y="78" width="36" height="8" rx="4" fill={C.sky} />
      <circle cx="152" cy="94" r="14" fill={u('main')} />
      <path d="M140 90 Q152 84 164 90" stroke="#fff" strokeWidth="3" fill="none" />
      <rect x="34" y="84" width="22" height="22" rx="4" fill={C.light} />
      <text x="45" y="100" textAnchor="middle" fontSize="13" fontWeight="700" fill={C.navy}>A</text>
    </>
  ),
  'Internal Medicine': (u) => (
    <>
      <rect x="58" y="22" width="84" height="88" rx="8" fill={u('white')} stroke="#D6E4EF" />
      <rect x="84" y="16" width="32" height="12" rx="4" fill={C.blue} />
      {[44, 56, 68].map((y) => (
        <rect key={y} x="70" y={y} width={y === 68 ? 36 : 58} height="5" rx="2.5" fill="#C9DCEA" />
      ))}
      <path d="M46 30 C36 60 46 84 72 92 C94 98 112 90 118 74" stroke={C.navy} strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="122" cy="68" r="12" fill={u('main')} stroke={C.navy} strokeWidth="3" />
      <circle cx="46" cy="28" r="4" fill={C.navy} />
    </>
  ),
  Dermatology: (u) => (
    <>
      <rect x="62" y="56" width="58" height="46" rx="10" fill={u('white')} stroke="#D6E4EF" />
      <rect x="62" y="48" width="58" height="14" rx="6" fill={u('main')} />
      <rect x="72" y="70" width="38" height="16" rx="4" fill={C.pale} />
      <rect x="132" y="34" width="20" height="68" rx="8" fill={u('white')} stroke="#D6E4EF" />
      <rect x="136" y="22" width="12" height="14" rx="3" fill={C.blue} />
      <path d="M142 16 h14" stroke={C.blue} strokeWidth="4" strokeLinecap="round" />
      {[[44, 40, 7], [36, 66, 5], [50, 84, 4]].map(([x, y, r]) => (
        <path key={x} d={`M${x} ${y - r * 1.6} C${x + r} ${y - r * 0.2} ${x + r} ${y + r} ${x} ${y + r} C${x - r} ${y + r} ${x - r} ${y - r * 0.2} ${x} ${y - r * 1.6} Z`} fill={u('main')} opacity="0.85" />
      ))}
    </>
  ),
  Orthopedics: (u) => (
    <>
      <rect x="40" y="14" width="120" height="92" rx="10" fill={u('deep')} />
      <rect x="40" y="14" width="120" height="92" rx="10" fill="#fff" opacity="0.06" />
      <g fill="#E8F6FC" opacity="0.92">
        <path d="M92 24 c-8 -2 -12 8 -6 12 l2 30 c-6 4 -2 14 6 12 c8 2 12 -8 6 -12 l-2 -30 c6 -4 2 -14 -6 -12 z" />
        <path d="M104 62 c-6 -4 -14 2 -10 8 l6 22 c-4 6 4 12 10 8 c6 2 10 -6 6 -10 l-6 -22 c4 -6 -2 -10 -6 -6 z" opacity="0.85" />
      </g>
      <circle cx="98" cy="64" r="9" fill="none" stroke={C.sky} strokeWidth="2" strokeDasharray="3 3" />
      <rect x="128" y="22" width="22" height="6" rx="3" fill={C.sky} opacity="0.7" />
    </>
  ),
  'Obstetrics & Gynecology': (u) => (
    <>
      <rect x="34" y="18" width="132" height="84" rx="12" fill={u('deep')} />
      <path d="M58 92 L100 30 L142 92 Z" fill="#0B2A6B" opacity="0.9" />
      <path d="M88 76 C80 70 82 56 94 54 C104 52 112 60 110 70 C116 72 116 82 108 84 C102 86 96 82 92 80 Z" fill={C.light} opacity="0.9" />
      <circle cx="98" cy="60" r="7" fill={C.pale} />
      <path d="M150 36 C146 32 140 34 140 39 C140 44 150 50 150 50 C150 50 160 44 160 39 C160 34 154 32 150 36 Z" fill="#FF7A9A" />
      <rect x="44" y="26" width="26" height="4" rx="2" fill={C.sky} />
    </>
  ),
  ENT: (u) => (
    <>
      <path d="M96 20 C70 20 58 40 60 60 C62 76 72 80 74 92 C76 104 90 108 98 100 C104 94 100 86 106 80 C118 70 128 60 126 44 C124 28 112 20 96 20 Z" fill={u('warm')} />
      <path d="M84 48 C86 36 106 34 108 46 C110 56 98 60 96 68 C94 76 100 80 94 86" stroke="#B88A6A" strokeWidth="5" fill="none" strokeLinecap="round" />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${140 + i * 12} ${40 - i * 6} Q${152 + i * 14} 60 ${140 + i * 12} ${80 + i * 6}`} stroke={C.blue} strokeWidth="4" fill="none" strokeLinecap="round" opacity={1 - i * 0.25} />
      ))}
    </>
  ),
  Ophthalmology: (u) => (
    <>
      <rect x="22" y="14" width="64" height="92" rx="6" fill={u('white')} stroke="#D6E4EF" />
      {[[54, 40, 22], [44, 64, 14], [62, 64, 14], [40, 84, 9], [54, 84, 9], [68, 84, 9]].map(([x, y, s], i) => (
        <text key={i} x={x} y={y} textAnchor="middle" fontSize={s} fontWeight="800" fill={C.navy}>E</text>
      ))}
      <path d="M100 62 Q138 28 176 62 Q138 96 100 62 Z" fill="#fff" stroke={C.navy} strokeWidth="3" />
      <circle cx="138" cy="62" r="17" fill={u('main')} />
      <circle cx="138" cy="62" r="8" fill={C.navy} />
      <circle cx="132" cy="56" r="4" fill="#fff" />
    </>
  ),
  Dentistry: (u) => (
    <>
      <path d="M72 30 C84 18 96 30 100 30 C104 30 116 18 128 30 C140 42 132 64 128 78 C124 94 120 104 112 102 C104 100 106 78 100 78 C94 78 96 100 88 102 C80 104 76 94 72 78 C68 64 60 42 72 30 Z" fill={u('white')} stroke="#BFD6E6" strokeWidth="2" />
      <path d="M80 38 C78 46 80 54 82 58" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M146 28 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 z" fill={C.sky} />
      <path d="M50 70 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z" fill={C.light} />
      <rect x="138" y="70" width="44" height="8" rx="4" fill={u('main')} transform="rotate(-30 160 74)" />
    </>
  ),
  Neurology: (u) => (
    <>
      <path d="M100 26 C84 18 62 24 58 42 C46 46 44 64 54 72 C52 86 66 96 80 92 C88 100 100 98 100 90 Z" fill={u('main')} />
      <path d="M100 26 C116 18 138 24 142 42 C154 46 156 64 146 72 C148 86 134 96 120 92 C112 100 100 98 100 90 Z" fill={u('deep')} />
      <path d="M72 44 C80 40 86 48 80 54 M66 66 C76 62 82 70 76 76 M124 44 C118 40 112 48 118 54 M132 66 C124 62 118 70 124 76" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.75" />
      {[[30, 30], [170, 34], [26, 92], [174, 90]].map(([x, y]) => (
        <g key={x}>
          <line x1={x} y1={y} x2={x < 100 ? 60 : 140} y2="60" stroke={C.sky} strokeWidth="2" opacity="0.6" />
          <circle cx={x} cy={y} r="5" fill={C.sky} />
        </g>
      ))}
    </>
  ),
  Urology: (u) => (
    <>
      <path d="M78 26 C58 24 48 44 52 62 C56 82 72 92 84 84 C92 78 86 70 90 62 C94 52 98 44 92 34 C88 28 84 26 78 26 Z" fill={u('main')} />
      <path d="M122 26 C142 24 152 44 148 62 C144 82 128 92 116 84 C108 78 114 70 110 62 C106 52 102 44 108 34 C112 28 116 26 122 26 Z" fill={u('main')} />
      <path d="M88 60 C96 64 96 80 98 104 M112 60 C104 64 104 80 102 104" stroke={C.navy} strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M64 40 C60 48 60 56 62 62" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.7" />
    </>
  ),
  Endocrinology: (u) => (
    <>
      <rect x="54" y="22" width="62" height="86" rx="14" fill={u('white')} stroke="#C9DCEA" />
      <rect x="64" y="34" width="42" height="30" rx="5" fill={u('deep')} />
      <text x="85" y="55" textAnchor="middle" fontSize="15" fontWeight="700" fill={C.pale}>98</text>
      <circle cx="74" cy="82" r="6" fill={C.light} />
      <circle cx="96" cy="82" r="6" fill={C.light} />
      <rect x="116" y="58" width="40" height="8" rx="3" fill={C.blue} />
      <path d="M150 36 C156 44 160 50 160 56 C160 62 155 66 150 66 C145 66 140 62 140 56 C140 50 144 44 150 36 Z" fill="#E5484D" />
    </>
  ),
  'Chest Diseases': (u) => (
    <>
      <path d="M100 18 V52" stroke={C.navy} strokeWidth="5" strokeLinecap="round" />
      <path d="M100 52 C92 54 88 58 84 62 M100 52 C108 54 112 58 116 62" stroke={C.navy} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M86 40 C64 36 46 60 48 84 C50 100 70 104 82 98 C90 94 90 82 90 70 C90 58 92 46 86 40 Z" fill={u('main')} />
      <path d="M114 40 C136 36 154 60 152 84 C150 100 130 104 118 98 C110 94 110 82 110 70 C110 58 108 46 114 40 Z" fill={u('main')} />
      <path d="M62 58 C58 68 58 78 62 86" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.7" />
    </>
  ),
  Psychiatry: (u) => (
    <>
      <path d="M70 104 V88 C56 82 50 66 54 50 C58 30 76 18 96 20 C118 22 132 40 130 60 L140 74 L130 76 V88 C130 96 122 98 110 96 V104 Z" fill={u('main')} />
      <path d="M96 40 C90 34 80 38 82 46 C84 54 96 60 96 60 C96 60 108 54 110 46 C112 38 102 34 96 40 Z" fill="#fff" />
      <rect x="140" y="26" width="40" height="24" rx="10" fill={u('white')} stroke="#C9DCEA" />
      <path d="M150 50 l-4 8 l10 -8" fill={u('white')} />
      {[152, 160, 168].map((x) => (
        <circle key={x} cx={x} cy="38" r="2.5" fill={C.blue} />
      ))}
    </>
  ),
  'General Surgery': (u) => (
    <>
      <ellipse cx="100" cy="30" rx="54" ry="16" fill={u('white')} stroke="#C9DCEA" />
      <ellipse cx="100" cy="32" rx="40" ry="9" fill="#FFF8D6" />
      {[80, 100, 120].map((x) => (
        <circle key={x} cx={x} cy="32" r="5" fill="#FFE9A8" />
      ))}
      <path d="M100 14 V4" stroke="#9AA6B4" strokeWidth="4" />
      <path d="M100 46 L60 104 H140 Z" fill="#FFFFFF" opacity="0.55" />
      <g transform="rotate(-25 100 86)">
        <rect x="58" y="82" width="56" height="8" rx="3" fill={u('deep')} />
        <path d="M114 82 h34 l-6 8 h-28 z" fill="#C9D5E1" />
      </g>
    </>
  ),
};

export function SpecialtyArt({ name, className }) {
  const id = useId().replace(/:/g, '');
  const photo = photoFor(name);
  if (photo) return <img src={photo} alt="" loading="lazy" className={`${className ?? ''} object-cover`} />;
  const u = (n) => `url(#${id}${n})`;
  const scene = SCENES[name] ?? SCENES['Internal Medicine'];
  return (
    <svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <Defs id={id} />
      <rect width="200" height="120" fill={u('bg')} />
      <circle cx="100" cy="60" r="70" fill={u('glow')} />
      <circle cx="18" cy="16" r="26" fill="#fff" opacity="0.45" />
      <circle cx="186" cy="110" r="30" fill={C.light} opacity="0.25" />
      {scene(u)}
    </svg>
  );
}
