/** Accessories as data, each sitting on the sculpted head or the torso/arm profiles. */
import type { Accessory } from '../../core/types';
import { arm, clip, grow, ringAt, surfaceAt, TAU, TORSO_BUMPS, torsoRings, torsoSkin, WRIST_DY, type Look } from './body';
import type { Head } from './head';
import { add, KIND, lerp, MeshBuilder, norm, paint, rigid, sub, type P, type Paint, type Ring, type V } from './MeshBuilder';

const GOLD = paint(0xd4a93a, KIND.metal, 0.28, 1);
const STEEL = paint(0xb8b8c0, KIND.metal, 0.32, 1);
const LENS = paint(0x07080b, KIND.glass, 0.04);
const WIRE = paint(0x8c8578, KIND.metal, 0.35, 1);

type AccessoryBuilder = (b: MeshBuilder, look: Look, head: Head) => void;

const HEAD = rigid('head');

/** Outline of a lens round its centre: half width and height, drooping (`drop`) toward the outer cheek. */
interface LensShape {
  w: number;
  up: number;
  down: number;
  drop: number;
  /** Superellipse exponent. */
  n: number;
}

/** Points of a lens rim: a curved pane standing in front of the eye, wrapping back at the temple. */
function rim(head: Head, side: number, shape: LensShape, out: number, k: number, u: number): V {
  const a = (TAU * k) / 32;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const e = 2 / shape.n;
  const dx = Math.sign(c) * Math.abs(c) ** e * shape.w * u;
  const dy = Math.sign(s) * Math.abs(s) ** e * (s > 0 ? shape.up : shape.down) * u;
  const x = 0.0325 + dx + (dy < 0 ? -dy * shape.drop : 0);
  const front = Math.max(head.face(0.012, 0.024).p[2], head.face(0.03, 0.03).p[2]);
  return [head.c[0] + side * x, head.c[1] + 0.0095 + dy, front + out - 4.6 * Math.max(0, x - 0.012) ** 2 - 0.0008 * Math.abs(dy / shape.down)];
}

/** A pair of glasses: two panes with rims, a bridge, arms to the ears. */
function spectacles(b: MeshBuilder, head: Head, shape: LensShape, lens: Paint | null, frame: Paint, wire: number): void {
  const out = 0.006;
  for (const side of [1, -1]) {
    if (lens) {
      const pts = [0, 0.35, 0.7, 0.99].map((u) => Array.from({ length: 32 }, (_, k) => rim(head, side, shape, out + 0.0012 * (1 - u * u), k, u)));
      b.grid(pts, pts.map((row) => row.map((): P => [side * 0.2, 0, 1])), HEAD, lens);
      const backs = pts.map((row) => row.map((p): P => [p[0], p[1], p[2] - 0.0014]));
      b.grid(backs, backs.map((row) => row.map((): P => [side * -0.2, 0, -1])), HEAD, lens);
    }
    const ring: Ring[] = Array.from({ length: 33 }, (_, k) => ({ c: rim(head, side, shape, out, k % 32, 1), rx: wire, rz: wire }));
    b.sweep(ring, { sides: 6, side: [0, 0, 1] }, HEAD, frame);
    const hinge = rim(head, side, shape, out - 0.001, 3, 1.02);
    const arm: Ring[] = [
      { c: hinge, rx: wire * 1.1, rz: wire * 1.5, n: 3 },
      ...[1.12, 1.32, 1.56, 1.74].map((ph, i): Ring => ({ c: head.surf(1.39 + 0.012 * i, side * ph, 0.0065), rx: wire * 1.2, rz: wire, n: 3, f: head.normal(1.39, side * ph) })),
    ];
    b.sweep(arm, { sides: 6, sub: 3, capStart: true, capEnd: true, side: [0, 1, 0] }, HEAD, frame);
  }
  const inner = rim(head, 1, shape, out, 13, 1);
  const mid = head.face(0, 0.0135, 0.0095).p;
  const bridge = (dy: number, dz: number): Ring[] => [1, 0.5, 0, -0.5, -1].map((u) => ({
    c: [head.c[0] + u * (inner[0] - head.c[0]), inner[1] + dy + 0.0016 * (1 - u * u), lerp(Math.max(mid[2], inner[2]) + dz, inner[2], u * u)], rx: wire, rz: wire,
  }));
  b.sweep(bridge(0, 0), { sides: 6, sub: 2 }, HEAD, frame);
  if (lens) b.sweep(bridge(0.0072, -0.001), { sides: 6, sub: 2 }, HEAD, frame);
}

