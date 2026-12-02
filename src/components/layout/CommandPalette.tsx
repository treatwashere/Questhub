import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Search, CornerDownLeft, BookOpen, Settings, Gamepad2, LayoutDashboard, Boxes, Palette, type LucideIcon } from 'lucide-react';
import { TOOLS } from '../../data/tools';
import { GUIDES } from '../../data/guides';
import { useStore } from '../../lib/store';
import { libraryStore, prefsStore } from '../../lib/stores';
import { cn } from '../../lib/cn';

interface Result {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  run: () => void;
  haystack: string;
}

function score(q: string, hay: string): number {
  if (!q) return 1;
  const h = hay.toLowerCase();
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  let s = 0;
  for (const t of terms) {
    const i = h.indexOf(t);
    if (i < 0) return 0;
    s += i === 0 ? 3 : 1;
  }
  return s;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [library] = useStore(libraryStore);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      setTimeout(() => input.current?.focus(), 10);
    }
  }, [open]);

  const all = useMemo<Result[]>(() => {
    const go = (path: string) => () => {
      navigate(path);
      onClose();
    };
    return [
      { id: 'p-home', group: 'Pages', title: 'Overview', subtitle: 'Dashboard', icon: LayoutDashboard, run: go('/'), haystack: 'overview dashboard home' },
      { id: 'p-tools', group: 'Pages', title: 'All Tools', icon: Boxes, run: go('/tools'), haystack: 'all tools' },
      ...TOOLS.map((t) => ({
        id: 't-' + t.id,
        group: 'Tools',
        title: t.name,
        subtitle: t.short,
        icon: t.icon,
        run: go(t.path),
        haystack: [t.name, t.short, t.description, ...t.keywords].join(' '),
      })),
      ...GUIDES.map((g) => ({
        id: 'g-' + g.id,
        group: 'Guides',
        title: g.title,
        subtitle: g.summary,
        icon: BookOpen,
        run: go('/guides#' + g.id),
        haystack: [g.title, g.summary, 'guide tutorial how to', ...g.steps].join(' '),
      })),
      { id: 's-settings', group: 'Settings', title: 'Settings', subtitle: 'Theme, accent, units, data', icon: Settings, run: go('/settings'), haystack: 'settings preferences units data clear about' },
      {
        id: 's-theme',
        group: 'Settings',
        title: 'Toggle light / dark theme',
        icon: Palette,
        run: () => {
          prefsStore.set((p) => ({ ...p, theme: p.theme === 'light' ? 'void' : 'light' }));
          onClose();
        },
        haystack: 'theme dark light mode toggle',
      },
      ...library.apps.map((a) => ({
        id: 'a-' + a.id,
        group: 'Your apps',
        title: a.name,
        subtitle: a.category,
        icon: Gamepad2,
        run: go('/library?q=' + encodeURIComponent(a.name)),
        haystack: `${a.name} ${a.category} ${a.notes}`,
      })),
    ];
  }, [navigate, onClose, library.apps]);

  const results = useMemo(() => {
    const scored = all.map((r) => ({ r, s: score(q.trim(), r.haystack + ' ' + r.title.repeat(2)) })).filter((x) => x.s > 0);
    if (q.trim()) scored.sort((a, b) => b.s - a.s);
    return scored.map((x) => x.r).slice(0, q.trim() ? 30 : 14);
  }, [all, q]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    list.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      results[active]?.run();
    } else if (e.key === 'Escape') onClose();
  };

  let lastGroup = '';
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-start justify-center p-3 pt-[10vh] sm:p-6 sm:pt-[12vh]">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Search" className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl animate-pop">
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search size={18} className="text-accent" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Search QuestHub…"
            className="h-14 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-subtle"
            aria-label="Search QuestHub"
            role="combobox"
            aria-expanded="true"
            aria-controls="qh-search-results"
          />
          <kbd className="rounded-md border border-line px-1.5 py-0.5 text-[10px] text-muted">Esc</kbd>
        </div>
        <div ref={list} id="qh-search-results" role="listbox" className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-muted">
              No results for “{q}”. Try “battery”, “cast” or “boundary”.
            </div>
          ) : (
            results.map((r, i) => {
              const header = r.group !== lastGroup ? r.group : null;
              lastGroup = r.group;
              const Icon = r.icon;
              return (
                <div key={r.id}>
                  {header && <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-subtle">{header}</p>}
                  <button
                    data-idx={i}
                    role="option"
                    aria-selected={i === active}
                    onMouseMove={() => setActive(i)}
                    onClick={r.run}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                      i === active ? 'bg-accent/12 ring-1 ring-inset ring-accent/25' : 'hover:bg-fg/[0.04]',
                    )}
                  >
                    <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line', i === active ? 'text-accent' : 'text-muted')}>
                      <Icon size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-fg">{r.title}</span>
                      {r.subtitle && <span className="block truncate text-xs text-muted">{r.subtitle}</span>}
                    </span>
                    {i === active && <CornerDownLeft size={14} className="text-subtle" />}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
