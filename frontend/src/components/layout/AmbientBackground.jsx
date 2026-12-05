/**
 * Soft glass orbs fixed behind the whole app (reference: frosted login screen).
 * Purely decorative: no pointer events, hidden from assistive tech.
 */
function Orb({ className, ring = true, depth = 12 }) {
  return (
    <div
      style={{ '--depth': depth }}
      className={`parallax absolute rounded-full bg-gradient-to-br from-white/90 via-brand-100/70 to-brand-200/60 shadow-[inset_0_2px_6px_rgba(255,255,255,0.9),0_30px_60px_-30px_rgba(0,119,182,0.45)] ${ring ? 'ring-[14px] ring-white/40' : ''} ${className}`}
    />
  );
}

export function AmbientBackground() {
  return (
    <div aria-hidden className="vt-ambient pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <Orb depth={22} className="-start-24 -top-24 h-72 w-72 animate-drift" />
      <Orb depth={-16} className="-end-20 top-1/3 h-56 w-56 animate-drift [animation-delay:-6s]" />
      <Orb depth={14} className="-bottom-28 -start-10 h-64 w-64 animate-drift [animation-delay:-12s]" ring={false} />
      <Orb depth={-8} className="-bottom-40 -end-32 h-[26rem] w-[26rem]" />
      <div className="absolute start-1/3 top-10 h-80 w-80 rounded-full bg-brand-200/30 blur-3xl" />
      <div className="absolute bottom-10 end-1/4 h-72 w-72 rounded-full bg-[#B8C8FF]/25 blur-3xl" />
    </div>
  );
}
