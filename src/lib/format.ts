import type { Units } from './stores';

export function formatBytes(bytes: number, digits = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : digits)} ${units[i]}`;
}

export function formatGB(gb: number, digits = 1): string {
  if (gb >= 1000) return `${(gb / 1000).toFixed(2)} TB`;
  return `${Number(gb.toFixed(digits))} GB`;
}

export function formatDateTime(ts: number, clock24h = true): string {
  return new Date(ts).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: !clock24h,
  });
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function timeAgo(ts: number): string {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
  return formatDate(ts);
}

export function formatDuration(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return '0 min';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

const M_TO_FT = 3.28084;
export function lengthLabel(m: number, units: Units, digits = 2): string {
  return units === 'metric' ? `${m.toFixed(digits)} m` : `${(m * M_TO_FT).toFixed(digits === 2 ? 1 : digits)} ft`;
}
export function areaLabel(m2: number, units: Units): string {
  return units === 'metric' ? `${m2.toFixed(2)} m²` : `${(m2 * M_TO_FT * M_TO_FT).toFixed(1)} ft²`;
}
export const toDisplayLength = (m: number, units: Units) => (units === 'metric' ? m : m * M_TO_FT);
export const fromDisplayLength = (v: number, units: Units) => (units === 'metric' ? v : v / M_TO_FT);

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
