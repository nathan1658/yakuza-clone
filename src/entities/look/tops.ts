/**
 * Tops as data. A garment is a layer swept over the torso profile (tucked
 * or hanging over the trousers), its sleeves swept over the arm profile, and
 * a neck finish. Open tops add an outer shell with a V opening over an inner
 * garment (topAccent is its colour), with lapels, collar and tie as needed.
 */
import type { TopStyle } from '../../core/types';
import {
  arm, armY, around, clip, ELBOW_DY, grow, ringAt, surfaceAt, TAU, TORSO_BUMPS, torsoRings, torsoSkin, type Look,
} from './body';
import { waistY } from './bottoms';
import {
  add, blend, KIND, lerp, MeshBuilder, norm, paint, shade, smooth, subdivide, type Paint, type Ring, type SkinFn, type V,
} from './MeshBuilder';

type Cloth = 'knit' | 'woven' | 'floral' | 'leather' | 'wool';
type Neck = 'crew' | 'collar' | 'camp' | 'scoop' | 'none';

const CLOTH: Readonly<Record<Cloth, readonly [kind: number, rough: number]>> = {
  knit: [KIND.knit, 0.92], woven: [KIND.woven, 0.78], floral: [KIND.floral, 0.62], leather: [KIND.leather, 0.34], wool: [KIND.wool, 0.74],
};

interface Garment {
  cloth: Cloth;
  /** Sleeve coverage, 0 bare .. 1 to the wrist. */
  arm: number;
  neck: Neck;
  /** Front opening of a buttoned garment at the collar (radians). */
  vee?: number;
  tucked?: boolean;
  /** Tank / singlet: where the body ends and how wide the straps are. */
  scoop?: number;
  /** Where its straps run over the shoulder: distance of the inner and outer edge from the middle. */
  straps?: readonly [inner: number, outer: number];
  buttons?: boolean;
  pocket?: boolean;
}

interface Shell {
  /** Opening (radians) at the waist, at the collar, and at the hem when it is cut away there. */
  gap: number;
  top: number;
  hemGap?: number;
  hem: number;
  inner: Garment;
  innerDefault?: number;
  /** Sleeves belong to the inner garment (a vest over a tee). */
  innerSleeves?: boolean;
  lapels?: boolean;
  tie?: boolean;
  buttons?: boolean;
}

interface TopSpec extends Garment {
  shell?: Shell;
}

/** Where an untucked garment ends, and the widest point of the hips it hangs from. */
const HEM_Y = 0.85;
const HIP_Y = 0.915;
/** Where every neckline sits (reference metres) and how close it lies against the neck there. */
const NECK_TOP = 1.506;
const NECK_EASE = 0.008;
/** A crew neck lies on the shoulders round the back and scoops down in front: open this wide (radians) at the top, closing at CREW_LOW. */
const CREW_OPEN = 2.5;
const CREW_TOP = 1.493;
const CREW_LOW = 1.458;

const TEE: Garment = { cloth: 'knit', arm: 0.3, neck: 'crew' };
const DRESS_SHIRT: Garment = { cloth: 'woven', arm: 1, neck: 'collar', vee: 0.3, tucked: true, buttons: true };

