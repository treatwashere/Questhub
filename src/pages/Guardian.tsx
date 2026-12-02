import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MousePointer2,
  PenLine,
  Sofa,
  Trash2,
  Undo2,
  Download,
  Plus,
  Copy,
  Square,
  CircleDot,
  CornerDownRight,
  Magnet,
  Ruler,
  Maximize2,
  AlertTriangle,
  CheckCircle2,
  Pencil,
  LayoutGrid,
  Eraser,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Field, Input, Segmented, Toggle } from '../components/ui/Form';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { useStore, uid } from '../lib/store';
import { guardianStore, type GuardianLayout, type Obstacle, type Point } from '../lib/stores';
import { usePrefs } from '../hooks/usePrefs';
import { analyseClearSpace, isSelfIntersecting, polygonArea, polygonPerimeter, snap } from '../lib/geometry';
import { areaLabel, clamp, downloadBlob, fromDisplayLength, lengthLabel, toDisplayLength } from '../lib/format';
import { cn } from '../lib/cn';

const PX = 100; // svg units per metre
const PAD = 40;
const MIN_ROOMSCALE = 2; // Meta recommends at least 2 m × 2 m for roomscale

type Mode = 'select' | 'draw' | 'furniture';
type Sel = { kind: 'point'; i: number } | { kind: 'obstacle'; id: string } | null;

function rectPoints(x: number, y: number, w: number, h: number): Point[] {
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];
}

function newLayout(name: string): GuardianLayout {
  return { id: uid(), name, roomW: 4, roomH: 3.5, points: rectPoints(0.75, 0.5, 2.5, 2.5), obstacles: [], updatedAt: Date.now() };
}

