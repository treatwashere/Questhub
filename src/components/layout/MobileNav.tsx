import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { NavSections } from './Sidebar';

export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { pathname } = useLocation();
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] lg:hidden">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        className="absolute inset-y-0 left-0 flex w-[86%] max-w-xs flex-col border-r border-line bg-surface shadow-2xl"
        style={{ animation: 'qh-slide-in 0.28s cubic-bezier(0.2,0.7,0.2,1) both', animationDirection: 'normal' }}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <Logo />
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-xl text-muted hover:bg-fg/[0.06] hover:text-fg" aria-label="Close menu">
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <NavSections collapsed={false} onNavigate={onClose} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
