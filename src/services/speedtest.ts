/**
 * Browser speed test using Cloudflare's public speed-test endpoints
 * (the same ones used by speed.cloudflare.com). Measures the connection of the
 * device running the browser — open QuestHub in Meta Quest Browser to test the headset.
 */
const BASE = 'https://speed.cloudflare.com';

export interface SpeedProgress {
  phase: 'ping' | 'download' | 'upload' | 'done';
  progress: number; // 0..1 overall
  liveMbps?: number;
}

export interface SpeedOutcome {
  pingMs: number | null;
  jitterMs: number | null;
  downMbps: number | null;
  upMbps: number | null;
}

export class SpeedTestError extends Error {}

async function timedFetch(url: string, init: RequestInit, signal: AbortSignal) {
  const t0 = performance.now();
  const res = await fetch(url, { ...init, cache: 'no-store', signal });
  return { res, t0 };
}

export async function runSpeedTest(onProgress: (p: SpeedProgress) => void, signal: AbortSignal): Promise<SpeedOutcome> {
  // ---- Latency ----
  const pings: number[] = [];
  for (let i = 0; i < 12; i++) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    try {
      const { res, t0 } = await timedFetch(`${BASE}/__down?bytes=0&r=${Math.random()}`, {}, signal);
      await res.arrayBuffer();
      const total = performance.now() - t0;
      // Subtract server processing time when reported
      const st = res.headers.get('server-timing');
      const server = st ? Number(st.match(/dur=([\d.]+)/)?.[1] ?? 0) : 0;
      if (i > 0) pings.push(Math.max(1, total - server)); // first request warms the connection
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e;
      if (i === 0) throw new SpeedTestError('Couldn’t reach the speed test server. A firewall, ad blocker or network filter may be blocking speed.cloudflare.com.');
    }
    onProgress({ phase: 'ping', progress: (i / 12) * 0.15 });
  }
  pings.sort((a, b) => a - b);
  const pingMs = pings.length ? pings[Math.floor(pings.length / 2)] : null;
  let jitterMs: number | null = null;
  if (pings.length > 2) {
    let sum = 0;
    for (let i = 1; i < pings.length; i++) sum += Math.abs(pings[i] - pings[i - 1]);
    jitterMs = sum / (pings.length - 1);
  }

  // ---- Download ----
  const downSizes = [1e5, 1e6, 1e7, 2.5e7, 5e7];
  const downSamples: number[] = [];
  const downStart = performance.now();
  for (let i = 0; i < downSizes.length; i++) {
    const bytes = downSizes[i];
    try {
      const { res, t0 } = await timedFetch(`${BASE}/__down?bytes=${bytes}&r=${Math.random()}`, {}, signal);
      if (!res.ok || !res.body) throw new Error('bad response');
      const reader = res.body.getReader();
      let received = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.length;
        const secs = (performance.now() - t0) / 1000;
        if (secs > 0.05) onProgress({ phase: 'download', progress: 0.15 + ((i + received / bytes) / downSizes.length) * 0.5, liveMbps: (received * 8) / secs / 1e6 });
      }
      const secs = (performance.now() - t0) / 1000;
      if (bytes >= 1e6) downSamples.push((received * 8) / secs / 1e6);
      if (secs > 4 || performance.now() - downStart > 10000) break; // enough data
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e;
      break;
    }
  }
  const downMbps = downSamples.length ? Math.max(...downSamples.slice(-2)) : null;

  // ---- Upload ----
  const upSizes = [1e5, 1e6, 5e6, 1e7];
  const upSamples: number[] = [];
  const upStart = performance.now();
  for (let i = 0; i < upSizes.length; i++) {
    const bytes = upSizes[i];
    const body = new Uint8Array(bytes);
    try {
      onProgress({ phase: 'upload', progress: 0.65 + (i / upSizes.length) * 0.35 });
      const t0 = performance.now();
      // no-cors keeps this working even if the response isn't readable; timing still covers the upload.
      await fetch(`${BASE}/__up?r=${Math.random()}`, { method: 'POST', body, mode: 'no-cors', cache: 'no-store', signal });
      const secs = (performance.now() - t0) / 1000;
      const mbps = (bytes * 8) / secs / 1e6;
      if (bytes >= 1e6) upSamples.push(mbps);
      onProgress({ phase: 'upload', progress: 0.65 + ((i + 1) / upSizes.length) * 0.35, liveMbps: mbps });
      if (secs > 4 || performance.now() - upStart > 10000) break;
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e;
      break;
    }
  }
  const upMbps = upSamples.length ? Math.max(...upSamples) : null;
  onProgress({ phase: 'done', progress: 1 });
  if (downMbps == null && pingMs == null) throw new SpeedTestError('The test couldn’t complete. Check your connection and try again.');
  return { pingMs, jitterMs, downMbps, upMbps };
}

export type Grade = 'excellent' | 'good' | 'fair' | 'poor';
export function gradeConnection(r: { downMbps: number | null; pingMs: number | null; jitterMs: number | null }): Grade {
  const d = r.downMbps ?? 0;
  const p = r.pingMs ?? 999;
  const j = r.jitterMs ?? 99;
  if (d >= 100 && p <= 30 && j <= 5) return 'excellent';
  if (d >= 40 && p <= 50 && j <= 10) return 'good';
  if (d >= 15 && p <= 90 && j <= 25) return 'fair';
  return 'poor';
}