const TOPS: Readonly<Record<Exclude<TopStyle, 'apron' | 'bare'>, TopSpec>> = {
  tshirt: TEE,
  shirt: { cloth: 'woven', arm: 1, neck: 'collar', vee: 0.34, tucked: true, buttons: true, pocket: true, shell: { gap: 0.72, top: 0.86, hem: 0.87, inner: TEE } },
  hawaiian: { cloth: 'floral', arm: 0.32, neck: 'camp', vee: 0.78, buttons: true },
  tank: { cloth: 'knit', arm: 0, neck: 'scoop', scoop: 1.345, straps: [0.066, 0.128] },
  singlet: { cloth: 'knit', arm: 0, neck: 'scoop', scoop: 1.315, straps: [0.07, 0.1] },
  vest: { cloth: 'woven', arm: 0, neck: 'none', shell: { gap: 1.2, top: 1.45, hem: 0.9, inner: TEE, innerDefault: 0xe8e8e8, innerSleeves: true } },
  jacket: { cloth: 'woven', arm: 1, neck: 'none', shell: { gap: 0.8, top: 1.15, hem: 0.86, inner: TEE, innerDefault: 0xe8e8e8, lapels: true } },
  leather: { cloth: 'leather', arm: 1, neck: 'none', shell: { gap: 0.8, top: 1.22, hem: 0.87, inner: { ...DRESS_SHIRT, tucked: false }, innerDefault: 0xa01818, lapels: true } },
  suit: { cloth: 'wool', arm: 1, neck: 'none', shell: { gap: 0.03, top: 1.24, hemGap: 0.75, hem: 0.83, inner: DRESS_SHIRT, innerDefault: 0xe0e0e0, lapels: true, tie: true, buttons: true } },
};

const clothPaint = (cloth: Cloth, color: number, accent?: number): Paint => {
  const [kind, rough] = CLOTH[cloth];
  return paint(color, kind, rough, 0, accent === undefined ? {} : { accent });
};

interface Resolved {
  /** The garment on the torso (the inner one under an open shell). */
  body: Garment;
  bodyPaint: Paint;
  shell?: Shell;
  shellPaint?: Paint;
  shellSpec?: TopSpec;
}

function resolve(look: Look): Resolved {
  if (look.top === 'apron') {
    const under = look.under && look.under !== 'apron' && look.under !== 'bare' ? TOPS[look.under] : TEE;
    return { body: under, bodyPaint: clothPaint(under.cloth, look.topAccent ?? 0xf0f0f0) };
  }
  const spec = TOPS[look.top === 'bare' ? 'singlet' : look.top];
  const closed = look.tie !== undefined && spec.shell?.tie ? { vee: 0.03 } : {};
  const inner = spec.shell ? look.topAccent ?? spec.shell.innerDefault : undefined;
  if (spec.shell && inner !== undefined) {
    return {
      body: { ...spec.shell.inner, ...closed }, bodyPaint: clothPaint(spec.shell.inner.cloth, inner),
      shell: spec.shell, shellPaint: clothPaint(spec.cloth, look.topColor), shellSpec: spec,
    };
  }
  return { body: spec, bodyPaint: clothPaint(spec.cloth, look.topColor, spec.cloth === 'floral' ? look.topAccent ?? 0xf2d23c : undefined) };
}

/** Whether the torso garment is tucked in, so the belt shows. */
export function topTucked(look: Look): boolean {
  return look.top !== 'bare' && look.top !== 'apron' && Boolean(resolve(look).body.tucked);
}

/** Whether cloth lies over the shoulders up to the neck (not a tank top's straps). */
export function topReachesNeck(look: Look): boolean {
  const r = resolve(look);
  return r.body.scoop === undefined || Boolean(r.shell);
}

/** How much of each arm the top covers (for the skin underneath). */
export function topArmCover(look: Look): number {
  const r = resolve(look);
  if (!r.shell) return r.body.arm;
  return r.shell.innerSleeves ? r.body.arm : Math.max(r.shellSpec!.arm, r.body.arm);
}

