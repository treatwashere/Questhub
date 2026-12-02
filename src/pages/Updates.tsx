import { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, Plus, Trash2, History, CheckCircle2, AlertTriangle, HelpCircle, Cpu, Rocket, Layers, Headset, Download, Info } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Field, Input, Segmented, Textarea } from '../components/ui/Form';
import { EmptyState, Notice, Spinner } from '../components/ui/States';
import { Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { useStore, uid } from '../lib/store';
import { headsetStore, updatesStore } from '../lib/stores';
import { compareVersions, OFFICIAL_RELEASE_NOTES_URL, REFERENCE_REVIEWED, referenceFeed, type TimelineEntry, type TimelineKind } from '../data/updates';
import { formatDate } from '../lib/format';
import { cn } from '../lib/cn';

const VERSION_RE = /^v?\d+(\.\d+)*$/i;
const kindMeta: Record<TimelineKind, { label: string; icon: typeof Cpu; tone: 'accent' | 'good' | 'warn' }> = {
  release: { label: 'Software', icon: Cpu, tone: 'accent' },
  hardware: { label: 'Hardware', icon: Headset, tone: 'good' },
  platform: { label: 'Platform', icon: Layers, tone: 'warn' },
};

function monthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export default function Updates() {
  const [data, setData] = useStore(updatesStore);
  const [headset, setHeadset] = useStore(headsetStore);
  const toast = useToast();
  const [timeline, setTimeline] = useState<TimelineEntry[] | null>(null);
  const [feedError, setFeedError] = useState(false);
  const [kind, setKind] = useState<'all' | TimelineKind>('all');
  const [latestDraft, setLatestDraft] = useState(data.latestSeen);
  const [adding, setAdding] = useState(false);
  const [entry, setEntry] = useState({ version: '', date: new Date().toISOString().slice(0, 10), notes: '' });
  const [entryErr, setEntryErr] = useState('');

  useEffect(() => {
    referenceFeed
      .fetch()
      .then(setTimeline)
      .catch(() => setFeedError(true));
  }, []);

  const yours = headset.softwareVersion;
  const latest = data.latestSeen;
  const status: 'current' | 'behind' | 'unknown' = !yours || !latest ? 'unknown' : compareVersions(yours, latest) >= 0 ? 'current' : 'behind';
  const reviewedMonths = (() => {
    const [y, m] = REFERENCE_REVIEWED.split('-').map(Number);
    const now = new Date();
    return (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m);
  })();

  const saveLatest = () => {
    const v = latestDraft.trim();
    if (!VERSION_RE.test(v)) return toast.error('Enter a version like v74 or 74.0.0.123');
    setData((d) => ({ ...d, latestSeen: v, latestSeenAt: Date.now() }));
    toast.success('Latest version recorded', v);
  };

  const addEntry = () => {
    const v = entry.version.trim();
    if (!VERSION_RE.test(v)) return setEntryErr('Use a format like v74 or 74.0.0.123.');
    const at = new Date(entry.date).getTime();
    if (Number.isNaN(at)) return setEntryErr('Choose a valid date.');
    setData((d) => ({ ...d, entries: [{ id: uid(), version: v, installedAt: at, notes: entry.notes.trim() }, ...d.entries].sort((a, b) => b.installedAt - a.installedAt) }));
    // Keep the headset profile in sync when this is the newest entry.
    if (!headset.softwareVersion || compareVersions(v, headset.softwareVersion) > 0) setHeadset((h) => ({ ...h, softwareVersion: v, lastUpdated: Date.now() }));
    setAdding(false);
    setEntry({ version: '', date: new Date().toISOString().slice(0, 10), notes: '' });
    setEntryErr('');
    toast.success('Update logged', v);
  };

  const shown = timeline?.filter((t) => kind === 'all' || t.kind === kind) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        toolId="updates"
        title="Update Tracker"
        description="Keep track of Meta Quest software versions, your own update history and where to find official release notes."
        actions={
          <a href={OFFICIAL_RELEASE_NOTES_URL} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-accent px-4 text-sm font-medium text-accent-fg">
            Official release notes <ExternalLink size={15} />
          </a>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Latest known version" icon={<Rocket size={16} />} subtitle="Confirm it on Meta’s official release notes, then record it here." />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-accent/30 bg-accent/[0.07] p-5">
              <p className="text-xs text-muted">Latest version you confirmed</p>
              <p className="mt-1 font-display text-4xl font-bold text-fg">{latest || '—'}</p>
              <p className="mt-1 text-xs text-subtle">{data.latestSeenAt ? `Recorded ${formatDate(data.latestSeenAt)}` : 'Not recorded yet'}</p>
            </div>
            <div className="rounded-2xl border border-line p-5">
              <p className="text-xs text-muted">Your headset</p>
              <p className="mt-1 font-display text-4xl font-bold text-fg">{yours || '—'}</p>
              <div className="mt-1.5">
                {status === 'current' && (
                  <Badge tone="good" icon={<CheckCircle2 size={11} />}>
                    Up to date
                  </Badge>
                )}
                {status === 'behind' && (
                  <Badge tone="warn" icon={<AlertTriangle size={11} />}>
                    Update available
                  </Badge>
                )}
                {status === 'unknown' && (
                  <Badge icon={<HelpCircle size={11} />}>{yours ? 'Record the latest version to compare' : 'Add your version in Headset'}</Badge>
                )}
              </div>
            </div>
          </div>
          <form
            className="mt-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              saveLatest();
            }}
          >
            <Input placeholder="Latest version from official notes, e.g. v74" value={latestDraft} onChange={(e) => setLatestDraft(e.target.value)} aria-label="Latest version" />
            <Button type="submit" icon={<RefreshCw size={15} />}>
              Save latest
            </Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="How to update" icon={<Download size={16} />} />
          <ol className="space-y-2.5 text-sm text-muted">
            {[
              'Charge to at least 50% and connect to Wi-Fi.',
              'Open Settings and find Software Update (under System or General).',
              'Download and install any available update.',
              'Check the version under About, then log it below.',
            ].map((s, i) => (
              <li key={s} className="flex gap-2.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-accent/12 text-[11px] font-bold text-accent">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-subtle">Meta rolls updates out gradually, so it can take a few days for a new version to reach your headset.</p>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Your update history"
          icon={<History size={16} />}
          action={
            <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={() => setAdding(true)}>
              Log update
            </Button>
          }
        />
        {data.entries.length === 0 ? (
          <EmptyState icon={<History size={22} />} title="No updates logged" description="Log each version your headset installs to build a personal history." />
        ) : (
          <ol className="relative space-y-4 border-l border-line pl-6">
            {data.entries.map((e) => (
              <li key={e.id} className="relative">
                <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full border-2 border-accent bg-base" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-semibold text-fg">{e.version}</span>
                  <span className="text-xs text-subtle">{formatDate(e.installedAt)}</span>
                  <button onClick={() => setData((d) => ({ ...d, entries: d.entries.filter((x) => x.id !== e.id) }))} className="ml-auto text-subtle hover:text-bad" aria-label={`Delete ${e.version}`}>
                    <Trash2 size={14} />
                  </button>
                </div>
                {e.notes && <p className="mt-1 text-sm text-muted">{e.notes}</p>}
              </li>
            ))}
          </ol>
        )}
      </Card>

      <Card>
        <CardHeader
          title="Reference timeline"
          icon={<Layers size={16} />}
          subtitle="Key Meta Quest milestones from official Meta sources."
          action={
            <Segmented
              size="sm"
              value={kind}
              onChange={setKind}
              options={[
                { value: 'all', label: 'All' },
                { value: 'release', label: 'Software' },
                { value: 'hardware', label: 'Hardware' },
              ]}
            />
          }
        />
        <Notice icon={<Info size={16} />} tone={reviewedMonths > 3 ? 'warn' : 'info'} className="mb-5">
          This is a short curated list, last reviewed {monthLabel(REFERENCE_REVIEWED)}
          {reviewedMonths > 3 ? ' — newer versions have almost certainly been released since' : ''}. QuestHub can’t fetch Meta’s release notes automatically, so always check the{' '}
          <a href={OFFICIAL_RELEASE_NOTES_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">
            official release notes
          </a>{' '}
          for the current version and full details.
        </Notice>
        {feedError ? (
          <EmptyState icon={<AlertTriangle size={22} />} title="Couldn’t load the timeline" description="Please refresh the page." />
        ) : !timeline ? (
          <div className="flex justify-center py-10">
            <Spinner size={28} />
          </div>
        ) : (
          <div className="stagger grid gap-3 md:grid-cols-2">
            {shown.map((t) => {
              const meta = kindMeta[t.kind];
              return (
                <div key={t.id} className="rounded-2xl border border-line bg-surface-2/40 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={meta.tone} icon={<meta.icon size={11} />}>
                      {meta.label}
                    </Badge>
                    <span className="text-xs text-subtle">{monthLabel(t.date)}</span>
                  </div>
                  <p className="mt-2 font-display font-semibold text-fg">{t.title}</p>
                  <p className="mt-1 text-sm text-muted">{t.summary}</p>
                  <ul className="mt-2 space-y-1">
                    {t.highlights.map((h) => (
                      <li key={h} className="text-xs text-muted">
                        • {h}
                      </li>
                    ))}
                  </ul>
                  <a href={t.source} target="_blank" rel="noopener noreferrer" className={cn('mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline')}>
                    Source <ExternalLink size={11} />
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Log an update"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={addEntry}>
              Save
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Version" error={entryErr}>
            <Input placeholder="e.g. v74" value={entry.version} onChange={(e) => setEntry((x) => ({ ...x, version: e.target.value }))} />
          </Field>
          <Field label="Installed on">
            <Input type="date" value={entry.date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setEntry((x) => ({ ...x, date: e.target.value }))} />
          </Field>
          <Field label="Notes (optional)" className="sm:col-span-2">
            <Textarea placeholder="What changed for you?" maxLength={300} value={entry.notes} onChange={(e) => setEntry((x) => ({ ...x, notes: e.target.value }))} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
