import { useEffect, useMemo, useState } from 'react';
import { Activity, Cpu, MemoryStick, MonitorSmartphone, Glasses, Play, Info, Lightbulb, AlertTriangle, CheckCircle2, MapPin, Wrench } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Field, Select, Segmented } from '../components/ui/Form';
import { Notice } from '../components/ui/States';
import { StatTile } from '../components/ui/Meter';
import { HEADSET_LIST, HEADSETS, type HeadsetId } from '../data/headsets';
import { detectBrowserDevice, getGpuRenderer, isWebXRSupported, measureRefreshRate } from '../services/device';
import { useStore } from '../lib/store';
import { headsetStore } from '../lib/stores';
import { usePrefs } from '../hooks/usePrefs';
import { cn } from '../lib/cn';

type Mode = 'standalone' | 'link-cable' | 'air-link' | 'media';
type Priority = 'smooth' | 'clarity' | 'battery';
type Issue = 'stutter' | 'blurry' | 'sickness' | 'battery' | 'heat' | 'artifacts';

interface Rec {
  title: string;
  detail: string;
  where: string;
  impact: 'high' | 'medium' | 'low';
}

function buildRecommendations(model: HeadsetId, mode: Mode, priority: Priority, issues: Issue[]): Rec[] {
  const spec = HEADSETS[model];
  const maxHz = Math.max(...spec.refreshRates);
  const recs: Rec[] = [];
  const pc = mode === 'link-cable' || mode === 'air-link';

  if (priority === 'smooth' || issues.includes('sickness')) {
    recs.push({
      title: `Use a higher refresh rate (90 Hz${maxHz > 90 ? ` or ${maxHz} Hz` : ''})`,
      detail:
        'Higher refresh rates reduce flicker and make motion feel smoother, which many people find more comfortable. Apps that set their own rate will keep using it.',
      where: pc ? 'Meta Quest Link app on PC › Devices › your headset › Graphics preferences' : 'Headset Settings › display / graphics section',
      impact: 'high',
    });
  }
  if (issues.includes('sickness')) {
    recs.push({
      title: 'Turn on comfort options in each game',
      detail: 'Teleport movement, snap turning and vignettes during movement help many people. Take regular breaks and stop at the first sign of discomfort.',
      where: 'In-game comfort / accessibility settings',
      impact: 'high',
    });
    recs.push({
      title: 'Set your lens spacing (IPD) correctly',
      detail: spec.lenses.includes('continuous')
        ? 'Adjust the IPD wheel until the image is sharpest — an incorrect setting causes eye strain.'
        : 'Pick the lens position (1, 2 or 3) closest to your IPD, then adjust the strap so the sweet spot is centred on your eyes.',
      where: 'Headset lenses / IPD adjuster',
      impact: 'medium',
    });
  }
  if (priority === 'clarity' || issues.includes('blurry')) {
    recs.push({
      title: 'Find the lens sweet spot',
      detail: spec.lenses.startsWith('Fresnel')
        ? 'Fresnel lenses are only sharp in the centre. Move the headset up and down on your face and tighten the top strap until text is crisp.'
        : 'Pancake lenses are sharp edge-to-edge, but fit still matters. Adjust the head strap and the eye-relief (depth) setting.',
      where: 'Head strap and facial interface',
      impact: 'high',
    });
    recs.push({
      title: 'Clean the lenses with a dry microfibre cloth',
      detail: 'Smudges are the most common cause of a blurry image. Avoid liquids and never leave the lenses in direct sunlight.',
      where: 'Physical headset',
      impact: 'medium',
    });
    if (pc) {
      recs.push({
        title: 'Raise render resolution for PC VR',
        detail: 'Increase the render resolution slider if your GPU has headroom. Watch for dropped frames — lower it again if you see stutter.',
        where: 'Meta Quest Link app › Devices › Graphics preferences',
        impact: 'high',
      });
    }
  }
  if (mode === 'air-link') {
    recs.push({
      title: 'Wire your PC to the router and use 5 GHz / 6 GHz for the headset',
      detail: `Air Link performs best with the PC on Ethernet and the headset on a nearby ${spec.wifi} access point with no walls in between.`,
      where: 'Router and PC network settings',
      impact: 'high',
    });
  }
  if (pc && (issues.includes('stutter') || issues.includes('artifacts'))) {
    recs.push({
      title: issues.includes('artifacts') ? 'Lower the encode bitrate (Air Link) or check your cable (Link)' : 'Lower render resolution or refresh rate',
      detail: issues.includes('artifacts')
        ? 'Blocky compression or freezing usually means the stream can’t keep up. Lower the bitrate, or for cable use a USB 3 port and a quality USB-C cable.'
        : 'If your GPU can’t sustain the target frame rate, the image will stutter. Drop to 72 / 80 Hz or lower the resolution slider.',
      where: 'Meta Quest Link app › Graphics preferences, or the Oculus Debug Tool (advanced)',
      impact: 'high',
    });
    recs.push({
      title: 'Update GPU drivers and close background apps',
      detail: 'Recording software, browser tabs with video and overlays all compete for GPU time.',
      where: 'PC',
      impact: 'medium',
    });
  }
  if (!pc && issues.includes('stutter')) {
    recs.push({
      title: 'Restart the headset and close background apps',
      detail: 'A full restart clears memory and stops background downloads that can cause hitches.',
      where: 'Hold the power button › Restart',
      impact: 'medium',
    });
    recs.push({
      title: 'Free up storage',
      detail: 'Very full storage can slow installs and updates. Aim to keep at least 10% free.',
      where: 'QuestHub Storage Manager',
      impact: 'low',
    });
  }
  if (priority === 'battery' || issues.includes('battery')) {
    recs.push({
      title: 'Use 72 Hz and lower brightness',
      detail: `Lower refresh rates and brightness extend play time. ${spec.name} is rated at ${spec.batteryLife.toLowerCase()}.`,
      where: 'Headset Settings › display and quick settings brightness slider',
      impact: 'high',
    });
    recs.push({
      title: 'Turn off Wi-Fi when playing offline',
      detail: 'Switching Wi-Fi off saves a little power for offline games and stops background downloads.',
      where: 'Quick Settings',
      impact: 'low',
    });
  }
  if (issues.includes('heat')) {
    recs.push({
      title: 'Avoid charging while playing demanding games',
      detail: 'Charging and heavy GPU load together raise temperature. Play in a cool room and give the headset breaks.',
      where: 'Usage habit',
      impact: 'medium',
    });
  }
  if (mode === 'media') {
    recs.push({
      title: 'Use 90 Hz for video playback',
      detail: 'Video apps generally look smoother at 90 Hz than at 72 Hz with common 30/60 fps content, but battery drain increases slightly.',
      where: 'Headset Settings › display',
      impact: 'low',
    });
  }
  recs.push({
    title: 'Keep your headset software up to date',
    detail: 'Meta ships performance and stability improvements through system updates.',
    where: 'Headset Settings › Software Update · track it in the Update Tracker',
    impact: 'low',
  });
  // de-dupe by title
  return recs.filter((r, i) => recs.findIndex((x) => x.title === r.title) === i);
}