export function buildTop(b: MeshBuilder, look: Look): void {
  const r = resolve(look);
  if (look.top === 'bare') return;
  const w = b.p.w;
  // A skirt takes the shirt in; everything else hangs over the waist from the chest.
  const body: Garment = look.bottom === 'skirt' ? { ...r.body, tucked: true } : r.body;
  const fitted = draped(torsoRings(look, w));
  const base = hanging(fitted, look.female ? 0.45 : 0.9);
  const skin = hemSkin(b);
  const g = body.tucked ? 0.007 : 0.013;
  layer(b, look, body.tucked ? hanging(fitted, look.female ? 0.15 : 0.45) : base, body, creased(r.bodyPaint, body.tucked ? waistY(look) : HEM_Y, Boolean(body.tucked)), g, Boolean(r.shell));
  const shellSleeves = r.shell && !r.shell.innerSleeves;
  if (!shellSleeves) sleeves(b, look, r.body.arm, r.bodyPaint, r.body.arm < 0.5 ? 0.012 : 0.01);
  if (r.shell && r.shellPaint && r.shellSpec) {
    const s = r.shell;
    const sg = g + (r.shellSpec.cloth === 'wool' ? 0.009 : 0.01) + (look.bottom === 'skirt' ? 0.012 : 0);
    const gapAt = (y: number) => lerp(s.gap, s.top, smooth(1.12, 1.44, y)) + (s.hemGap ?? 0) * smooth(1.03, s.hem, y) ** 1.5;
    // With a collar the shell runs up the trapezius to meet it; a vest stops at the base of the neck.
    const top = s.lapels || r.shellSpec.neck === 'collar' ? NECK_TOP : 1.47;
    const hem = look.bottom === 'skirt' ? Math.max(s.hem, 0.935) : s.hem;
    const rings = grow(clip(base, hem, top), sg, 0.25, (ring) => {
      // Up the trapezius the ease closes in to lie against the neck under the collar.
      const ease = lerp(sg, NECK_EASE + 0.005, smooth(1.44, NECK_TOP, ring.c[1]));
      return { rx: ring.rx + ease, rz: ring.rz + ease, gap: gapAt(ring.c[1]), thick: r.shellSpec!.cloth === 'leather' ? 0.008 : 0.006 };
    });
    b.sweep(rings, { sides: 24, sub: 2, level: true, bumps: TORSO_BUMPS, shape: 'band' }, skin, creased(r.shellPaint, hem, false));
    if (shellSleeves) sleeves(b, look, r.shellSpec.arm, r.shellPaint, r.shellSpec.cloth === 'leather' ? 0.0155 : 0.014);
    if (s.lapels) lapels(b, base, gapAt, sg, r.shellPaint, r.shellSpec.cloth === 'leather' ? 0.05 : 0.042);
    else if (r.shellSpec.neck === 'collar') lapels(b, base, gapAt, sg, r.shellPaint, 0.026);
    if (s.tie && look.tie !== undefined) tie(b, base, g, look.tie);
    if (s.buttons) {
      for (const y of [1.07, 1.15]) disc(b, surfaceAt(base, TORSO_BUMPS, y, gapAt(y) / 2 + 0.09, sg + 0.0045), 0.0085, paint(0x141414, KIND.plain, 0.4));
    }
  }
  if (look.top === 'apron') apron(b, base, look.topColor);
}

/** Creases across a garment: pulled in at the armpits, bunched over the belt or slack above the hem. */
function creased(pt: Paint, bottom: number, tucked: boolean): Paint {
  return { ...pt, fold: (p) => {
    const side = smooth(0.05, 0.14, Math.abs(p[0]));
    return Math.min(1, 0.14 + 0.6 * side * around(p[1], 1.335, 0.055) + (tucked ? 0.85 * around(p[1], bottom + 0.02, 0.05) : 0.5 * around(p[1], bottom + 0.17, 0.07)) * (0.5 + 0.5 * side));
  } };
}

/** Cloth falls from the chest to the hips in a straight line instead of following the waist in; `k` is how loosely. */
function hanging(base: readonly Ring[], k: number): Ring[] {
  const chest = ringAt(base, 1.28);
  const hip = ringAt(base, 0.93);
  return base.map((r) => {
    const y = r.c[1];
    if (y > 1.28 || y < 0.93) return r;
    const u = (1.28 - y) / 0.35;
    const wide = lerp(chest.rx * 0.985, Math.max(hip.rx, chest.rx * 0.97), u);
    const deep = lerp(chest.rz * 0.98, Math.max(hip.rz, chest.rz * 0.95), u);
    return { ...r, rx: lerp(r.rx, Math.max(r.rx, wide), k), rz: lerp(r.rz, Math.max(r.rz, deep), k), h: r.h?.map((v, i) => (i === 7 ? v * (1 - k) : v)) };
  });
}

