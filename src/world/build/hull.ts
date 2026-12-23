/**
 * Curved sheet metal for the street kit: hulls drawn as a grid of points and
 * shaded smooth except across real creases, bumpers swept round a corner,
 * turned wheels, and stroke lettering for roof signs and number plates.
 */
import type { MeshBuilder } from '../rendering/MeshBuilder';
import type { Kit } from './kit';

export type P3 = readonly [number, number, number];

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Edges sharper than this (cosine) stay hard. */
const CREASE = 0.78;

/**
 * A skin over rows of points. `out` tells which way a face looks (a point
 * inside the body is enough); `hex(i, k)` colours the quad between rows i,
 * i + 1 and columns k, k + 1 (null leaves a hole).
 */
export function skin(k: Kit, m: MeshBuilder, rows: readonly (readonly P3[])[], inside: (c: P3) => P3, hex: (i: number, k: number) => number | null, scale = 1): void {
  const R = rows.length - 1;
  const K = rows[0]!.length - 1;
  const normal: (P3 | null)[][] = [];
  const area: number[][] = [];
  const flip: boolean[][] = [];
  for (let i = 0; i < R; i++) {
    normal.push([]);
    area.push([]);
    flip.push([]);
    for (let j = 0; j < K; j++) {
      const [a, b, c, d] = [rows[i]![j]!, rows[i + 1]![j]!, rows[i + 1]![j + 1]!, rows[i]![j + 1]!];
      let n = cross(sub(c, a), sub(d, b));
      const l = Math.hypot(...n);
      const mid: P3 = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4];
      const back = dot(n, sub(mid, inside(mid))) < 0;
      if (back) n = [-n[0], -n[1], -n[2]];
      normal[i]!.push(l < 1e-7 ? null : [n[0] / l, n[1] / l, n[2] / l]);
      area[i]!.push(l);
      flip[i]!.push(back);
    }
  }
  /** Normal of face (i, j) at grid point (r, c): blended with the neighbours it is not creased against. */
  const smooth = (i: number, j: number, r: number, c: number): P3 => {
    const n = normal[i]![j]!;
    const s: [number, number, number] = [0, 0, 0];
    for (const p of [r - 1, r]) for (const q of [c - 1, c]) {
      const o = normal[p]?.[q];
      if (!o || dot(o, n) < CREASE) continue;
      const w = area[p]![q]!;
      for (let a = 0; a < 3; a++) s[a]! += o[a]! * w;
    }
    const l = Math.hypot(...s) || 1;
    return [s[0] / l, s[1] / l, s[2] / l];
  };
  for (let i = 0; i < R; i++) {
    for (let j = 0; j < K; j++) {
      const h = hex(i, j);
      if (h === null || !normal[i]![j]) continue;
      m.color(h, scale);
      const at = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const;
      const order = flip[i]![j]! ? [0, 3, 2, 1] : [0, 1, 2, 3];
      k.face(m, order.map((o) => rows[at[o]![0]]![at[o]![1]]!), order.map((o) => smooth(i, j, ...at[o]!)));
    }
  }
}

/** The right half of a body and its mirror image. Rows run nose to tail, columns sill to roof centre. */
export function hull(k: Kit, m: MeshBuilder, right: readonly (readonly P3[])[], hex: (i: number, k: number) => number | null, axisY: number, z0: number, z1: number): void {
  const inside = (c: P3): P3 => [0, Math.min(c[1], axisY), Math.max(z1, Math.min(z0, c[2]))];
  for (const s of [1, -1]) skin(k, m, right.map((row) => row.map(([x, y, z]): P3 => [x * s, y, z])), inside, hex);
}

/** A bar bent round the end of a body: `path` in plan, half symmetric; the section bulges `out` metres. */
export function bumper(k: Kit, m: MeshBuilder, hex: number, path: readonly (readonly [x: number, z: number])[], y0: number, y1: number, out: number): void {
  const full = [...path.map(([x, z]) => [-x, z] as const), ...[...path].reverse()].filter((p, i, all) => i === 0 || p[0] !== all[i - 1]![0] || p[1] !== all[i - 1]![1]);
  const h = y1 - y0;
  const section = [[-0.02, 0], [0.7 * out, 0], [out, 0.18 * h], [out, 0.82 * h], [0.7 * out, h], [-0.02, h]] as const;
  const rows = full.map(([x, z], i) => {
    const a = full[Math.max(0, i - 1)]!;
    const b = full[Math.min(full.length - 1, i + 1)]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    if (n[0]! * x + n[1]! * z < 0) n = [-n[0]!, -n[1]!];
    return section.map(([o, y]): P3 => [x + n[0]! * o, y0 + y, z + n[1]! * o]);
  });
  skin(k, m, rows, (c) => [c[0] * 0.8, (y0 + y1) / 2, c[2] * 0.8], () => hex);
}

