import type { HeadsetId } from '../data/headsets';

/**
 * Data sources for headset information.
 *
 * QuestHub runs in a browser, so it cannot read a headset's settings directly.
 * The only live data it uses comes from standard web APIs on the device that is
 * viewing the page. When that device *is* a Quest (Meta Quest Browser), some of
 * it describes the headset itself.
 *
 * Future integrations (a companion app, an ADB bridge, an official Meta API) can
 * implement `HeadsetDataSource` and be added to `DATA_SOURCES`.
 */
export interface HeadsetReading {
  model?: HeadsetId | null;
  batteryPercent?: number;
  charging?: boolean;
  online?: boolean;
}

export interface HeadsetDataSource {
  id: string;
  label: string;
  description: string;
  isAvailable: () => Promise<boolean>;
  read: () => Promise<HeadsetReading>;
}

export interface BrowserDeviceInfo {
  isQuestBrowser: boolean;
  questModel: HeadsetId | null;
  questModelLabel: string | null;
  browserVersion: string | null;
  platform: string;
  cores: number | null;
  memoryGB: number | null;
  connection: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean } | null;
}

export function detectBrowserDevice(): BrowserDeviceInfo {
  const ua = navigator.userAgent;
  const isQuestBrowser = /OculusBrowser|Quest/i.test(ua);
  let questModel: HeadsetId | null = null;
  let questModelLabel: string | null = null;
  if (/Quest 3S/i.test(ua)) [questModel, questModelLabel] = ['quest3s', 'Meta Quest 3S'];
  else if (/Quest 3/i.test(ua)) [questModel, questModelLabel] = ['quest3', 'Meta Quest 3'];
  else if (/Quest Pro/i.test(ua)) [questModel, questModelLabel] = ['questpro', 'Meta Quest Pro'];
  else if (/Quest 2/i.test(ua)) [questModel, questModelLabel] = ['quest2', 'Meta Quest 2'];
  else if (isQuestBrowser) questModelLabel = 'Meta Quest (model not reported)';
  const browserVersion = ua.match(/OculusBrowser\/([\d.]+)/)?.[1] ?? null;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean };
    userAgentData?: { platform?: string };
  };
  return {
    isQuestBrowser,
    questModel,
    questModelLabel,
    browserVersion,
    platform: nav.userAgentData?.platform || navigator.platform || 'Unknown',
    cores: navigator.hardwareConcurrency ?? null,
    memoryGB: nav.deviceMemory ?? null,
    connection: nav.connection
      ? {
          effectiveType: nav.connection.effectiveType,
          downlink: nav.connection.downlink,
          rtt: nav.connection.rtt,
          saveData: nav.connection.saveData,
        }
      : null,
  };
}

interface BatteryManagerLike extends EventTarget {
  level: number;
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
}

export async function getBrowserBattery(): Promise<BatteryManagerLike | null> {
  const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManagerLike> };
  if (typeof nav.getBattery !== 'function') return null;
  try {
    return await nav.getBattery();
  } catch {
    return null;
  }
}

export async function isWebXRSupported(): Promise<boolean | null> {
  const nav = navigator as Navigator & { xr?: { isSessionSupported: (m: string) => Promise<boolean> } };
  if (!nav.xr) return false;
  try {
    return await nav.xr.isSessionSupported('immersive-vr');
  } catch {
    return null;
  }
}

/** Measure this display's refresh rate via requestAnimationFrame. */
export function measureRefreshRate(sampleMs = 1000): Promise<number> {
  return new Promise((resolve) => {
    const deltas: number[] = [];
    let last = performance.now();
    const start = last;
    const tick = (t: number) => {
      deltas.push(t - last);
      last = t;
      if (t - start < sampleMs) requestAnimationFrame(tick);
      else {
        const sorted = deltas.slice(2).sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)] || 16.67;
        resolve(Math.round(1000 / median));
      }
    };
    requestAnimationFrame(tick);
  });
}

export function getGpuRenderer(): string | null {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') as WebGLRenderingContext | null;
    if (!gl) return null;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return typeof r === 'string' ? r : null;
  } catch {
    return null;
  }
}

/** Live data from this browser — only meaningful as headset data inside Meta Quest Browser. */
export const browserSource: HeadsetDataSource = {
  id: 'browser',
  label: 'This browser',
  description: 'Reads model and battery from web APIs when QuestHub is opened in Meta Quest Browser.',
  isAvailable: async () => detectBrowserDevice().isQuestBrowser,
  read: async () => {
    const info = detectBrowserDevice();
    const battery = await getBrowserBattery();
    return {
      model: info.questModel,
      batteryPercent: battery ? Math.round(battery.level * 100) : undefined,
      charging: battery?.charging,
      online: navigator.onLine,
    };
  },
};

export const DATA_SOURCES: HeadsetDataSource[] = [browserSource];
