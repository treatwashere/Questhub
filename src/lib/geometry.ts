import type { Obstacle, Point } from './stores';

export function polygonArea(pts: Point[]): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

export function polygonPerimeter(pts: Point[]): number {
  if (pts.length < 2) return 0;
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    s += Math.hypot(q.x - p.x, q.y - p.y);
  }
  return s;
}

export function pointInPolygon(x: number, y: number, pts: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i];
    const b = pts[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function segIntersect(p1: Point, p2: Point, p3: Point, p4: Point): boolean {
  const d = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const d1 = d(p3, p4, p1);
  const d2 = d(p3, p4, p2);
  const d3 = d(p1, p2, p3);
  const d4 = d(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

export function isSelfIntersecting(pts: Point[]): boolean {
  const n = pts.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(i - j) <= 1 || (i === 0 && j === n - 1)) continue;
      if (segIntersect(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return true;
    }
  }
  return false;
}

const inObstacle = (x: number, y: number, obs: Obstacle[]) => obs.some((o) => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h);

/**
 * Samples the boundary on a grid to find the clear (obstacle-free) area and the
 * largest clear axis-aligned square (classic maximal-square DP).
 */
export function analyseClearSpace(pts: Point[], obstacles: Obstacle[], roomW: number, roomH: number) {
  if (pts.length < 3) return { clearArea: 0, square: null as null | { x: number; y: number; size: number } };
  const cell = Math.max(roomW, roomH) > 8 ? 0.1 : 0.05;
  const cols = Math.ceil(roomW / cell);
  const rows = Math.ceil(roomH / cell);
  const dp = new Uint16Array(cols * rows);
  let clear = 0;
  let best = 0;
  let bestAt = { c: 0, r: 0 };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c + 0.5) * cell;
      const y = (r + 0.5) * cell;
      const ok = pointInPolygon(x, y, pts) && !inObstacle(x, y, obstacles);
      if (!ok) continue;
      clear++;
      const v = r === 0 || c === 0 ? 1 : 1 + Math.min(dp[(r - 1) * cols + c], dp[r * cols + c - 1], dp[(r - 1) * cols + c - 1]);
      dp[r * cols + c] = v;
      if (v > best) {
        best = v;
        bestAt = { c, r };
      }
    }
  }
  const size = best * cell;
  return {
    clearArea: clear * cell * cell,
    square: best ? { x: (bestAt.c - best + 1) * cell, y: (bestAt.r - best + 1) * cell, size } : null,
  };
}

export function snap(v: number, step: number) {
  return Math.round(v / step) * step;
}
