import { useMemo, useState } from 'react';
import { Search, SearchX } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { ToolCard } from '../components/ToolCard';
import { Input, Segmented } from '../components/ui/Form';
import { EmptyState } from '../components/ui/States';
import { Button } from '../components/ui/Button';
import { TOOLS } from '../data/tools';
import { useFavorites } from '../hooks/useTools';

export default function AllTools() {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');
  const { favorites } = useFavorites();
  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return TOOLS.filter((t) => (filter === 'favorites' ? favorites.includes(t.id) : true)).filter(
      (t) => !term || [t.name, t.description, ...t.keywords].join(' ').toLowerCase().includes(term),
    );
  }, [q, filter, favorites]);
  return (
    <div>
      <PageHeader eyebrow="Toolkit" title="All Tools" description="Every QuestHub tool in one place. Star the ones you use most to pin them to your dashboard." />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1 sm:max-w-sm">
          <Input leading={<Search size={16} />} placeholder="Filter tools…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter tools" />
        </div>
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'favorites', label: `Favourites (${favorites.length})` },
          ]}
        />
      </div>
      {list.length ? (
        <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((t) => (
            <ToolCard key={t.id} tool={t} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<SearchX size={22} />}
          title={filter === 'favorites' && !q ? 'No favourite tools yet' : 'No tools match'}
          description={filter === 'favorites' && !q ? 'Tap the star on any tool to add it here.' : 'Try a different search term.'}
          action={
            <Button
              onClick={() => {
                setQ('');
                setFilter('all');
              }}
            >
              Show all tools
            </Button>
          }
        />
      )}
    </div>
  );
}
