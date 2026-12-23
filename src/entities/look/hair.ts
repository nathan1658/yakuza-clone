/**
 * Hair: a scalp cap cut to a real hairline (forehead, temples, sideburns,
 * clear of the ears, nape) plus strand clumps that walk the sculpted skull
 * and fall under gravity once past its widest point. Every clump carries its
 * direction in `accent`, which the shader turns into strand streaks.
 */
import type { HairStyle } from '../../core/types';
import type { Look } from './body';
import type { Head } from './head';
import {
  add, blend, cross, dot, KIND, lerp, MeshBuilder, mix, norm, paint, rigid, scale, shade, smooth, sub,
  type P, type Paint, type Ring, type V,
} from './MeshBuilder';

const TAU = Math.PI * 2;

/** Hairline polar angle (from the crown) by |azimuth| from the front. */
const HAIRLINE: readonly (readonly [number, number])[] = [
  [0, 0.94], [0.35, 0.95], [0.72, 1], [0.98, 1.16], [1.16, 1.27], [1.27, 1.58], [1.41, 1.61], [1.53, 1.3], [1.9, 1.28], [2.12, 1.52], [2.45, 1.92], [Math.PI, 2.08],
];

function hairline(ph: number): number {
  let a = Math.abs(((ph % TAU) + TAU) % TAU);
  if (a > Math.PI) a = TAU - a;
  for (let i = 1; i < HAIRLINE.length; i++) {
    const [a1, t1] = HAIRLINE[i];
    if (a <= a1) {
      const [a0, t0] = HAIRLINE[i - 1];
      return lerp(t0, t1, smooth(0, 1, (a - a0) / (a1 - a0)));
    }
  }
  return HAIRLINE[HAIRLINE.length - 1][1];
}

/** Small deterministic RNG so a look always grows the same hair. */
function rng(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a ^= a << 13; a >>>= 0;
    a ^= a >>> 17;
    a ^= a << 5; a >>>= 0;
    return a / 4294967296;
  };
}

interface Ctx {
  b: MeshBuilder;
  head: Head;
  look: Look;
  pt: Paint;
  r: () => number;
  /** Under a cap: the hair lies flat. */
  pressed: boolean;
}

/** Scalp cap between `from(φ)` and the hairline, `grow` thick, thinning to nothing at the hairline. */
function cap(c: Ctx, grow: number, fade: number, from: (ph: number) => number = () => 0, span: readonly [number, number] = [0, TAU], line = hairline): void {
  const { b, head, look } = c;
  const ROWS = b.segs(16);
  const open = span[1] - span[0] < TAU - 1e-3;
  const COLS = b.segs(open ? 46 : 84);
  const pts: V[][] = [];
  const hints: V[][] = [];
  const dirs: V[][] = [];
  for (let i = 0; i <= ROWS; i++) {
    const t = i / ROWS;
    const row: V[] = [];
    const hint: V[] = [];
    const dir: V[] = [];
    for (let k = 0; k < COLS; k++) {
      const ph = span[0] + ((span[1] - span[0]) * k) / (open ? COLS - 1 : COLS);
      const th = lerp(from(ph), line(ph), t);
      const g = grow * (1 - 0.9 * smooth(0.7, 1, t)) * (open ? 1 - 0.9 * smooth(0.8, 1, Math.abs(k / (COLS - 1) - 0.5) * 2) : 1);
      row.push(head.surf(th, ph, g));
      hint.push(head.normal(th, ph));
      dir.push(norm(sub(head.surf(th + 0.02, ph), head.surf(th, ph))));
    }
    pts.push(row);
    hints.push(hint);
    dirs.push(dir);
  }
  const edge = (i: number) => blend(c.pt.color, look.skinTone, fade * smooth(0.72, 1, i / ROWS));
  b.grid(pts, hints, rigid('head'), c.pt, undefined, (i, k) => dirs[i][k], open, fade > 0 ? (i) => edge(i) : undefined);
}