/** Aviators: big dark teardrops on gold wire. */
const sunglasses: AccessoryBuilder = (b, _look, head) => spectacles(b, head, { w: 0.0238, up: 0.0165, down: 0.0205, drop: 0.16, n: 2.35 }, LENS, GOLD, 0.0011);

/** Office glasses: squared rims, clear panes. */
const glasses: AccessoryBuilder = (b, _look, head) => spectacles(b, head, { w: 0.0222, up: 0.0135, down: 0.0155, drop: 0.04, n: 2.9 }, null, WIRE, 0.00125);

/** A heavy chain lying on the chest, dipping at the front; it shows wherever the shirt is open. */
const goldChain: AccessoryBuilder = (b, look) => {
  const base = torsoRings(look, b.p.w);
  const rings: Ring[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = (TAU * i) / 40;
    const y = 1.462 - 0.07 * Math.max(0, Math.cos(a)) ** 3;
    const s = surfaceAt(base, TORSO_BUMPS, y, a, 0.0075);
    rings.push({ c: s.p, rx: 0.0038, rz: 0.0038 });
  }
  rings[40] = { ...rings[0] };
  b.sweep(rings, { sides: 6 }, torsoSkin(b), GOLD);
};

const cigarette: AccessoryBuilder = (b, _look, head) => {
  const a = head.face(0.0165, -0.0508, 0.0005).p;
  const dir = norm([0.28, -0.22, 1]);
  const at = (d: number): V => add(a, [dir[0] * d, dir[1] * d, dir[2] * d]);
  const r = 0.0042;
  b.sweep([{ c: at(0), rx: r, rz: r }, { c: at(0.018), rx: r, rz: r }], { sides: 8 }, HEAD, paint(0xc89a5a, KIND.woven, 0.7));
  b.sweep([{ c: at(0.018), rx: r, rz: r }, { c: at(0.058), rx: r, rz: r }], { sides: 8 }, HEAD, paint(0xefeae0, KIND.woven, 0.8));
  b.sweep([{ c: at(0.058), rx: r, rz: r }, { c: at(0.062), rx: r * 0.96, rz: r * 0.96 }], { sides: 8 }, HEAD, paint(0x8a8680, KIND.plain, 0.9));
  b.sweep([{ c: at(0.062), rx: r * 0.95, rz: r * 0.95 }, { c: at(0.067), rx: r * 0.7, rz: r * 0.7 }], { sides: 8, capEnd: true }, HEAD, paint(0xff6a1a, KIND.plain, 0.9, 0, { glow: 2.2 }));
};

const watch: AccessoryBuilder = (b, look) => {
  const a = arm(b, 'L', look);
  const y = a.top[1] + WRIST_DY + 0.032;
  const ring = ringAt(a.rings, y);
  const rings: Ring[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = (TAU * i) / 24;
    rings.push({ c: [ring.c[0] + Math.sin(t) * (ring.rx + 0.004), y, ring.c[2] + Math.cos(t) * (ring.rz + 0.004)], rx: 0.009, rz: 0.0028, n: 4, f: [Math.sin(t), 0, Math.cos(t)] });
  }
  rings[24] = { ...rings[0] };
  const strap = look.female ? GOLD : paint(0x241a14, KIND.leather, 0.5);
  b.sweep(rings, { sides: 6, side: [0, 1, 0] }, a.skin, strap);
  const face: P = [ring.c[0] + ring.rx + 0.007, y, ring.c[2]];
  b.ellipsoid(face, [0.004, 0.0155, 0.0155], a.skin, look.female ? GOLD : STEEL, { segs: 14 });
  b.ellipsoid(add(face, [0.0028, 0, 0]), [0.0018, 0.012, 0.012], a.skin, paint(0xe8e4d8, KIND.glass, 0.06), { segs: 14 });
};

