/**
 * HAKEEM motion kit — no extra dependencies.
 *  - Link / NavLink / useNavigate: same as react-router-dom, but navigations run
 *    through the View Transitions API (smooth cross-fade + shared-element morphs).
 *  - useIndicator + Indicator: a pill that glides to the active tab / nav item.
 *  - CountUp: numbers count up when they scroll into view.
 *  - GlobalMotion: cursor spotlight on cards + soft parallax for the background orbs.
 * Everything respects `prefers-reduced-motion`.
 */
import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Link as RouterLink,
  NavLink as RouterNavLink,
  useNavigate as useRouterNavigate,
} from 'react-router-dom';
import { cn } from '@/components/ui/cn';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ───── View-transition navigation ───── */
export const Link = forwardRef((props, ref) => <RouterLink ref={ref} viewTransition {...props} />);
Link.displayName = 'Link';
export const NavLink = forwardRef((props, ref) => <RouterNavLink ref={ref} viewTransition {...props} />);
NavLink.displayName = 'NavLink';
export function useNavigate() {
  const navigate = useRouterNavigate();
  return useCallback(
    (to, opts) => (typeof to === 'number' ? navigate(to) : navigate(to, { viewTransition: true, ...opts })),
    [navigate],
  );
}

/* ───── Gliding active indicator ───── */
const ACTIVE = '[aria-current="page"],[aria-selected="true"]';
export function useIndicator(deps = []) {
  const ref = useRef(null);
  const [rect, setRect] = useState(null);
  const first = useRef(true);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => {
      const a = el.querySelector(ACTIVE);
      setRect(a ? { x: a.offsetLeft, y: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight, instant: first.current } : null);
      if (a) first.current = false;
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    document.fonts?.ready.then(update);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return [ref, rect];
}
export function Indicator({ rect, className }) {
  if (!rect) return null;
  return (
    <span
      aria-hidden
      className={cn(
        'pointer-events-none absolute left-0 top-0 z-0 rounded-full',
        !rect.instant && 'transition-[transform,width,height] duration-500 ease-spring',
        className,
      )}
      style={{ transform: `translate(${rect.x}px, ${rect.y}px)`, width: rect.w, height: rect.h }}
    />
  );
}

/* ───── Count-up numbers ───── */
export function CountUp({ value, format = (n) => String(n), duration = 1200 }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));
  useEffect(() => {
    if (typeof value !== 'number' || prefersReducedMotion()) {
      setShown(value);
      return undefined;
    }
    let raf;
    let started = false;
    const run = () => {
      started = true;
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / duration);
        const eased = p === 1 ? 1 : 1 - 2 ** (-10 * p);
        setShown(Math.round(value * eased));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started) {
        run();
        io.disconnect();
      }
    });
    if (ref.current) io.observe(ref.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);
  return <span ref={ref}>{typeof value === 'number' ? format(shown) : value}</span>;
}

/* ───── Cursor spotlight + background parallax (mounted once) ───── */
export function GlobalMotion() {
  useEffect(() => {
    if (prefersReducedMotion() || !window.matchMedia?.('(pointer: fine)').matches) return undefined;
    const root = document.documentElement;
    let raf = 0;
    let last;
    const onMove = (e) => {
      last = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const card = last.target.closest?.('.lift, .spotlight');
        if (card) {
          const r = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${last.clientX - r.left}px`);
          card.style.setProperty('--my', `${last.clientY - r.top}px`);
        }
        root.style.setProperty('--px', ((last.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        root.style.setProperty('--py', ((last.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
