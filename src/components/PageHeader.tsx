import type { ReactNode } from 'react';
import { Star } from 'lucide-react';
import { TOOL_BY_ID } from '../data/tools';
import { useDocumentTitle, useFavorites } from '../hooks/useTools';
import { useToast } from './ui/Toast';
import { cn } from '../lib/cn';

export function PageHeader({
  title,
  description,
  eyebrow,
  toolId,
  actions,
}: {
  title: string;
  description?: ReactNode;
  eyebrow?: string;
  toolId?: string;
  actions?: ReactNode;
}) {
  useDocumentTitle(title);
  const { isFavorite, toggle } = useFavorites();
  const toast = useToast();
  const tool = toolId ? TOOL_BY_ID[toolId] : undefined;
  const Icon = tool?.icon;
  const fav = toolId ? isFavorite(toolId) : false;
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-start gap-4">
        {Icon && tool && (
          <div className={cn('hidden h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg sm:grid', tool.gradient)}>
            <Icon size={26} />
          </div>
        )}
        <div className="min-w-0">
          {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-accent">{eyebrow}</p>}
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold tracking-tight text-fg sm:text-3xl">{title}</h1>
            {toolId && (
              <button
                onClick={() => {
                  toggle(toolId);
                  toast.success(fav ? 'Removed from favourites' : 'Added to favourites', tool?.name);
                }}
                className="grid h-8 w-8 place-items-center rounded-lg text-subtle transition-colors hover:bg-fg/[0.06] hover:text-warn"
                aria-label={fav ? 'Remove from favourites' : 'Add to favourites'}
                aria-pressed={fav}
                title={fav ? 'Remove from favourites' : 'Add to favourites'}
              >
                <Star size={18} className={cn(fav && 'fill-warn text-warn')} />
              </button>
            )}
          </div>
          {description && <p className="mt-1.5 max-w-2xl text-sm text-muted sm:text-[15px]">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
