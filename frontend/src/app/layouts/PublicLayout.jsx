import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { AmbientBackground } from '@/components/layout/AmbientBackground';
export function PublicLayout() {
  const { pathname } = useLocation();
  useScrollReveal();
  return (
    <div className="relative isolate flex min-h-screen flex-col">
      <AmbientBackground />
      <div aria-hidden className="scroll-progress" />
      <Navbar />
      <main className="flex-1">
        <div key={pathname} className="animate-page">
          <Outlet />
        </div>
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  );
}
