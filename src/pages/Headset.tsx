import { useState } from 'react';
import { Check, Monitor, Cpu, MemoryStick, Eye, Gauge, HardDrive, Battery, Wifi, Camera, Calendar, Info } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { HeadsetOverview } from '../components/headset/HeadsetOverview';
import { Card, CardHeader } from '../components/ui/Card';
import { Segmented } from '../components/ui/Form';
import { Notice } from '../components/ui/States';
import { HEADSET_LIST, HEADSETS, type HeadsetId, type HeadsetSpec } from '../data/headsets';
import { useStore } from '../lib/store';
import { headsetStore } from '../lib/stores';
import { usePrefs } from '../hooks/usePrefs';
import { cn } from '../lib/cn';

const rows: { label: string; icon: React.ReactNode; get: (h: HeadsetSpec) => string }[] = [
  { label: 'Released', icon: <Calendar size={14} />, get: (h) => h.released },
  { label: 'Chipset', icon: <Cpu size={14} />, get: (h) => h.chipset },
  { label: 'Memory', icon: <MemoryStick size={14} />, get: (h) => `${h.ramGB} GB` },
  { label: 'Resolution per eye', icon: <Monitor size={14} />, get: (h) => `${h.resolutionPerEye[0]} × ${h.resolutionPerEye[1]}` },
  { label: 'Display', icon: <Monitor size={14} />, get: (h) => h.displayType },
  { label: 'Lenses', icon: <Eye size={14} />, get: (h) => h.lenses },
  { label: 'Field of view (approx.)', icon: <Eye size={14} />, get: (h) => h.fov },
  { label: 'Refresh rates', icon: <Gauge size={14} />, get: (h) => h.refreshRates.map((r) => `${r} Hz`).join(', ') },
  { label: 'Storage options', icon: <HardDrive size={14} />, get: (h) => h.storageOptionsGB.map((g) => `${g} GB`).join(' / ') },
  { label: 'Battery life', icon: <Battery size={14} />, get: (h) => h.batteryLife },
  { label: 'Charge time', icon: <Battery size={14} />, get: (h) => h.chargeTime },
  { label: 'Wireless', icon: <Wifi size={14} />, get: (h) => h.wifi },
  { label: 'Passthrough', icon: <Camera size={14} />, get: (h) => h.passthrough },
];

export default function HeadsetPage() {
  const [profile] = useStore(headsetStore);
  const [prefs] = usePrefs();
  const [view, setView] = useState<'single' | 'compare'>('single');
  const [selected, setSelected] = useState<HeadsetId>(profile.model ?? prefs.preferredHeadset);
  const spec = HEADSETS[selected];

  return (
    <div className="space-y-6">
      <PageHeader toolId="headset" title="Headset" description="Your headset profile, plus official specifications for every Meta Quest model." />
      <HeadsetOverview />

      <Card>
        <CardHeader
          title="Specifications"
          subtitle="From Meta’s published spec sheets. Battery and charge times vary with content and settings."
          icon={<Info size={16} />}
          action={
            <Segmented
              size="sm"
              value={view}
              onChange={setView}
              options={[
                { value: 'single', label: 'Single' },
                { value: 'compare', label: 'Compare' },
              ]}
            />
          }
        />
        {view === 'single' ? (
          <>
            <div className="mb-5 flex flex-wrap gap-2">
              {HEADSET_LIST.map((h) => (
                <button
                  key={h.id}
                  onClick={() => setSelected(h.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition-all',
                    selected === h.id ? 'border-accent/50 bg-accent/12 text-fg' : 'border-line text-muted hover:text-fg',
                  )}
                >
                  {selected === h.id && <Check size={14} className="text-accent" />}
                  {h.name.replace('Meta ', '')}
                  {profile.model === h.id && <span className="rounded bg-fg/10 px-1.5 text-[10px] text-muted">yours</span>}
                </button>
              ))}
            </div>
            <div className="grid gap-x-8 sm:grid-cols-2">
              {rows.map((r) => (
                <div key={r.label} className="flex items-start justify-between gap-4 border-b border-line/60 py-3 text-sm">
                  <span className="flex items-center gap-2 text-muted">
                    <span className="text-subtle">{r.icon}</span>
                    {r.label}
                  </span>
                  <span className="text-right font-medium text-fg">{r.get(spec)}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 space-y-2">
              <Notice icon={<Info size={16} />} title="Status">
                {spec.status}
              </Notice>
              {spec.notes.map((n) => (
                <p key={n} className="text-xs text-muted">
                  • {n}
                </p>
              ))}
            </div>
          </>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="text-left">
                  <th className="sticky left-0 bg-surface py-2 pr-4 text-xs font-medium text-subtle">Spec</th>
                  {HEADSET_LIST.map((h) => (
                    <th key={h.id} className="px-3 py-2 font-display text-sm font-semibold text-fg">
                      {h.name.replace('Meta ', '')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label} className="border-t border-line/60 align-top">
                    <td className="sticky left-0 bg-surface py-2.5 pr-4 text-xs text-muted">{r.label}</td>
                    {HEADSET_LIST.map((h) => (
                      <td key={h.id} className={cn('px-3 py-2.5 text-fg', profile.model === h.id && 'bg-accent/[0.06]')}>
                        {r.get(h)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
