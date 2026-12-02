import { useState } from 'react';
import { Smartphone, Tv, Laptop, Monitor, Terminal, CheckCircle2, Circle, Wrench, ShieldCheck, Clock, Copy, Wifi, type LucideIcon } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Notice } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { cn } from '../lib/cn';

interface Method {
  id: string;
  name: string;
  icon: LucideIcon;
  target: string;
  difficulty: 'Easy' | 'Moderate' | 'Advanced';
  latency: 'Low' | 'Medium';
  wireless: boolean;
  summary: string;
  requirements: string[];
  steps: string[];
  code?: string;
  note?: string;
}

const METHODS: Method[] = [
  {
    id: 'phone',
    name: 'Cast to your phone',
    icon: Smartphone,
    target: 'Phone or tablet',
    difficulty: 'Easy',
    latency: 'Medium',
    wireless: true,
    summary: 'Use the Meta Horizon mobile app to show the headset view on your phone.',
    requirements: ['Meta Horizon app (iOS / Android), signed in to the same account', 'Phone and headset on the same Wi-Fi network', 'Bluetooth and location enabled on the phone'],
    steps: [
      'Turn on the headset and open the Meta Horizon app on your phone.',
      'Tap the Cast icon in the app.',
      'Choose your headset under “Cast from”, and “This phone” under “Cast to”.',
      'Tap Start. Put the headset on and confirm if prompted.',
    ],
  },
  {
    id: 'tv',
    name: 'Cast to a TV',
    icon: Tv,
    target: 'Chromecast or TV with Chromecast built-in',
    difficulty: 'Easy',
    latency: 'Medium',
    wireless: true,
    summary: 'Cast straight from the headset to a Chromecast-compatible TV.',
    requirements: ['A Chromecast or TV with Chromecast built-in (Google TV)', 'TV and headset on the same Wi-Fi network'],
    steps: [
      'In the headset, open the universal menu and choose Camera › Cast (on older software it is in Quick Settings).',
      'Select your TV or Chromecast from the list of nearby devices.',
      'Select Next / Start. A notification confirms when casting begins.',
      'To stop, open the same menu and choose Stop casting.',
    ],
    note: 'If your TV isn’t listed, cast to the Meta Horizon app on your phone first and use its cast option, or check both devices are on the same network band.',
  },
  {
    id: 'browser',
    name: 'Cast to a computer browser',
    icon: Laptop,
    target: 'Any computer with Chrome or Edge',
    difficulty: 'Easy',
    latency: 'Medium',
    wireless: true,
    summary: 'Show the headset view in a browser tab — great for presentations and parties.',
    requirements: ['Google Chrome or Microsoft Edge on the computer', 'Signed in to the same Meta account', 'Computer and headset on the same network'],
    steps: [
      'On the computer, go to oculus.com/casting and log in.',
      'In the headset, open Camera › Cast.',
      'Choose Computer from the device list and select Next.',
      'The browser tab now shows the headset view. Use full screen for the best result.',
    ],
  },
  {
    id: 'link',
    name: 'Mirror while using Quest Link',
    icon: Monitor,
    target: 'Windows PC running PC VR',
    difficulty: 'Moderate',
    latency: 'Low',
    wireless: false,
    summary: 'When playing PC VR, mirror the view on your PC monitor — ideal for recording and streaming.',
    requirements: ['Windows PC with the Meta Quest Link app', 'Link cable or Air Link connection'],
    steps: [
      'Connect with Link (cable) or Air Link and start your PC VR game.',
      'For SteamVR games: open the SteamVR menu on the desktop and choose Display VR View.',
      'For Meta PC apps: run OculusMirror.exe from the Oculus “Support\\oculus-diagnostics” folder.',
      'Capture the mirror window with OBS or your streaming software.',
    ],
    code: 'C:\\Program Files\\Oculus\\Support\\oculus-diagnostics\\OculusMirror.exe',
    note: 'Many PC VR games also show a spectator view in their own desktop window.',
  },
  {
    id: 'scrcpy',
    name: 'USB mirroring with scrcpy',
    icon: Terminal,
    target: 'Windows, macOS or Linux',
    difficulty: 'Advanced',
    latency: 'Low',
    wireless: false,
    summary: 'Low-latency mirroring over USB using the open-source scrcpy tool and developer mode.',
    requirements: [
      'Developer mode enabled for the headset (in the Meta Horizon app; needs a Meta developer account)',
      'scrcpy installed on the computer (includes ADB)',
      'USB-C data cable',
    ],
    steps: [
      'Enable developer mode for your headset in the Meta Horizon app, then restart the headset.',
      'Connect the headset by USB and accept the “Allow USB debugging” prompt inside the headset.',
      'Run scrcpy from a terminal. The window shows both eye views side by side.',
      'Optional: add --max-size 1024 to reduce bandwidth, or --crop to show one eye.',
    ],
    code: 'scrcpy --max-size 1024',
    note: 'Developer mode lets you sideload apps. Only install software from sources you trust.',
  },
];