/** The torso garment: a closed tube, or a band with a slit/V where it buttons. */
function layer(b: MeshBuilder, look: Look, base: readonly Ring[], gmt: Garment, pt: Paint, g: number, under: boolean): void {
  const bottom = gmt.tucked ? waistY(look) - 0.035 : HEM_Y;
  // Up to the base of the neck, the ease closing in so the neckline lies against it under any collar.
  const top = gmt.scoop ?? (gmt.neck === 'crew' ? CREW_TOP : NECK_TOP);
  const skin = hemSkin(b);
  const vee = gmt.vee;
  const ease = (y: number) => lerp(g, NECK_EASE, smooth(1.44, NECK_TOP, y));
  const crew = gmt.neck === 'crew';
  /** The body as it is really drawn round the neck, where it curves too fast for straight lines between rows. */
  const fine = crew ? subdivide(clip(base, 1.4, 1.6), 5) : base;
  const cloth = (y0: number, y1: number, gap?: (y: number) => number) => grow(clip(base, y0, y1), g, 0.35, (ring) => {
    const e = gmt.scoop ? g : ease(ring.c[1]);
    return { rx: ring.rx + e, rz: ring.rz + e, ...(gap ? { gap: gap(ring.c[1]), thick: 0.004 } : {}) };
  });
  const opts = { sides: 24, sub: 2, level: true, bumps: TORSO_BUMPS } as const;
  if (vee !== undefined) {
    // Buttoned: a slit down the placket opening into a V at the collar.
    b.sweep(cloth(bottom, top, (y) => 0.018 + vee * smooth(1.28, 1.48, y)), { ...opts, shape: 'band' }, skin, pt);
  } else if (crew) {
    // A closed body, then the last few centimetres scooping open in front.
    b.sweep(cloth(bottom, CREW_LOW), opts, skin, pt);
    // Sampled finely: the neckline is a curve the garment's own few rings would cut across.
    const rows = Array.from({ length: 9 }, (_, i) => ringAt(fine, lerp(CREW_LOW, top, i / 8)));
    b.sweep(grow(rows, 0, 0.35, (ring) => ({
      rx: ring.rx + ease(ring.c[1]), rz: ring.rz + ease(ring.c[1]), gap: Math.max(0.03, CREW_OPEN * scoop(ring.c[1])), thick: 0.004,
    })), { ...opts, sub: 1, shape: 'band' }, skin, pt);
  } else {
    b.sweep(cloth(bottom, top), opts, skin, pt);
  }
  if (crew) {
    // The rib traced along the neckline on the garment itself: down at the front, up round the back.
    // Under a jacket only the front shows, so it stops where the jacket's collar starts.
    const n = under ? 24 : 48;
    const span = under ? 0.82 : Math.PI;
    const rib: Ring[] = [];
    for (let i = 0; i <= n; i++) {
      const a = lerp(-span, span, i / n);
      const y = Math.abs(a) < CREW_OPEN / 2 ? CREW_LOW + (CREW_TOP - CREW_LOW) * ((2 * Math.abs(a)) / CREW_OPEN) ** (1 / 0.7) : CREW_TOP;
      const s = surfaceAt(fine, TORSO_BUMPS, y, a, ease(y) + 0.0015);
      rib.push({ c: s.p, rx: 0.0085, rz: 0.0036, n: 3, f: s.n });
    }
    if (!under) rib[n] = { ...rib[0] };
    b.sweep(rib, { sides: 6, side: [0, 1, 0] }, skin, { ...pt, color: shade(pt.color, 0.9) });
  }
  if (gmt.neck === 'collar') collar(b, base, vee ?? 0.3, pt);
  // A camp collar lies open, folded back along the V like narrow lapels.
  if (gmt.neck === 'camp') lapels(b, base, (y) => 0.018 + (vee ?? 0.78) * smooth(1.28, 1.48, y), g, pt, 0.03, 1.3);
  if (gmt.straps) straps(b, base, top, g, gmt.straps, pt);
  if (gmt.buttons && vee !== undefined) {
    // The placket: a doubled strip over the closed part of the front, buttons down its middle.
    const shut = vee < 0.1 ? 1.46 : 1.3;
    const strip: Ring[] = [];
    for (let y = bottom + 0.002; y <= shut; y += 0.03) {
      const s = surfaceAt(base, TORSO_BUMPS, y, 0.012, g + 0.0034);
      strip.push({ c: s.p, rx: 0.0145, rz: 0.0016, n: 4, f: s.n });
    }
    b.sweep(strip, { sides: 8, sub: 2, capEnd: true, dome: 0.3 }, skin, { ...pt, color: shade(pt.color, 0.97) });
    const bp = paint(blend(pt.color, 0xf4f0e8, 0.6), KIND.plain, 0.35);
    for (let y = shut - 0.012; y > bottom + 0.05; y -= 0.078) disc(b, surfaceAt(base, TORSO_BUMPS, y, 0.012, g + 0.0055), 0.0052, bp);
  }
  if (gmt.pocket) {
    const s = surfaceAt(base, TORSO_BUMPS, 1.3, 0.5, g + 0.0015);
    b.box(s.p, [0.028, 0.032, 0.0016], skin, { ...pt, color: shade(pt.color, 0.95) }, { round: 0.2, rot: [0, Math.atan2(s.n[0], s.n[2]), 0] });
  }
}