/** A tied band round the forehead with two tails at the back. */
const headband: AccessoryBuilder = (b, _look, head) => {
  const red = paint(0xb02020, KIND.woven, 0.8);
  const line = (ph: number) => lerp(0.96, 1.3, (1 - Math.cos(ph)) / 2);
  const rings: Ring[] = [];
  for (let i = 0; i <= 40; i++) {
    const ph = (TAU * i) / 40;
    rings.push({ c: head.surf(line(ph), ph, 0.013), rx: 0.013, rz: 0.003, n: 3, f: head.normal(line(ph), ph) });
  }
  rings[40] = { ...rings[0] };
  b.sweep(rings, { sides: 6, side: [0, 1, 0] }, HEAD, red);
  const knot = head.surf(line(Math.PI), Math.PI, 0.018);
  for (const x of [1, -1]) {
    b.sweep([
      { c: knot, rx: 0.011, rz: 0.0025, n: 3, f: [0, 0, -1] },
      { c: add(knot, [x * 0.012, -0.05, -0.012]), rx: 0.01, rz: 0.0025, n: 3, f: [0, 0.2, -1] },
      { c: add(knot, [x * 0.02, -0.095, -0.01]), rx: 0.008, rz: 0.0025, n: 3, f: [0, 0, -1] },
    ], { sides: 6, sub: 3, side: [1, 0, 0] }, HEAD, red);
  }
};

const earring: AccessoryBuilder = (b, _look, head) => {
  const th = Math.PI / 2 + 0.04;
  const ph = Math.PI / 2 + 0.16;
  const lobe = add(head.surf(th, ph, 0.004), [0.003, -0.0375, 0.0045]);
  b.torus(lobe, 0.0065, 0.0013, HEAD, GOLD, { rot: [0, Math.PI / 2 - 0.3, 0], seg: 14, tube: 5 });
};

/** Baseball cap: a crown over the hair and a curved brim. */
const cap: AccessoryBuilder = (b, _look, head) => {
  const navy = paint(0x2c3e66, KIND.woven, 0.8);
  const edge = (ph: number) => lerp(1.02, 1.3, (1 - Math.cos(ph)) / 2);
  const pts: V[][] = [];
  const hints: V[][] = [];
  for (let i = 0; i <= 10; i++) {
    const row: V[] = [];
    const hint: V[] = [];
    for (let k = 0; k < 40; k++) {
      const ph = (TAU * k) / 40;
      const th = (edge(ph) * i) / 10;
      row.push(head.surf(th, ph, 0.02 - 0.004 * (i / 10) ** 2));
      hint.push(head.normal(th, ph));
    }
    pts.push(row);
    hints.push(hint);
  }
  b.grid(pts, hints, HEAD, navy);
  const brim: Ring[] = [-0.9, -0.45, 0, 0.45, 0.9].map((ph): Ring => {
    const e = head.surf(edge(ph) - 0.02, ph, 0.02);
    const out = norm(sub(e, head.c));
    const forward = norm([out[0] * 0.6, -0.12, Math.max(0.4, out[2])]);
    return { c: add(e, [forward[0] * 0.036, forward[1] * 0.036 - Math.abs(ph) * 0.008, forward[2] * 0.036]), rx: 0.038, rz: 0.003, n: 4, f: [0, 1, -0.12] };
  });
  b.sweep(brim, { sides: 8, sub: 3, capStart: true, capEnd: true, side: [0, 0, 1] }, HEAD, navy);
  b.ellipsoid(head.surf(0, 0, 0.022), [0.007, 0.004, 0.007], HEAD, navy, { segs: 8 });
};

/** Tattoos are painted on the arm skin by the shader (body.ts gives it the tattoo kind); nothing to add here. */
/** Cotton hand wraps: a cuff over each wrist and a band across the palm. */
const wraps: AccessoryBuilder = (b, look) => {
  const cotton = paint(0xe6dfcc, KIND.woven, 0.95);
  for (const side of ['L', 'R'] as const) {
    const a = arm(b, side, look);
    const wrist = a.top[1] + WRIST_DY;
    b.sweep(grow(clip(a.rings, wrist + 0.09, wrist - 0.004), 0.0045), { sides: 14, sub: 2, bumps: a.bumps }, a.skin, cotton);
    const x = a.top[0];
    b.ellipsoid([x, wrist - 0.045, a.top[2] + 0.006], [0.0215, 0.032, 0.046], rigid(`hand${side}`), cotton, { segs: 14 });
  }
};

const tattooArms: AccessoryBuilder = () => {};

const ACCESSORIES: Readonly<Record<Accessory, AccessoryBuilder>> = {
  sunglasses, goldChain, cigarette, watch, headband, tattooArms, earring, glasses, cap, wraps,
};

export function buildAccessories(b: MeshBuilder, look: Look, head: Head): void {
  for (const a of look.accessories ?? []) ACCESSORIES[a](b, look, head);
}
