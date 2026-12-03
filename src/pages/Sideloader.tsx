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
  const wrapRef = useRef<HTMLDivElement>(null);
  const [nativeFs, setNativeFs] = useState(false);

  // Prefer the browser's real full-screen mode; fall back to an in-page overlay where it isn't supported (e.g. iPhone Safari).
  const enterFullScreen = async () => {
    const el = wrapRef.current;
    if (el?.requestFullscreen) {
      try {
        await el.requestFullscreen();
        return;
      } catch {
        /* fall through to overlay */
      }
    }
    setExpanded(true);
  };
  const exitFullScreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    setExpanded(false);
  };

  useEffect(() => {
    const onChange = () => setNativeFs(document.fullscreenElement === wrapRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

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
            <Button icon={<Maximize2 size={15} />} onClick={enterFullScreen}>
              Full screen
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
        ref={wrapRef}
        className={cn(
          'overflow-hidden border border-line bg-surface',
          expanded ? 'fixed inset-0 z-[85] rounded-none' : nativeFs ? 'relative rounded-none border-0' : 'relative rounded-2xl',
        )}
      >
        <div className={cn('relative', expanded || nativeFs ? 'h-dvh' : 'h-[75vh] min-h-[520px]')}>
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
          {(expanded || nativeFs) && (
            <Button
              variant="primary"
              icon={<Minimize2 size={15} />}
              onClick={exitFullScreen}
              className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 shadow-2xl"
              title="Exit full screen (Esc)"
            >
              Exit full screen
            </Button>
          )}
        </div>
      </div>

      <p className="flex items-start gap-2 text-xs text-subtle">
        <Info size={14} className="mt-0.5 shrink-0" />
        If the panel above stays blank or the headset isn’t detected, use “Open in new tab” — some browsers restrict USB access inside embedded pages.
      </p>
    </div>
  );
}