interface Strand {
  th: number;
  ph: number;
  /** Combing direction in (θ, φ), arc-length weighted. */
  dth: number;
  dph: number;
  len: number;
  width: number;
  thick: number;
  lift: number;
  /** Polar angle past which the strand leaves the skull and hangs. */
  fall: number;
  /** How far the tip lifts off the scalp (tufts). */
  flick?: number;
  /** Swept up off the scalp early on, then laid back down (a quiff). */
  rise?: number;
  /** Cut ends instead of tapered points. */
  blunt?: boolean;
}

/** Walk a strand over the scalp, then let it hang; sweep a flat tapered clump along it. */
function strand(c: Ctx, s: Strand, color: number): void {
  const { head } = c;
  if (c.pressed) s = { ...s, lift: s.lift * 0.4, rise: 0, flick: 0 };
  const step = 0.022;
  const pts: V[] = [];
  const fronts: V[] = [];
  let th = s.th;
  let ph = s.ph;
  let travelled = 0;
  let dth = s.dth;
  let dph = s.dph;
  while (travelled < s.len && th < s.fall) {
    const u = travelled / s.len;
    const lift = s.lift + (s.flick ?? 0) * u * u + (s.rise ?? 0) * Math.sin(Math.PI * Math.min(1, u * 1.15) ** 0.6);
    pts.push(head.surf(th, ph, lift + s.thick * 0.5));
    fronts.push(head.normal(th, ph));
    const sin = Math.max(0.15, Math.abs(Math.sin(th)));
    const speed = Math.hypot(dth * 0.11, dph * 0.08 * sin) || 1;
    th += (step * dth) / speed;
    ph += (step * dph) / speed;
    travelled += step;
    // Gravity bends a downward-combed strand further down the further it runs.
    if (dth > 0) {
      dth = lerp(dth, 1.4, 0.08);
      dph *= 0.97;
    }
  }
  if (pts.length < 1) return;
  let p = pts[pts.length - 1];
  let d = pts.length > 1 ? norm(sub(p, pts[pts.length - 2])) : head.normal(th, ph);
  const centre = head.c;
  while (travelled < s.len) {
    d = norm(mix(d, [0, -1, 0], 0.3));
    p = add(p, scale(d, step));
    // Keep clear of the skull and the neck/shoulders below it.
    const out: V = [p[0] - centre[0], 0, p[2] - centre[2]];
    const r = Math.hypot(out[0], out[2]);
    const need = p[1] > centre[1] - 0.06 ? 0.085 : 0.075 + 0.06 * smooth(centre[1] - 0.12, centre[1] - 0.24, p[1]);
    if (r < need && r > 1e-4) p = [centre[0] + (out[0] / r) * need, p[1], centre[2] + (out[2] / r) * need];
    pts.push(p);
    fronts.push(r > 1e-4 ? norm(out) : [0, 0, -1]);
    travelled += step;
  }
  if (pts.length < 2) return;
  const n = pts.length;
  const rings: Ring[] = pts.map((c0, i) => {
    const u = i / (n - 1);
    const taper = u < 0.12 ? 0.35 + 5.4 * u : s.blunt ? 1 - 0.45 * smooth(0.7, 1, u) : 1 - 0.92 * smooth(0.55, 1, u);
    const t = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
    // Lie flat: thickness along the scalp normal, width across the strand.
    const f = norm(sub(fronts[i], scale(t, dot(fronts[i], t))));
    return { c: c0, rx: s.width * 0.5 * taper, rz: s.thick * 0.5 * taper, n: 2.4, f };
  });
  c.b.sweep(rings, { sides: 5, sub: 2, capEnd: true, side: cross(rings[0].f ?? [0, 0, 1], [0, 1, 0]), accent: (_p, t) => t, shade: rooted }, rigid('head'), { ...c.pt, color });
}

/** Hair is darkest where it leaves the scalp, lightest where the light gets at it. */
const rooted = (_p: P, u: number): number => lerp(0.52, 1.1, smooth(0, 0.5, u));

