import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '@/i18n/I18nProvider';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { ApiError } from '@/types';
import { GlobalMotion } from '@/components/motion';
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
    },
  },
});
export function AppProviders({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AuthProvider>
          <GlobalMotion />
          {children}
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
