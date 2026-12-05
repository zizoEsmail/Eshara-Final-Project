import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from '@/components/motion';
import { useQuery } from '@tanstack/react-query';
import { Bell, ChevronDown, LayoutDashboard, LogOut } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { ROLE_HOME, useAuth } from '@/features/auth/AuthProvider';
import { patientService } from '@/services/endpoints/patient';
import { qk } from '@/services/queryKeys';
export function UserMenu({ light = false }) {
  const { user, logout } = useAuth();
  const { t, l } = useI18n();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const home = user ? ROLE_HOME[user.roles[0]] : '/';
  const { data: notes } = useQuery({ queryKey: qk.notifications, queryFn: patientService.notifications, enabled: Boolean(user) });
  const unread = notes?.filter((n) => !n.isRead).length ?? 0;
  useEffect(() => {
    const h = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  if (!user) return null;
  const name = l(user.fullName);
  return (
    <div className="flex items-center gap-1">
      <Link
        to={`${home}/notifications`}
        className={light ? 'relative rounded-lg p-2 text-white/85 hover:bg-white/10' : 'relative rounded-lg p-2 text-ink-soft hover:bg-ink/5'}
        aria-label={t('common.notifications')}
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute end-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        )}
      </Link>
      <div className="relative" ref={ref}>
        <button
          onClick={() => setOpen((o) => !o)}
          className={light ? 'flex items-center gap-2 rounded-lg py-1 pe-2 ps-1 hover:bg-white/10' : 'flex items-center gap-2 rounded-lg py-1 pe-2 ps-1 hover:bg-ink/5'}
          aria-expanded={open}
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-400 text-sm font-bold text-brand-800">
            {name.charAt(0)}
          </span>
          <span className={light ? 'hidden max-w-[9rem] truncate text-sm font-semibold text-white md:block' : 'hidden max-w-[9rem] truncate text-sm font-semibold text-ink md:block'}>{name}</span>
          <ChevronDown className={light ? 'h-4 w-4 text-white/70' : 'h-4 w-4 text-ink-muted'} />
        </button>
        {open && (
          <div className="absolute end-0 top-full z-50 mt-2 w-60 origin-top animate-scale-in overflow-hidden rounded-xl border border-line bg-white text-ink shadow-pop">
            <div className="border-b border-line px-4 py-3">
              <p className="truncate text-sm font-semibold text-brand-800">{name}</p>
              <p className="truncate text-xs text-ink-muted">{user.email}</p>
            </div>
            <Link
              to={home}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-brand-800 hover:bg-brand-50"
            >
              <LayoutDashboard className="h-4 w-4" />
              {t('common.dashboard')}
            </Link>
            <button
              onClick={async () => {
                await logout();
                nav('/');
              }}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-danger hover:bg-danger/5"
            >
              <LogOut className="h-4 w-4" />
              {t('common.logout')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
