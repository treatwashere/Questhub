import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  Images,
  Film,
  Download,
  Trash2,
  Search,
  CheckSquare,
  Square,
  X,
  ChevronLeft,
  ChevronRight,
  Tag,
  Plus,
  ImagePlus,
  HardDrive,
  Info,
  FolderInput,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input, Select, Segmented } from '../components/ui/Form';
import { EmptyState, Notice, Spinner } from '../components/ui/States';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { mediaDb, parseQuestFilename, prettyPackage, type MediaItem } from '../lib/mediaDb';
import { useStore, uid } from '../lib/store';
import { mediaCategoriesStore } from '../lib/stores';
import { usePrefs } from '../hooks/usePrefs';
import { downloadBlob, formatBytes, formatDateTime } from '../lib/format';
import { cn } from '../lib/cn';

const MAX_FILE = 1024 * 1024 * 1024; // 1 GB
type SortKey = 'newest' | 'oldest' | 'name' | 'size';

function readDimensions(file: File): Promise<{ width?: number; height?: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('image/')) {
      const img = new Image();
      img.onload = () => (resolve({ width: img.naturalWidth, height: img.naturalHeight }), URL.revokeObjectURL(url));
      img.onerror = () => (resolve({}), URL.revokeObjectURL(url));
      img.src = url;
    } else {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.onloadedmetadata = () => (resolve({ width: v.videoWidth, height: v.videoHeight }), URL.revokeObjectURL(url));
      v.onerror = () => (resolve({}), URL.revokeObjectURL(url));
      v.src = url;
    }
  });
}

