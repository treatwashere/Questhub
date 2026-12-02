import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Star, Pencil, Trash2, LayoutGrid, List, Gamepad2, ListPlus, FolderCog, Play, X, Check, Sparkles, HardDrive } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input, Select, Segmented } from '../components/ui/Form';
import { EmptyState } from '../components/ui/States';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { AppFormModal } from '../components/library/AppFormModal';
import { useToast } from '../components/ui/Toast';
import { useStore, uid } from '../lib/store';
import { libraryStore, type AppEntry } from '../lib/stores';
import { formatGB, timeAgo } from '../lib/format';
import { cn } from '../lib/cn';

type SortKey = 'name' | 'recent' | 'size' | 'played';

const POPULAR: { name: string; category: string }[] = [
  { name: 'Beat Saber', category: 'Rhythm' },
  { name: 'Supernatural', category: 'Fitness' },
  { name: 'Walkabout Mini Golf', category: 'Social' },
  { name: 'Gorilla Tag', category: 'Social' },
  { name: 'Batman: Arkham Shadow', category: 'Action' },
  { name: 'Asgard’s Wrath 2', category: 'Action' },
  { name: 'Resident Evil 4', category: 'Action' },
  { name: 'Red Matter 2', category: 'Puzzle' },
  { name: 'Moss', category: 'Puzzle' },
  { name: 'Pistol Whip', category: 'Rhythm' },
  { name: 'Synth Riders', category: 'Rhythm' },
  { name: 'Eleven Table Tennis', category: 'Simulation' },
  { name: 'The Thrill of the Fight', category: 'Fitness' },
  { name: 'Demeo', category: 'Social' },
  { name: 'SUPERHOT VR', category: 'Action' },
  { name: 'Blade & Sorcery: Nomad', category: 'Action' },
];

const hue = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

function AppArt({ name, className }: { name: string; className?: string }) {
  const h = hue(name);
  return (
    <div
      className={cn('grid place-items-center font-display font-bold text-white', className)}
      style={{ background: `linear-gradient(135deg, hsl(${h} 70% 45%), hsl(${(h + 50) % 360} 75% 35%))` }}
      aria-hidden="true"
    >
      {name
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()}
    </div>
  );
}

