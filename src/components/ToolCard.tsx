import { Link } from 'react-router-dom';
import { ArrowUpRight, Star } from 'lucide-react';
import type { ToolDef } from '../data/tools';
import { useFavorites } from '../hooks/useTools';
import { cn } from '../lib/cn';

export function ToolCard({ tool, compact }: { tool: ToolDef; compact?: boolean }) {
  const { isFavorite, toggle } = useFavorites();
  const fav = isFavorite(tool.id);
  const Icon = tool.icon;
  return (
    <div className="group relative">
      <Link
        to={tool.path}
        className={cn(
          'glow-hover relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface/80 backdrop-blur-sm hover:-translate-y-0.5',
          compact ? 'p-4' : 'p-5',
        )}
      >
        <div className={cn('pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-30', tool.gradient)} />
        <div className={cn('grid shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-lg', tool.gradient, compact ? 'h-10 w-10' : 'h-12 w-12')}>
          <Icon size={compact ? 18 : 22} />
        </div>
        <div className={cn('flex-1', compact ? 'mt-3' : 'mt-4')}>
          <h3 className="font-display text-[15px] font-semibold text-fg">{tool.name}</h3>
          <p className="mt-1 text-xs text-muted">{compact ? tool.short : tool.description}</p>
        </div>
        <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent opacity-80 transition-all group-hover:gap-1.5 group-hover:opacity-100">
          Open tool <ArrowUpRight size={14} />
        </span>
      </Link>
      <button
        onClick={() => toggle(tool.id)}
        className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-subtle transition-colors hover:bg-fg/[0.06] hover:text-warn"
        aria-label={fav ? `Remove ${tool.name} from favourites` : `Add ${tool.name} to favourites`}
        aria-pressed={fav}
      >
        <Star size={16} className={cn(fav && 'fill-warn text-warn')} />
      </button>
    </div>
  );
}