export default function Screenshots() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null);
  const [categories, setCategories] = useStore(mediaCategoriesStore);
  const [prefs] = usePrefs();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [type, setType] = useState<'all' | 'image' | 'video'>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string[] | null>(null);
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCat, setNewCat] = useState('');
  const [uploadCat, setUploadCat] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [quota, setQuota] = useState<{ usage: number; quota: number } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    try {
      setItems(await mediaDb.all());
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Could not open storage.');
    } finally {
      setLoading(false);
    }
    navigator.storage?.estimate?.().then((e) => e.quota && setQuota({ usage: e.usage ?? 0, quota: e.quota }));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Object URLs for thumbnails
  const urls = useMemo(() => new Map(items.map((i) => [i.id, URL.createObjectURL(i.blob)])), [items]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = items.filter(
      (i) =>
        (cat === 'all' || i.category === cat) &&
        (type === 'all' || i.type.startsWith(type)) &&
        (!term || i.name.toLowerCase().includes(term) || (i.app && prettyPackage(i.app).toLowerCase().includes(term))),
    );
    const sorters: Record<SortKey, (a: MediaItem, b: MediaItem) => number> = {
      newest: (a, b) => b.capturedAt - a.capturedAt,
      oldest: (a, b) => a.capturedAt - b.capturedAt,
      name: (a, b) => a.name.localeCompare(b.name),
      size: (a, b) => b.size - a.size,
    };
    return list.sort(sorters[sort]);
  }, [items, q, cat, type, sort]);

  // Group by day for date sorts
  const groups = useMemo(() => {
    if (sort !== 'newest' && sort !== 'oldest') return [{ label: '', items: filtered }];
    const map = new Map<string, MediaItem[]>();
    filtered.forEach((i) => {
      const label = new Date(i.capturedAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
      map.set(label, [...(map.get(label) ?? []), i]);
    });
    return [...map].map(([label, items]) => ({ label, items }));
  }, [filtered, sort]);

  const handleFiles = async (files: FileList | File[]) => {
    const list = [...files];
    const valid = list.filter((f) => (f.type.startsWith('image/') || f.type.startsWith('video/')) && f.size <= MAX_FILE);
    const rejected = list.length - valid.length;
    if (!valid.length) {
      toast.error('No supported files', 'Upload images or videos up to 1 GB each.');
      return;
    }
    setUploading({ done: 0, total: valid.length });
    let ok = 0;
    for (const f of valid) {
      try {
        const parsed = parseQuestFilename(f.name);
        const dims = await readDimensions(f);
        await mediaDb.put({
          id: uid(),
          name: f.name,
          type: f.type,
          size: f.size,
          blob: f,
          capturedAt: parsed.capturedAt ?? f.lastModified ?? Date.now(),
          addedAt: Date.now(),
          category: uploadCat || (categories[0] ?? 'Uncategorised'),
          app: parsed.app,
          ...dims,
        });
        ok++;
      } catch (e) {
        console.error(e);
      }
      setUploading((u) => u && { ...u, done: u.done + 1 });
    }
    setUploading(null);
    await refresh();
    if (ok) toast.success(`Added ${ok} file${ok > 1 ? 's' : ''}`, rejected ? `${rejected} unsupported file${rejected > 1 ? 's were' : ' was'} skipped.` : 'Stored privately in this browser.');
    if (ok < valid.length) toast.error('Some files couldn’t be saved', 'Your browser storage may be full.');
  };

  const download = (ids: string[]) => {
    const list = items.filter((i) => ids.includes(i.id));
    list.forEach((i, n) => setTimeout(() => downloadBlob(i.blob, i.name), n * 250));
    if (list.length > 1) toast.info(`Downloading ${list.length} files`, 'Your browser may ask to allow multiple downloads.');
  };

  const remove = async (ids: string[]) => {
    try {
      await Promise.all(ids.map((id) => mediaDb.remove(id)));
      setSelected(new Set());
      if (preview && ids.includes(preview)) setPreview(null);
      await refresh();
      toast.success(`Deleted ${ids.length} file${ids.length > 1 ? 's' : ''}`);
    } catch {
      toast.error('Delete failed', 'Please try again.');
    }
  };

  const setCategory = async (ids: string[], category: string) => {
    await Promise.all(ids.map((id) => mediaDb.update(id, { category })));
    await refresh();
    toast.success(`Moved ${ids.length} to ${category}`);
  };

  const toggleSel = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const previewIdx = preview ? filtered.findIndex((i) => i.id === preview) : -1;
  const previewItem = previewIdx >= 0 ? filtered[previewIdx] : null;
  useEffect(() => {
    if (!previewItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && previewIdx < filtered.length - 1) setPreview(filtered[previewIdx + 1].id);
      if (e.key === 'ArrowLeft' && previewIdx > 0) setPreview(filtered[previewIdx - 1].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewItem, previewIdx, filtered]);

  const totalSize = items.reduce((s, i) => s + i.size, 0);
  const selIds = [...selected];

  return (
    <div className="space-y-6">
      <PageHeader
        toolId="screenshots"
        title="Screenshot Manager"
        description="Organise screenshots and recordings copied from your headset. Files stay on this device — nothing is uploaded to a server."
        actions={
          <Button variant="primary" icon={<Upload size={16} />} onClick={() => fileInput.current?.click()} loading={!!uploading}>
            {uploading ? `Adding ${uploading.done}/${uploading.total}` : 'Upload'}
          </Button>
        }
      />
      <input
        ref={fileInput}
        type="file"
        multiple
        accept="image/*,video/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <Images size={20} className="text-accent" />
          <div>
            <p className="font-display text-xl font-semibold text-fg">{items.filter((i) => i.type.startsWith('image')).length}</p>
            <p className="text-xs text-muted">screenshots</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <Film size={20} className="text-accent" />
          <div>
            <p className="font-display text-xl font-semibold text-fg">{items.filter((i) => i.type.startsWith('video')).length}</p>
            <p className="text-xs text-muted">videos</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <HardDrive size={20} className="text-accent" />
          <div>
            <p className="font-display text-xl font-semibold text-fg">{formatBytes(totalSize)}</p>
            <p className="text-xs text-muted">{quota ? `of ~${formatBytes(quota.quota)} browser storage available` : 'stored in this browser'}</p>
          </div>
        </Card>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex-1 lg:max-w-xs">
          <Input leading={<Search size={16} />} placeholder="Search by file or app name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search media" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Segmented
            size="sm"
            value={type}
            onChange={setType}
            options={[
              { value: 'all', label: 'All' },
              { value: 'image', label: 'Images' },
              { value: 'video', label: 'Videos' },
            ]}
          />
          <div className="w-40">
            <Select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category" className="h-9">
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div className="w-36">
            <Select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort" className="h-9">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name">Name</option>
              <option value="size">Largest</option>
            </Select>
          </div>
          <Button size="sm" variant="ghost" icon={<Tag size={14} />} onClick={() => setNewCatOpen(true)}>
            Categories
          </Button>
          {items.length > 0 && (
            <Button size="sm" variant={selecting ? 'outline' : 'ghost'} icon={<CheckSquare size={14} />} onClick={() => (setSelecting((s) => !s), setSelected(new Set()))}>
              {selecting ? 'Done' : 'Select'}
            </Button>
          )}
        </div>
      </div>

      {selecting && (
        <div className="glass sticky top-20 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-accent/30 p-3 animate-enter">
          <span className="px-1 text-sm font-medium text-fg">{selected.size} selected</span>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set(filtered.map((i) => i.id)))}>
            Select all ({filtered.length})
          </Button>
          <div className="ml-auto flex flex-wrap gap-2">
            <div className="w-40">
              <Select
                aria-label="Move selected to category"
                className="h-8 text-xs"
                value=""
                disabled={!selected.size}
                onChange={(e) => e.target.value && setCategory(selIds, e.target.value)}
              >
                <option value="">Move to…</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </div>
            <Button size="sm" icon={<Download size={14} />} disabled={!selected.size} onClick={() => download(selIds)}>
              Download
            </Button>
            <Button size="sm" variant="danger" icon={<Trash2 size={14} />} disabled={!selected.size} onClick={() => setConfirmDelete(selIds)}>
              Delete
            </Button>
          </div>
        </div>
      )}

      {/* Drop zone + grid */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
        }}
        className={cn('relative rounded-2xl transition-all', dragOver && 'ring-2 ring-accent ring-offset-4 ring-offset-base')}
      >
        {dragOver && (
          <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-2xl bg-accent/10 backdrop-blur-sm">
            <p className="flex items-center gap-2 font-display text-lg font-semibold text-fg">
              <ImagePlus /> Drop to add
            </p>
          </div>
        )}
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton aspect-video rounded-2xl" />
            ))}
          </div>
        ) : loadError ? (
          <EmptyState icon={<Info size={22} />} title="Storage unavailable" description={`${loadError} Private browsing modes sometimes block it.`} action={<Button onClick={refresh}>Try again</Button>} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ImagePlus size={22} />}
            title="No captures yet"
            description="Drag and drop screenshots or videos here, or upload them. Files named by the headset (like com.app.name-20240115-193012.jpg) are dated and tagged automatically."
            action={
              <Button variant="primary" icon={<Upload size={16} />} onClick={() => fileInput.current?.click()}>
                Upload files
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState icon={<Search size={22} />} title="No matches" description="No files match the current filters." action={<Button onClick={() => (setQ(''), setCat('all'), setType('all'))}>Clear filters</Button>} />
        ) : (
          <div className="space-y-6">
            {groups.map((g) => (
              <section key={g.label || 'all'}>
                {g.label && <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-subtle">{g.label}</h3>}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                  {g.items.map((i) => {
                    const isSel = selected.has(i.id);
                    return (
                      <button
                        key={i.id}
                        onClick={() => (selecting ? toggleSel(i.id) : setPreview(i.id))}
                        className={cn(
                          'group relative aspect-video overflow-hidden rounded-2xl border bg-surface-2 text-left transition-all',
                          isSel ? 'border-accent ring-2 ring-accent/40' : 'border-line hover:border-accent/40',
                        )}
                        aria-label={`${selecting ? 'Select' : 'Preview'} ${i.name}`}
                      >
                        {i.type.startsWith('image') ? (
                          <img src={urls.get(i.id)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        ) : (
                          <video src={urls.get(i.id)} muted preload="metadata" className="h-full w-full object-cover" />
                        )}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2.5 pt-8">
                          <p className="truncate text-xs font-medium text-white">{i.app ? prettyPackage(i.app) : i.name}</p>
                          <p className="text-[10px] text-white/70">{formatDateTime(i.capturedAt, prefs.clock24h)}</p>
                        </div>
                        {i.type.startsWith('video') && (
                          <span className="absolute right-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                            <Film size={11} className="mr-1 inline" /> Video
                          </span>
                        )}
                        {selecting && (
                          <span className="absolute left-2 top-2 text-white drop-shadow">{isSel ? <CheckSquare size={20} className="text-accent" /> : <Square size={20} />}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <Notice icon={<FolderInput size={16} />} title="Getting files off your headset">
        Connect the headset to a computer with a USB-C cable, allow access inside the headset, then copy from <span className="font-mono text-fg">Oculus/Screenshots</span> and{' '}
        <span className="font-mono text-fg">Oculus/VideoShots</span>. On macOS use an MTP app such as Android File Transfer or OpenMTP.
      </Notice>

      {/* Lightbox */}
      <Modal open={!!previewItem} onClose={() => setPreview(null)} size="xl">
        {previewItem && (
          <div>
            <div className="relative -mx-6 -mt-6 mb-4 flex min-h-56 items-center justify-center overflow-hidden rounded-t-3xl bg-black">
              {previewItem.type.startsWith('image') ? (
                <img src={urls.get(previewItem.id)} alt={previewItem.name} className="max-h-[65vh] w-auto object-contain" />
              ) : (
                <video src={urls.get(previewItem.id)} controls autoPlay className="max-h-[65vh] w-full" />
              )}
              {previewIdx > 0 && (
                <button onClick={() => setPreview(filtered[previewIdx - 1].id)} className="absolute left-3 grid h-10 w-10 place-items-center rounded-full bg-black/50 text-white hover:bg-black/70" aria-label="Previous">
                  <ChevronLeft size={20} />
                </button>
              )}
              {previewIdx < filtered.length - 1 && (
                <button onClick={() => setPreview(filtered[previewIdx + 1].id)} className="absolute right-3 grid h-10 w-10 place-items-center rounded-full bg-black/50 text-white hover:bg-black/70" aria-label="Next">
                  <ChevronRight size={20} />
                </button>
              )}
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="truncate font-medium text-fg">{previewItem.name}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {previewItem.app && <Badge tone="accent">{prettyPackage(previewItem.app)}</Badge>}
                  <Badge>{formatDateTime(previewItem.capturedAt, prefs.clock24h)}</Badge>
                  <Badge>{formatBytes(previewItem.size)}</Badge>
                  {previewItem.width && (
                    <Badge>
                      {previewItem.width} × {previewItem.height}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <div className="w-40">
                  <Select value={previewItem.category} onChange={(e) => setCategory([previewItem.id], e.target.value)} aria-label="Category" className="h-9">
                    {!categories.includes(previewItem.category) && <option>{previewItem.category}</option>}
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </Select>
                </div>
                <Button size="md" icon={<Download size={15} />} onClick={() => download([previewItem.id])}>
                  Download
                </Button>
                <Button size="md" variant="danger" icon={<Trash2 size={15} />} onClick={() => setConfirmDelete([previewItem.id])}>
                  Delete
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        danger
        title={`Delete ${confirmDelete?.length ?? 0} file${(confirmDelete?.length ?? 0) > 1 ? 's' : ''}?`}
        description="They’ll be removed from QuestHub on this device. Originals on your headset or computer aren’t affected."
        confirmLabel="Delete"
        onConfirm={() => confirmDelete && remove(confirmDelete)}
      />

      <Modal open={newCatOpen} onClose={() => setNewCatOpen(false)} title="Categories" description="Organise captures into your own categories." size="sm">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const c = newCat.trim();
            if (!c) return;
            if (categories.some((x) => x.toLowerCase() === c.toLowerCase())) return toast.error('That category already exists');
            setCategories((cs) => [...cs, c]);
            setNewCat('');
          }}
        >
          <Input placeholder="New category" value={newCat} maxLength={24} onChange={(e) => setNewCat(e.target.value)} aria-label="New category name" />
          <Button type="submit" icon={<Plus size={15} />}>
            Add
          </Button>
        </form>
        <ul className="mt-4 space-y-1.5">
          {categories.map((c) => (
            <li key={c} className="flex items-center justify-between rounded-xl bg-surface-2/60 px-3 py-2 text-sm">
              <span className="text-fg">{c}</span>
              <span className="flex items-center gap-2 text-xs text-subtle">
                {items.filter((i) => i.category === c).length}
                <button
                  onClick={() => {
                    if (categories.length <= 1) return toast.error('Keep at least one category');
                    setCategories((cs) => cs.filter((x) => x !== c));
                    if (uploadCat === c) setUploadCat('');
                  }}
                  className="text-subtle hover:text-bad"
                  aria-label={`Remove ${c}`}
                >
                  <X size={14} />
                </button>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-medium text-muted">Default category for new uploads</p>
          <Select value={uploadCat || categories[0]} onChange={(e) => setUploadCat(e.target.value)}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </div>
      </Modal>

      {uploading && (
        <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-2xl">
          <Spinner size={18} />
          <span className="text-sm text-fg">
            Saving {uploading.done} of {uploading.total}…
          </span>
        </div>
      )}
    </div>
  );
}