/** Below the hips a hem hangs from the widest point instead of following the body in to the crotch. */
function draped(base: readonly Ring[]): Ring[] {
  const hip = ringAt(base, HIP_Y);
  return base.map((r) => {
    if (r.c[1] >= 0.98) return r;
    // Squarer and deeper toward the hem: it has both thighs to clear.
    const u = smooth(0.98, 0.88, r.c[1]);
    const from = r.c[1] < HIP_Y ? hip : r;
    return { ...from, c: [0, r.c[1], from.c[2] + 0.004 * u], rx: from.rx + 0.006 * u, rz: from.rz + 0.016 * u, n: lerp(from.n ?? 2.3, 3, u) };
  });
}

/** Torso skinning whose hem rides the thighs a little, so a stride pushes the cloth instead of piercing it. */
function hemSkin(b: MeshBuilder): SkinFn {
  const torso = torsoSkin(b);
  return (p) => {
    const ride = 0.5 * smooth(0.93, 0.84, p[1]);
    if (ride <= 0) return torso(p);
    const left = smooth(-0.05, 0.05, p[0]);
    return [['hips', 1 - ride], ['thighL', ride * left], ['thighR', ride * (1 - left)]];
  };
}

/** Sleeves over the arm profile, hemmed at `cover`; short sleeves hang looser. */
function sleeves(b: MeshBuilder, look: Look, cover: number, pt: Paint, g: number): void {
  if (cover <= 0) return;
  for (const side of ['L', 'R'] as const) {
    const a = arm(b, side, look);
    const end = armY(a.top[1], cover);
    const flare = cover < 0.5 ? 0.007 : 0;
    const rings = grow(clip(a.rings, end, Infinity), g, 0.3, (r) => {
      const u = smooth(a.top[1] - 0.05, end, r.c[1]);
      // The seam sits close over the shoulder; the cloth only stands off the arm below it.
      const ease = g * lerp(0.35, 1, smooth(a.top[1] - 0.015, a.top[1] - 0.11, r.c[1])) + flare * u;
      return { rx: r.rx + ease, rz: r.rz + ease };
    });
    const long = cover > 0.9;
    const worn: Paint = { ...pt, fold: (p) => {
      const dy = p[1] - a.top[1];
      return Math.min(1, 0.12 + 0.5 * around(dy, -0.1, 0.05) + (long ? 0.95 * around(dy, ELBOW_DY, 0.075) + 0.7 * around(p[1], end + 0.045, 0.045) : 0.3 * around(p[1], end + 0.03, 0.03)));
    } };
    b.sweep(rings, { sides: 18, sub: 2, bumps: a.bumps, capStart: true, dome: 0.35 }, a.skin, worn);
    if (long) {
      const cuff = ringAt(a.rings, end + 0.02);
      loop(b, end + 0.022, cuff.c[2], cuff.rx + g + 0.003, cuff.rz + g + 0.003, 0, TAU, 0.018, 0.003, cuff.c[0], pt, a.skin);
    }
  }
}

