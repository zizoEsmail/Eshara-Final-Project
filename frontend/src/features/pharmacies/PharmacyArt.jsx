/**
 * Glassy medical illustrations drawn in SVG with the brand palette
 * (#03045E · #0077B6 · #00B4D8 · #90E0EF · #CAF0F8). Decorative only.
 */
import { useId } from 'react';

/** A glass-and-liquid capsule, tilted, with a highlight and floating bubbles. */
export function Capsule({ className }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 420 300" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#E9F9FC" stopOpacity="0.6" />
          <stop offset="1" stopColor="#CAF0F8" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={`${id}liquid`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#00B4D8" />
          <stop offset="0.5" stopColor="#0077B6" />
          <stop offset="1" stopColor="#03045E" />
        </linearGradient>
        <linearGradient id={`${id}shine`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}shadow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#0077B6" stopOpacity="0.35" />
          <stop offset="1" stopColor="#0077B6" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}clip`}>
          <rect x="40" y="95" width="340" height="120" rx="60" />
        </clipPath>
      </defs>
      <ellipse cx="210" cy="272" rx="170" ry="16" fill={`url(#${id}shadow)`} />
      <g transform="rotate(-24 210 155)">
        {/* shell */}
        <rect x="40" y="95" width="340" height="120" rx="60" fill={`url(#${id}glass)`} stroke="#FFFFFF" strokeWidth="3" />
        {/* liquid half with a wavy surface */}
        <g clipPath={`url(#${id}clip)`}>
          <path d="M210 95 H380 V215 H210 Z" fill={`url(#${id}liquid)`} opacity="0.95" />
          <path d="M40 150 C90 138 130 162 180 150 S260 140 210 150 V215 H40 Z" fill="#00B4D8" opacity="0.35" />
          <circle cx="300" cy="140" r="6" fill="#FFFFFF" opacity="0.55" />
          <circle cx="330" cy="175" r="4" fill="#FFFFFF" opacity="0.45" />
          <circle cx="262" cy="185" r="3" fill="#FFFFFF" opacity="0.5" />
          <rect x="40" y="105" width="340" height="18" rx="9" fill={`url(#${id}shine)`} opacity="0.85" />
        </g>
        {/* seam */}
        <line x1="210" y1="96" x2="210" y2="214" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="3" />
        <rect x="40" y="95" width="340" height="120" rx="60" fill="none" stroke="#90E0EF" strokeOpacity="0.6" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

/** Ball-and-stick molecule with glass atoms. */
export function Molecule({ className, variant = 'a' }) {
  const id = useId().replace(/:/g, '');
  const shapes = {
    a: { atoms: [[60, 60, 20], [20, 25, 12], [108, 30, 13], [100, 102, 14], [25, 100, 11]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]] },
    b: { atoms: [[40, 40, 14], [90, 60, 18], [140, 40, 12], [100, 110, 13], [55, 100, 10]], bonds: [[0, 1], [1, 2], [1, 3], [3, 4]] },
  }[variant];
  return (
    <svg viewBox="0 0 160 130" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}atom`} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.45" stopColor="#CAF0F8" />
          <stop offset="1" stopColor="#00B4D8" />
        </radialGradient>
      </defs>
      {shapes.bonds.map(([a, b]) => (
        <line
          key={`${a}-${b}`}
          x1={shapes.atoms[a][0]}
          y1={shapes.atoms[a][1]}
          x2={shapes.atoms[b][0]}
          y2={shapes.atoms[b][1]}
          stroke="#90E0EF"
          strokeWidth="5"
          strokeLinecap="round"
        />
      ))}
      {shapes.atoms.map(([x, y, r]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={r} fill={`url(#${id}atom)`} stroke="#FFFFFF" strokeWidth="1.5" />
          <circle cx={x - r / 3} cy={y - r / 3} r={r / 4} fill="#FFFFFF" opacity="0.8" />
        </g>
      ))}
    </svg>
  );
}

/** Medicine bottle with tablets (card art). */
export function Bottle({ className }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 200 120" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0077B6" />
          <stop offset="0.45" stopColor="#00B4D8" />
          <stop offset="1" stopColor="#03045E" />
        </linearGradient>
        <linearGradient id={`${id}cap`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#CAF0F8" />
        </linearGradient>
      </defs>
      <rect x="78" y="10" width="44" height="18" rx="5" fill={`url(#${id}cap)`} stroke="#FFFFFF" />
      <rect x="70" y="26" width="60" height="84" rx="14" fill={`url(#${id}b)`} />
      <rect x="78" y="52" width="44" height="30" rx="6" fill="#FFFFFF" opacity="0.92" />
      <path d="M100 58 v18 M91 67 h18" stroke="#0077B6" strokeWidth="5" strokeLinecap="round" />
      <rect x="76" y="32" width="8" height="70" rx="4" fill="#FFFFFF" opacity="0.35" />
      {[[34, 92], [48, 104], [150, 96], [166, 86], [158, 108]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <ellipse cx={x} cy={y} rx="10" ry="6" fill="#FFFFFF" stroke="#90E0EF" strokeWidth="2" />
          <line x1={x - 6} y1={y} x2={x + 6} y2={y} stroke="#90E0EF" strokeWidth="1.5" />
        </g>
      ))}
    </svg>
  );
}

/** Two glass vials (card art). */
export function Vials({ className }) {
  const id = useId().replace(/:/g, '');
  const vial = (x, h, o) => (
    <g opacity={o}>
      <rect x={x + 6} y={110 - h - 12} width="28" height="12" rx="3" fill="#0077B6" />
      <rect x={x} y={110 - h} width="40" height={h} rx="8" fill="#FFFFFF" fillOpacity="0.7" stroke="#FFFFFF" strokeWidth="2" />
      <rect x={x + 2} y={110 - h * 0.55} width="36" height={h * 0.55 - 2} rx="6" fill={`url(#${id}l)`} />
      <rect x={x + 6} y={110 - h + 6} width="5" height={h - 14} rx="2.5" fill="#FFFFFF" opacity="0.8" />
    </g>
  );
  return (
    <svg viewBox="0 0 200 120" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#00B4D8" />
          <stop offset="1" stopColor="#0077B6" />
        </linearGradient>
      </defs>
      {vial(40, 60, 0.55)}
      {vial(120, 60, 0.55)}
      {vial(78, 84, 1)}
    </svg>
  );
}

/** Double helix (CTA art). */
export function Helix({ className }) {
  const pts = Array.from({ length: 14 }, (_, i) => i);
  return (
    <svg viewBox="0 0 140 260" className={className} aria-hidden>
      {pts.map((i) => {
        const y = 12 + i * 17.5;
        const s = Math.sin(i * 0.7);
        const x1 = 70 + 46 * s;
        const x2 = 70 - 46 * s;
        return (
          <g key={i}>
            <line x1={x1} y1={y} x2={x2} y2={y} stroke="#90E0EF" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
            <circle cx={x1} cy={y} r="7" fill="#0077B6" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx={x2} cy={y} r="7" fill="#00B4D8" stroke="#FFFFFF" strokeWidth="2" />
          </g>
        );
      })}
    </svg>
  );
}