/** Something turned on a lathe lying along local X: profile points are [radius, x]; `side` faces it left or right. */
export function turned(k: Kit, m: MeshBuilder, hex: number, x: number, y: number, z: number, side: number, profile: readonly (readonly [r: number, x: number])[], segments = 18, scale = 1): void {
  const rows = Array.from({ length: segments + 1 }, (_, i) => {
    const a = (i / segments) * Math.PI * 2;
    return profile.map(([r, dx]): P3 => [x + side * dx, y + Math.cos(a) * r, z + Math.sin(a) * r]);
  });
  skin(k, m, rows, (c) => [x - side * 0.4, y + (c[1] - y) * 0.2, z + (c[2] - z) * 0.2], () => hex, scale);
}

/** Tyre, steel rim and a chrome cap with its bolts. `x` is the outer face of the tyre. */
export function carWheel(k: Kit, x: number, y: number, z: number, r: number, wide: number): void {
  const s = Math.sign(x);
  turned(k, k.flat, 0x141517, x, y, z, s, [[r * 0.9, -wide], [r, -wide * 0.8], [r, -0.02], [r * 0.95, 0], [r * 0.68, 0.004], [r * 0.64, -0.012]], 20);
  turned(k, k.gloss, 0x8c9094, x, y, z, s, [[r * 0.64, -0.012], [r * 0.6, -0.035], [r * 0.36, -0.03], [r * 0.34, -0.004]], 16);
  turned(k, k.gloss, 0xc8ccd0, x, y, z, s, [[r * 0.34, -0.006], [r * 0.3, 0.012], [r * 0.12, 0.02], [0.001, 0.021]], 12);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    k.box(k.flat, 0x1a1c1e, x - s * 0.031, z + Math.sin(a) * r * 0.48, y + Math.cos(a) * r * 0.48 - 0.018, y + Math.cos(a) * r * 0.48 + 0.018, 0.004, 0.018);
  }
}

/** The dark of a wheel arch and its rolled lip. `x` is where the body side stands. */
export function wheelArch(k: Kit, hex: number, x: number, y: number, z: number, r: number, floor: number): void {
  const s = Math.sign(x);
  const n = 12;
  const from = Math.asin(Math.max(-1, Math.min(1, (floor - y) / r)));
  const at = (i: number, rr: number): readonly [number, number] => {
    const a = from + ((Math.PI - 2 * from) * i) / n;
    return [y + Math.sin(a) * rr, z + Math.cos(a) * rr];
  };
  const lip = Array.from({ length: n + 1 }, (_, i) => [[r - 0.012, 0.001], [r - 0.004, 0.014], [r + 0.02, 0.012], [r + 0.034, 0]].map(([rr, o]): P3 => {
    const [py, pz] = at(i, rr!);
    return [x + s * o!, py, pz];
  }));
  skin(k, k.gloss, lip, () => [0, y, z], () => hex);
  const dark = Array.from({ length: n + 1 }, (_, i) => {
    const [py, pz] = at(i, r - 0.008);
    return [[x + s * 0.003, floor, z] as P3, [x + s * 0.003, py, pz] as P3];
  });
  skin(k, k.flat, dark, () => [0, y, z], () => 0x050506);
}