const jitter = (c: Ctx, k: number) => (c.r() - 0.5) * 2 * k;
const tone = (c: Ctx) => shade(c.look.hairColor, 0.9 + c.r() * 0.18);

/** Roots on rows of the scalp, `rows` from θ0 to θ1, skipping anything below the hairline. */
function roots(c: Ctx, rows: number, th0: number, th1: number, per: (row: number) => number, visit: (th: number, ph: number) => void): void {
  for (let row = 0; row < rows; row++) {
    const th = lerp(th0, th1, rows === 1 ? 0 : row / (rows - 1));
    const count = per(row);
    for (let k = 0; k < count; k++) {
      const ph = ((k + 0.5 + jitter(c, 0.3)) / count) * TAU + row * 0.37;
      const t = th + jitter(c, 0.04);
      if (t < hairline(ph) - 0.06) visit(t, ph);
    }
  }
}

type HairBuilder = (c: Ctx) => void;

/** 陳浩南: centre-parted, curtained over the temples, falling to the jaw at the sides and the nape behind. */
const long: HairBuilder = (c) => {
  cap(c, 0.008, 0.25);
  roots(c, 6, 0.08, 1.06, (row) => 9 + row * 4, (th, ph) => {
    const side = Math.sin(ph) >= 0 ? 1 : -1;
    const front = Math.max(0, Math.cos(ph));
    strand(c, {
      th, ph, dth: 1, dph: side * (0.4 + 1.6 * front), len: 0.17 + 0.12 * (1 - front) + jitter(c, 0.025),
      width: 0.024, thick: 0.0075, lift: 0.004 + 0.007 * front, rise: 0.006 * (1 - 0.4 * front), fall: front > 0.5 ? 1.52 : 1.62 + 0.4 * (1 - Math.abs(Math.sin(ph))),
    }, tone(c));
  });
};

/** A barber's crop: tapered at the sides, longer and tousled on top, the fringe pushed to one side. */
const short: HairBuilder = (c) => {
  cap(c, 0.008, 0.5);
  const lean = c.r() < 0.5 ? 1 : -1;
  roots(c, 6, 0.08, 1.2, (row) => 7 + row * 4, (th, ph) => {
    const front = Math.max(0, Math.cos(ph));
    const top = smooth(1, 0.55, th);
    strand(c, {
      th, ph, dth: 1, dph: jitter(c, 0.35) + lean * (0.35 + 0.9 * front), len: 0.022 + 0.026 * top + 0.01 * front + c.r() * 0.016,
      width: 0.017 + 0.006 * top, thick: 0.007, lift: 0.0025 + 0.006 * top, fall: 9, flick: 0.004 + 0.009 * top * c.r(),
    }, tone(c));
  });
};

/** A man's hairline once he sweeps it back: higher, with the corners receding either side of the peak. */
const swept = (ph: number): number => {
  const a = Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph)));
  return hairline(ph) - 0.1 * smooth(1.1, 0.7, a) - 0.13 * Math.exp(-(((a - 0.62) / 0.26) ** 2));
};

/** Gelled straight back from the hairline in combed ridges, standing up off the forehead first; the sides swept back too. */
const slick: HairBuilder = (c) => {
  cap(c, 0.007, 0.35, undefined, undefined, swept);
  const N = c.b.segs(23);
  for (const layer of [0, 1]) {
    for (let k = 0; k < N - layer; k++) {
      const ph = lerp(-1.08, 1.08, (k + layer * 0.5) / (N - 1)) + jitter(c, 0.02);
      const front = Math.cos(ph) ** 2;
      strand(c, {
        th: swept(ph) - 0.01 - 0.2 * layer - 0.05 * c.r(), ph, dth: -1, dph: jitter(c, 0.05), len: 0.25 - 0.05 * layer + jitter(c, 0.02), width: 0.021, thick: 0.007,
        lift: 0.001 + 0.002 * layer, rise: (0.0135 - 0.003 * layer) * front + 0.002, fall: 9,
      }, tone(c));
    }
  }
  for (const side of [1, -1]) {
    for (let k = 0; k < 9; k++) {
      const th = lerp(0.8, 1.22, k / 8);
      strand(c, { th, ph: side * (1.05 + 0.12 * (k / 8)), dth: 0.1 + 0.35 * (k / 8), dph: side, len: 0.14, width: 0.018, thick: 0.006, lift: 0.002, rise: 0.003, fall: 9 }, tone(c));
    }
  }
};

