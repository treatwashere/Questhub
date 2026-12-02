import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Battery, BatteryCharging, HardDrive, Cpu, Wifi, WifiOff, Clock, Pencil, Radio, Info, Headset } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Select } from '../ui/Form';
import { ProgressBar, Ring } from '../ui/Meter';
import { HeadsetEditor } from './HeadsetEditor';
import { HEADSET_LIST, HEADSETS, type HeadsetId } from '../../data/headsets';
import { headsetStore } from '../../lib/stores';
import { useStore } from '../../lib/store';
import { useLiveDevice } from '../../hooks/useLiveDevice';
import { formatGB, timeAgo, formatDateTime } from '../../lib/format';
import { usePrefs } from '../../hooks/usePrefs';
import { cn } from '../../lib/cn';

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/40 px-3.5 py-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium uppercase tracking-wider text-subtle">{label}</p>
        <div className="truncate text-sm font-medium text-fg">{children}</div>
      </div>
    </div>
  );
}

export function HeadsetOverview() {
  const [profile, setProfile] = useStore(headsetStore);
  const [prefs] = usePrefs();
  const live = useLiveDevice();
  const [editing, setEditing] = useState(false);

  const liveModel = live.info.questModel;
  const modelId: HeadsetId | null = profile.model;
  const spec = modelId ? HEADSETS[modelId] : null;
  const battery = live.battery?.level ?? profile.batteryPercent;
  const batterySource = live.battery ? 'live' : profile.batteryPercent != null ? 'manual' : null;
  const usedPct = profile.storageTotalGB && profile.storageUsedGB != null ? (profile.storageUsedGB / profile.storageTotalGB) * 100 : null;

  return (
    <Card className="overflow-hidden p-0">
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
      <div className="relative flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-accent text-white shadow-lg">
            <Headset size={22} />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-fg">Headset Overview</h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              {live.info.isQuestBrowser ? (
                <Badge tone="good" icon={<Radio size={11} />}>
                  Live: {live.info.questModelLabel}
                </Badge>
              ) : (
                <Badge tone="neutral" icon={<Info size={11} />}>
                  Manual profile · no live connection
                </Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Select
            aria-label="Headset model"
            value={modelId ?? ''}
            onChange={(e) => {
              const m = (e.target.value || null) as HeadsetId | null;
              setProfile((p) => ({ ...p, model: m, lastUpdated: Date.now() }));
            }}
            className="min-w-44"
          >
            <option value="">Select headset…</option>
            {HEADSET_LIST.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name.replace('Meta ', '')}
              </option>
            ))}
          </Select>
          <Button variant="secondary" icon={<Pencil size={15} />} onClick={() => setEditing(true)}>
            <span className="hidden sm:inline">Edit details</span>
          </Button>
        </div>
      </div>

      {liveModel && liveModel !== modelId && (
        <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-line bg-good/[0.06] px-5 py-3 text-sm">
          <span className="text-muted">
            This browser reports a <span className="font-medium text-fg">{HEADSETS[liveModel].name}</span>.
          </span>
          <Button size="sm" variant="outline" onClick={() => setProfile((p) => ({ ...p, model: liveModel, lastUpdated: Date.now() }))}>
            Use detected model
          </Button>
        </div>
      )}

      <div className="relative grid gap-5 p-5 md:grid-cols-[auto_1fr]">
        <div className="flex items-center gap-5 md:flex-col md:justify-center md:px-4">
          <Ring value={battery} size={128} tone={battery != null && battery <= 20 ? 'var(--qh-bad)' : undefined}>
            <div>
              {battery != null ? (
                <>
                  <p className="font-display text-3xl font-bold text-fg">
                    {battery}
                    <span className="text-base text-muted">%</span>
                  </p>
                  <p className="text-[11px] text-subtle">{batterySource === 'live' ? (live.battery?.charging ? 'Charging · live' : 'Live') : 'Entered manually'}</p>
                </>
              ) : (
                <>
                  <Battery className="mx-auto text-subtle" size={22} />
                  <p className="mt-1 text-[11px] text-subtle">No battery data</p>
                </>
              )}
            </div>
          </Ring>
          <div className="md:text-center">
            <p className="font-display text-base font-semibold text-fg">{profile.nickname || spec?.name || 'No headset selected'}</p>
            <p className="text-xs text-muted">{spec ? spec.chipset : 'Choose your model to see specs'}</p>
            {battery == null && (
              <button onClick={() => setEditing(true)} className="mt-2 text-xs font-medium text-accent hover:underline">
                Add battery level
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Row icon={<HardDrive size={16} />} label="Storage">
            {profile.storageTotalGB != null && profile.storageUsedGB != null ? (
              <div>
                <span>
                  {formatGB(profile.storageUsedGB)} of {formatGB(profile.storageTotalGB)}
                </span>
                <ProgressBar value={usedPct ?? 0} className="mt-1.5 h-1.5" tone={usedPct != null && usedPct > 90 ? 'bad' : usedPct != null && usedPct > 75 ? 'warn' : 'accent'} />
              </div>
            ) : (
              <span className="text-subtle">Not entered</span>
            )}
          </Row>
          <Row icon={<Cpu size={16} />} label="Software version">
            {profile.softwareVersion ? profile.softwareVersion : <span className="text-subtle">Not entered</span>}
          </Row>
          <Row icon={profile.wifiStatus === 'disconnected' ? <WifiOff size={16} /> : <Wifi size={16} />} label="Headset Wi-Fi">
            <span className={cn(profile.wifiStatus === 'connected' && 'text-good', profile.wifiStatus === 'disconnected' && 'text-bad', profile.wifiStatus === 'unknown' && 'text-subtle')}>
              {profile.wifiStatus === 'connected' ? `Connected${profile.wifiBand ? ' · ' + profile.wifiBand : ''}` : profile.wifiStatus === 'disconnected' ? 'Disconnected' : 'Unknown'}
            </span>
          </Row>
          <Row icon={<Clock size={16} />} label="Last updated">
            {profile.lastUpdated ? <span title={formatDateTime(profile.lastUpdated, prefs.clock24h)}>{timeAgo(profile.lastUpdated)}</span> : <span className="text-subtle">Never</span>}
          </Row>
          {spec && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-dashed border-line px-3.5 py-2.5 text-xs text-muted sm:col-span-2">
              <span>
                <span className="text-subtle">Display</span> {spec.resolutionPerEye.join(' × ')} per eye
              </span>
              <span>
                <span className="text-subtle">Refresh</span> {spec.refreshRates.join(' / ')} Hz
              </span>
              <span>
                <span className="text-subtle">RAM</span> {spec.ramGB} GB
              </span>
              <Link to="/headset" className="ml-auto font-medium text-accent hover:underline">
                Full specs →
              </Link>
            </div>
          )}
          {batterySource === 'live' && (
            <p className="flex items-center gap-1.5 text-xs text-subtle sm:col-span-2">
              <BatteryCharging size={13} /> Battery comes from the Battery Status API in Meta Quest Browser.
            </p>
          )}
        </div>
      </div>
      <HeadsetEditor open={editing} onClose={() => setEditing(false)} />
    </Card>
  );
}
