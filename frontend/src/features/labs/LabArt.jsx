/** Original SVG lab illustrations in the brand palette. Decorative only. */
import { useId } from 'react';


/**
 * Lab bench scene, drawn to feel like a bright lab photo: blurred shelves behind (depth of field),
 * a white microscope with black optics, a test-tube rack, flasks and a petri dish on a glossy bench.
 */
export function LabScene({ className }) {
  const id = useId().replace(/:/g, '');
  const u = (n) => `url(#${id}${n})`;
  const tubes = [0, 1, 2, 3, 4, 5];
  return (
    <svg viewBox="0 0 520 480" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F4FBFE" />
          <stop offset="0.55" stopColor="#DDEFF8" />
          <stop offset="1" stopColor="#C6E2F1" />
        </linearGradient>
        <radialGradient id={`${id}bloom`} cx="0.15" cy="0.1" r="0.7">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}bench`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DCEAF4" />
        </linearGradient>
        <linearGradient id={`${id}white`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.6" stopColor="#F1F5F9" />
          <stop offset="1" stopColor="#C9D5E1" />
        </linearGradient>
        <linearGradient id={`${id}whiteV`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#CCD8E4" />
        </linearGradient>
        <linearGradient id={`${id}black`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3A404C" />
          <stop offset="0.45" stopColor="#14171E" />
          <stop offset="1" stopColor="#262B35" />
        </linearGradient>
        <linearGradient id={`${id}metal`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9AA6B4" />
          <stop offset="0.5" stopColor="#F2F5F8" />
          <stop offset="1" stopColor="#7D8896" />
        </linearGradient>
        <linearGradient id={`${id}liq`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#48CAE4" />
          <stop offset="0.5" stopColor="#0096C7" />
          <stop offset="1" stopColor="#0077B6" />
        </linearGradient>
        <linearGradient id={`${id}liqH`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0077B6" />
          <stop offset="0.35" stopColor="#48CAE4" />
          <stop offset="1" stopColor="#0077B6" />
        </linearGradient>
        <linearGradient id={`${id}glass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.75" />
          <stop offset="0.3" stopColor="#FFFFFF" stopOpacity="0.15" />
          <stop offset="0.8" stopColor="#FFFFFF" stopOpacity="0.1" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.6" />
        </linearGradient>
        <filter id={`${id}blur`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id={`${id}blurFar`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={`${id}shadow`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      {/* room */}
      <rect width="520" height="480" fill={u('bg')} />

      {/* shelves and bottles far behind, out of focus */}
      <g filter={u('blurFar')} opacity="0.85">
        <rect x="250" y="0" width="270" height="300" fill="#EAF5FB" />
        {[60, 150, 240].map((y, r) => (
          <g key={y}>
            <rect x="0" y={y} width="520" height="7" fill="#FFFFFF" />
            {Array.from({ length: 12 }, (_, i) => {
              const x = 14 + i * 43 + (r % 2) * 18;
              const h = 26 + ((i * 7 + r * 5) % 4) * 8;
              const blue = (i + r) % 3 === 0;
              return (
                <g key={i}>
                  <rect x={x} y={y - h} width="20" height={h} rx="5" fill={blue ? '#7CC6E6' : '#FFFFFF'} opacity={blue ? 0.8 : 0.9} />
                  <rect x={x + 5} y={y - h - 6} width="10" height="7" rx="2" fill={blue ? '#3A8FC4' : '#D6E4EF'} />
                </g>
              );
            })}
          </g>
        ))}
        <rect x="300" y="250" width="220" height="90" fill="#CFE6F2" opacity="0.6" />
      </g>
      <rect width="520" height="480" fill={u('bloom')} />

      {/* glossy bench */}
      <rect x="0" y="360" width="520" height="120" fill={u('bench')} />
      <rect x="0" y="358" width="520" height="4" fill="#FFFFFF" />

      {/* left foreground flask (soft focus) */}
      <g filter={u('blur')} opacity="0.85">
        <path d="M-10 300 h26 v40 l28 70 a10 10 0 0 1 -9 14 h-60 z" fill="#FFFFFF" fillOpacity="0.55" stroke="#FFFFFF" strokeWidth="2" />
        <path d="M-10 392 h48 l6 16 a8 8 0 0 1 -7 12 h-47 z" fill={u('liq')} opacity="0.7" />
      </g>

      {/* test-tube rack */}
      <ellipse cx="118" cy="402" rx="88" ry="10" fill="#7FA6C4" opacity="0.35" filter={u('shadow')} />
      <g>
        <rect x="38" y="250" width="8" height="148" rx="3" fill={u('whiteV')} />
        <rect x="190" y="250" width="8" height="148" rx="3" fill={u('whiteV')} />
        {tubes.map((i) => {
          const x = 52 + i * 23;
          const top = 214 + (i % 2) * 6;
          const lvl = 286 + ((i * 13) % 4) * 10;
          return (
            <g key={i}>
              <path d={`M${x} ${top} h16 v${392 - top - 8} a8 8 0 0 1 -16 0 z`} fill={u('glass')} stroke="#FFFFFF" strokeWidth="1.6" />
              <path d={`M${x + 1.5} ${lvl} h13 v${392 - lvl - 8} a6.5 6.5 0 0 1 -13 0 z`} fill={u('liqH')} />
              <ellipse cx={x + 8} cy={lvl} rx="6.5" ry="1.8" fill="#90E0EF" />
              <rect x={x + 3} y={top + 6} width="2.4" height={392 - top - 24} rx="1.2" fill="#FFFFFF" opacity="0.85" />
            </g>
          );
        })}
        <rect x="34" y="262" width="168" height="12" rx="4" fill={u('whiteV')} stroke="#E2ECF4" />
        <rect x="34" y="330" width="168" height="10" rx="4" fill={u('whiteV')} stroke="#E2ECF4" opacity="0.95" />
        <rect x="30" y="392" width="176" height="12" rx="4" fill={u('whiteV')} stroke="#E2ECF4" />
      </g>

      {/* erlenmeyer flask with blue liquid */}
      <g transform="translate(-16 0)">
      <ellipse cx="236" cy="420" rx="62" ry="9" fill="#7FA6C4" opacity="0.35" filter={u('shadow')} />
      <g>
        <path d="M222 268 h28 v50 l46 86 a10 10 0 0 1 -9 15 h-102 a10 10 0 0 1 -9 -15 l46 -86 z" fill={u('glass')} stroke="#FFFFFF" strokeWidth="2.5" />
        <path d="M196 372 h80 l20 32 a9 9 0 0 1 -8 13 h-104 a9 9 0 0 1 -8 -13 z" fill={u('liqH')} />
        <ellipse cx="236" cy="372" rx="40" ry="4" fill="#90E0EF" />
        <rect x="219" y="262" width="34" height="8" rx="3" fill="#FFFFFF" stroke="#DCE8F2" />
        <path d="M228 276 v44 l-36 70" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.9" />
        <circle cx="250" cy="392" r="3" fill="#FFFFFF" opacity="0.6" />
        <circle cx="262" cy="384" r="2" fill="#FFFFFF" opacity="0.6" />
      </g>
      </g>

      {/* microscope */}
      <ellipse cx="350" cy="430" rx="118" ry="14" fill="#5D84A6" opacity="0.4" filter={u('shadow')} />
      <g>
        {/* base */}
        <rect x="266" y="388" width="192" height="44" rx="18" fill={u('white')} />
        <rect x="270" y="412" width="184" height="18" rx="9" fill="#C9D5E1" opacity="0.7" />
        <rect x="280" y="392" width="132" height="5" rx="2.5" fill="#FFFFFF" />
        <ellipse cx="330" cy="392" rx="24" ry="6" fill="#1E232C" />
        <ellipse cx="330" cy="391" rx="15" ry="3.5" fill="#BDEBFA" />
        {/* arm */}
        <path
          d="M392 392 V300 C392 262 410 240 418 214 C426 188 420 162 400 146 L376 130 L360 152 L380 166 C392 176 394 192 388 210 C378 238 358 260 358 300 V392 Z"
          fill={u('white')}
          stroke="#E5ECF3"
        />
        <path d="M402 170 C410 190 404 214 396 232" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
        {/* coarse & fine focus knobs */}
        <circle cx="404" cy="328" r="26" fill={u('black')} />
        <circle cx="404" cy="328" r="26" fill="none" stroke="#4A5260" strokeWidth="3" strokeDasharray="2 3" />
        <circle cx="404" cy="328" r="11" fill="#2E343F" stroke="#5B6573" strokeWidth="1.5" />
        <circle cx="398" cy="321" r="4" fill="#FFFFFF" opacity="0.25" />
        {/* stage */}
        <path d="M252 298 L378 298 L396 312 L270 312 Z" fill="#2B313C" />
        <rect x="270" y="312" width="126" height="12" rx="2" fill={u('black')} />
        <rect x="284" y="300" width="32" height="3" rx="1.5" fill={u('metal')} />
        <rect x="336" y="300" width="32" height="3" rx="1.5" fill={u('metal')} />
        <rect x="300" y="296" width="52" height="4" rx="1" fill="#DDF4FB" opacity="0.8" />
        {/* condenser under the stage */}
        <rect x="312" y="324" width="34" height="22" rx="4" fill={u('black')} />
        <rect x="316" y="346" width="26" height="8" rx="3" fill="#3A404C" />
        {/* head */}
        <path d="M300 196 h64 c16 0 24 10 22 26 l-2 18 h-92 l-4 -22 c-2 -14 2 -22 12 -22 z" fill={u('white')} stroke="#E5ECF3" />
        <rect x="290" y="238" width="94" height="10" rx="5" fill="#B9C6D3" />
        {/* revolving nosepiece + objectives */}
        <ellipse cx="330" cy="252" rx="34" ry="9" fill={u('black')} />
        <g>
          <g transform="rotate(16 312 258)">
            <rect x="303" y="256" width="17" height="36" rx="3" fill={u('black')} />
            <rect x="303" y="270" width="17" height="4" fill={u('metal')} />
            <rect x="306" y="290" width="11" height="6" rx="2" fill="#2A2F39" />
          </g>
          <rect x="322" y="258" width="17" height="30" rx="3" fill={u('black')} />
          <rect x="322" y="268" width="17" height="4" fill={u('metal')} />
          <g transform="rotate(-16 348 258)">
            <rect x="340" y="256" width="17" height="26" rx="3" fill={u('black')} />
            <rect x="340" y="264" width="17" height="4" fill={u('metal')} />
          </g>
        </g>
        {/* inclined eyepiece tube */}
        <g transform="rotate(24 336 204)">
          <rect x="318" y="96" width="38" height="112" rx="12" fill={u('white')} stroke="#E5ECF3" />
          <rect x="322" y="100" width="6" height="100" rx="3" fill="#FFFFFF" />
          <rect x="320" y="58" width="34" height="46" rx="8" fill={u('black')} />
          <ellipse cx="337" cy="58" rx="17" ry="5" fill="#2E343F" />
          <ellipse cx="337" cy="58" rx="10" ry="3" fill="#0B0E13" />
          <rect x="320" y="96" width="34" height="5" fill="#C3CEDA" />
        </g>
      </g>

      {/* petri dish */}
      <g>
        <ellipse cx="214" cy="452" rx="64" ry="17" fill="#FFFFFF" fillOpacity="0.7" stroke="#FFFFFF" strokeWidth="2" />
        <ellipse cx="214" cy="449" rx="52" ry="11" fill={u('liqH')} opacity="0.55" />
        <ellipse cx="200" cy="445" rx="18" ry="3" fill="#FFFFFF" opacity="0.6" />
      </g>

      {/* right foreground beaker (soft focus) */}
      <g filter={u('blur')} opacity="0.8">
        <path d="M470 290 h40 v30 l30 90 a10 10 0 0 1 -9 13 h-92 a10 10 0 0 1 -9 -13 l40 -90 z" fill="#FFFFFF" fillOpacity="0.45" stroke="#FFFFFF" strokeWidth="2.5" />
        <path d="M446 396 h80 l8 20 h-96 z" fill="#CAF0F8" opacity="0.8" />
      </g>

      {/* soft reflections on the bench */}
      <g opacity="0.25" filter={u('blur')}>
        <rect x="52" y="410" width="140" height="22" fill="#00B4D8" />
        <rect x="196" y="425" width="80" height="16" fill="#0077B6" />
      </g>
    </svg>
  );
}

/** Cluster of glass hexagons (section decoration). */
export function HexCluster({ className }) {
  const id = useId().replace(/:/g, '');
  const hex = (cx, cy, r) => {
    const pts = Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    }).join(' ');
    return pts;
  };
  const cells = [
    [70, 60, 34],
    [130, 95, 34],
    [70, 130, 34],
    [190, 60, 26],
    [150, 165, 22],
  ];
  return (
    <svg viewBox="0 0 230 200" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#90E0EF" stopOpacity="0.55" />
          <stop offset="1" stopColor="#00B4D8" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      {cells.map(([x, y, r]) => (
        <g key={`${x}-${y}`}>
          <polygon points={hex(x, y, r)} fill={`url(#${id}h)`} stroke="#FFFFFF" strokeWidth="2.5" />
          <polygon points={hex(x - r * 0.12, y - r * 0.12, r * 0.55)} fill="#FFFFFF" opacity="0.35" />
        </g>
      ))}
    </svg>
  );
}

