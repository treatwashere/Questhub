import { NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, Star } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { NAV_FOOTER, NAV_MAIN, NAV_TOOLS, type NavItem } from '../../data/nav';
import { cn } from '../../lib/cn';
import { useFavorites } from '../../hooks/useTools';

function Item({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const { isFavorite } = useFavorites();
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200',
          collapsed && 'justify-center px-0',
          isActive
            ? 'bg-gradient-to-r from-accent/18 to-accent/[0.04] text-fg ring-1 ring-inset ring-accent/25'
            : 'text-muted hover:bg-fg/[0.05] hover:text-fg',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gradient-accent shadow-[0_0_12px_var(--qh-accent)]" />}
          <Icon size={18} className={cn('shrink-0 transition-colors', isActive ? 'text-accent' : 'text-subtle group-hover:text-fg')} />
          {!collapsed && <span className="truncate">{item.label}</span>}
          {!collapsed && item.toolId && isFavorite(item.toolId) && <Star size={12} className="ml-auto fill-warn/80 text-warn/80" aria-label="Favourite" />}
        </>
      )}
    </NavLink>
  );
}

export function NavSections({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const label = (t: string) =>
    collapsed ? <div className="mx-auto my-3 h-px w-6 bg-line" /> : <p className="mb-1.5 mt-5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-subtle">{t}</p>;
  return (
    <nav className="flex flex-col" aria-label="Main">
      <div className="space-y-1">
        {NAV_MAIN.map((i) => (
          <Item key={i.path} item={i} collapsed={collapsed} onNavigate={onNavigate} />
        ))}
      </div>
      {label('Tools')}
      <div className="space-y-1">
        {NAV_TOOLS.map((i) => (
          <Item key={i.path} item={i} collapsed={collapsed} onNavigate={onNavigate} />
        ))}
      </div>
      {label('More')}
      <div className="space-y-1">
        {NAV_FOOTER.map((i) => (
          <Item key={i.path} item={i} collapsed={collapsed} onNavigate={onNavigate} />
        ))}
      </div>
    </nav>
  );
}

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside
      className={cn(
        'glass fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line transition-[width] duration-300 lg:flex',
        collapsed ? 'w-[76px]' : 'w-64',
      )}
    >
      <div className={cn('flex h-16 items-center border-b border-line', collapsed ? 'justify-center px-2' : 'px-5')}>
        <NavLink to="/" aria-label="QuestHub home">
          <Logo collapsed={collapsed} />
        </NavLink>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <NavSections collapsed={collapsed} />
      </div>
      <div className="border-t border-line p-3">
        <button
          onClick={onToggle}
          className={cn(
            'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-fg/[0.05] hover:text-fg',
            collapsed && 'justify-center px-0',
          )}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
