import { useRef, useState } from 'react';
import { Play, Square, ArrowDown, ArrowUp, Timer, Activity, Wifi as WifiIcon, WifiOff, History, Trash2, CheckCircle2, AlertTriangle, XCircle, Info, Router, Radio, Gamepad2, Download, Cast, Zap } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Form';
import { EmptyState, Notice } from '../components/ui/States';
import { ConfirmDialog } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { useStore, uid } from '../lib/store';
import { wifiStore, type SpeedResult } from '../lib/stores';
import { runSpeedTest, gradeConnection, SpeedTestError, type Grade, type SpeedProgress } from '../services/speedtest';
import { useLiveDevice } from '../hooks/useLiveDevice';
import { usePrefs } from '../hooks/usePrefs';
import { formatDateTime } from '../lib/format';
import { cn } from '../lib/cn';

const GRADE: Record<Grade, { label: string; tone: 'good' | 'accent' | 'warn' | 'bad'; icon: typeof CheckCircle2; text: string }> = {
  excellent: { label: 'Excellent', tone: 'good', icon: CheckCircle2, text: 'Great for downloads, multiplayer, casting and cloud streaming.' },
  good: { label: 'Good', tone: 'accent', icon: CheckCircle2, text: 'Comfortable for most VR use, including multiplayer.' },
  fair: { label: 'Fair', tone: 'warn', icon: AlertTriangle, text: 'Usable, but expect slower downloads and occasional lag.' },
  poor: { label: 'Poor', tone: 'bad', icon: XCircle, text: 'Likely to cause lag in multiplayer and slow downloads. See the troubleshooting guide.' },
};

const TROUBLESHOOT = [
  { title: 'Use 5 GHz or 6 GHz', body: 'The 2.4 GHz band is slower and more crowded. Quest 3, 3S and Pro support Wi-Fi 6E (6 GHz); Quest 2 supports Wi-Fi 6.' },
  { title: 'Move closer to the router', body: 'Walls, floors and mirrors weaken Wi-Fi. For Air Link, keep the router in the same room with line of sight.' },
  { title: 'Restart the router and headset', body: 'A restart clears stuck connections and often fixes sudden slowdowns.' },
  { title: 'Reduce congestion', body: 'Pause large downloads, cloud backups and 4K streams on other devices while you play.' },
  { title: 'Forget and rejoin the network', body: 'On the headset, open Wi-Fi settings, forget the network and reconnect with the password.' },
  { title: 'Check the router settings', body: 'Use a less crowded channel, an 80 MHz channel width on 5 GHz, and turn off client/AP isolation if casting fails.' },
  { title: 'For Air Link, wire the PC', body: 'Connect the PC to the router with Ethernet so only the headset uses Wi-Fi.' },
  { title: 'Turn off VPNs', body: 'VPNs add latency and can block casting and local connections.' },
];

function Gauge({ value, max = 500, label, running }: { value: number | null; max?: number; label: string; running: boolean }) {
  const v = value == null ? 0 : Math.min(1, Math.log10(1 + value) / Math.log10(1 + max));
  const r = 90;
  const c = Math.PI * r;
  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <svg viewBox="0 0 220 130" className="w-full">
        <defs>
          <linearGradient id="wg" x1="0" x2="1">
            <stop offset="0" stopColor="var(--qh-accent)" />
            <stop offset="1" stopColor="var(--qh-accent-2)" />
          </linearGradient>
        </defs>
        <path d="M 20 115 A 90 90 0 0 1 200 115" fill="none" stroke="var(--qh-line)" strokeWidth="14" strokeLinecap="round" />
        <path
          d="M 20 115 A 90 90 0 0 1 200 115"
          fill="none"
          stroke="url(#wg)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - v * c}
          style={{ transition: 'stroke-dashoffset 0.4s ease-out', filter: 'drop-shadow(0 0 8px var(--qh-accent))' }}
        />
        {[0, 10, 50, 100, 500].map((t) => {
          const a = Math.PI - (Math.log10(1 + t) / Math.log10(1 + max)) * Math.PI;
          return (
            <text key={t} x={110 + Math.cos(a) * 68} y={118 - Math.sin(a) * 68} fontSize="9" textAnchor="middle" fill="var(--qh-subtle)">
              {t}
            </text>
          );
        })}
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <p className="font-display text-4xl font-bold tabular-nums text-fg">{value != null ? (value >= 100 ? value.toFixed(0) : value.toFixed(1)) : '—'}</p>
        <p className="text-xs text-muted">
          Mbps · {label}
          {running && <span className="ml-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />}
        </p>
      </div>
    </div>
  );
}

