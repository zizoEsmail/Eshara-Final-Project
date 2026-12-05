/** Original SVG: a modern glass hospital building under a bright sky (brand palette). */
import { useId } from 'react';

export function HospitalBuilding({ className }) {
  const id = useId().replace(/:/g, '');
  const u = (n) => `url(#${id}${n})`;
  const winCols = (x0, n, w, gap) => Array.from({ length: n }, (_, i) => x0 + i * (w + gap));
  return (
    <svg viewBox="0 0 640 440" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7CC8EA" />
          <stop offset="0.6" stopColor="#CAF0F8" />
          <stop offset="1" stopColor="#EEF9FC" />
        </linearGradient>
        <linearGradient id={`${id}wall`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DCE7F1" />
        </linearGradient>
        <linearGradient id={`${id}wallSide`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#C9D8E6" />
          <stop offset="1" stopColor="#E7EFF6" />
        </linearGradient>
        <linearGradient id={`${id}glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5FB4DE" />
          <stop offset="0.5" stopColor="#2B7DB8" />
          <stop offset="1" stopColor="#0B4C8C" />
        </linearGradient>
        <linearGradient id={`${id}glassLight`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9ED8F0" />
          <stop offset="1" stopColor="#3E8EC4" />
        </linearGradient>
        <linearGradient id={`${id}road`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E3EBF2" />
          <stop offset="1" stopColor="#C8D6E3" />
        </linearGradient>
        <radialGradient id={`${id}sun`} cx="0.82" cy="0.05" r="0.6">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}soft`}>
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <rect width="640" height="440" fill={u('sky')} />
      <rect width="640" height="440" fill={u('sun')} />
      {/* clouds */}
      <g fill="#FFFFFF" opacity="0.9" filter={u('soft')}>
        <ellipse cx="120" cy="70" rx="70" ry="18" />
        <ellipse cx="170" cy="60" rx="50" ry="16" />
        <ellipse cx="470" cy="40" rx="80" ry="16" />
      </g>

      {/* main tower */}
      <rect x="250" y="70" width="230" height="280" fill={u('wall')} />
      <rect x="480" y="90" width="60" height="260" fill={u('wallSide')} />
      {/* glass curtain wall */}
      {[0, 1, 2, 3, 4, 5, 6].map((r) => (
        <g key={r}>
          {winCols(268, 5, 34, 6).map((x, c) => (
            <rect key={c} x={x} y={150 + r * 26} width="34" height="20" rx="2" fill={c % 2 ? u('glass') : u('glassLight')} />
          ))}
        </g>
      ))}
      {[0, 1, 2, 3, 4, 5, 6].map((r) => (
        <rect key={r} x="490" y={160 + r * 26} width="40" height="18" rx="2" fill={u('glass')} opacity="0.85" />
      ))}
      {/* sign: medical cross */}
      <rect x="292" y="92" width="146" height="44" rx="10" fill="#FFFFFF" stroke="#DCE7F1" />
      <g transform="translate(318 101)">
        <rect x="9" y="0" width="8" height="26" rx="2" fill="#0077B6" />
        <rect x="0" y="9" width="26" height="8" rx="2" fill="#0077B6" />
      </g>
      <rect x="354" y="104" width="68" height="7" rx="3.5" fill="#03045E" />
      <rect x="354" y="117" width="48" height="6" rx="3" fill="#0077B6" />

      {/* low wing */}
      <rect x="60" y="210" width="200" height="140" fill={u('wall')} />
      {[0, 1, 2].map((r) => (
        <g key={r}>
          {winCols(74, 5, 30, 8).map((x, c) => (
            <rect key={c} x={x} y={228 + r * 34} width="30" height="24" rx="2" fill={(r + c) % 2 ? u('glass') : u('glassLight')} />
          ))}
        </g>
      ))}
      <rect x="60" y="204" width="200" height="8" fill="#FFFFFF" />

      {/* entrance canopy */}
      <path d="M300 296 h190 l14 16 h-218 z" fill="#FFFFFF" stroke="#DCE7F1" />
      <rect x="318" y="312" width="150" height="38" fill={u('glass')} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={326 + i * 36} y="316" width="28" height="34" fill="#9ED8F0" opacity="0.55" />
      ))}
      <rect x="312" y="312" width="6" height="38" fill="#DCE7F1" />
      <rect x="468" y="312" width="6" height="38" fill="#DCE7F1" />

      {/* ground, lawn and road */}
      <rect x="0" y="350" width="640" height="90" fill={u('road')} />
      <path d="M0 350 H640 V362 H0 Z" fill="#A9D9A0" opacity="0.8" />
      <path d="M0 400 C200 380 420 380 640 398 V440 H0 Z" fill="#F4F8FB" />

      {/* trees */}
      {[[40, 330, 34], [228, 334, 26], [560, 326, 38], [610, 338, 26]].map(([x, y, r]) => (
        <g key={x}>
          <rect x={x - 3} y={y} width="6" height="24" fill="#6B7E6A" />
          <circle cx={x} cy={y - r * 0.4} r={r} fill="#5FAF6B" />
          <circle cx={x - r * 0.35} cy={y - r * 0.7} r={r * 0.55} fill="#7CC489" />
        </g>
      ))}

      {/* ambulance */}
      <g transform="translate(120 360)">
        <rect x="0" y="0" width="74" height="34" rx="6" fill="#FFFFFF" stroke="#D0DCE7" />
        <path d="M74 10 h16 l12 12 v12 h-28 z" fill="#FFFFFF" stroke="#D0DCE7" />
        <rect x="78" y="13" width="12" height="9" rx="1.5" fill="#5FB4DE" />
        <rect x="0" y="20" width="102" height="5" fill="#C23B3B" />
        <rect x="28" y="5" width="5" height="14" rx="1" fill="#C23B3B" />
        <rect x="23.5" y="9.5" width="14" height="5" rx="1" fill="#C23B3B" />
        <rect x="30" y="-6" width="16" height="6" rx="2" fill="#0077B6" />
        <circle cx="20" cy="36" r="7" fill="#1E232C" />
        <circle cx="84" cy="36" r="7" fill="#1E232C" />
      </g>
    </svg>
  );
}
