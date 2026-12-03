import { useEffect, useRef, useState } from 'react';
import { Palette, Headset, Ruler, Database, Info, Download, Upload, Trash2, Check, ShieldCheck, Plug, Heart } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Field, Select, Segmented, Toggle } from '../components/ui/Form';
import { ConfirmDialog } from '../components/ui/Modal';
import { LogoMark } from '../components/ui/Logo';
import { useToast } from '../components/ui/Toast';
import { usePrefs } from '../hooks/usePrefs';
import { exportAllStores, importStores, resetAllStores } from '../lib/store';
import type { AccentId, ThemeId } from '../lib/stores';
import { mediaDb } from '../lib/mediaDb';
import { HEADSET_LIST, type HeadsetId } from '../data/headsets';
import { DATA_SOURCES } from '../services/device';
import { downloadBlob, formatBytes } from '../lib/format';
import { cn } from '../lib/cn';

const THEMES: { id: ThemeId; name: string; bg: string; surface: string; line: string }[] = [
  { id: 'void', name: 'Void', bg: '#080a12', surface: '#151a29', line: '#1f2538' },
  { id: 'midnight', name: 'Midnight', bg: '#070b1a', surface: '#121b36', line: '#1d2a4d' },
  { id: 'light', name: 'Light', bg: '#f4f5fb', surface: '#ffffff', line: '#dde1ee' },
];
const ACCENTS: { id: AccentId; name: string; a: string; b: string }[] = [
  { id: 'violet', name: 'Electric violet', a: '#8b5cf6', b: '#3b82f6' },
  { id: 'blue', name: 'Electric blue', a: '#3b82f6', b: '#22d3ee' },
  { id: 'cyan', name: 'Cyan', a: '#06b6d4', b: '#8b5cf6' },
  { id: 'emerald', name: 'Emerald', a: '#10b981', b: '#06b6d4' },
  { id: 'rose', name: 'Rose', a: '#f43f5e', b: '#a855f7' },
  { id: 'amber', name: 'Amber', a: '#f59e0b', b: '#ef4444' },
];

export const APP_VERSION = '1.0.0';

