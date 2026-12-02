import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HardDrive, Plus, Calculator, ListChecks, Lightbulb, Trash2, Pencil, PackageOpen, Table2, BarChart3, Info, X } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Field, Input, Segmented } from '../components/ui/Form';
import { EmptyState, Notice } from '../components/ui/States';
import { AppFormModal } from '../components/library/AppFormModal';
import { ConfirmDialog } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { useStore } from '../lib/store';
import { headsetStore, libraryStore, storageStore, type AppEntry } from '../lib/stores';
import { HEADSETS } from '../data/headsets';
import { formatGB } from '../lib/format';
import { cn } from '../lib/cn';

interface Segment {
  key: string;
  label: string;
  gb: number;
  color: string;
}

function StorageBar({ segments, capacity }: { segments: Segment[]; capacity: number }) {
  const [hover, setHover] = useState<string | null>(null);
  const hovered = segments.find((s) => s.key === hover);
  return (
    <div>
      <div className="relative">
        <div className="flex h-5 w-full gap-[2px] overflow-hidden rounded-[6px]" role="img" aria-label="Storage breakdown">
          {segments
            .filter((s) => s.gb > 0)
            .map((s) => (
              <div
                key={s.key}
                onMouseEnter={() => setHover(s.key)}
                onMouseLeave={() => setHover(null)}
                className={cn('h-full transition-opacity first:rounded-l-[4px] last:rounded-r-[4px]', hover && hover !== s.key && 'opacity-50')}
                style={{ width: `${(s.gb / capacity) * 100}%`, background: s.color, minWidth: 3 }}
              />
            ))}
        </div>
        {hovered && (
          <div className="pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-surface px-3 py-1.5 text-xs shadow-xl">
            <span className="font-medium text-fg">{hovered.label}</span> <span className="text-muted">· {formatGB(hovered.gb)} · {((hovered.gb / capacity) * 100).toFixed(1)}%</span>
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {segments.map((s) => (
          <div key={s.key} className="flex items-center gap-2 text-xs" onMouseEnter={() => setHover(s.key)} onMouseLeave={() => setHover(null)}>
            <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />
            <span className="text-muted">{s.label}</span>
            <span className="font-medium text-fg">{formatGB(s.gb)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StoragePage() {
  const [headset] = useStore(headsetStore);
  const [lib, setLib] = useStore(libraryStore);
  const [st, setSt] = useStore(storageStore);
  const toast = useToast();
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<AppEntry | null>(null);
  const [removing, setRemoving] = useState<AppEntry | null>(null);
  const [candidates, setCandidates] = useState<{ name: string; gb: number }[]>([]);
  const [candName, setCandName] = useState('');
  const [candGB, setCandGB] = useState('');
  const [avgGame, setAvgGame] = useState('5');

  const capacity = st.capacityGB ?? headset.storageTotalGB ?? null;
  const spec = headset.model ? HEADSETS[headset.model] : null;
  const installed = useMemo(() => lib.apps.filter((a) => a.installed), [lib.apps]);
  const appsGB = installed.reduce((s, a) => s + (a.sizeGB ?? 0), 0);
  const unsized = installed.filter((a) => a.sizeGB == null).length;
  const tracked = appsGB + st.mediaGB + st.systemGB + st.otherGB;
  const free = capacity != null ? capacity - tracked : null;
  const usedPct = capacity ? (tracked / capacity) * 100 : 0;

  const segments: Segment[] = [
    { key: 'apps', label: 'Apps & games', gb: appsGB, color: 'var(--qh-s1)' },
    { key: 'media', label: 'Screenshots & video', gb: st.mediaGB, color: 'var(--qh-s2)' },
    { key: 'system', label: 'System', gb: st.systemGB, color: 'var(--qh-s3)' },
    { key: 'other', label: 'Other', gb: st.otherGB, color: 'var(--qh-s4)' },
    { key: 'free', label: 'Free', gb: Math.max(0, free ?? 0), color: 'var(--qh-neutral)' },
  ];

  const bySize = [...installed].sort((a, b) => (b.sizeGB ?? -1) - (a.sizeGB ?? -1));
  const now = Date.now();
  const stale = installed.filter((a) => (a.sizeGB ?? 0) >= 1 && (a.lastPlayed == null || now - a.lastPlayed > 30 * 864e5));

  const candTotal = candidates.reduce((s, c) => s + c.gb, 0);
  const afterInstall = free != null ? free - candTotal : null;

  const recommendations: { text: string; tone: 'warn' | 'info' | 'good' }[] = [];
  if (capacity == null) recommendations.push({ text: 'Set your total storage to unlock the breakdown and calculator.', tone: 'info' });
  else {
    if (usedPct > 90) recommendations.push({ text: 'Storage is over 90% full. Updates and new installs may fail — free up space soon.', tone: 'warn' });
    else if (usedPct > 75) recommendations.push({ text: 'Storage is over 75% full. Consider removing a few large titles you’re not playing.', tone: 'warn' });
    else recommendations.push({ text: 'You have healthy headroom. Keeping at least 10% free helps updates install smoothly.', tone: 'good' });
  }
  if (stale.length)
    recommendations.push({
      text: `${stale.length} installed title${stale.length > 1 ? 's' : ''} over 1 GB ${stale.length > 1 ? 'haven’t' : 'hasn’t'} been played in 30+ days (or never logged). Uninstalling keeps your purchases — you can reinstall any time.`,
      tone: 'info',
    });
  if (st.mediaGB > 5) recommendations.push({ text: 'Copy screenshots and videos to a computer over USB, then delete them from the headset to reclaim space.', tone: 'info' });
  if (unsized) recommendations.push({ text: `${unsized} installed app${unsized > 1 ? 's have' : ' has'} no size entered, so totals are underestimated.`, tone: 'info' });
  if (headset.storageUsedGB != null && Math.abs(headset.storageUsedGB - tracked) > 2)
    recommendations.push({
      text: `Your headset profile says ${formatGB(headset.storageUsedGB)} used, but ${formatGB(tracked)} is tracked here. Add the difference under “Other” for an accurate picture.`,
      tone: 'info',
    });

  const num = (v: string) => Math.max(0, Number(v) || 0);

  return (
    <div className="space-y-6">
      <PageHeader
        toolId="storage"
        title="Storage Manager"
        description="Track what’s using space on your headset, plan new installs and find easy ways to free up room."
        actions={
          <Button variant="primary" icon={<Plus size={16} />} onClick={() => setAdding(true)}>
            Add app
          </Button>
        }
      />
      <Notice icon={<Info size={16} />}>
        Websites can’t read your headset’s storage. Enter the figures from <span className="text-fg">Settings › Storage</span> on your headset; apps are shared with your App Library.
      </Notice>

      <Card>
        <CardHeader
          title="Storage usage breakdown"
          icon={<HardDrive size={16} />}
          subtitle={capacity ? `${formatGB(tracked)} tracked of ${formatGB(capacity)} · ${usedPct.toFixed(0)}% used` : 'Set your capacity to begin'}
          action={
            <Segmented
              size="sm"
              value={view}
              onChange={setView}
              options={[
                { value: 'chart', label: 'Chart', icon: <BarChart3 size={13} /> },
                { value: 'table', label: 'Table', icon: <Table2 size={13} /> },
              ]}
            />
          }
        />
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Total capacity" hint={spec ? `${spec.name}: ${spec.storageOptionsGB.join(' / ')} GB models` : 'Usable space is a little less than advertised.'}>
            <Input
              type="number"
              min={1}
              trailing="GB"
              value={capacity ?? ''}
              placeholder="e.g. 128"
              onChange={(e) => setSt((s) => ({ ...s, capacityGB: e.target.value === '' ? null : num(e.target.value) }))}
            />
          </Field>
          <Field label="Screenshots & video">
            <Input type="number" min={0} step="0.1" trailing="GB" value={st.mediaGB || ''} placeholder="0" onChange={(e) => setSt((s) => ({ ...s, mediaGB: num(e.target.value) }))} />
          </Field>
          <Field label="System">
            <Input type="number" min={0} step="0.1" trailing="GB" value={st.systemGB || ''} placeholder="0" onChange={(e) => setSt((s) => ({ ...s, systemGB: num(e.target.value) }))} />
          </Field>
          <Field label="Other">
            <Input type="number" min={0} step="0.1" trailing="GB" value={st.otherGB || ''} placeholder="0" onChange={(e) => setSt((s) => ({ ...s, otherGB: num(e.target.value) }))} />
          </Field>
        </div>
        {capacity ? (
          view === 'chart' ? (
            <>
              <StorageBar segments={segments} capacity={Math.max(capacity, tracked)} />
              {free != null && free < 0 && <p className="mt-3 text-sm text-bad">Tracked items exceed the capacity by {formatGB(-free)} — check your numbers.</p>}
            </>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-subtle">
                  <th className="py-2 font-medium">Category</th>
                  <th className="py-2 text-right font-medium">Size</th>
                  <th className="py-2 text-right font-medium">Share</th>
                </tr>
              </thead>
              <tbody>
                {segments.map((s) => (
                  <tr key={s.key} className="border-t border-line/60">
                    <td className="py-2 text-fg">
                      <span className="mr-2 inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />
                      {s.label}
                    </td>
                    <td className="py-2 text-right text-fg">{formatGB(s.gb)}</td>
                    <td className="py-2 text-right text-muted">{((s.gb / capacity) * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : (
          <div className="flex flex-wrap gap-2">
            {(spec?.storageOptionsGB ?? [64, 128, 256, 512]).map((g) => (
              <Button key={g} size="sm" onClick={() => setSt((s) => ({ ...s, capacityGB: g }))}>
                {g} GB
              </Button>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Storage calculator" icon={<Calculator size={16} />} subtitle="Will your next downloads fit?" />
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              const gb = Number(candGB);
              if (!candName.trim() || !(gb > 0)) {
                toast.error('Enter a name and a size above 0 GB');
                return;
              }
              setCandidates((c) => [...c, { name: candName.trim(), gb }]);
              setCandName('');
              setCandGB('');
            }}
          >
            <Input placeholder="Game or app name" value={candName} onChange={(e) => setCandName(e.target.value)} aria-label="Planned download name" />
            <div className="flex gap-2">
              <div className="w-32">
                <Input type="number" step="0.1" min={0} trailing="GB" placeholder="Size" value={candGB} onChange={(e) => setCandGB(e.target.value)} aria-label="Planned download size" />
              </div>
              <Button type="submit" icon={<Plus size={15} />}>
                Add
              </Button>
            </div>
          </form>
          {candidates.length > 0 && (
            <ul className="mt-4 space-y-1.5">
              {candidates.map((c, i) => (
                <li key={i} className="flex items-center justify-between rounded-xl bg-surface-2/50 px-3 py-2 text-sm">
                  <span className="text-fg">{c.name}</span>
                  <span className="flex items-center gap-2 text-muted">
                    {formatGB(c.gb)}
                    <button onClick={() => setCandidates((cs) => cs.filter((_, j) => j !== i))} className="text-subtle hover:text-bad" aria-label={`Remove ${c.name}`}>
                      <X size={14} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-line p-3">
              <p className="text-xs text-muted">Free now</p>
              <p className="font-display text-lg font-semibold text-fg">{free != null ? formatGB(Math.max(0, free)) : '—'}</p>
            </div>
            <div className="rounded-xl border border-line p-3">
              <p className="text-xs text-muted">Planned</p>
              <p className="font-display text-lg font-semibold text-fg">{formatGB(candTotal)}</p>
            </div>
            <div className={cn('rounded-xl border p-3', afterInstall != null && afterInstall < 0 ? 'border-bad/40 bg-bad/[0.06]' : 'border-line')}>
              <p className="text-xs text-muted">After install</p>
              <p className={cn('font-display text-lg font-semibold', afterInstall != null && afterInstall < 0 ? 'text-bad' : 'text-fg')}>
                {afterInstall != null ? (afterInstall < 0 ? `−${formatGB(-afterInstall)}` : formatGB(afterInstall)) : '—'}
              </p>
            </div>
          </div>
          {afterInstall != null && candidates.length > 0 && (
            <p className={cn('mt-3 text-sm', afterInstall < 0 ? 'text-bad' : 'text-good')}>
              {afterInstall < 0 ? `Not enough space — free up ${formatGB(-afterInstall)} first.` : 'Everything fits.'}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm text-muted">
            How many games of
            <div className="w-24">
              <Input type="number" min={0.1} step="0.5" value={avgGame} onChange={(e) => setAvgGame(e.target.value)} trailing="GB" aria-label="Average game size" />
            </div>
            fit?
            <span className="font-display text-lg font-semibold text-fg">{free != null && Number(avgGame) > 0 ? Math.max(0, Math.floor(free / Number(avgGame))) : '—'}</span>
          </div>
        </Card>

        <Card>
          <CardHeader title="Recommendations" icon={<Lightbulb size={16} />} />
          <ul className="space-y-2.5">
            {recommendations.map((r) => (
              <li key={r.text} className="flex gap-2.5 text-sm">
                <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', r.tone === 'warn' ? 'bg-warn' : r.tone === 'good' ? 'bg-good' : 'bg-accent')} />
                <span className="text-muted">{r.text}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 rounded-xl border border-line bg-surface-2/40 p-4 text-sm">
            <p className="mb-2 font-medium text-fg">Quick ways to free space</p>
            <ul className="list-inside list-disc space-y-1 text-muted">
              <li>Uninstall games you’ve finished — purchases and most cloud saves are kept.</li>
              <li>Move captures to a computer (see the guide in Screenshot Manager).</li>
              <li>Delete downloaded videos and offline media inside media apps.</li>
              <li>Remove sideloaded APKs and their OBB data you no longer use.</li>
            </ul>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="App & game storage organiser"
          icon={<ListChecks size={16} />}
          subtitle={`${installed.length} installed · largest first`}
          action={
            <Link to="/library" className="text-sm font-medium text-accent hover:underline">
              Open library
            </Link>
          }
        />
        {bySize.length === 0 ? (
          <EmptyState
            icon={<PackageOpen size={22} />}
            title="No installed apps tracked yet"
            description="Add the apps on your headset with their sizes to see where your space is going."
            action={
              <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>
                Add your first app
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-line/60">
            {bySize.map((a) => {
              const pct = capacity && a.sizeGB ? (a.sizeGB / capacity) * 100 : 0;
              const isStale = stale.includes(a);
              return (
                <div key={a.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium text-fg">{a.name}</p>
                      <Badge>{a.category}</Badge>
                      {isStale && <Badge tone="warn">Unused 30+ days</Badge>}
                    </div>
                    <div className="mt-1.5 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-fg/[0.08]">
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, pct * 4)}%`, background: 'var(--qh-s1)' }} />
                    </div>
                  </div>
                  <span className="w-20 text-right text-sm font-medium text-fg">{a.sizeGB != null ? formatGB(a.sizeGB, 2) : <span className="text-subtle">no size</span>}</span>
                  <div className="flex gap-1">
                    <Button size="icon-sm" variant="ghost" onClick={() => setEditing(a)} aria-label={`Edit ${a.name}`}>
                      <Pencil size={14} />
                    </Button>
                    <Button size="icon-sm" variant="ghost" onClick={() => setRemoving(a)} aria-label={`Mark ${a.name} as uninstalled`} title="Mark as uninstalled">
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <AppFormModal open={adding || !!editing} app={editing} onClose={() => (setAdding(false), setEditing(null))} />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={`Mark ${removing?.name ?? ''} as uninstalled?`}
        description="It stays in your App Library so you can track it, but no longer counts toward storage. Remember to uninstall it on the headset too."
        confirmLabel="Mark uninstalled"
        onConfirm={() => {
          if (!removing) return;
          setLib((l) => ({ ...l, apps: l.apps.map((a) => (a.id === removing.id ? { ...a, installed: false } : a)) }));
          toast.success('Marked as uninstalled', `${formatGB(removing.sizeGB ?? 0)} freed in your plan`);
        }}
      />
    </div>
  );
}
