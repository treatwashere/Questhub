import { useMemo, useRef, useState } from 'react';

export interface LinePoint {
  x: number; // timestamp
  y: number;
  label?: string;
}

/** Single-series line chart with crosshair tooltip. Y domain fixed by caller. */
export function LineChart({
  points,
  yMin = 0,
  yMax = 100,
  height = 220,
  formatY = (v) => String(v),
  formatX = (v) => new Date(v).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
  formatTooltip,
  ariaLabel,
}: {
  points: LinePoint[];
  yMin?: number;
  yMax?: number;
  height?: number;
  formatY?: (v: number) => string;
  formatX?: (v: number) => string;
  formatTooltip?: (p: LinePoint) => string;
  ariaLabel: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = height;
  const pad = { l: 40, r: 12, t: 12, b: 26 };
  const sorted = useMemo(() => [...points].sort((a, b) => a.x - b.x), [points]);
  const xMin = sorted[0]?.x ?? 0;
  const xMax = sorted[sorted.length - 1]?.x ?? 1;
  const span = Math.max(1, xMax - xMin);
  const sx = (x: number) => pad.l + ((x - xMin) / span) * (W - pad.l - pad.r);
  const sy = (y: number) => pad.t + (1 - (y - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);
  const path = sorted.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  const area = sorted.length ? `${path} L${sx(xMax)},${sy(yMin)} L${sx(xMin)},${sy(yMin)} Z` : '';
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => yMin + t * (yMax - yMin));
  const xTicks = sorted.length > 1 ? [xMin, xMin + span / 2, xMax] : [xMin];

  const onMove = (e: React.PointerEvent) => {
    const svg = ref.current;
    if (!svg || !sorted.length) return;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    let bd = Infinity;
    sorted.forEach((p, i) => {
      const d = Math.abs(sx(p.x) - x);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    setHover(best);
  };
  const hp = hover != null ? sorted[hover] : null;

  return (
    <div className="relative">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full touch-none select-none" role="img" aria-label={ariaLabel} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="qh-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--qh-accent)" stopOpacity="0.28" />
            <stop offset="1" stopColor="var(--qh-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} stroke="var(--qh-line)" strokeDasharray={t === yMin ? undefined : '3 4'} />
            <text x={pad.l - 8} y={sy(t) + 4} textAnchor="end" fontSize="11" fill="var(--qh-subtle)">
              {formatY(t)}
            </text>
          </g>
        ))}
        {xTicks.map((t, i) => (
          <text key={i} x={sx(t)} y={H - 6} textAnchor={i === 0 ? 'start' : i === xTicks.length - 1 ? 'end' : 'middle'} fontSize="11" fill="var(--qh-subtle)">
            {formatX(t)}
          </text>
        ))}
        {area && <path d={area} fill="url(#qh-area)" />}
        <path d={path} fill="none" stroke="var(--qh-accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {sorted.length <= 40 &&
          sorted.map((p, i) => <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={4} fill="var(--qh-accent)" stroke="var(--qh-surface)" strokeWidth="2" />)}
        {hp && (
          <g>
            <line x1={sx(hp.x)} x2={sx(hp.x)} y1={pad.t} y2={H - pad.b} stroke="var(--qh-muted)" strokeDasharray="3 3" />
            <circle cx={sx(hp.x)} cy={sy(hp.y)} r={6} fill="var(--qh-accent)" stroke="var(--qh-surface)" strokeWidth="2" />
          </g>
        )}
      </svg>
      {hp && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-surface px-3 py-1.5 text-xs shadow-xl"
          style={{ left: `${(sx(hp.x) / W) * 100}%` }}
        >
          <span className="font-medium text-fg">{formatY(hp.y)}</span> <span className="text-muted">· {formatTooltip ? formatTooltip(hp) : formatX(hp.x)}</span>
        </div>
      )}
    </div>
  );
}
