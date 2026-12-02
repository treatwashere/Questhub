import { useMemo, useState } from 'react';
import { BatteryCharging, Plus, Timer, PlugZap, HeartPulse, Trash2, History, Radio, LineChart as LineIcon, Table2, Info } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Field, Input, Select, Segmented } from '../components/ui/Form';
import { EmptyState, Notice } from '../components/ui/States';
import { Ring } from '../components/ui/Meter';
import { ConfirmDialog } from '../components/ui/Modal';
import { LineChart } from '../components/charts/LineChart';
import { useToast } from '../components/ui/Toast';
import { useStore, uid } from '../lib/store';
import { batteryStore, headsetStore, type BatteryActivity } from '../lib/stores';
import { HEADSET_LIST, HEADSETS, type HeadsetId } from '../data/headsets';
import { useLiveDevice } from '../hooks/useLiveDevice';
import { usePrefs } from '../hooks/usePrefs';
import { formatDateTime, formatDuration } from '../lib/format';
import { cn } from '../lib/cn';

const ACTIVITIES: { id: BatteryActivity; label: string; factor: number }[] = [
  { id: 'idle', label: 'Menus / browsing', factor: 1.2 },
  { id: 'media', label: 'Watching video', factor: 1.1 },
  { id: 'gaming', label: 'Standalone gaming', factor: 0.9 },
  { id: 'mixed-reality', label: 'Mixed reality', factor: 0.85 },
  { id: 'pc-link', label: 'PC VR (Air Link)', factor: 0.9 },
  { id: 'charging', label: 'Charging', factor: 1 },
];
const actLabel = (a: BatteryActivity) => ACTIVITIES.find((x) => x.id === a)?.label ?? a;

const CARE_TIPS = [
  { title: 'Keep it cool', body: 'Heat ages lithium-ion batteries fastest. Don’t leave the headset in a hot car or near radiators.' },
  { title: 'Keep it out of sunlight', body: 'Direct sunlight can also damage the displays through the lenses. Store it in a case or out of sunlight.' },
  { title: 'Use a quality charger', body: 'Use the included charger or a reputable USB-C charger with a similar rating. Low-power ports charge very slowly.' },
  { title: 'Long-term storage', body: 'If you won’t use it for weeks, store it at around 50% and top it up every couple of months.' },
  { title: 'Don’t worry about short top-ups', body: 'Lithium-ion batteries don’t need full cycles. Charging little and often is fine.' },
  { title: 'Charge the controllers too', body: 'Quest Pro controllers are rechargeable. Quest 2, 3 and 3S controllers use AA batteries — rechargeable AAs work well.' },
];

/** Median discharge rate (%/h) from consecutive readings in the same session. */
function measuredDrain(entries: { at: number; percent: number; activity: BatteryActivity }[]): number | null {
  const sorted = [...entries].sort((a, b) => a.at - b.at);
  const rates: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1];
    const b = sorted[i];
    const hours = (b.at - a.at) / 3.6e6;
    if (a.activity === 'charging' || b.activity === 'charging') continue;
    if (hours < 5 / 60 || hours > 6) continue;
    const drop = a.percent - b.percent;
    if (drop <= 0) continue;
    rates.push(drop / hours);
  }
  if (!rates.length) return null;
  rates.sort((x, y) => x - y);
  return rates[Math.floor(rates.length / 2)];
}