/** A tube swept round an ellipse around the vertical axis (x0, ·, cz) at height y, from angle a0 over `span`. */
function loop(
  b: MeshBuilder, y: number, cz: number, rx: number, rz: number, a0: number, span: number,
  half: number, thick: number, x0: number, pt: Paint, skin = torsoSkin(b),
): void {
  const closed = span >= TAU - 1e-3;
  const n = Math.max(6, Math.ceil((span / TAU) * 36));
  const rings: Ring[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (span * i) / n;
    const radial = norm([Math.sin(a) * rz, 0, Math.cos(a) * rx]);
    rings.push({ c: [x0 + Math.sin(a) * rx, y, cz + Math.cos(a) * rz], rx: half, rz: thick, n: 3, f: radial });
  }
  if (closed) rings[n] = { ...rings[0] };
  b.sweep(rings, { sides: 8, side: [0, 1, 0], capStart: !closed, capEnd: !closed }, skin, pt);
}

/** Shirt collar: a leaf folded down all round the neck, high at the back, its points resting on the chest. */
function collar(b: MeshBuilder, base: readonly Ring[], vee: number, pt: Paint): void {
  foldedCollar(b, base, vee / 2 + 0.16, 0.016, 0.026, 0.006, { ...pt, color: shade(pt.color, 0.97) });
}

/** A strip following the neckline from angle a0 round the back, `back`/`front` half its height there, leaning out at its lower edge. */
function foldedCollar(b: MeshBuilder, base: readonly Ring[], a0: number, back: number, front: number, out: number, pt: Paint): void {
  const n = 40;
  const rings: Ring[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((TAU - 2 * a0) * i) / n;
    const f = (0.5 + 0.5 * Math.cos(a)) ** 2;
    const y = lerp(NECK_TOP + 0.016, NECK_TOP - 0.032, f);
    const s = surfaceAt(base, TORSO_BUMPS, y, a, NECK_EASE + out);
    // Square at the back, cut to a point at both ends.
    const tip = smooth(0, 0.12, Math.min(i, n - i) / n);
    rings.push({ c: s.p, rx: lerp(back, front, f) * lerp(0.55, 1, tip), rz: 0.0026, n: 4, f: norm([s.n[0], 0.35 + 0.5 * f, s.n[2]]) });
  }
  b.sweep(rings, { sides: 8, side: [0, 1, 0], capStart: true, capEnd: true }, torsoSkin(b), pt);
}

/** Lapels folded back along the opening, then a collar standing round the back of the neck. */
function lapels(b: MeshBuilder, base: readonly Ring[], gapAt: (y: number) => number, g: number, pt: Paint, wide: number, brk = 1.16): void {
  const skin = torsoSkin(b);
  const lapel = { ...pt, color: shade(pt.color, 0.9) };
  for (const x of [1, -1]) {
    const rings: Ring[] = [];
    for (let y = brk; y <= 1.445; y += 0.02) {
      const width = wide * smooth(brk, 1.36, y) * (1 - 0.5 * smooth(1.4, 1.45, y)) + 0.003;
      const ring = ringAt(base, y);
      const th = x * (gapAt(y) / 2 + width / (ring.rx + g));
      const s = surfaceAt(base, TORSO_BUMPS, y, th, g + 0.004);
      rings.push({ c: s.p, rx: width, rz: 0.0028, n: 3, f: s.n });
    }
    b.sweep(rings, { sides: 8, sub: 2, capStart: true, capEnd: true }, skin, lapel);
  }
  // The collar stands round the back of the neck over the shell's top, meeting the lapels at the sides.
  foldedCollar(b, base, 0.95, 0.01 + wide * 0.2, 0.012 + wide * 0.34, 0.013, lapel);
}

