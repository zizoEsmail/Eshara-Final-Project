import { Navigate, useLocation } from 'react-router-dom';
import { homeFor, useAuth } from '@/features/auth/AuthProvider';
/** UI guard only — every protected API call is authorized server-side as well. */
export function RequireRole({ roles, children }) {
  const { user, hasRole } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  if (!hasRole(...roles)) return <Navigate to="/403" replace />;
  return <>{children}</>;
}
export function GuestOnly({ children }) {
  const { user } = useAuth();
  if (user) return <Navigate to={homeFor(user)} replace />;
  return <>{children}</>;
}