export default function BatteryPage() {
  const [log, setLog] = useStore(batteryStore);
  const [headset, setHeadset] = useStore(headsetStore);
  const [prefs] = usePrefs();
  const live = useLiveDevice();
  const toast = useToast();

  const [model, setModel] = useState<HeadsetId>(headset.model ?? prefs.preferredHeadset);
  const [level, setLevel] = useState<number>(live.battery?.level ?? headset.batteryPercent ?? 80);
  const [activity, setActivity] = useState<BatteryActivity>('gaming');
  const [note, setNote] = useState('');
  const [estActivity, setEstActivity] = useState<BatteryActivity>('gaming');
  const [refresh, setRefresh] = useState<'72' | '90' | '120'>('72');
  const [extraHours, setExtraHours] = useState('');
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [clearing, setClearing] = useState(false);

  const spec = HEADSETS[model];
  const current = live.battery?.level ?? level;
  const drain = useMemo(() => measuredDrain(log), [log]);

  const baseHours = (spec.batteryHours[0] + spec.batteryHours[1]) / 2;
  const actFactor = ACTIVITIES.find((a) => a.id === estActivity)?.factor ?? 1;
  const hzFactor = refresh === '72' ? 1.05 : refresh === '90' ? 1 : 0.9;
  const fullHours = baseHours * actFactor * hzFactor + (Number(extraHours) > 0 ? Number(extraHours) : 0);
  const remaining = (current / 100) * fullHours;
  const remainingMeasured = drain ? current / drain : null;
  const chargeFullHours = parseFloat(spec.chargeTime.match(/[\d.]+/)?.[0] ?? '2.5');
  const toFull = ((100 - current) / 100) * chargeFullHours;

  const addReading = () => {
    if (!(level >= 0 && level <= 100)) {
      toast.error('Battery level must be 0–100%');
      return;
    }
    const v = live.battery?.level ?? level;
    setLog((l) => [{ id: uid(), at: Date.now(), percent: v, activity, note: note.trim() || undefined }, ...l].slice(0, 500));
    setHeadset((h) => ({ ...h, batteryPercent: v, lastUpdated: Date.now() }));
    setNote('');
    toast.success(`Logged ${v}%`, actLabel(activity));
  };

  const chartPoints = log.map((e) => ({ x: e.at, y: e.percent, label: actLabel(e.activity) }));

  return (
    <div className="space-y-6">
      <PageHeader toolId="battery" title="Battery Monitor" description="Track battery levels over time, estimate how long you can play and look after your battery." />
      {!live.info.isQuestBrowser && (
        <Notice icon={<Info size={16} />}>
          Your headset’s battery can only be read live when QuestHub is open in <span className="text-fg">Meta Quest Browser</span>. Otherwise, log the level shown in the headset’s quick settings.
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader
            title="Battery tracker"
            icon={<BatteryCharging size={16} />}
            action={live.battery ? <Badge tone="good" icon={<Radio size={11} />}>Live</Badge> : <Badge>Manual</Badge>}
          />
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <Ring value={current} size={150} stroke={12} tone={current <= 20 ? 'var(--qh-bad)' : undefined}>
              <div>
                <p className="font-display text-4xl font-bold text-fg">
                  {current}
                  <span className="text-lg text-muted">%</span>
                </p>
                <p className="text-xs text-subtle">{live.battery ? (live.battery.charging ? 'Charging' : 'On battery') : 'Current reading'}</p>
              </div>
            </Ring>
            <div className="w-full flex-1 space-y-3">
              {!live.battery && (
                <Field label={`Battery level: ${level}%`} htmlFor="bat-level">
                  <input id="bat-level" type="range" min={0} max={100} value={level} onChange={(e) => setLevel(Number(e.target.value))} className="w-full" />
                </Field>
              )}
              <Field label="Activity">
                <Select value={activity} onChange={(e) => setActivity(e.target.value as BatteryActivity)}>
                  {ACTIVITIES.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Input placeholder="Note (optional) — e.g. Beat Saber session" value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
              <Button variant="primary" className="w-full" icon={<Plus size={16} />} onClick={addReading}>
                Log reading
              </Button>
            </div>
          </div>
          {drain && (
            <p className="mt-4 rounded-xl bg-surface-2/50 px-3 py-2 text-xs text-muted">
              Your measured average drain: <span className="font-medium text-fg">{drain.toFixed(1)}% per hour</span> (from {log.length} readings).
            </p>
          )}
        </Card>

        <Card>
          <CardHeader title="Battery usage estimator" icon={<Timer size={16} />} subtitle="Estimates based on Meta’s rated battery life — real results vary by app." />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Headset">
              <Select value={model} onChange={(e) => setModel(e.target.value as HeadsetId)}>
                {HEADSET_LIST.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="What will you do?">
              <Select value={estActivity} onChange={(e) => setEstActivity(e.target.value as BatteryActivity)}>
                {ACTIVITIES.filter((a) => a.id !== 'charging').map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Refresh rate">
              <Segmented
                size="sm"
                value={refresh}
                onChange={setRefresh}
                options={(['72', '90', '120'] as const).filter((r) => spec.refreshRates.includes(Number(r))).map((r) => ({ value: r, label: `${r} Hz` }))}
              />
            </Field>
            <Field label="Extra hours from battery strap/pack" hint="Optional — use your accessory’s rating.">
              <Input type="number" min={0} step={0.5} trailing="h" value={extraHours} onChange={(e) => setExtraHours(e.target.value)} placeholder="0" />
            </Field>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-accent/30 bg-accent/[0.07] p-4">
              <p className="text-xs text-muted">Estimated time left at {current}%</p>
              <p className="mt-1 font-display text-2xl font-semibold text-fg">≈ {formatDuration(remaining)}</p>
              <p className="text-xs text-subtle">Full charge ≈ {formatDuration(fullHours)}</p>
            </div>
            <div className="rounded-2xl border border-line p-4">
              <p className="text-xs text-muted">Based on your logs</p>
              <p className="mt-1 font-display text-2xl font-semibold text-fg">{remainingMeasured ? `≈ ${formatDuration(remainingMeasured)}` : '—'}</p>
              <p className="text-xs text-subtle">{remainingMeasured ? 'Using your measured drain rate' : 'Log readings during a session to calibrate'}</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-subtle">
            Meta’s rating for {spec.name}: {spec.batteryLife.toLowerCase()}.
          </p>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Battery history"
          icon={<History size={16} />}
          subtitle={log.length ? `${log.length} reading${log.length > 1 ? 's' : ''}` : undefined}
          action={
            log.length > 0 && (
              <div className="flex gap-2">
                <Segmented
                  size="sm"
                  value={view}
                  onChange={setView}
                  options={[
                    { value: 'chart', label: 'Chart', icon: <LineIcon size={13} /> },
                    { value: 'table', label: 'Table', icon: <Table2 size={13} /> },
                  ]}
                />
                <Button size="sm" variant="ghost" icon={<Trash2 size={13} />} onClick={() => setClearing(true)}>
                  Clear
                </Button>
              </div>
            )
          }
        />
        {log.length === 0 ? (
          <EmptyState icon={<BatteryCharging size={22} />} title="No readings yet" description="Log your battery level at the start and end of play sessions to see trends and calibrate estimates." />
        ) : view === 'chart' ? (
          log.length < 2 ? (
            <p className="py-8 text-center text-sm text-muted">Log at least two readings to draw a chart.</p>
          ) : (
            <LineChart
              points={chartPoints}
              ariaLabel="Battery level over time"
              formatY={(v) => `${Math.round(v)}%`}
              formatX={(v) => new Date(v).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: !prefs.clock24h })}
              formatTooltip={(p) => `${formatDateTime(p.x, prefs.clock24h)} · ${p.label}`}
            />
          )
        ) : (
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-surface">
                <tr className="text-left text-xs text-subtle">
                  <th className="py-2 font-medium">Time</th>
                  <th className="py-2 font-medium">Level</th>
                  <th className="hidden py-2 font-medium sm:table-cell">Activity</th>
                  <th className="hidden py-2 font-medium md:table-cell">Note</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {log.map((e) => (
                  <tr key={e.id} className="border-t border-line/60">
                    <td className="py-2 text-muted">{formatDateTime(e.at, prefs.clock24h)}</td>
                    <td className={cn('py-2 font-medium', e.percent <= 20 ? 'text-bad' : 'text-fg')}>{e.percent}%</td>
                    <td className="hidden py-2 text-muted sm:table-cell">{actLabel(e.activity)}</td>
                    <td className="hidden max-w-[16rem] truncate py-2 text-muted md:table-cell">{e.note ?? '—'}</td>
                    <td className="py-2 text-right">
                      <button onClick={() => setLog((l) => l.filter((x) => x.id !== e.id))} className="text-subtle hover:text-bad" aria-label="Delete reading">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Charging information" icon={<PlugZap size={16} />} />
          <div className="mb-4 rounded-2xl border border-line bg-surface-2/40 p-4">
            <p className="text-xs text-muted">From {current}% to full on {spec.name}</p>
            <p className="mt-1 font-display text-2xl font-semibold text-fg">≈ {formatDuration(toFull)}</p>
            <p className="text-xs text-subtle">
              Ready around {new Date(Date.now() + toFull * 3.6e6).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: !prefs.clock24h })}. Charging slows down near 100%.
            </p>
          </div>
          <div className="divide-y divide-line/60 text-sm">
            {HEADSET_LIST.map((h) => (
              <div key={h.id} className={cn('flex justify-between gap-4 py-2.5', h.id === model && 'text-fg')}>
                <span className={h.id === model ? 'font-medium' : 'text-muted'}>{h.name.replace('Meta ', '')}</span>
                <span className="text-right text-muted">{h.chargeTime}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-subtle">
            Using the headset while charging, or charging from a low-power USB port or over a Link cable, takes considerably longer.
          </p>
        </Card>
        <Card>
          <CardHeader title="Battery care" icon={<HeartPulse size={16} />} />
          <div className="grid gap-3 sm:grid-cols-2">
            {CARE_TIPS.map((t) => (
              <div key={t.title} className="rounded-xl border border-line bg-surface-2/40 p-3">
                <p className="text-sm font-medium text-fg">{t.title}</p>
                <p className="mt-1 text-xs text-muted">{t.body}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={clearing}
        onClose={() => setClearing(false)}
        danger
        title="Clear battery history?"
        description="All logged readings will be deleted from this browser."
        confirmLabel="Clear history"
        onConfirm={() => {
          setLog([]);
          toast.success('Battery history cleared');
        }}
      />
    </div>
  );
}
