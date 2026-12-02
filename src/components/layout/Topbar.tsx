import { Link } from 'react-router-dom';
import { Menu, Search, Headset, Moon, Sun } from 'lucide-react';
import { useStore } from '../../lib/store';
import { headsetStore } from '../../lib/stores';
import { HEADSETS } from '../../data/headsets';
import { usePrefs } from '../../hooks/usePrefs';
import { LogoMark } from '../ui/Logo';

export function Topbar({ onMenu, onSearch }: { onMenu: () => void; onSearch: () => void }) {
  const [headset] = useStore(headsetStore);
  const [prefs, setPrefs] = usePrefs();
  const label = headset.nickname || (headset.model ? HEADSETS[headset.model].name.replace('Meta ', '') : 'Set up headset');
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <header className="glass sticky top-0 z-30 border-b border-line">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          onClick={onMenu}
          className="grid h-10 w-10 place-items-center rounded-xl border border-line text-muted hover:text-fg lg:hidden"
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>
        <Link to="/" className="lg:hidden" aria-label="QuestHub home">
          <LogoMark size={32} />
        </Link>
        <button
          onClick={onSearch}
          className="group flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-surface-2/60 px-3.5 text-left text-sm text-subtle transition-colors hover:border-accent/40 md:max-w-md"
        >
          <Search size={16} className="shrink-0 group-hover:text-accent" />
          <span className="truncate">Search tools, guides, apps…</span>
          <kbd className="ml-auto hidden rounded-md border border-line bg-surface px-1.5 py-0.5 font-sans text-[10px] text-muted sm:inline">
            {isMac ? '⌘' : 'Ctrl'} K
          </kbd>
        </button>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setPrefs((p) => ({ ...p, theme: p.theme === 'light' ? 'void' : 'light' }))}
            className="grid h-10 w-10 place-items-center rounded-xl border border-line text-muted transition-colors hover:text-fg"
            aria-label={prefs.theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            title="Toggle theme"
          >
            {prefs.theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          <Link
            to="/headset"
            className="hidden h-10 items-center gap-2 rounded-xl border border-line bg-surface-2/60 px-3 text-sm text-muted transition-colors hover:border-accent/40 hover:text-fg sm:flex"
            title="Headset profile"
          >
            <Headset size={16} className="text-accent" />
            <span className="max-w-[9rem] truncate">{label}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-subtle" title="Not live-connected — manual profile" />
          </Link>
        </div>
      </div>
    </header>
  );
}