/** Glass sphere holding a soft cell cluster (CTA art). */
export function CellSphere({ className }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 300 300" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}cell`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#CAF0F8" />
          <stop offset="0.45" stopColor="#00B4D8" />
          <stop offset="1" stopColor="#0077B6" />
        </radialGradient>
        <radialGradient id={`${id}sph`} cx="0.3" cy="0.25" r="0.85">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="0.6" stopColor="#E9F9FC" stopOpacity="0.25" />
          <stop offset="1" stopColor="#90E0EF" stopOpacity="0.55" />
        </radialGradient>
      </defs>
      <circle cx="150" cy="150" r="132" fill={`url(#${id}sph)`} stroke="#FFFFFF" strokeWidth="3" />
      {[
        [120, 125, 44],
        [175, 120, 40],
        [150, 175, 46],
        [105, 180, 34],
        [195, 172, 32],
      ].map(([x, y, r]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={r} fill={`url(#${id}cell)`} />
          <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.22} fill="#FFFFFF" opacity="0.45" />
        </g>
      ))}
      <path d="M60 90 A110 110 0 0 1 150 40" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" opacity="0.8" />
      <circle cx="262" cy="60" r="14" fill={`url(#${id}sph)`} stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="40" cy="250" r="10" fill={`url(#${id}sph)`} stroke="#FFFFFF" strokeWidth="2" />
    </svg>
  );
}