function tie(b: MeshBuilder, base: readonly Ring[], g: number, color: number): void {
  const skin = torsoSkin(b);
  const silk = paint(color, KIND.woven, 0.42);
  const knot = surfaceAt(base, TORSO_BUMPS, 1.474, 0, g + 0.01);
  b.box(knot.p, [0.0145, 0.0135, 0.0085], skin, silk, { round: 0.5 });
  const rings: Ring[] = [];
  const rows = 16;
  for (let i = 0; i <= rows; i++) {
    // Widening from the knot, then cut to a point over the belt.
    const u = i / rows;
    const s = surfaceAt(base, TORSO_BUMPS, lerp(1.462, 1.06, u), 0, g + 0.0085);
    rings.push({ c: s.p, rx: lerp(0.0105, 0.031, u ** 0.8) * (1 - 0.97 * smooth(0.91, 1, u)), rz: 0.0022, n: 4, f: s.n });
  }
  b.sweep(rings, { sides: 8 }, skin, silk);
}

/**
 * The upper part of a singlet: from the tube round the chest its front and
 * back narrow, between a scooped neckline and the armholes, into straps that
 * meet on top of the shoulder. Edges are bound with a rib.
 */
function straps(b: MeshBuilder, base: readonly Ring[], y0: number, g: number, [inner, outer]: readonly [number, number], pt: Paint): void {
  const skin = torsoSkin(b);
  const fine = subdivide(clip(base, y0 - 0.05, 1.56), 4);
  /** Height at which the shoulder has narrowed to half-width `x`: the ridge a strap crosses. */
  const ridge = (x: number) => {
    let y = 1.42;
    while (y < 1.54 && ringAt(fine, y).rx > x) y += 0.001;
    return y;
  };
  const ROWS = b.segs(14);
  const COLS = b.segs(7);
  const rib = { ...pt, color: shade(pt.color, 0.92) };
  for (const x of [1, -1]) {
    for (const back of [false, true]) {
      const neck = back ? 0.045 : 0.1;
      const point = (t: number, f: number): { p: V; n: V } => {
        const top = ridge(lerp(inner, outer, f));
        const y = lerp(y0 - 0.004, top, t);
        const ring = ringAt(fine, y);
        const up = y - y0;
        const from = inner * Math.sqrt(smooth(back ? 0.06 : 0.004, (back ? 0.06 : 0) + neck, up));
        const to = lerp(ring.rx * 0.985, outer, smooth(-0.01, 0.085, up) ** 0.7);
        const half = Math.min(1, lerp(from, to, f) / ring.rx);
        const a = Math.asin(t >= 1 ? 1 : half ** ((ring.n ?? 2) / 2));
        const s = surfaceAt(fine, TORSO_BUMPS, y, x * (back ? Math.PI - a : a), lerp(g, 0.0035, smooth(0, 0.75, t)));
        return { p: s.p, n: norm(add(s.n, [0, 1.6 * smooth(0.6, 1, t), 0])) };
      };
      const cells = Array.from({ length: ROWS + 1 }, (_, i) => Array.from({ length: COLS + 1 }, (_, k) => point(i / ROWS, k / COLS)));
      b.grid(cells.map((row) => row.map((c) => c.p)), cells.map((row) => row.map((c) => c.n)), skin, pt, undefined, undefined, true);
      for (const k of [0, COLS]) {
        b.sweep(cells.map((row): Ring => ({ c: row[k].p, rx: 0.0036, rz: 0.0022, n: 3, f: row[k].n })), { sides: 6 }, skin, rib);
      }
    }
  }
}