/** 山雞: stiff bleached locks standing every way, the front ones kicked up over the forehead, dark at the roots. */
const spiky: HairBuilder = (c) => {
  cap(c, 0.007, 0.35);
  const { b, head } = c;
  roots(c, 7, 0.1, 1.12, (row) => 5 + row * 4, (th, ph) => {
    const base = head.surf(th, ph, 0.002);
    const n = head.normal(th, ph);
    const top = smooth(1.15, 0.5, th);
    const back: V = [-Math.sin(ph) * 0.12, 0, -Math.max(-0.2, Math.cos(ph)) * 0.42];
    const dir = norm(add(add(scale(n, 0.8), [0, 0.35 + 0.35 * top, 0]), add(back, [jitter(c, 0.24), jitter(c, 0.1), jitter(c, 0.24)])));
    const curl = norm(add(dir, [jitter(c, 0.5), 0.1, jitter(c, 0.5) - 0.25]));
    const len = 0.024 + 0.026 * top + c.r() * 0.018;
    const w = 0.0085 + c.r() * 0.0035;
    const side = norm(cross(dir, [jitter(c, 1), 0.2, jitter(c, 1)]));
    const ring = (t: number, rx: number, rz: number): Ring => ({ c: add(base, add(scale(dir, len * t * (1 - 0.35 * t)), scale(curl, len * 0.35 * t * t))), rx, rz, n: 2.3, f: n });
    b.sweep([ring(0, w, w * 0.75), ring(0.3, w * 0.95, w * 0.62), ring(0.65, w * 0.6, w * 0.4), ring(1, 0.0008, 0.0008)],
      { sides: 5, sub: 2, side, accent: (_p, t) => t, shade: rooted }, rigid('head'), { ...c.pt, color: tone(c) });
  });
};

/** Worley-ish lumps on the unit sphere: 1 in the heart of a curl, 0 in the gaps between them. */
function curls(n: V, scaleBy: number): number {
  let near = 9;
  const q: V = [n[0] * scaleBy, n[1] * scaleBy, n[2] * scaleBy];
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      for (let k = -1; k <= 1; k++) {
        const c = [Math.floor(q[0]) + i, Math.floor(q[1]) + j, Math.floor(q[2]) + k];
        const h = Math.sin(c[0] * 127.1 + c[1] * 311.7 + c[2] * 74.7) * 43758.5453;
        const f = h - Math.floor(h);
        const f2 = f * 57.31 - Math.floor(f * 57.31);
        const f3 = f * 911.7 - Math.floor(f * 911.7);
        near = Math.min(near, Math.hypot(c[0] + 0.15 + 0.7 * f - q[0], c[1] + 0.15 + 0.7 * f2 - q[1], c[2] + 0.15 + 0.7 * f3 - q[2]));
      }
    }
  }
  return Math.max(0, 1 - near * near * 1.5);
}

