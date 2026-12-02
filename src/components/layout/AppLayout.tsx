import { Suspense, useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { MobileNav } from './MobileNav';
import { CommandPalette } from './CommandPalette';
import { PageLoader } from '../ui/States';
import { ErrorBoundary } from '../ErrorBoundary';
import { usePrefs, useApplyPreferences } from '../../hooks/usePrefs';
import { useTrackRecent } from '../../hooks/useTools';
import { useToast } from '../ui/Toast';
import { cn } from '../../lib/cn';

export function AppLayout() {
  useApplyPreferences();
  useTrackRecent();
  const [prefs, setPrefs] = usePrefs();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { pathname } = useLocation();
  const toast = useToast();
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      } else if (e.key === '/' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  useEffect(() => {
    const onErr = () => toast.error('Couldn’t save your changes', 'Browser storage is full or disabled. Try clearing some data in Settings.');
    window.addEventListener('questhub:storage-error', onErr);
    return () => window.removeEventListener('questhub:storage-error', onErr);
  }, [toast]);

  return (
    <div className="relative min-h-dvh">
      <div className="qh-aurora" />
      <div className="qh-grid-bg" />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Sidebar collapsed={prefs.sidebarCollapsed} onToggle={() => setPrefs((p) => ({ ...p, sidebarCollapsed: !p.sidebarCollapsed }))} />
      <MobileNav open={menuOpen} onClose={closeMenu} />
      <CommandPalette open={searchOpen} onClose={closeSearch} />
      <div className={cn('relative z-10 transition-[padding] duration-300', prefs.sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-64')}>
        <Topbar onMenu={() => setMenuOpen(true)} onSearch={() => setSearchOpen(true)} />
        <main id="main" className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-6 sm:px-6 sm:pt-8 lg:px-10">
          <ErrorBoundary resetKey={pathname}>
            <Suspense fallback={<PageLoader />}>
              <div key={pathname} className="animate-enter">
                <Outlet />
              </div>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
