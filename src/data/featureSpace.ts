/**
 * SIMULATED feature space for stage 07.
 * The points are invented; the scoring is a genuine (small) Isolation Forest, so the
 * boundary on screen has the shape that algorithm really produces.
 */
import type { SampleKind } from '../types';
import { seeded, seededNormal } from './random';

export type Point = [number, number];

const n = seededNormal(7);
const cluster = (cx: number, cy: number, sx: number, sy: number, tilt: number, count: number): Point[] =>
  Array.from({ length: count }, () => {
    const a = n() * sx;
    const b = n() * sy;
    return [cx + a * Math.cos(tilt) - b * Math.sin(tilt), cy + a * Math.sin(tilt) + b * Math.cos(tilt)];
  });

/** Feature space is 0..10 by 0..7. Two clusters stand for two reference batches. */
export const SPACE = { w: 10, h: 7 };
export const REFERENCE: Point[] = [
  ...cluster(3.5, 3.1, 0.72, 0.42, 0.45, 95),
  ...cluster(5.1, 4.0, 0.6, 0.38, 0.35, 75),
];

export const SAMPLES: Record<SampleKind, Point> = {
  typical: [4.25, 3.55],
  unusual: [8.05, 1.55],
  uncertain: [4.2, 2.4],
};

type Node = { size: number } | { axis: 0 | 1; at: number; lo: Node; hi: Node };

const harmonicPath = (k: number) => (k <= 1 ? 0 : k === 2 ? 1 : 2 * (Math.log(k - 1) + 0.5772156649) - (2 * (k - 1)) / k);

const TREES = 150;
const SUBSAMPLE = 96;
const rnd = seeded(42);

function grow(points: Point[], depth: number, limit: number): Node {
  if (depth >= limit || points.length <= 1) return { size: points.length };
  const axis = (rnd() < 0.5 ? 0 : 1) as 0 | 1;
  const v = points.map((p) => p[axis]);
  const min = Math.min(...v);
  const max = Math.max(...v);
  if (min === max) return { size: points.length };
  const at = min + rnd() * (max - min);
  return {
    axis,
    at,
    lo: grow(points.filter((p) => p[axis] < at), depth + 1, limit),
    hi: grow(points.filter((p) => p[axis] >= at), depth + 1, limit),
  };
}

const forest = Array.from({ length: TREES }, () => {
  const pool = [...REFERENCE];
  const pick: Point[] = [];
  while (pick.length < SUBSAMPLE) pick.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return grow(pick, 0, Math.ceil(Math.log2(SUBSAMPLE)));
});

/** Isolation Forest score: near 0.5 or below is ordinary, towards 1 is easy to isolate. */
export function anomalyScore(p: Point): number {
  let total = 0;
  for (const tree of forest) {
    let node = tree;
    let depth = 0;
    while ('axis' in node) {
      node = p[node.axis] < node.at ? node.lo : node.hi;
      depth++;
    }
    total += depth + harmonicPath(node.size);
  }
  return 2 ** (-total / TREES / harmonicPath(SUBSAMPLE));
}

/** Conceptual cut-offs. Real ones have to come from validation data. */
export const THRESHOLD = { typical: 0.52, unusual: 0.58 };

export const classify = (score: number): SampleKind =>
  score < THRESHOLD.typical ? 'typical' : score > THRESHOLD.unusual ? 'unusual' : 'uncertain';

const NX = 100;
const NY = 70;
const field = Array.from({ length: NY + 1 }, (_, j) =>
  Array.from({ length: NX + 1 }, (_, i) => anomalyScore([(i / NX) * SPACE.w, (j / NY) * SPACE.h])),
);
// Two light smoothing passes keep the outline readable from the back of a room.
for (let pass = 0; pass < 3; pass++) {
  const src = field.map((r) => [...r]);
  for (let j = 1; j < NY; j++)
    for (let i = 1; i < NX; i++)
      field[j][i] = (src[j][i] * 4 + src[j - 1][i] + src[j + 1][i] + src[j][i - 1] + src[j][i + 1]) / 8;
}

/** Marching squares: line segments, in feature-space units, where the score equals `level`. */
export function contour(level: number): [Point, Point][] {
  const out: [Point, Point][] = [];
  const at = (i: number, j: number): Point => [(i / NX) * SPACE.w, (j / NY) * SPACE.h];
  for (let j = 0; j < NY; j++)
    for (let i = 0; i < NX; i++) {
      const c: [Point, number][] = [
        [at(i, j), field[j][i]], [at(i + 1, j), field[j][i + 1]],
        [at(i + 1, j + 1), field[j + 1][i + 1]], [at(i, j + 1), field[j + 1][i]],
      ];
      const hits: Point[] = [];
      for (let e = 0; e < 4; e++) {
        const [p, a] = c[e];
        const [q, b] = c[(e + 1) % 4];
        if (a < level !== b < level) {
          const t = (level - a) / (b - a);
          hits.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        }
      }
      for (let k = 0; k + 1 < hits.length; k += 2) out.push([hits[k], hits[k + 1]]);
    }
  return out;
}