/** An apron hangs flat from the bust or belly, whichever sticks out most, down to the knee. */
function apron(b: MeshBuilder, base: readonly Ring[], color: number): void {
  const skin = torsoSkin(b);
  const pt = paint(color, KIND.woven, 0.85);
  const body = clip(base, 0.88, 1.36);
  // The front of each ring with its belly and chest bulges; the panel's plane sits just ahead of the furthest.
  const front = Math.max(...body.map((r) => r.c[2] + r.rz * (1 + Math.max(0, ...(r.h ?? []).slice(0, 3))))) + 0.03;
  const hang = (r: Ring, y: number): Ring => ({
    c: [0, y, r.c[2]], rx: r.rx * (1 + Math.max(0, ...(r.h ?? []).slice(1, 3)) * 0.4) + 0.03, rz: front - r.c[2], n: 2.8, gap: TAU - 1.9, thick: 0.003,
  });
  const hip = ringAt(base, 0.88);
  const rings = [0.62, 0.72, 0.8].map((y) => hang(hip, y)).concat(body.map((r) => hang(r, r.c[1])));
  b.sweep(rings, { sides: 18, sub: 2, shape: 'band', phase: Math.PI }, skin, pt);
  const strap = { ...pt, color: shade(color, 0.92) };
  for (const x of [1, -1]) {
    const corner = surfaceAt(base, TORSO_BUMPS, 1.355, x * 0.86, 0.03);
    const neck: V = [x * 0.068, 1.492, -0.02];
    const back: V = [x * 0.02, 1.5, -0.075];
    b.sweep([
      { c: corner.p, rx: 0.008, rz: 0.002, n: 3, f: corner.n },
      { c: neck, rx: 0.008, rz: 0.002, n: 3, f: norm([x, 1, 0]) },
      { c: back, rx: 0.008, rz: 0.002, n: 3, f: [0, 0.3, -1] },
    ], { sides: 6, sub: 3 }, skin, strap);
    // The strings: round the waist from the panel's edge, tied in a bow at the back, ends hanging.
    const at = (a: number, y: number) => surfaceAt(base, TORSO_BUMPS, y, x * a, 0.019);
    b.sweep([1.35, 1.7, 2.1, 2.5, 2.85, Math.PI].map((a): Ring => {
      const s = at(a, 1.06);
      return { c: s.p, rx: 0.009, rz: 0.0018, n: 3, f: s.n };
    }), { sides: 6, sub: 2 }, skin, strap);
    const knot = at(Math.PI, 1.06);
    const loop = [[0, 0, 0], [0.028, 0.016, -0.012], [0.05, 0.006, -0.016], [0.03, -0.008, -0.01], [0, 0, 0]] as const;
    b.sweep(loop.map(([dx, dy, dz]): Ring => ({ c: add(knot.p, [x * dx, dy, dz]), rx: 0.0085, rz: 0.0018, n: 3, f: knot.n })), { sides: 6, sub: 3 }, skin, strap);
    b.sweep([[0, 0, 0], [0.014, -0.06, -0.006], [0.02, -0.13, -0.004]].map(([dx, dy, dz]): Ring => ({ c: add(knot.p, [x * dx, dy, dz]), rx: 0.008, rz: 0.0018, n: 3, f: knot.n })), { sides: 6, sub: 2 }, skin, strap);
  }
}

/** How far open a crew neck is at height y: 0 below CREW_LOW, 1 at the neckline (the inverse is used for its rib). */
function scoop(y: number): number {
  return Math.max(0, Math.min(1, (y - CREW_LOW) / (CREW_TOP - CREW_LOW))) ** 0.7;
}

/** A button: a flat disc facing `s.n`. */
function disc(b: MeshBuilder, s: { p: V; n: V }, r: number, pt: Paint): void {
  b.ellipsoid(s.p, [r, r, 0.0016], torsoSkin(b), pt, { segs: 10, rot: [0, Math.atan2(s.n[0], s.n[2]), 0] });
}

