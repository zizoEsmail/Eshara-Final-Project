import { useEffect, useState } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { Indicator, NavLink, useIndicator } from '@/components/motion';
import {
  ArrowLeftRight,
  Bell,
  Boxes,
  Building2,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  Clock,
  FileText,
  FlaskConical,
  Heart,
  History,
  Home,
  LayoutGrid,
  ListOrdered,
  Menu,
  MessageSquare,
  Pill,
  ShieldCheck,
  Stethoscope,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { ROLE_HOME, useAuth } from '@/features/auth/AuthProvider';
import { Alert, Logo, cn } from '@/components/ui';
import { UserMenu } from '@/components/layout/UserMenu';
import { AmbientBackground } from '@/components/layout/AmbientBackground';
import { useScrollReveal } from '@/hooks/useScrollReveal';
/** Sidebar entries per role. Only implemented pages are listed (no dead links). */
const NAV = {
  Patient: [
    { to: '/patient', key: 'dash.overview', icon: LayoutGrid, end: true },
    { to: '/patient/appointments', key: 'dash.appointments', icon: CalendarDays },
    { to: '/patient/reservations', key: 'dash.reservations', icon: Pill },
    { to: '/patient/prescriptions', key: 'dash.prescriptions', icon: FileText },
    { to: '/patient/lab-results', key: 'dash.labResults', icon: FlaskConical },
    { to: '/patient/home-services', key: 'dash.homeServices', icon: Truck },
    { to: '/patient/favorites', key: 'dash.favorites', icon: Heart },
    { to: '/patient/notifications', key: 'dash.notifications', icon: Bell },
    { to: '/patient/profile', key: 'dash.profile', icon: User },
  ],
  Doctor: [
    { to: '/doctor', key: 'dash.overview', icon: LayoutGrid, end: true },
    { to: '/doctor/appointments', key: 'dash.appointments', icon: CalendarDays },
    { to: '/doctor/queue', key: 'doc.queue', icon: ListOrdered },
    { to: '/doctor/schedule', key: 'doc.schedules', icon: CalendarClock },
    { to: '/doctor/prescriptions', key: 'dash.prescriptions', icon: FileText },
    { to: '/doctor/profile', key: 'dash.profile', icon: User },
    { to: '/doctor/notifications', key: 'dash.notifications', icon: Bell },
  ],
  FacilityManager: [
    { to: '/facility', key: 'dash.overview', icon: LayoutGrid, end: true },
    { to: '/facility/info', key: 'fac.info', icon: Building2 },
    { to: '/facility/hours', key: 'facility.hours', icon: Clock },
    { to: '/facility/doctors', key: 'nav.doctors', icon: Stethoscope },
    { to: '/facility/appointments', key: 'dash.appointments', icon: CalendarDays },
    { to: '/facility/notifications', key: 'dash.notifications', icon: Bell },
  ],
  Pharmacist: [
    { to: '/pharmacy', key: 'dash.overview', icon: LayoutGrid, end: true },
    { to: '/pharmacy/inventory', key: 'pharm.inventory', icon: Boxes },
    { to: '/pharmacy/reservations', key: 'dash.reservations', icon: Pill },
    { to: '/pharmacy/alternatives', key: 'pharm.alternatives', icon: ArrowLeftRight },
    { to: '/pharmacy/notifications', key: 'dash.notifications', icon: Bell },
  ],
  LabManager: [
    { to: '/lab', key: 'dash.overview', icon: LayoutGrid, end: true },
    { to: '/lab/orders', key: 'lab.orders', icon: ClipboardList },
    { to: '/lab/home-requests', key: 'dash.homeServices', icon: Truck },
    { to: '/lab/tests', key: 'lab.tests', icon: FlaskConical },
    { to: '/lab/notifications', key: 'dash.notifications', icon: Bell },
  ],
  Admin: [
    { to: '/admin', key: 'dash.overview', icon: LayoutGrid, end: true },
    { to: '/admin/verifications', key: 'admin.verifications', icon: ShieldCheck },
    { to: '/admin/users', key: 'admin.users', icon: Users },
    { to: '/admin/facilities', key: 'admin.facilities', icon: Building2 },
    { to: '/admin/specialties', key: 'admin.specialties', icon: Stethoscope },
    { to: '/admin/catalog', key: 'catalog.title', icon: Pill },
    { to: '/admin/reviews', key: 'admin.reviews', icon: MessageSquare },
    { to: '/admin/audit-logs', key: 'admin.audit', icon: History },
    { to: '/admin/notifications', key: 'dash.notifications', icon: Bell },
  ],
};
const ROLE_ICON = {
  Patient: User,
  Doctor: Stethoscope,
  FacilityManager: Building2,
  Pharmacist: Pill,
  LabManager: FlaskConical,
  Admin: Users,
};
function RoleLinks({ role, pathname }) {
  const { t } = useI18n();
  const [ref, rect] = useIndicator([pathname]);
  return (
    <div ref={ref} className="relative grid gap-0.5">
      <Indicator rect={rect} className="bg-gradient-to-r from-brand-600 to-brand-800 shadow-glow rtl:bg-gradient-to-l" />
      {NAV[role].map((i) => (
        <NavLink
          key={i.to}
          to={i.to}
          end={i.end}
          className={({ isActive }) =>
            cn(
              'group relative z-10 flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition-colors duration-300',
              isActive ? 'text-white' : 'text-brand-800/80 hover:bg-white/70 hover:text-brand-800',
            )
          }
        >
          <i.icon className="h-[18px] w-[18px] transition-transform duration-300 ease-spring group-hover:scale-110" />
          {t(i.key)}
        </NavLink>
      ))}
    </div>
  );
}
export function DashboardLayout({ role }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useScrollReveal();
  const RoleIcon = ROLE_ICON[role];
  const sidebar = (
    <nav className="grid gap-0.5 p-3" aria-label="Dashboard">
      <RoleLinks role={role} pathname={pathname} />
      <div className="my-3 border-t border-brand-200" />
      <NavLink to="/" className="flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium text-brand-800/80 hover:bg-brand-100">
        <Home className="h-[18px] w-[18px]" />
        {t('nav.home')}
      </NavLink>
      {user && user.roles.length > 1 && (
        <div className="mt-2 px-3">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">{t('dash.switchRole')}</p>
          {user.roles
            .filter((r) => r !== role)
            .map((r) => (
              <NavLink key={r} to={ROLE_HOME[r]} className="block py-1 text-sm text-brand-600 hover:underline">
                {t(`roles.${r}`)}
              </NavLink>
            ))}
        </div>
      )}
    </nav>
  );
  return (
    <div className="relative isolate min-h-screen">
      <AmbientBackground />
      <header className="vt-header sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-white/60 bg-white/60 px-4 backdrop-blur-xl backdrop-saturate-150 lg:px-6">
        <button
          className="rounded-full p-2 text-brand-800 hover:bg-brand-800/5 lg:hidden"
          onClick={() => setOpen(true)}
          aria-label={t('common.menu')}
        >
          <Menu className="h-5 w-5" />
        </button>
        <Logo to={ROLE_HOME[role]} />
        <span className="ms-2 hidden items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100 sm:inline-flex">
          <RoleIcon className="h-3.5 w-3.5" />
          {t(`roles.${role}`)}
        </span>
        <div className="ms-auto flex items-center gap-1">
          <UserMenu />
        </div>
      </header>
      <div className="flex">
        <aside className="vt-sidebar sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 overflow-y-auto border-e border-white/60 bg-white/50 backdrop-blur-xl lg:block">
          {sidebar}
        </aside>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal>
            <div className="absolute inset-0 animate-fade-in bg-brand-900/30 backdrop-blur-sm" onClick={() => setOpen(false)} />
            <aside className="glass-strong absolute inset-y-0 start-0 w-72 animate-drawer-in">
              <div className="flex h-16 items-center justify-between border-b border-line px-4">
                <Logo />
                <button onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-ink/5" aria-label={t('common.close')}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              {sidebar}
            </aside>
          </div>
        )}
        <main className="min-w-0 flex-1 px-4 py-6 lg:px-8 lg:py-8">
          {user?.verificationStatus === 'Pending' && (
            <div className="mb-6">
              <Alert tone="warning" icon={<ClipboardList className="mt-0.5 h-4 w-4" />}>
                {t('dash.pendingVerification')}
              </Alert>
            </div>
          )}
          {user?.verificationStatus === 'Rejected' && (
            <div className="mb-6">
              <Alert tone="warning">{t('dash.rejectedVerification')}</Alert>
            </div>
          )}
          <div key={pathname} className="animate-page">
            <Outlet />
          </div>
        </main>
      </div>
      <ScrollRestoration />
    </div>
  );
}
