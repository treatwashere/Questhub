import { useEffect, useRef, useState } from 'react';
import { ExternalLink, RotateCcw, Maximize2, Minimize2, ShieldAlert, Usb, Info } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/Button';
import { Notice, Spinner } from '../components/ui/States';
import { cn } from '../lib/cn';

export const SIDELOADER_URL = 'https://loadquestthings.vercel.app';

export default function Sideloader() {
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const frameWrap = useRef<HTMLDivElement>(null);

  // If the embed hasn't loaded after a while, the site may block framing or be offline.
  useEffect(() => {
    setLoaded(false);
    setSlow(false);
    const t = setTimeout(() => setSlow(true), 10000);
    return () => clearTimeout(t);
  }, [reloadKey]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setExpanded(false);
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [expanded]);

  return (
    <div className="space-y-6">
      <PageHeader
        toolId="sideloader"
        title="App & Game Sideloader"
        description="Install apps and games onto your headset from your computer, using LoadQuestThings embedded below."
        actions={
          <>
            <Button icon={<RotateCcw size={15} />} onClick={() => setReloadKey((k) => k + 1)}>
              Reload
            </Button>
            <a
              href={SIDELOADER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-accent px-4 text-sm font-medium text-accent-fg"
            >
              Open in new tab <ExternalLink size={15} />
            </a>
          </>
        }
      />

      <div className="grid gap-3 md:grid-cols-2">
        <Notice icon={<Usb size={16} />} title="Before you start">
          Sideloading needs developer mode turned on for your headset (in the Meta Horizon app), a USB-C data cable, and a Chromium-based desktop browser such as Chrome or Edge.
        </Notice>
        <Notice tone="warn" icon={<ShieldAlert size={16} />} title="Only install what you trust">
          LoadQuestThings is a separate third-party site. QuestHub doesn’t check the files you install, so only sideload apps from sources you trust.
        </Notice>
      </div>

      <div
        ref={frameWrap}
        className={cn(
          'overflow-hidden border border-line bg-surface',
          expanded ? 'fixed inset-0 z-[85] rounded-none' : 'relative rounded-2xl',
        )}
      >
        <div className="flex items-center gap-2 border-b border-line bg-surface-2/60 px-3 py-2">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-bad/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-warn/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-good/70" />
          </span>
          <span className="min-w-0 flex-1 truncate rounded-lg bg-base/60 px-3 py-1 text-center font-mono text-xs text-muted">loadquestthings.vercel.app</span>
          <Button size="icon-sm" variant="ghost" onClick={() => setExpanded((e) => !e)} aria-label={expanded ? 'Exit full screen' : 'Full screen'} title={expanded ? 'Exit full screen (Esc)' : 'Full screen'}>
            {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </Button>
        </div>
        <div className={cn('relative', expanded ? 'h-[calc(100dvh-45px)]' : 'h-[75vh] min-h-[520px]')}>
          {!loaded && (
            <div className="absolute inset-0 grid place-items-center bg-surface">
              <div className="flex flex-col items-center gap-3 text-center">
                <Spinner size={28} />
                <p className="text-sm text-muted">Loading LoadQuestThings…</p>
                {slow && (
                  <p className="max-w-sm text-xs text-subtle">
                    Taking a while. The site may be offline or may not allow embedding —{' '}
                    <a href={SIDELOADER_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">
                      open it in a new tab
                    </a>
                    .
                  </p>
                )}
              </div>
            </div>
          )}
          <iframe
            key={reloadKey}
            src={SIDELOADER_URL}
            title="LoadQuestThings app and game sideloader"
            className="h-full w-full border-0 bg-white"
            onLoad={() => setLoaded(true)}
            // WebUSB (ADB over USB) inside a cross-origin frame must be allowed explicitly.
            allow="usb; fullscreen; clipboard-read; clipboard-write"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>

      <p className="flex items-start gap-2 text-xs text-subtle">
        <Info size={14} className="mt-0.5 shrink-0" />
        If the panel above stays blank or the headset isn’t detected, use “Open in new tab” — some browsers restrict USB access inside embedded pages.
      </p>
    </div>
  );
}