export default function Guardian() {
  const [state, setState] = useStore(guardianStore);
  const [prefs] = usePrefs();
  const toast = useToast();
  const units = prefs.units;
  const [mode, setMode] = useState<Mode>('select');
  const [sel, setSel] = useState<Sel>(null);
  const [snapOn, setSnapOn] = useState(true);
  const [showSquare, setShowSquare] = useState(true);
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [deleting, setDeleting] = useState(false);
  const history = useRef<GuardianLayout[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ kind: 'point' | 'obstacle'; id: string | number; dx: number; dy: number; pushed: boolean } | null>(null);
  const [hoverPt, setHoverPt] = useState<Point | null>(null);
  const [svgWidth, setSvgWidth] = useState(700);

  // Track rendered size so handles and labels stay a constant on-screen size (bigger touch targets on phones).
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e.contentRect.width && setSvgWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Ensure there is always one layout
  useEffect(() => {
    if (!state.layouts.length) {
      const l = newLayout('Living room');
      setState({ layouts: [l], activeId: l.id });
    } else if (!state.layouts.find((l) => l.id === state.activeId)) {
      setState((s) => ({ ...s, activeId: s.layouts[0].id }));
    }
  }, [state.layouts, state.activeId, setState]);

  const layout = state.layouts.find((l) => l.id === state.activeId) ?? state.layouts[0];

  const update = useCallback(
    (fn: (l: GuardianLayout) => GuardianLayout, record = true) => {
      setState((s) => ({
        ...s,
        layouts: s.layouts.map((l) => {
          if (l.id !== s.activeId) return l;
          if (record) history.current = [...history.current.slice(-49), l];
          return { ...fn(l), updatedAt: Date.now() };
        }),
      }));
    },
    [setState],
  );

  const undo = useCallback(() => {
    const prev = history.current.pop();
    if (!prev) {
      toast.info('Nothing to undo');
      return;
    }
    setState((s) => ({ ...s, layouts: s.layouts.map((l) => (l.id === prev.id ? prev : l)) }));
    setSel(null);
  }, [setState, toast]);

  const deleteSelected = useCallback(() => {
    if (!sel) return;
    if (sel.kind === 'point') update((l) => ({ ...l, points: l.points.filter((_, i) => i !== sel.i) }));
    else update((l) => ({ ...l, obstacles: l.obstacles.filter((o) => o.id !== sel.id) }));
    setSel(null);
  }, [sel, update]);

  const step = snapOn ? (units === 'metric' ? 0.1 : 0.3048 / 2) : 0.01;

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) {
        e.preventDefault();
        deleteSelected();
      } else if (e.key === 'Escape') {
        setSel(null);
        setMode('select');
      } else if (sel && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const d = e.shiftKey ? 0.5 : 0.05;
        const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0;
        const dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0;
        update((l) =>
          sel.kind === 'point'
            ? { ...l, points: l.points.map((p, i) => (i === sel.i ? { x: clamp(p.x + dx, 0, l.roomW), y: clamp(p.y + dy, 0, l.roomH) } : p)) }
            : { ...l, obstacles: l.obstacles.map((o) => (o.id === sel.id ? { ...o, x: clamp(o.x + dx, 0, l.roomW - o.w), y: clamp(o.y + dy, 0, l.roomH - o.h) } : o)) },
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sel, undo, deleteSelected, update]);

  const analysis = useMemo(() => {
    if (!layout) return null;
    const pts = layout.points;
    const area = pts.length >= 3 ? polygonArea(pts) : 0;
    const per = pts.length >= 2 ? polygonPerimeter(pts) : 0;
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const bw = pts.length ? Math.max(...xs) - Math.min(...xs) : 0;
    const bh = pts.length ? Math.max(...ys) - Math.min(...ys) : 0;
    const crossing = isSelfIntersecting(pts);
    const clear = analyseClearSpace(pts, layout.obstacles, layout.roomW, layout.roomH);
    return { area, per, bw, bh, crossing, ...clear };
  }, [layout]);

  if (!layout || !analysis) return null;

  const W = layout.roomW * PX;
  const H = layout.roomH * PX;

  const toRoom = (e: { clientX: number; clientY: number }): Point => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: clamp(snap(p.x / PX, step), 0, layout.roomW), y: clamp(snap(p.y / PX, step), 0, layout.roomH) };
  };

  const onCanvasDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const p = toRoom(e);
    if (mode === 'draw') {
      update((l) => ({ ...l, points: [...l.points, p] }));
      setSel({ kind: 'point', i: layout.points.length });
    } else if (mode === 'furniture') {
      const o: Obstacle = { id: uid(), x: clamp(p.x - 0.5, 0, layout.roomW - 1), y: clamp(p.y - 0.3, 0, layout.roomH - 0.6), w: 1, h: 0.6, label: 'Furniture' };
      update((l) => ({ ...l, obstacles: [...l.obstacles, o] }));
      setSel({ kind: 'obstacle', id: o.id });
      setMode('select');
    } else setSel(null);
  };

  const startDrag = (e: React.PointerEvent, kind: 'point' | 'obstacle', id: string | number) => {
    if (mode !== 'select') return;
    e.stopPropagation();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const p = toRoom(e);
    if (kind === 'point') {
      setSel({ kind: 'point', i: id as number });
      drag.current = { kind, id, dx: 0, dy: 0, pushed: false };
    } else {
      const o = layout.obstacles.find((x) => x.id === id)!;
      setSel({ kind: 'obstacle', id: id as string });
      drag.current = { kind, id, dx: p.x - o.x, dy: p.y - o.y, pushed: false };
    }
  };

  const onMove = (e: React.PointerEvent) => {
    const p = toRoom(e);
    setHoverPt(p);
    const d = drag.current;
    if (!d) return;
    const record = !d.pushed;
    d.pushed = true;
    if (d.kind === 'point') update((l) => ({ ...l, points: l.points.map((q, i) => (i === d.id ? p : q)) }), record);
    else
      update(
        (l) => ({
          ...l,
          obstacles: l.obstacles.map((o) => (o.id === d.id ? { ...o, x: clamp(snap(p.x - d.dx, step), 0, l.roomW - o.w), y: clamp(snap(p.y - d.dy, step), 0, l.roomH - o.h) } : o)),
        }),
        record,
      );
  };
  const endDrag = () => (drag.current = null);

  const insertPoint = (i: number) => {
    const a = layout.points[i];
    const b = layout.points[(i + 1) % layout.points.length];
    update((l) => {
      const pts = [...l.points];
      pts.splice(i + 1, 0, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      return { ...l, points: pts };
    });
    setSel({ kind: 'point', i: i + 1 });
  };

  const applyPreset = (kind: 'square' | 'fit' | 'l' | 'circle') => {
    const { roomW: rw, roomH: rh } = layout;
    const m = 0.4;
    let pts: Point[] = [];
    if (kind === 'square') {
      const s = Math.min(2.5, rw - 2 * m, rh - 2 * m);
      pts = rectPoints((rw - s) / 2, (rh - s) / 2, s, s);
    } else if (kind === 'fit') pts = rectPoints(m, m, rw - 2 * m, rh - 2 * m);
    else if (kind === 'l') {
      const w = rw - 2 * m;
      const h = rh - 2 * m;
      pts = [
        { x: m, y: m },
        { x: m + w * 0.55, y: m },
        { x: m + w * 0.55, y: m + h * 0.5 },
        { x: m + w, y: m + h * 0.5 },
        { x: m + w, y: m + h },
        { x: m, y: m + h },
      ];
    } else {
      const r = Math.min(rw, rh) / 2 - m;
      pts = Array.from({ length: 20 }, (_, i) => ({ x: rw / 2 + r * Math.cos((i / 20) * Math.PI * 2), y: rh / 2 + r * Math.sin((i / 20) * Math.PI * 2) }));
    }
    update((l) => ({ ...l, points: pts.map((p) => ({ x: Number(p.x.toFixed(3)), y: Number(p.y.toFixed(3)) })) }));
    setSel(null);
  };

  const setRoom = (key: 'roomW' | 'roomH', display: string) => {
    const v = fromDisplayLength(Number(display), units);
    if (!(v >= 1 && v <= 20)) return;
    update((l) => ({
      ...l,
      [key]: v,
      points: l.points.map((p) => ({ x: Math.min(p.x, key === 'roomW' ? v : l.roomW), y: Math.min(p.y, key === 'roomH' ? v : l.roomH) })),
      obstacles: l.obstacles.map((o) => ({ ...o, x: Math.min(o.x, Math.max(0, (key === 'roomW' ? v : l.roomW) - o.w)), y: Math.min(o.y, Math.max(0, (key === 'roomH' ? v : l.roomH) - o.h)) })),
    }));
  };

  const exportSvg = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    const css = getComputedStyle(document.documentElement);
    let markup = new XMLSerializer().serializeToString(clone);
    markup = markup.replace(/var\((--[\w-]+)\)/g, (_, v: string) => css.getPropertyValue(v).trim() || '#888');
    downloadBlob(new Blob([markup], { type: 'image/svg+xml' }), `${layout.name.replace(/[^\w-]+/g, '-').toLowerCase() || 'boundary'}.svg`);
    toast.success('Plan exported', 'Saved as an SVG image.');
  };

  const selObstacle = sel?.kind === 'obstacle' ? layout.obstacles.find((o) => o.id === sel.id) : null;
  const meetsMin = analysis.square ? analysis.square.size >= MIN_ROOMSCALE : false;
  const k = (W + PAD * 2) / svgWidth; // svg units per on-screen pixel
  const gridStep = units === 'metric' ? 0.5 : 0.3048 * 2;
  const dv = (m: number) => toDisplayLength(m, units).toFixed(units === 'metric' ? 2 : 1);

  return (
    <div className="space-y-6">
      <PageHeader
        toolId="guardian"
        title="Guardian Planner"
        description="Sketch your room, draw a boundary, add furniture and check how much clear play space you really have."
        actions={
          <>
            <Button icon={<Undo2 size={15} />} onClick={undo}>
              Undo
            </Button>
            <Button variant="primary" icon={<Download size={15} />} onClick={exportSvg}>
              Export
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Segmented
              value={mode}
              onChange={(m) => {
                setMode(m);
                if (m === 'draw') toast.info('Draw mode', 'Click or tap the room to add boundary points.');
              }}
              options={[
                { value: 'select', label: 'Edit', icon: <MousePointer2 size={14} /> },
                { value: 'draw', label: 'Draw', icon: <PenLine size={14} /> },
                { value: 'furniture', label: 'Furniture', icon: <Sofa size={14} /> },
              ]}
            />
            <div className="ml-auto flex flex-wrap gap-1.5">
              <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} disabled={!sel} onClick={deleteSelected}>
                Delete
              </Button>
              <Button size="sm" variant="ghost" icon={<Eraser size={14} />} onClick={() => (update((l) => ({ ...l, points: [] })), setSel(null), setMode('draw'))}>
                Redraw
              </Button>
              <Button size="sm" variant={snapOn ? 'outline' : 'ghost'} icon={<Magnet size={14} />} onClick={() => setSnapOn((s) => !s)} aria-pressed={snapOn}>
                Snap
              </Button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-line bg-base">
            <svg
              ref={svgRef}
              xmlns="http://www.w3.org/2000/svg"
              viewBox={`${-PAD} ${-PAD} ${W + PAD * 2} ${H + PAD * 2}`}
              className={cn('block h-auto max-h-[70vh] w-full touch-none select-none', mode === 'draw' && 'cursor-crosshair', mode === 'furniture' && 'cursor-copy')}
              onPointerDown={onCanvasDown}
              onPointerMove={onMove}
              onPointerUp={endDrag}
              onPointerLeave={() => (endDrag(), setHoverPt(null))}
              role="application"
              aria-label="Boundary planner canvas"
            >
              <rect x={-PAD} y={-PAD} width={W + PAD * 2} height={H + PAD * 2} fill="var(--qh-bg)" />
              <defs>
                <pattern id="gp-grid" width={gridStep * PX} height={gridStep * PX} patternUnits="userSpaceOnUse">
                  <path d={`M ${gridStep * PX} 0 L 0 0 0 ${gridStep * PX}`} fill="none" stroke="var(--qh-line)" strokeWidth={1 * k} />
                </pattern>
                <pattern id="gp-hatch" width={12 * k} height={12 * k} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <line x1="0" y1="0" x2="0" y2={12 * k} stroke="var(--qh-muted)" strokeWidth={2 * k} strokeOpacity="0.5" />
                </pattern>
              </defs>
              {/* room */}
              <rect x={0} y={0} width={W} height={H} fill="var(--qh-surface)" />
              <rect x={0} y={0} width={W} height={H} fill="url(#gp-grid)" />
              <rect x={0} y={0} width={W} height={H} fill="none" stroke="var(--qh-muted)" strokeWidth={4 * k} />
              <text x={W / 2} y={-12 * k} textAnchor="middle" fontSize={13 * k} fill="var(--qh-muted)">
                {lengthLabel(layout.roomW, units, 1)}
              </text>
              <text x={-12 * k} y={H / 2} textAnchor="middle" fontSize={13 * k} fill="var(--qh-muted)" transform={`rotate(-90 ${-12 * k} ${H / 2})`}>
                {lengthLabel(layout.roomH, units, 1)}
              </text>

              {/* boundary polygon */}
              {layout.points.length >= 3 && (
                <polygon
                  points={layout.points.map((p) => `${p.x * PX},${p.y * PX}`).join(' ')}
                  fill={analysis.crossing ? 'var(--qh-bad)' : 'var(--qh-accent)'}
                  fillOpacity={0.16}
                  stroke={analysis.crossing ? 'var(--qh-bad)' : 'var(--qh-accent)'}
                  strokeWidth={3 * k}
                  strokeLinejoin="round"
                />
              )}
              {layout.points.length === 2 && (
                <line x1={layout.points[0].x * PX} y1={layout.points[0].y * PX} x2={layout.points[1].x * PX} y2={layout.points[1].y * PX} stroke="var(--qh-accent)" strokeWidth={3 * k} />
              )}
              {/* preview segment while drawing */}
              {mode === 'draw' && hoverPt && layout.points.length > 0 && (
                <>
                  <line
                    x1={layout.points[layout.points.length - 1].x * PX}
                    y1={layout.points[layout.points.length - 1].y * PX}
                    x2={hoverPt.x * PX}
                    y2={hoverPt.y * PX}
                    stroke="var(--qh-accent)"
                    strokeWidth={2 * k}
                    strokeDasharray={`${6 * k} ${5 * k}`}
                  />
                  {layout.points.length > 1 && (
                    <line x1={hoverPt.x * PX} y1={hoverPt.y * PX} x2={layout.points[0].x * PX} y2={layout.points[0].y * PX} stroke="var(--qh-accent)" strokeOpacity={0.35} strokeWidth={1.5 * k} strokeDasharray={`${4 * k} ${6 * k}`} />
                  )}
                </>
              )}

              {/* largest clear square */}
              {showSquare && analysis.square && !analysis.crossing && (
                <g pointerEvents="none">
                  <rect
                    x={analysis.square.x * PX}
                    y={analysis.square.y * PX}
                    width={analysis.square.size * PX}
                    height={analysis.square.size * PX}
                    fill="none"
                    stroke={meetsMin ? 'var(--qh-good)' : 'var(--qh-warn)'}
                    strokeWidth={2 * k}
                    strokeDasharray={`${8 * k} ${6 * k}`}
                    rx={4 * k}
                  />
                  <text x={(analysis.square.x + analysis.square.size / 2) * PX} y={(analysis.square.y + analysis.square.size / 2) * PX} textAnchor="middle" fontSize={13 * k} fill={meetsMin ? 'var(--qh-good)' : 'var(--qh-warn)'}>
                    {lengthLabel(analysis.square.size, units, 1)} clear
                  </text>
                </g>
              )}

              {/* obstacles */}
              {layout.obstacles.map((o) => {
                const active = sel?.kind === 'obstacle' && sel.id === o.id;
                return (
                  <g key={o.id} onPointerDown={(e) => startDrag(e, 'obstacle', o.id)} className={mode === 'select' ? 'cursor-move' : undefined}>
                    <rect x={o.x * PX} y={o.y * PX} width={o.w * PX} height={o.h * PX} fill="var(--qh-surface-2)" rx={6 * k} />
                    <rect x={o.x * PX} y={o.y * PX} width={o.w * PX} height={o.h * PX} fill="url(#gp-hatch)" rx={6 * k} />
                    <rect
                      x={o.x * PX}
                      y={o.y * PX}
                      width={o.w * PX}
                      height={o.h * PX}
                      fill="none"
                      rx={6 * k}
                      stroke={active ? 'var(--qh-accent)' : 'var(--qh-muted)'}
                      strokeWidth={(active ? 3 : 1.5) * k}
                    />
                    <text x={(o.x + o.w / 2) * PX} y={(o.y + o.h / 2) * PX + 4 * k} textAnchor="middle" fontSize={12 * k} fill="var(--qh-fg)" pointerEvents="none">
                      {o.label}
                    </text>
                  </g>
                );
              })}

              {/* edge midpoint handles (insert) */}
              {mode === 'select' &&
                layout.points.length >= 3 &&
                layout.points.map((p, i) => {
                  const q = layout.points[(i + 1) % layout.points.length];
                  return (
                    <g
                      key={'m' + i}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        insertPoint(i);
                      }}
                      className="cursor-copy"
                    >
                      <circle cx={((p.x + q.x) / 2) * PX} cy={((p.y + q.y) / 2) * PX} r={9 * k} fill="var(--qh-surface)" stroke="var(--qh-accent)" strokeOpacity={0.6} strokeWidth={1.5 * k} />
                      <path
                        d={`M ${((p.x + q.x) / 2) * PX - 4 * k} ${((p.y + q.y) / 2) * PX} h ${8 * k} M ${((p.x + q.x) / 2) * PX} ${((p.y + q.y) / 2) * PX - 4 * k} v ${8 * k}`}
                        stroke="var(--qh-accent)"
                        strokeWidth={1.5 * k}
                      />
                    </g>
                  );
                })}

              {/* vertices */}
              {layout.points.map((p, i) => {
                const active = sel?.kind === 'point' && sel.i === i;
                return (
                  <g key={i} onPointerDown={(e) => startDrag(e, 'point', i)} className={mode === 'select' ? 'cursor-grab active:cursor-grabbing' : undefined}>
                    <circle cx={p.x * PX} cy={p.y * PX} r={18 * k} fill="transparent" />
                    <circle cx={p.x * PX} cy={p.y * PX} r={(active ? 9 : 7) * k} fill={active ? 'var(--qh-accent)' : 'var(--qh-surface)'} stroke="var(--qh-accent)" strokeWidth={3 * k} />
                  </g>
                );
              })}
            </svg>
            {hoverPt && (
              <div className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-surface/90 px-2 py-1 font-mono text-[11px] text-muted">
                {dv(hoverPt.x)}, {dv(hoverPt.y)} {units === 'metric' ? 'm' : 'ft'}
              </div>
            )}
          </div>
          <p className="mt-3 text-xs text-subtle">
            <span className="font-medium text-muted">Edit:</span> drag points and furniture, tap <span className="text-accent">+</span> on an edge to add a point. <span className="font-medium text-muted">Draw:</span> tap to add points. Delete removes the selection, arrow keys nudge, Ctrl/⌘+Z undoes.
          </p>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Planned play area" icon={<Ruler size={16} />} />
            {analysis.crossing && (
              <p className="mb-3 flex items-center gap-2 rounded-xl bg-bad/10 px-3 py-2 text-xs text-bad">
                <AlertTriangle size={14} /> Boundary lines cross. Drag points to untangle them.
              </p>
            )}
            {layout.points.length < 3 ? (
              <p className="text-sm text-muted">Add at least 3 points to form a boundary.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-line p-3">
                  <p className="text-xs text-muted">Boundary area</p>
                  <p className="font-display text-lg font-semibold text-fg">{areaLabel(analysis.area, units)}</p>
                </div>
                <div className="rounded-xl border border-line p-3">
                  <p className="text-xs text-muted">Clear of furniture</p>
                  <p className="font-display text-lg font-semibold text-fg">{areaLabel(analysis.clearArea, units)}</p>
                </div>
                <div className="rounded-xl border border-line p-3">
                  <p className="text-xs text-muted">Perimeter</p>
                  <p className="font-display text-lg font-semibold text-fg">{lengthLabel(analysis.per, units, 1)}</p>
                </div>
                <div className="rounded-xl border border-line p-3">
                  <p className="text-xs text-muted">Footprint</p>
                  <p className="font-display text-lg font-semibold text-fg">
                    {dv(analysis.bw)} × {dv(analysis.bh)}
                  </p>
                </div>
              </div>
            )}
            {analysis.square && !analysis.crossing && (
              <div className={cn('mt-3 flex gap-2 rounded-xl p-3 text-sm', meetsMin ? 'bg-good/[0.08]' : 'bg-warn/[0.08]')}>
                {meetsMin ? <CheckCircle2 size={18} className="shrink-0 text-good" /> : <AlertTriangle size={18} className="shrink-0 text-warn" />}
                <p className="text-muted">
                  Largest clear square: <span className="font-medium text-fg">{lengthLabel(analysis.square.size, units, 1)}</span>.{' '}
                  {meetsMin ? 'Meets Meta’s 2 m × 2 m (6.5 ft) roomscale recommendation.' : 'Below the recommended 2 m × 2 m (6.5 ft) for roomscale — consider a stationary boundary.'}
                </p>
              </div>
            )}
            <div className="mt-3">
              <Toggle checked={showSquare} onChange={setShowSquare} label="Show largest clear square" />
            </div>
          </Card>

          {selObstacle && (
            <Card className="animate-enter">
              <CardHeader title="Furniture" icon={<Sofa size={16} />} action={<Button size="icon-sm" variant="ghost" onClick={deleteSelected} aria-label="Delete furniture"><Trash2 size={14} /></Button>} />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Label" className="col-span-2">
                  <Input value={selObstacle.label} maxLength={20} onChange={(e) => update((l) => ({ ...l, obstacles: l.obstacles.map((o) => (o.id === selObstacle.id ? { ...o, label: e.target.value } : o)) }), false)} />
                </Field>
                {(['w', 'h'] as const).map((key) => (
                  <Field key={key} label={key === 'w' ? 'Width' : 'Depth'}>
                    <Input
                      type="number"
                      step={0.1}
                      min={0.1}
                      trailing={units === 'metric' ? 'm' : 'ft'}
                      defaultValue={dv(selObstacle[key])}
                      key={selObstacle.id + key}
                      onChange={(e) => {
                        const v = fromDisplayLength(Number(e.target.value), units);
                        if (!(v >= 0.1)) return;
                        update((l) => ({
                          ...l,
                          obstacles: l.obstacles.map((o) => (o.id === selObstacle.id ? { ...o, [key]: Math.min(v, key === 'w' ? l.roomW - o.x : l.roomH - o.y) } : o)),
                        }));
                      }}
                    />
                  </Field>
                ))}
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Room & presets" icon={<LayoutGrid size={16} />} />
            <div className="grid grid-cols-2 gap-3">
              <Field label={`Room width (${units === 'metric' ? 'm' : 'ft'})`}>
                <Input type="number" step={0.1} min={1} key={'w' + layout.id + units} defaultValue={dv(layout.roomW)} onChange={(e) => setRoom('roomW', e.target.value)} />
              </Field>
              <Field label={`Room length (${units === 'metric' ? 'm' : 'ft'})`}>
                <Input type="number" step={0.1} min={1} key={'h' + layout.id + units} defaultValue={dv(layout.roomH)} onChange={(e) => setRoom('roomH', e.target.value)} />
              </Field>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button size="sm" icon={<Square size={14} />} onClick={() => applyPreset('square')}>
                Square
              </Button>
              <Button size="sm" icon={<Maximize2 size={14} />} onClick={() => applyPreset('fit')}>
                Fill room
              </Button>
              <Button size="sm" icon={<CornerDownRight size={14} />} onClick={() => applyPreset('l')}>
                L-shape
              </Button>
              <Button size="sm" icon={<CircleDot size={14} />} onClick={() => applyPreset('circle')}>
                Circle
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Saved layouts"
              subtitle="Stored in this browser"
              action={
                <Button
                  size="sm"
                  icon={<Plus size={14} />}
                  onClick={() => {
                    const l = newLayout(`Room ${state.layouts.length + 1}`);
                    setState((s) => ({ layouts: [...s.layouts, l], activeId: l.id }));
                    history.current = [];
                    setSel(null);
                  }}
                >
                  New
                </Button>
              }
            />
            <div className="space-y-1.5">
              {state.layouts.map((l) => (
                <button
                  key={l.id}
                  onClick={() => {
                    setState((s) => ({ ...s, activeId: l.id }));
                    history.current = [];
                    setSel(null);
                  }}
                  className={cn('flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm transition-all', l.id === layout.id ? 'border-accent/40 bg-accent/[0.08] text-fg' : 'border-line text-muted hover:text-fg')}
                >
                  <span className="truncate">{l.name}</span>
                  <Badge>{areaLabel(l.points.length >= 3 ? polygonArea(l.points) : 0, units)}</Badge>
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Button size="sm" variant="ghost" icon={<Pencil size={13} />} onClick={() => (setNameDraft(layout.name), setRenaming(true))}>
                Rename
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon={<Copy size={13} />}
                onClick={() => {
                  const c = { ...layout, id: uid(), name: `${layout.name} copy`, updatedAt: Date.now() };
                  setState((s) => ({ layouts: [...s.layouts, c], activeId: c.id }));
                  toast.success('Layout duplicated');
                }}
              >
                Duplicate
              </Button>
              <Button size="sm" variant="ghost" icon={<Trash2 size={13} />} disabled={state.layouts.length < 2} onClick={() => setDeleting(true)}>
                Delete
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={renaming}
        onClose={() => setRenaming(false)}
        title="Rename layout"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRenaming(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!nameDraft.trim()) return toast.error('Name can’t be empty');
                update((l) => ({ ...l, name: nameDraft.trim() }), false);
                setRenaming(false);
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <Input value={nameDraft} maxLength={40} onChange={(e) => setNameDraft(e.target.value)} aria-label="Layout name" />
      </Modal>
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        danger
        title={`Delete “${layout.name}”?`}
        confirmLabel="Delete layout"
        onConfirm={() => {
          setState((s) => {
            const layouts = s.layouts.filter((l) => l.id !== layout.id);
            return { layouts, activeId: layouts[0]?.id ?? null };
          });
          toast.success('Layout deleted');
        }}
      />
    </div>
  );
}