/** A perm: one full head of hair, lumpy with curls, and loose ringlets breaking up its outline. */
const perm: HairBuilder = (c) => {
  cap(c, 0.006, 0.2);
  const { b, head, look } = c;
  const female = Boolean(look.female);
  const ROWS = b.segs(34);
  const COLS = b.segs(76);
  const pts: V[][] = [];
  const hints: V[][] = [];
  const lump: number[][] = [];
  for (let i = 0; i <= ROWS; i++) {
    const t = i / ROWS;
    pts.push([]); hints.push([]); lump.push([]);
    for (let k = 0; k < COLS; k++) {
      const ph = (TAU * k) / COLS;
      const th = (hairline(ph) - 0.02) * t;
      const n = head.normal(th, ph);
      const l = curls(norm(sub(head.surf(th, ph), head.c)), 5.2);
      const full = (female ? 0.026 : 0.02) * (0.65 + 0.35 * Math.abs(Math.sin(ph))) * (1 - 0.35 * Math.max(0, Math.cos(ph)) * smooth(0.5, 1, t));
      // Rolls under at the hairline instead of ending in an edge.
      const g = (full * (0.62 + 0.62 * l)) * Math.sqrt(Math.max(0, 1 - t ** 8)) + 0.001;
      pts[i].push(head.surf(th, ph, g)); hints[i].push(n); lump[i].push(l);
    }
  }
  const twist = (i: number, k: number): V => {
    const a = lump[i][k] * 9 + k * 0.5;
    const n = hints[i][k];
    const u = norm(cross(n, [0, 1, 0.01]));
    const v = cross(n, u);
    return norm(add(scale(u, Math.cos(a)), scale(v, Math.sin(a))));
  };
  b.grid(pts, hints, rigid('head'), c.pt, (i, k) => 0.45 + 0.75 * lump[i][k], twist);
  // Ringlets: short coils standing off the mass.
  roots(c, b.detail < 1 ? 3 : 5, 0.25, 1.32, (row) => 5 + row * 3, (th, ph) => {
    const n = head.normal(th, ph);
    const o = head.surf(th, ph, female ? 0.021 : 0.016);
    const u = norm(cross(n, [0.1, 1, 0.2]));
    const v = cross(n, u);
    const r = 0.0065 + c.r() * 0.003;
    const from = c.r() * TAU;
    const rings: Ring[] = [];
    for (let i = 0; i <= 7; i++) {
      const a = from + (i / 7) * TAU * 1.15;
      rings.push({ c: add(o, add(add(scale(u, Math.cos(a) * r), scale(v, Math.sin(a) * r)), scale(n, 0.0015 * i))), rx: 0.0036, rz: 0.0036 });
    }
    b.sweep(rings, { sides: 5, capStart: true, capEnd: true, accent: (_p, t) => t }, rigid('head'), { ...c.pt, color: tone(c) });
  });
};

const bun: HairBuilder = (c) => {
  cap(c, 0.007, 0.2);
  for (let k = 0; k < 14; k++) {
    const ph = (k / 14) * TAU;
    strand(c, { th: hairline(ph) - 0.03, ph, dth: -1, dph: 0, len: 0.12, width: 0.026, thick: 0.006, lift: 0.004, fall: 9 }, tone(c));
  }
  const { b, head } = c;
  const at = head.surf(0.95, Math.PI, 0.03);
  b.ellipsoid(at, [0.04, 0.036, 0.034], rigid('head'), c.pt, { segs: 12 });
  b.torus(at, 0.03, 0.012, rigid('head'), { ...c.pt, color: shade(c.look.hairColor, 0.85) }, { rot: [Math.PI / 2 - 0.5, 0, 0] });
};

/** Old men's horseshoe: short hair round the sides and back only. */
const bald: HairBuilder = (c) => {
  const top = (ph: number) => {
    const a = Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph)));
    return Math.min(hairline(ph) - 0.015, lerp(1.27, 1.02, smooth(1.2, 2.5, a)));
  };
  cap(c, 0.004, 0.6, top, [1.2, TAU - 1.2]);
};

const HAIR: Readonly<Record<HairStyle, HairBuilder>> = {
  long, short, slick, bald, spiky, perm, bun,
  crew: (c) => cap(c, 0.004, 0.6),
};

const ROUGH: Partial<Record<HairStyle, number>> = { slick: 0.26, crew: 0.62, perm: 0.55, bald: 0.62 };

export function buildHair(b: MeshBuilder, look: Look, head: Head, pressed = false): void {
  const seed = (look.hairColor ^ (look.skinTone << 3) ^ Math.round(look.height * 1000)) >>> 0;
  const pt = paint(look.hairColor, KIND.hair, ROUGH[look.hair] ?? 0.42);
  HAIR[look.hair]({ b, head, look, pt, r: rng(seed), pressed });
}