const TROUBLESHOOT = [
  { q: 'My device doesn’t appear in the list', a: 'Make sure both are on the same Wi-Fi network (not a guest network), turn off VPNs, and restart the headset and the target device.' },
  { q: 'Casting is laggy or freezes', a: 'Use 5 GHz or 6 GHz Wi-Fi, move closer to the router, and pause large downloads on the network.' },
  { q: 'The cast starts then stops', a: 'Router features such as AP/client isolation block casting. Turn it off, or use a network without it.' },
  { q: 'There’s no sound on the TV', a: 'Check the TV volume and that the headset isn’t muted. Some apps restrict audio capture.' },
  { q: 'Some apps show a black screen', a: 'Some apps block casting and recording for copyright reasons. This can’t be bypassed.' },
];

export default function Mirror() {
  const [active, setActive] = useState(METHODS[0].id);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const toast = useToast();
  const m = METHODS.find((x) => x.id === active)!;

  return (
    <div className="space-y-6">
      <PageHeader toolId="mirror" title="VR Mirror" description="Every supported way to share what you see in your headset with a phone, TV or computer." />
      <Notice icon={<ShieldCheck size={16} />}>QuestHub doesn’t stream your headset itself — these are Meta-supported and well-known methods you set up on your own devices.</Notice>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {METHODS.map((x) => (
          <button
            key={x.id}
            onClick={() => setActive(x.id)}
            className={cn(
              'glow-hover rounded-2xl border p-4 text-left transition-all',
              active === x.id ? 'border-accent/50 bg-accent/[0.09]' : 'border-line bg-surface/80',
            )}
            aria-pressed={active === x.id}
          >
            <x.icon size={20} className={active === x.id ? 'text-accent' : 'text-muted'} />
            <p className="mt-3 text-sm font-semibold text-fg">{x.name}</p>
            <p className="mt-0.5 text-xs text-muted">{x.target}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card key={m.id} className="animate-enter">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-fg">{m.name}</h2>
            <Badge tone={m.difficulty === 'Easy' ? 'good' : m.difficulty === 'Moderate' ? 'accent' : 'warn'}>{m.difficulty}</Badge>
            <Badge icon={<Clock size={11} />}>{m.latency} latency</Badge>
            <Badge icon={<Wifi size={11} />}>{m.wireless ? 'Wireless' : 'Wired / PC'}</Badge>
          </div>
          <p className="text-sm text-muted">{m.summary}</p>

          <h3 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wider text-subtle">You’ll need</h3>
          <ul className="space-y-1.5">
            {m.requirements.map((r) => (
              <li key={r} className="flex gap-2 text-sm text-muted">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-good" /> {r}
              </li>
            ))}
          </ul>

          <h3 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wider text-subtle">Setup steps</h3>
          <ol className="space-y-2">
            {m.steps.map((s, i) => {
              const key = `${m.id}-${i}`;
              const checked = !!done[key];
              return (
                <li key={key}>
                  <button
                    onClick={() => setDone((d) => ({ ...d, [key]: !d[key] }))}
                    className={cn('flex w-full gap-3 rounded-xl border p-3 text-left text-sm transition-all', checked ? 'border-good/30 bg-good/[0.06]' : 'border-line hover:border-accent/40')}
                    aria-pressed={checked}
                  >
                    {checked ? <CheckCircle2 size={18} className="shrink-0 text-good" /> : <Circle size={18} className="shrink-0 text-subtle" />}
                    <span className={cn(checked ? 'text-muted line-through' : 'text-fg')}>
                      <span className="mr-1 font-semibold text-accent">{i + 1}.</span> {s}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {m.code && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-base px-3 py-2">
              <code className="flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-fg">{m.code}</code>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Copy"
                onClick={() =>
                  navigator.clipboard
                    .writeText(m.code!)
                    .then(() => toast.success('Copied to clipboard'))
                    .catch(() => toast.error('Couldn’t copy', 'Your browser blocked clipboard access.'))
                }
              >
                <Copy size={14} />
              </Button>
            </div>
          )}
          {m.note && <p className="mt-4 text-xs text-subtle">{m.note}</p>}
        </Card>

        <Card className="h-fit">
          <CardHeader title="Troubleshooting" icon={<Wrench size={16} />} />
          <div className="space-y-2">
            {TROUBLESHOOT.map((t) => (
              <details key={t.q} className="group rounded-xl border border-line bg-surface-2/40 p-3 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-fg">
                  {t.q}
                  <span className="text-subtle transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-sm text-muted">{t.a}</p>
              </details>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