/** Strokes on a 4 x 6 grid. */
const GLYPHS: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = {
  // The four characters the minibus blinds need.
  旺: [[0, 1, 0, 5.4], [0, 5.4, 1.3, 5.4], [1.3, 5.4, 1.3, 1], [1.3, 1, 0, 1], [0, 3.2, 1.3, 3.2], [2, 5.6, 4.4, 5.6], [2.2, 3, 4.2, 3], [1.9, 0.3, 4.6, 0.3], [3.2, 5.6, 3.2, 0.3]],
  角: [[1.6, 6.2, 0.4, 4.8], [1.5, 5.9, 3, 5.9], [3, 5.9, 2.6, 4.8], [0.6, 4.7, 4, 4.7], [0.7, 4.7, 0.6, 2], [0.6, 2, 0, 0], [4, 4.7, 4, 0], [4, 0, 3.3, 0.3], [0.7, 3.3, 4, 3.3], [0.6, 1.9, 4, 1.9], [2.3, 4.7, 2.3, 0.4]],
  山: [[2.1, 0.4, 2.1, 6], [0.2, 0.4, 0.2, 3.6], [4, 0.4, 4, 3.6], [0.2, 0.4, 4, 0.4]],
  頂: [[0, 5.4, 1.5, 5.4], [0.8, 5.4, 0.8, 0.4], [0.8, 0.4, 0.3, 0.7], [1.9, 5.8, 4.6, 5.8], [3.2, 5.8, 3, 4.8], [2.2, 4.8, 4.3, 4.8], [2.2, 4.8, 2.2, 1.4], [4.3, 4.8, 4.3, 1.4], [2.2, 1.4, 4.3, 1.4], [2.2, 3.7, 4.3, 3.7], [2.2, 2.6, 4.3, 2.6], [2.8, 1.4, 2, 0], [3.7, 1.4, 4.6, 0]],
  A: [[0, 0, 2, 6], [2, 6, 4, 0], [0.8, 2, 3.2, 2]], B: [[0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 3, 3.2], [0, 3.2, 3.6, 3.2], [3.6, 3.2, 3.6, 0], [3.6, 0, 0, 0]],
  C: [[3.6, 6, 0, 6], [0, 6, 0, 0], [0, 0, 3.6, 0]], D: [[0, 0, 0, 6], [0, 6, 2.4, 6], [2.4, 6, 3.6, 4.6], [3.6, 4.6, 3.6, 1.4], [3.6, 1.4, 2.4, 0], [2.4, 0, 0, 0]],
  E: [[3.4, 6, 0, 6], [0, 6, 0, 0], [0, 0, 3.4, 0], [0, 3, 2.8, 3]], F: [[3.4, 6, 0, 6], [0, 6, 0, 0], [0, 3, 2.8, 3]],
  G: [[3.6, 6, 0, 6], [0, 6, 0, 0], [0, 0, 3.6, 0], [3.6, 0, 3.6, 2.8], [3.6, 2.8, 2, 2.8]], H: [[0, 0, 0, 6], [3.6, 0, 3.6, 6], [0, 3, 3.6, 3]],
  I: [[2, 0, 2, 6]], K: [[0, 0, 0, 6], [0, 2.6, 3.6, 6], [1.2, 3.6, 3.6, 0]], L: [[0, 6, 0, 0], [0, 0, 3.4, 0]],
  P: [[0, 0, 0, 6], [0, 6, 3.4, 6], [3.4, 6, 3.4, 3], [3.4, 3, 0, 3]], S: [[3.6, 6, 0, 6], [0, 6, 0, 3], [0, 3, 3.6, 3], [3.6, 3, 3.6, 0], [3.6, 0, 0, 0]],
  T: [[0, 6, 4, 6], [2, 6, 2, 0]], U: [[0, 6, 0, 0], [0, 0, 3.6, 0], [3.6, 0, 3.6, 6]], V: [[0, 6, 2, 0], [2, 0, 4, 6]], X: [[0, 0, 4, 6], [0, 6, 4, 0]],
  '0': [[0, 0, 0, 6], [0, 6, 3.6, 6], [3.6, 6, 3.6, 0], [3.6, 0, 0, 0]], '1': [[2, 0, 2, 6], [2, 6, 0.8, 4.8]], '2': [[0, 6, 3.6, 6], [3.6, 6, 3.6, 3.2], [3.6, 3.2, 0, 0], [0, 0, 3.6, 0]],
  '3': [[0, 6, 3.6, 6], [3.6, 6, 3.6, 0], [3.6, 0, 0, 0], [0.8, 3, 3.6, 3]], '4': [[2.8, 0, 2.8, 6], [2.8, 6, 0, 2], [0, 2, 4, 2]], '5': [[3.6, 6, 0, 6], [0, 6, 0, 3.4], [0, 3.4, 3.6, 3.4], [3.6, 3.4, 3.6, 0], [3.6, 0, 0, 0]],
  '6': [[3.6, 6, 0, 6], [0, 6, 0, 0], [0, 0, 3.6, 0], [3.6, 0, 3.6, 3], [3.6, 3, 0, 3]], '7': [[0, 6, 3.6, 6], [3.6, 6, 1.4, 0]], '8': [[0, 0, 0, 6], [0, 6, 3.6, 6], [3.6, 6, 3.6, 0], [3.6, 0, 0, 0], [0, 3, 3.6, 3]],
  '9': [[0, 0, 3.6, 0], [3.6, 0, 3.6, 6], [3.6, 6, 0, 6], [0, 6, 0, 3], [0, 3, 3.6, 3]],
};

/** Painted lettering centred at `at`, reading left to right for someone facing the side it is on. */
export function lettering(k: Kit, m: MeshBuilder, hex: number, text: string, at: P3, facing: 'front' | 'back' | 'left' | 'right', height: number, scale = 1, bold = 0.13, spacing = 1): void {
  const u = height / 6;
  const pitch = 5.4 * u * spacing;
  const r: P3 = facing === 'front' ? [1, 0, 0] : facing === 'back' ? [-1, 0, 0] : facing === 'left' ? [0, 0, -1] : [0, 0, 1];
  const w = bold * height;
  [...text].forEach((ch, i) => {
    const x0 = (i - (text.length - 1) / 2) * pitch - 2 * u;
    for (const [ax, ay, bx, by] of GLYPHS[ch] ?? []) {
      const l = Math.hypot(bx - ax, by - ay);
      const [dx, dy] = [(bx - ax) / l, (by - ay) / l];
      const p = (x: number, y: number): P3 => {
        const s = x0 + x;
        return [at[0] + r[0] * s, at[1] - height / 2 + y, at[2] + r[2] * s];
      };
      const [ox, oy] = [(-dy * w) / 2, (dx * w) / 2];
      const [ex, ey] = [(dx * w) / 2, (dy * w) / 2];
      k.quad(m, hex, [
        p(ax * u - ex - ox, ay * u - ey - oy), p(bx * u + ex - ox, by * u + ey - oy), p(bx * u + ex + ox, by * u + ey + oy), p(ax * u - ex + ox, ay * u - ey + oy),
      ], scale);
    }
  });
}
