import { useEffect, useState } from 'react';
import { detectBrowserDevice, getBrowserBattery, type BrowserDeviceInfo } from '../services/device';

export interface LiveQuestData {
  info: BrowserDeviceInfo;
  /** Only populated when this page is open in Meta Quest Browser. */
  battery: { level: number; charging: boolean } | null;
  online: boolean;
}

/** Live data that is genuinely available from the browser. Never fabricated. */
export function useLiveDevice(): LiveQuestData {
  const [info] = useState(detectBrowserDevice);
  const [battery, setBattery] = useState<LiveQuestData['battery']>(null);
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  useEffect(() => {
    if (!info.isQuestBrowser) return;
    let mgr: Awaited<ReturnType<typeof getBrowserBattery>> = null;
    const update = () => mgr && setBattery({ level: Math.round(mgr.level * 100), charging: mgr.charging });
    getBrowserBattery().then((b) => {
      mgr = b;
      if (!b) return;
      update();
      b.addEventListener('levelchange', update);
      b.addEventListener('chargingchange', update);
    });
    return () => {
      mgr?.removeEventListener('levelchange', update);
      mgr?.removeEventListener('chargingchange', update);
    };
  }, [info.isQuestBrowser]);

  return { info, battery, online };
}
