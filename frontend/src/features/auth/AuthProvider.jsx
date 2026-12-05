import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { sessionStore } from '@/services/api/session';
import { authService } from '@/services/endpoints/auth';
import { USE_MOCKS } from '@/services/api/client';

/** A demo-mode session (token "mock.…") is not valid against the real API — drop it. */
function initialSession() {
  const s = sessionStore.get();
  if (s && !USE_MOCKS && String(s.accessToken ?? '').startsWith('mock.')) {
    sessionStore.clear();
    return null;
  }
  return s;
}
const AuthContext = createContext(null);
export const ROLE_HOME = {
  Patient: '/patient',
  Doctor: '/doctor',
  FacilityManager: '/facility',
  Pharmacist: '/pharmacy',
  LabManager: '/lab',
  Admin: '/admin',
};
export function homeFor(user) {
  return ROLE_HOME[user.roles[0]] ?? '/';
}
export function AuthProvider({ children }) {
  const [session, setSession] = useState(initialSession);
  const qc = useQueryClient();
  useEffect(() => {
    const onSignedOut = () => {
      setSession(null);
      qc.clear();
    };
    window.addEventListener('hakeem:signed-out', onSignedOut);
    return () => window.removeEventListener('hakeem:signed-out', onSignedOut);
  }, [qc]);
  const accept = useCallback(
    (s, remember = true) => {
      sessionStore.set(s, remember);
      setSession(s);
      qc.clear();
      return s.user;
    },
    [qc],
  );
  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session),
      hasRole: (...roles) => Boolean(session?.user.roles.some((r) => roles.includes(r))),
      login: async (i, remember) => accept(await authService.login(i), remember),
      register: async (i) => accept(await authService.register(i)),
      registerProvider: async (i) => accept(await authService.registerProvider(i)),
      /** Saves name/phone and keeps the signed-in session in sync. */
      updateProfile: async (patch) => {
        const user = await authService.updateMe(patch);
        const next = { ...session, user: { ...session.user, ...user } };
        sessionStore.update(next);
        setSession(next);
        return next.user;
      },
      changePassword: (body) => authService.changePassword(body),
      logout: async () => {
        try {
          await authService.logout();
        } finally {
          sessionStore.clear();
          setSession(null);
          qc.clear();
        }
      },
    }),
    [session, accept, qc],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