export default function Library() {
  const [lib, setLib] = useStore(libraryStore);
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [cat, setCat] = useState('all');
  const [list, setList] = useState<string>('all');
  const [installedFilter, setInstalledFilter] = useState<'all' | 'installed' | 'not'>('all');
  const [sort, setSort] = useState<SortKey>('name');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [editing, setEditing] = useState<AppEntry | null>(null);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<AppEntry | null>(null);
  const [listMenu, setListMenu] = useState<AppEntry | null>(null);
  const [manage, setManage] = useState(false);
  const [quickAdd, setQuickAdd] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newCatName, setNewCatName] = useState('');

  useEffect(() => {
    const pq = params.get('q');
    if (pq != null) setQ(pq);
  }, [params]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const res = lib.apps.filter(
      (a) =>
        (!term || a.name.toLowerCase().includes(term) || a.notes.toLowerCase().includes(term) || a.category.toLowerCase().includes(term)) &&
        (cat === 'all' || a.category === cat) &&
        (list === 'all' || (list === 'favorites' ? a.favorite : a.lists.includes(list))) &&
        (installedFilter === 'all' || (installedFilter === 'installed' ? a.installed : !a.installed)),
    );
    const s: Record<SortKey, (a: AppEntry, b: AppEntry) => number> = {
      name: (a, b) => a.name.localeCompare(b.name),
      recent: (a, b) => b.addedAt - a.addedAt,
      size: (a, b) => (b.sizeGB ?? -1) - (a.sizeGB ?? -1),
      played: (a, b) => (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0),
    };
    return res.sort(s[sort]);
  }, [lib.apps, q, cat, list, installedFilter, sort]);

  const patch = (id: string, p: Partial<AppEntry>) => setLib((l) => ({ ...l, apps: l.apps.map((a) => (a.id === id ? { ...a, ...p } : a)) }));
  const favCount = lib.apps.filter((a) => a.favorite).length;
  const filtersActive = q || cat !== 'all' || list !== 'all' || installedFilter !== 'all';
  const clearFilters = () => {
    setQ('');
    setCat('all');
    setList('all');
    setInstalledFilter('all');
    if (params.has('q')) setParams({});
  };

  const actions = (a: AppEntry) => (
    <div className="flex items-center gap-0.5">
      <Button
        size="icon-sm"
        variant="ghost"
        onClick={() => {
          patch(a.id, { lastPlayed: Date.now() });
          toast.success(`Marked ${a.name} as played`);
        }}
        aria-label={`Mark ${a.name} played now`}
        title="Played now"
      >
        <Play size={14} />
      </Button>
      <Button size="icon-sm" variant="ghost" onClick={() => setListMenu(a)} aria-label={`Add ${a.name} to a list`} title="Lists">
        <ListPlus size={14} />
      </Button>
      <Button size="icon-sm" variant="ghost" onClick={() => setEditing(a)} aria-label={`Edit ${a.name}`} title="Edit">
        <Pencil size={14} />
      </Button>
      <Button size="icon-sm" variant="ghost" onClick={() => setRemoving(a)} aria-label={`Delete ${a.name}`} title="Delete">
        <Trash2 size={14} />
      </Button>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        toolId="library"
        title="App Library"
        description="Catalogue your apps and games, sort them into your own categories and build favourites lists."
        actions={
          <>
            <Button icon={<Sparkles size={15} />} onClick={() => setQuickAdd(true)}>
              Quick add
            </Button>
            <Button variant="primary" icon={<Plus size={16} />} onClick={() => setAdding(true)}>
              Add app
            </Button>
          </>
        }
      />

      {/* Lists row */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {[{ id: 'all', name: `All apps (${lib.apps.length})` }, { id: 'favorites', name: `★ Favourites (${favCount})` }, ...lib.lists.map((l) => ({ id: l.id, name: `${l.name} (${lib.apps.filter((a) => a.lists.includes(l.id)).length})` }))].map((l) => (
          <button
            key={l.id}
            onClick={() => setList(l.id)}
            className={cn('shrink-0 rounded-xl border px-3 py-1.5 text-sm font-medium transition-all', list === l.id ? 'border-accent/50 bg-accent/12 text-fg' : 'border-line text-muted hover:text-fg')}
          >
            {l.name}
          </button>
        ))}
        <button onClick={() => setManage(true)} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-dashed border-line px-3 py-1.5 text-sm text-muted hover:text-fg">
          <FolderCog size={14} /> Lists & categories
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex-1 lg:max-w-sm">
          <Input leading={<Search size={16} />} placeholder="Search apps, notes, categories" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search library" />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="w-40">
            <Select className="h-9" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category filter">
              <option value="all">All categories</option>
              {lib.categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div className="w-36">
            <Select className="h-9" value={installedFilter} onChange={(e) => setInstalledFilter(e.target.value as typeof installedFilter)} aria-label="Installed filter">
              <option value="all">Any status</option>
              <option value="installed">Installed</option>
              <option value="not">Not installed</option>
            </Select>
          </div>
          <div className="w-36">
            <Select className="h-9" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort">
              <option value="name">Name A–Z</option>
              <option value="recent">Recently added</option>
              <option value="played">Recently played</option>
              <option value="size">Largest</option>
            </Select>
          </div>
          <Segmented
            size="sm"
            value={view}
            onChange={setView}
            options={[
              { value: 'grid', label: <span className="sr-only">Grid</span>, icon: <LayoutGrid size={14} /> },
              { value: 'list', label: <span className="sr-only">List</span>, icon: <List size={14} /> },
            ]}
          />
        </div>
      </div>

      {lib.apps.length === 0 ? (
        <EmptyState
          icon={<Gamepad2 size={22} />}
          title="Your library is empty"
          description="Add the apps and games you own to organise them, track storage and build lists."
          action={
            <>
              <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>
                Add an app
              </Button>
              <Button icon={<Sparkles size={15} />} onClick={() => setQuickAdd(true)}>
                Quick add popular titles
              </Button>
            </>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<Search size={22} />} title="No apps match" description="Try a different search or filter." action={filtersActive ? <Button onClick={clearFilters}>Clear filters</Button> : undefined} />
      ) : view === 'grid' ? (
        <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((a) => (
            <Card key={a.id} glow className="flex flex-col overflow-hidden p-0">
              <div className="relative">
                <AppArt name={a.name} className="h-28 text-3xl" />
                <button
                  onClick={() => patch(a.id, { favorite: !a.favorite })}
                  className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-lg bg-black/35 text-white backdrop-blur hover:bg-black/50"
                  aria-label={a.favorite ? `Unfavourite ${a.name}` : `Favourite ${a.name}`}
                  aria-pressed={a.favorite}
                >
                  <Star size={15} className={cn(a.favorite && 'fill-amber-300 text-amber-300')} />
                </button>
                {!a.installed && <span className="absolute left-2.5 top-2.5 rounded-md bg-black/45 px-2 py-0.5 text-[10px] font-medium text-white">Not installed</span>}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="truncate font-display font-semibold text-fg">{a.name}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge>{a.category}</Badge>
                  {a.sizeGB != null && <Badge icon={<HardDrive size={10} />}>{formatGB(a.sizeGB)}</Badge>}
                  {a.lists.map((lid) => {
                    const l = lib.lists.find((x) => x.id === lid);
                    return l ? (
                      <Badge key={lid} tone="accent">
                        {l.name}
                      </Badge>
                    ) : null;
                  })}
                </div>
                {a.notes && <p className="mt-2 line-clamp-2 text-xs text-muted">{a.notes}</p>}
                <div className="mt-auto flex items-center justify-between pt-3">
                  <span className="text-[11px] text-subtle">{a.lastPlayed ? `Played ${timeAgo(a.lastPlayed)}` : 'Not played yet'}</span>
                  {actions(a)}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="divide-y divide-line/60 p-0">
          {filtered.map((a) => (
            <div key={a.id} className="flex items-center gap-3 px-4 py-3">
              <button onClick={() => patch(a.id, { favorite: !a.favorite })} aria-label={a.favorite ? `Unfavourite ${a.name}` : `Favourite ${a.name}`} aria-pressed={a.favorite}>
                <Star size={16} className={cn(a.favorite ? 'fill-warn text-warn' : 'text-subtle hover:text-warn')} />
              </button>
              <AppArt name={a.name} className="h-10 w-10 shrink-0 rounded-xl text-sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-fg">{a.name}</p>
                <p className="truncate text-xs text-muted">
                  {a.category}
                  {a.sizeGB != null && ` · ${formatGB(a.sizeGB)}`}
                  {!a.installed && ' · not installed'}
                  {a.lastPlayed && ` · played ${timeAgo(a.lastPlayed)}`}
                </p>
              </div>
              {actions(a)}
            </div>
          ))}
        </Card>
      )}

      <AppFormModal open={adding || !!editing} app={editing} onClose={() => (setAdding(false), setEditing(null))} />

      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        danger
        title={`Delete ${removing?.name ?? ''}?`}
        description="This removes it from your QuestHub library only."
        confirmLabel="Delete"
        onConfirm={() => {
          if (!removing) return;
          const snapshot = removing;
          setLib((l) => ({ ...l, apps: l.apps.filter((a) => a.id !== snapshot.id) }));
          toast.show({ tone: 'success', title: `Deleted ${snapshot.name}`, action: { label: 'Undo', onClick: () => setLib((l) => ({ ...l, apps: [snapshot, ...l.apps] })) } });
        }}
      />

      {/* Add to list */}
      <Modal open={!!listMenu} onClose={() => setListMenu(null)} title={`Lists for ${listMenu?.name ?? ''}`} size="sm">
        {listMenu && (
          <div className="space-y-1.5">
            {lib.lists.map((l) => {
              const current = lib.apps.find((a) => a.id === listMenu.id);
              const on = current?.lists.includes(l.id) ?? false;
              return (
                <button
                  key={l.id}
                  onClick={() => patch(listMenu.id, { lists: on ? current!.lists.filter((x) => x !== l.id) : [...(current?.lists ?? []), l.id] })}
                  className={cn('flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-sm transition-all', on ? 'border-accent/40 bg-accent/[0.08] text-fg' : 'border-line text-muted hover:text-fg')}
                >
                  {l.name}
                  {on && <Check size={16} className="text-accent" />}
                </button>
              );
            })}
            {lib.lists.length === 0 && <p className="text-sm text-muted">No lists yet — create one in “Lists & categories”.</p>}
          </div>
        )}
      </Modal>

      {/* Manage lists & categories */}
      <Modal open={manage} onClose={() => setManage(false)} title="Lists & categories" size="lg">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-fg">Favourites lists</h3>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const n = newListName.trim();
                if (!n) return;
                if (lib.lists.some((l) => l.name.toLowerCase() === n.toLowerCase())) return toast.error('A list with that name exists');
                setLib((l) => ({ ...l, lists: [...l.lists, { id: uid(), name: n }] }));
                setNewListName('');
              }}
            >
              <Input placeholder="New list" value={newListName} maxLength={24} onChange={(e) => setNewListName(e.target.value)} aria-label="New list name" />
              <Button type="submit" size="icon" aria-label="Create list">
                <Plus size={16} />
              </Button>
            </form>
            <ul className="mt-3 space-y-1.5">
              {lib.lists.map((l) => (
                <li key={l.id} className="flex items-center gap-2 rounded-xl bg-surface-2/60 px-3 py-1.5">
                  <input
                    defaultValue={l.name}
                    aria-label="List name"
                    maxLength={24}
                    onBlur={(e) => {
                      const n = e.target.value.trim();
                      if (n && n !== l.name) setLib((s) => ({ ...s, lists: s.lists.map((x) => (x.id === l.id ? { ...x, name: n } : x)) }));
                    }}
                    className="min-w-0 flex-1 bg-transparent text-sm text-fg outline-none"
                  />
                  <button
                    onClick={() => {
                      setLib((s) => ({ ...s, lists: s.lists.filter((x) => x.id !== l.id), apps: s.apps.map((a) => ({ ...a, lists: a.lists.filter((x) => x !== l.id) })) }));
                      if (list === l.id) setList('all');
                    }}
                    className="text-subtle hover:text-bad"
                    aria-label={`Delete list ${l.name}`}
                  >
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold text-fg">Categories</h3>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const n = newCatName.trim();
                if (!n) return;
                if (lib.categories.some((c) => c.toLowerCase() === n.toLowerCase())) return toast.error('That category exists');
                setLib((l) => ({ ...l, categories: [...l.categories, n] }));
                setNewCatName('');
              }}
            >
              <Input placeholder="New category" value={newCatName} maxLength={24} onChange={(e) => setNewCatName(e.target.value)} aria-label="New category name" />
              <Button type="submit" size="icon" aria-label="Create category">
                <Plus size={16} />
              </Button>
            </form>
            <ul className="mt-3 max-h-72 space-y-1.5 overflow-y-auto">
              {lib.categories.map((c) => {
                const count = lib.apps.filter((a) => a.category === c).length;
                return (
                  <li key={c} className="flex items-center justify-between rounded-xl bg-surface-2/60 px-3 py-2 text-sm">
                    <span className="text-fg">{c}</span>
                    <span className="flex items-center gap-2 text-xs text-subtle">
                      {count}
                      <button
                        onClick={() => {
                          if (count) return toast.error('Category in use', `Move its ${count} app${count > 1 ? 's' : ''} first.`);
                          setLib((l) => ({ ...l, categories: l.categories.filter((x) => x !== c) }));
                          if (cat === c) setCat('all');
                        }}
                        className="text-subtle hover:text-bad"
                        aria-label={`Delete category ${c}`}
                      >
                        <X size={14} />
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </Modal>

      {/* Quick add */}
      <Modal open={quickAdd} onClose={() => setQuickAdd(false)} title="Quick add popular titles" description="Tap to add to your library. You can add sizes later." size="lg">
        <div className="grid gap-2 sm:grid-cols-2">
          {POPULAR.map((p) => {
            const exists = lib.apps.some((a) => a.name.toLowerCase() === p.name.toLowerCase());
            return (
              <button
                key={p.name}
                disabled={exists}
                onClick={() => {
                  setLib((l) => ({
                    ...l,
                    categories: l.categories.includes(p.category) ? l.categories : [...l.categories, p.category],
                    apps: [{ id: uid(), name: p.name, category: p.category, sizeGB: null, installed: true, favorite: false, lists: [], lastPlayed: null, addedAt: Date.now(), notes: '' }, ...l.apps],
                  }));
                  toast.success(`Added ${p.name}`);
                }}
                className="flex items-center gap-3 rounded-xl border border-line p-2.5 text-left transition-all hover:border-accent/40 disabled:opacity-50"
              >
                <AppArt name={p.name} className="h-9 w-9 shrink-0 rounded-lg text-xs" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-fg">{p.name}</span>
                  <span className="text-xs text-muted">{p.category}</span>
                </span>
                {exists ? <Check size={16} className="text-good" /> : <Plus size={16} className="text-accent" />}
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