export default function Settings() {
  const [prefs, setPrefs] = usePrefs();
  const toast = useToast();
  const [clearing, setClearing] = useState(false);
  const [usage, setUsage] = useState<{ local: number; media: number; count: number } | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const measure = async () => {
    let local = 0;
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith('questhub:'))
        .forEach((k) => (local += (localStorage.getItem(k)?.length ?? 0) * 2));
    } catch {
      /* ignore */
    }
    let media = 0;
    let count = 0;
    try {
      const items = await mediaDb.all();
      count = items.length;
      media = items.reduce((s, i) => s + i.size, 0);
    } catch {
      /* ignore */
    }
    setUsage({ local, media, count });
  };
  useEffect(() => {
    measure();
  }, []);

  const set = <K extends keyof typeof prefs>(k: K, v: (typeof prefs)[K]) => setPrefs((p) => ({ ...p, [k]: v }));

  const exportData = () => {
    const payload = { app: 'QuestHub', version: APP_VERSION, exportedAt: new Date().toISOString(), data: exportAllStores() };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), `questhub-backup-${new Date().toISOString().slice(0, 10)}.json`);
    toast.success('Backup downloaded', 'Screenshots aren’t included — download them from Screenshot Manager.');
  };

  const importData = async (file: File) => {
    try {
      const json = JSON.parse(await file.text());
      if (json?.app !== 'QuestHub' || typeof json.data !== 'object') throw new Error('Not a QuestHub backup file.');
      const n = importStores(json.data);
      toast.success('Backup restored', `${n} data sets imported.`);
      measure();
    } catch (e) {
      toast.error('Import failed', e instanceof Error ? e.message : 'The file couldn’t be read.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Preferences" title="Settings" description="Personalise QuestHub. Everything is saved in this browser — no account required." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Appearance" icon={<Palette size={16} />} />
          <p className="mb-2 text-xs font-medium text-muted">Theme</p>
          <div className="grid grid-cols-3 gap-3">
            {THEMES.map((t) => (
              <button key={t.id} onClick={() => set('theme', t.id)} aria-pressed={prefs.theme === t.id} className={cn('rounded-2xl border p-2 text-left transition-all', prefs.theme === t.id ? 'border-accent ring-2 ring-accent/30' : 'border-line hover:border-accent/40')}>
                <div className="h-16 rounded-xl p-2" style={{ background: t.bg, border: `1px solid ${t.line}` }}>
                  <div className="h-2 w-8 rounded-full" style={{ background: 'var(--qh-accent)' }} />
                  <div className="mt-2 h-6 rounded-md" style={{ background: t.surface, border: `1px solid ${t.line}` }} />
                </div>
                <p className="mt-2 flex items-center justify-between px-1 text-sm font-medium text-fg">
                  {t.name} {prefs.theme === t.id && <Check size={14} className="text-accent" />}
                </p>
              </button>
            ))}
          </div>
          <p className="mb-2 mt-5 text-xs font-medium text-muted">Accent colour</p>
          <div className="flex flex-wrap gap-3">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                onClick={() => set('accent', a.id)}
                aria-label={a.name}
                aria-pressed={prefs.accent === a.id}
                title={a.name}
                className={cn('grid h-11 w-11 place-items-center rounded-full transition-transform hover:scale-110', prefs.accent === a.id && 'ring-2 ring-fg ring-offset-2 ring-offset-surface')}
                style={{ background: `linear-gradient(135deg, ${a.a}, ${a.b})` }}
              >
                {prefs.accent === a.id && <Check size={18} className="text-white" />}
              </button>
            ))}
          </div>
          <div className="mt-5 space-y-2 border-t border-line pt-4">
            <Toggle checked={prefs.reduceMotion} onChange={(v) => set('reduceMotion', v)} label="Reduce motion" description="Minimise animations and transitions." />
            <Toggle checked={prefs.sidebarCollapsed} onChange={(v) => set('sidebarCollapsed', v)} label="Compact sidebar" description="Show icons only on large screens." />
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Headset" icon={<Headset size={16} />} />
            <Field label="Preferred headset" hint="Used as the default in tools when no headset profile is set.">
              <Select value={prefs.preferredHeadset} onChange={(e) => set('preferredHeadset', e.target.value as HeadsetId)}>
                {HEADSET_LIST.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </Select>
            </Field>
          </Card>
          <Card>
            <CardHeader title="Units & display" icon={<Ruler size={16} />} />
            <div className="space-y-4">
              <Field label="Measurement units">
                <Segmented
                  value={prefs.units}
                  onChange={(v) => set('units', v)}
                  options={[
                    { value: 'metric', label: 'Metric (m)' },
                    { value: 'imperial', label: 'Imperial (ft)' },
                  ]}
                />
              </Field>
              <Field label="Time format">
                <Segmented
                  value={prefs.clock24h ? '24' : '12'}
                  onChange={(v) => set('clock24h', v === '24')}
                  options={[
                    { value: '24', label: '24-hour' },
                    { value: '12', label: '12-hour' },
                  ]}
                />
              </Field>
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader title="Your data" icon={<Database size={16} />} subtitle="Stored only in this browser on this device." />
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-line p-3">
              <p className="text-xs text-muted">Preferences & tool data</p>
              <p className="font-display text-lg font-semibold text-fg">{usage ? formatBytes(usage.local) : '…'}</p>
            </div>
            <div className="rounded-xl border border-line p-3">
              <p className="text-xs text-muted">Screenshots & videos</p>
              <p className="font-display text-lg font-semibold text-fg">{usage ? `${formatBytes(usage.media)} · ${usage.count}` : '…'}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button icon={<Download size={15} />} onClick={exportData}>
              Export backup
            </Button>
            <Button icon={<Upload size={15} />} onClick={() => importRef.current?.click()}>
              Import backup
            </Button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importData(f);
                e.target.value = '';
              }}
            />
            <Button variant="danger" icon={<Trash2 size={15} />} onClick={() => setClearing(true)}>
              Clear all data
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader title="Connections" icon={<Plug size={16} />} subtitle="Where live headset data can come from" />
          <ul className="space-y-2">
            {DATA_SOURCES.map((s) => (
              <li key={s.id} className="rounded-xl border border-line p-3 text-sm">
                <p className="font-medium text-fg">{s.label}</p>
                <p className="text-xs text-muted">{s.description}</p>
              </li>
            ))}
            <li className="rounded-xl border border-dashed border-line p-3 text-sm">
              <p className="font-medium text-muted">More integrations</p>
              <p className="text-xs text-subtle">QuestHub’s data layer is ready for future connections such as a companion app or official APIs. None are active today, so no live headset data is shown unless you open QuestHub on the headset itself.</p>
            </li>
          </ul>
        </Card>
      </div>

      <Card>
        <CardHeader title="About QuestHub" icon={<Info size={16} />} />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <LogoMark size={64} />
          <div className="space-y-2 text-sm text-muted">
            <p>
              <span className="font-display text-base font-semibold text-fg">QuestHub</span> · version {APP_VERSION}
            </p>
            <p>Everything your Meta Quest needs — a free, account-free toolkit for planning, tracking and optimising your VR setup.</p>
            <p className="flex items-start gap-2">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-good" />
              Privacy first: your data never leaves this browser. QuestHub only contacts other sites when you use the Wi-Fi speed test (Cloudflare’s speed-test servers) or open the Sideloader, which embeds the third-party LoadQuestThings site.
            </p>
            <p className="text-xs text-subtle">
              QuestHub is an independent project and is not affiliated with, endorsed by or sponsored by Meta Platforms, Inc. Meta, Meta Quest and Meta Horizon are trademarks of Meta Platforms, Inc.
            </p>
            <p className="flex items-center gap-1.5 text-xs text-subtle">
              Built with <Heart size={12} className="text-bad" /> for the VR community.
            </p>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={clearing}
        onClose={() => setClearing(false)}
        danger
        title="Clear all QuestHub data?"
        description="This deletes your preferences, headset profile, library, logs, boundary plans and all uploaded screenshots from this browser. This can’t be undone — export a backup first if you need one."
        confirmLabel="Delete everything"
        onConfirm={async () => {
          resetAllStores();
          try {
            await mediaDb.clear();
          } catch {
            /* ignore */
          }
          toast.success('All data cleared', 'QuestHub has been reset to defaults.');
          measure();
        }}
      />
    </div>
  );
}