export default function WifiPage() {
  const [history, setHistory] = useStore(wifiStore);
  const [prefs] = usePrefs();
  const live = useLiveDevice();
  const toast = useToast();
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<SpeedProgress | null>(null);
  const [result, setResult] = useState<SpeedResult | null>(history[0] ?? null);
  const [error, setError] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [clearing, setClearing] = useState(false);
  const abort = useRef<AbortController | null>(null);

  const start = async () => {
    if (!navigator.onLine) {
      setError('This device is offline. Connect to a network and try again.');
      return;
    }
    setError(null);
    setRunning(true);
    setProgress({ phase: 'ping', progress: 0 });
    abort.current = new AbortController();
    try {
      const r = await runSpeedTest(setProgress, abort.current.signal);
      const entry: SpeedResult = {
        id: uid(),
        at: Date.now(),
        ...r,
        device: live.info.isQuestBrowser ? live.info.questModelLabel ?? 'Meta Quest' : live.info.platform,
        label: label.trim(),
      };
      setResult(entry);
      setHistory((h) => [entry, ...h].slice(0, 50));
      toast.success('Speed test complete', `${r.downMbps?.toFixed(0) ?? '—'} Mbps down · ${r.pingMs?.toFixed(0) ?? '—'} ms ping`);
    } catch (e) {
      if ((e as Error).name === 'AbortError') toast.info('Speed test cancelled');
      else {
        const msg = e instanceof SpeedTestError ? e.message : 'The speed test failed unexpectedly. Please try again.';
        setError(msg);
        toast.error('Speed test failed', msg);
      }
    } finally {
      setRunning(false);
      setProgress(null);
    }
  };

  const grade = result ? gradeConnection(result) : null;
  const g = grade ? GRADE[grade] : null;
  const phaseLabel = progress?.phase === 'ping' ? 'Measuring latency' : progress?.phase === 'download' ? 'Download' : progress?.phase === 'upload' ? 'Upload' : 'Download';
  const gaugeValue = running ? progress?.liveMbps ?? null : result?.downMbps ?? null;

  const suitability = result
    ? [
        { icon: Download, label: 'Game downloads & updates', ok: (result.downMbps ?? 0) >= 25, warn: (result.downMbps ?? 0) >= 10 },
        { icon: Gamepad2, label: 'Online multiplayer', ok: (result.pingMs ?? 999) <= 50 && (result.jitterMs ?? 99) <= 10, warn: (result.pingMs ?? 999) <= 90 },
        { icon: Cast, label: 'Casting & live streaming', ok: (result.upMbps ?? 0) >= 10, warn: (result.upMbps ?? 0) >= 5 },
        { icon: Zap, label: 'Cloud / remote streaming', ok: (result.downMbps ?? 0) >= 50 && (result.pingMs ?? 999) <= 30, warn: (result.downMbps ?? 0) >= 25 && (result.pingMs ?? 999) <= 60 },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader toolId="wifi" title="Wi-Fi Analyzer" description="Test download, upload, ping and jitter, see how your connection rates for VR, and fix common Wi-Fi problems." />

      {live.info.isQuestBrowser ? (
        <Notice tone="good" icon={<Radio size={16} />}>
          You’re running QuestHub in Meta Quest Browser — this test measures <span className="text-fg">your headset’s</span> connection.
        </Notice>
      ) : (
        <Notice icon={<Info size={16} />}>
          This test measures the internet connection of <span className="text-fg">the device you’re using now</span>. To test the headset, open QuestHub in Meta Quest Browser. Air Link uses your local network, which an internet test only partly reflects.
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Card className="flex flex-col">
          <CardHeader
            title="Speed test"
            icon={<Activity size={16} />}
            subtitle="Powered by Cloudflare’s public speed-test servers"
            action={live.online ? <Badge tone="good" icon={<WifiIcon size={11} />}>Online</Badge> : <Badge tone="bad" icon={<WifiOff size={11} />}>Offline</Badge>}
          />
          <Gauge value={gaugeValue} label={running ? phaseLabel : 'Download'} running={running} />
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-fg/[0.08]">
            <div className="h-full rounded-full bg-gradient-accent transition-[width] duration-300" style={{ width: `${(progress?.progress ?? (result ? 1 : 0)) * 100}%` }} />
          </div>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Input placeholder="Label (optional) — e.g. Bedroom, 5 GHz" value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)} disabled={running} aria-label="Test label" />
            {running ? (
              <Button variant="danger" icon={<Square size={15} />} onClick={() => abort.current?.abort()}>
                Cancel
              </Button>
            ) : (
              <Button variant="primary" icon={<Play size={15} />} onClick={start}>
                {result ? 'Run again' : 'Start test'}
              </Button>
            )}
          </div>
          {error && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-bad/10 px-3 py-2 text-sm text-bad">
              <XCircle size={16} className="mt-0.5 shrink-0" /> {error}
            </p>
          )}
          <p className="mt-3 text-xs text-subtle">The test transfers up to about 100 MB. Avoid running it on metered connections.</p>
        </Card>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Download', icon: ArrowDown, v: result?.downMbps, unit: 'Mbps' },
              { label: 'Upload', icon: ArrowUp, v: result?.upMbps, unit: 'Mbps' },
              { label: 'Ping', icon: Timer, v: result?.pingMs, unit: 'ms' },
              { label: 'Jitter', icon: Activity, v: result?.jitterMs, unit: 'ms' },
            ].map((s) => (
              <Card key={s.label} className="p-4">
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <s.icon size={13} className="text-accent" /> {s.label}
                </p>
                <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-fg">
                  {s.v != null ? s.v.toFixed(s.v >= 100 ? 0 : 1) : '—'} <span className="text-sm font-normal text-muted">{s.unit}</span>
                </p>
              </Card>
            ))}
          </div>
          <Card>
            <CardHeader title="Connection quality" icon={<Router size={16} />} subtitle={result ? `Tested ${formatDateTime(result.at, prefs.clock24h)}${result.label ? ` · ${result.label}` : ''}` : undefined} />
            {g ? (
              <>
                <div className="flex items-center gap-3">
                  <g.icon size={28} className={cn(g.tone === 'good' && 'text-good', g.tone === 'accent' && 'text-accent', g.tone === 'warn' && 'text-warn', g.tone === 'bad' && 'text-bad')} />
                  <div>
                    <p className="font-display text-xl font-semibold text-fg">{g.label}</p>
                    <p className="text-sm text-muted">{g.text}</p>
                  </div>
                </div>
                <div className="mt-4 flex gap-1" aria-hidden="true">
                  {(['poor', 'fair', 'good', 'excellent'] as Grade[]).map((x, i) => (
                    <div key={x} className={cn('h-1.5 flex-1 rounded-full', i <= ['poor', 'fair', 'good', 'excellent'].indexOf(grade!) ? 'bg-gradient-accent' : 'bg-fg/[0.08]')} />
                  ))}
                </div>
                <ul className="mt-4 space-y-2">
                  {suitability.map((s) => (
                    <li key={s.label} className="flex items-center gap-2.5 text-sm">
                      <s.icon size={15} className="text-subtle" />
                      <span className="flex-1 text-muted">{s.label}</span>
                      {s.ok ? <Badge tone="good">Great</Badge> : s.warn ? <Badge tone="warn">OK</Badge> : <Badge tone="bad">Weak</Badge>}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-muted">Run a test to see how your connection rates for VR.</p>
            )}
          </Card>
          {live.info.connection && (
            <Card className="p-4 text-xs text-muted">
              <p className="mb-1 font-medium text-fg">Browser network hints</p>
              Type: {live.info.connection.effectiveType ?? '—'} · Est. bandwidth: {live.info.connection.downlink != null ? `${live.info.connection.downlink} Mbps` : '—'} · Est. RTT:{' '}
              {live.info.connection.rtt != null ? `${live.info.connection.rtt} ms` : '—'}
              <span className="mt-1 block text-subtle">Rough estimates from the Network Information API (values are capped by the browser).</span>
            </Card>
          )}
        </div>
      </div>

      <Card>
        <CardHeader
          title="Test history"
          icon={<History size={16} />}
          action={
            history.length > 0 && (
              <Button size="sm" variant="ghost" icon={<Trash2 size={13} />} onClick={() => setClearing(true)}>
                Clear
              </Button>
            )
          }
        />
        {history.length === 0 ? (
          <EmptyState icon={<WifiIcon size={22} />} title="No tests yet" description="Run tests in different rooms or on different bands and label them to compare." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="text-left text-xs text-subtle">
                  <th className="py-2 font-medium">When</th>
                  <th className="py-2 font-medium">Label / device</th>
                  <th className="py-2 text-right font-medium">Down</th>
                  <th className="py-2 text-right font-medium">Up</th>
                  <th className="py-2 text-right font-medium">Ping</th>
                  <th className="py-2 text-right font-medium">Quality</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {history.map((h) => {
                  const gr = GRADE[gradeConnection(h)];
                  return (
                    <tr key={h.id} className="border-t border-line/60">
                      <td className="py-2.5 text-muted">{formatDateTime(h.at, prefs.clock24h)}</td>
                      <td className="py-2.5 text-fg">
                        {h.label || '—'} <span className="text-xs text-subtle">· {h.device}</span>
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-fg">{h.downMbps?.toFixed(1) ?? '—'}</td>
                      <td className="py-2.5 text-right tabular-nums text-fg">{h.upMbps?.toFixed(1) ?? '—'}</td>
                      <td className="py-2.5 text-right tabular-nums text-fg">{h.pingMs?.toFixed(0) ?? '—'} ms</td>
                      <td className="py-2.5 text-right">
                        <Badge tone={gr.tone}>{gr.label}</Badge>
                      </td>
                      <td className="py-2.5 text-right">
                        <button onClick={() => setHistory((x) => x.filter((y) => y.id !== h.id))} className="text-subtle hover:text-bad" aria-label="Delete result">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div>
        <h2 className="mb-4 font-display text-lg font-semibold text-fg">Wi-Fi troubleshooting guide</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {TROUBLESHOOT.map((t, i) => (
            <Card key={t.title} className="p-4">
              <span className="font-display text-xs font-bold text-accent">0{i + 1}</span>
              <p className="mt-1 text-sm font-semibold text-fg">{t.title}</p>
              <p className="mt-1 text-xs text-muted">{t.body}</p>
            </Card>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={clearing}
        onClose={() => setClearing(false)}
        danger
        title="Clear test history?"
        confirmLabel="Clear"
        onConfirm={() => {
          setHistory([]);
          setResult(null);
          toast.success('History cleared');
        }}
      />
    </div>
  );
}