const explainers = [
  {
    title: 'Refresh rate (Hz)',
    body: 'How many times per second the display updates. Higher values (90 / 120 Hz) look smoother and can reduce motion discomfort, but use more battery and need the app to render more frames. If an app can’t keep up, the headset may reproject frames, which can look wobbly.',
  },
  {
    title: 'Resolution & render scale',
    body: 'The panel resolution is fixed, but apps choose how many pixels to render. Rendering above panel resolution (supersampling) sharpens the image at a GPU cost; rendering below saves performance but softens it.',
  },
  {
    title: 'Fixed foveated rendering',
    body: 'Apps can render the edges of the view at lower detail where lenses are less sharp anyway. It boosts performance and is controlled by each app.',
  },
  {
    title: 'Link encode resolution & bitrate',
    body: 'With Quest Link and Air Link the PC renders the frame and streams it compressed. Bitrate controls compression quality; encode resolution controls the streamed image size. Too high for your connection causes stutter.',
  },
  {
    title: 'Space warp',
    body: 'Asynchronous SpaceWarp (PC VR) and Application SpaceWarp (standalone apps that support it) synthesise in-between frames when an app renders at half rate. It keeps motion smooth but can create artefacts around fast-moving objects.',
  },
];

function DeviceInfo() {
  const [info] = useState(detectBrowserDevice);
  const [hz, setHz] = useState<number | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const [xr, setXr] = useState<boolean | null | undefined>(undefined);
  const [gpu] = useState(getGpuRenderer);

  useEffect(() => {
    isWebXRSupported().then(setXr);
  }, []);

  const measure = async () => {
    setMeasuring(true);
    setHz(await measureRefreshRate(1200));
    setMeasuring(false);
  };

  return (
    <Card>
      <CardHeader
        title="Available performance information"
        subtitle={info.isQuestBrowser ? `Measured in Meta Quest Browser on ${info.questModelLabel}` : 'Measured on the device viewing this page — open QuestHub in Meta Quest Browser to measure your headset.'}
        icon={<Activity size={16} />}
        action={info.isQuestBrowser ? <Badge tone="good">On headset</Badge> : <Badge>This device</Badge>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Display refresh"
          icon={<MonitorSmartphone size={14} />}
          value={hz ? `${hz} Hz` : '—'}
          sub={
            <button onClick={measure} disabled={measuring} className="inline-flex items-center gap-1 font-medium text-accent hover:underline disabled:opacity-60">
              <Play size={11} /> {measuring ? 'Measuring…' : hz ? 'Measure again' : 'Measure now'}
            </button>
          }
        />
        <StatTile label="CPU threads" icon={<Cpu size={14} />} value={info.cores ?? '—'} sub="navigator.hardwareConcurrency" />
        <StatTile label="Memory (approx.)" icon={<MemoryStick size={14} />} value={info.memoryGB ? `≥ ${info.memoryGB} GB` : '—'} sub={info.memoryGB ? 'Browser-rounded value' : 'Not exposed by this browser'} />
        <StatTile label="WebXR VR" icon={<Glasses size={14} />} value={xr === undefined ? '…' : xr ? 'Supported' : xr === null ? 'Unknown' : 'No'} sub="immersive-vr sessions" />
      </div>
      {gpu && <p className="mt-3 truncate text-xs text-subtle">Graphics: {gpu}</p>}
      <p className="mt-2 text-xs text-subtle">The browser’s refresh measurement reflects the browser panel, not the rate an immersive app runs at.</p>
    </Card>
  );
}

export default function Optimizer() {
  const [profile] = useStore(headsetStore);
  const [prefs] = usePrefs();
  const [model, setModel] = useState<HeadsetId>(profile.model ?? prefs.preferredHeadset);
  const [mode, setMode] = useState<Mode>('standalone');
  const [priority, setPriority] = useState<Priority>('smooth');
  const [issues, setIssues] = useState<Issue[]>([]);
  const spec = HEADSETS[model];
  const recs = useMemo(() => buildRecommendations(model, mode, priority, issues), [model, mode, priority, issues]);
  const toggleIssue = (i: Issue) => setIssues((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));
  const issueOptions: { id: Issue; label: string }[] = [
    { id: 'stutter', label: 'Stutter / dropped frames' },
    { id: 'blurry', label: 'Blurry image' },
    { id: 'sickness', label: 'Motion discomfort' },
    { id: 'battery', label: 'Battery drains fast' },
    { id: 'heat', label: 'Headset gets warm' },
    { id: 'artifacts', label: 'Compression artefacts' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader toolId="optimizer" title="Quest Optimizer" description="Understand what affects performance and get a tailored checklist of changes to make on your headset or PC." />
      <Notice icon={<Info size={16} />}>
        QuestHub can’t change headset settings — there’s no supported way for a website to do that. Each recommendation tells you exactly where to make the change yourself.
      </Notice>

      <DeviceInfo />

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit lg:sticky lg:top-24">
          <CardHeader title="Your setup" icon={<Wrench size={16} />} />
          <div className="space-y-4">
            <Field label="Headset">
              <Select value={model} onChange={(e) => setModel(e.target.value as HeadsetId)}>
                {HEADSET_LIST.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="How do you play?">
              <Select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
                <option value="standalone">Standalone games &amp; apps</option>
                <option value="link-cable">PC VR with a Link cable</option>
                <option value="air-link">PC VR with Air Link (wireless)</option>
                <option value="media">Video &amp; media</option>
              </Select>
            </Field>
            <Field label="What matters most?">
              <Segmented
                size="sm"
                value={priority}
                onChange={setPriority}
                options={[
                  { value: 'smooth', label: 'Smoothness' },
                  { value: 'clarity', label: 'Clarity' },
                  { value: 'battery', label: 'Battery' },
                ]}
              />
            </Field>
            <Field label="Any problems? (optional)">
              <div className="flex flex-wrap gap-1.5">
                {issueOptions.map((o) => (
                  <button
                    key={o.id}
                    onClick={() => toggleIssue(o.id)}
                    aria-pressed={issues.includes(o.id)}
                    className={cn(
                      'rounded-lg border px-2.5 py-1 text-xs font-medium transition-all',
                      issues.includes(o.id) ? 'border-accent/50 bg-accent/15 text-fg' : 'border-line text-muted hover:text-fg',
                    )}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </Field>
            <div className="rounded-xl border border-line bg-surface-2/40 p-3 text-xs text-muted">
              <p className="mb-1 font-medium text-fg">{spec.name}</p>
              {spec.resolutionPerEye.join(' × ')} per eye · {spec.refreshRates.join(' / ')} Hz · {spec.chipset}
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-fg">Recommendations</h2>
            <Badge tone="accent">{recs.length} steps</Badge>
          </div>
          <div className="stagger space-y-3" key={`${model}-${mode}-${priority}-${issues.join()}`}>
            {recs.map((r, i) => (
              <Card key={r.title} className="p-4">
                <div className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent/12 font-display text-xs font-bold text-accent">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-fg">{r.title}</h3>
                      <Badge tone={r.impact === 'high' ? 'good' : r.impact === 'medium' ? 'accent' : 'neutral'}>{r.impact} impact</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted">{r.detail}</p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-subtle">
                      <MapPin size={12} /> {r.where}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <h2 className="pt-4 font-display text-lg font-semibold text-fg">Refresh rates on {spec.name.replace('Meta ', '')}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[60, 72, 80, 90, 120].map((hz) => {
              const ok = spec.refreshRates.includes(hz);
              return (
                <div key={hz} className={cn('rounded-2xl border p-4', ok ? 'border-line bg-surface/80' : 'border-dashed border-line/60 opacity-50')}>
                  <p className="font-display text-xl font-semibold text-fg">{hz} Hz</p>
                  <p className="text-xs text-muted">{(1000 / hz).toFixed(1)} ms per frame</p>
                  <p className={cn('mt-2 flex items-center gap-1 text-xs', ok ? 'text-good' : 'text-subtle')}>
                    {ok ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />} {ok ? 'Supported' : 'Not supported'}
                  </p>
                </div>
              );
            })}
          </div>

          <h2 className="pt-4 font-display text-lg font-semibold text-fg">How it works</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {explainers.map((e) => (
              <Card key={e.title} className="p-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-fg">
                  <Lightbulb size={15} className="text-accent" /> {e.title}
                </h3>
                <p className="mt-1.5 text-sm text-muted">{e.body}</p>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
