/**
 * Hands and shoes. Hands are modelled open, with a joint at the knuckles, one
 * at the middle of the fingers and one for the thumb, so the rig can close
 * them into a fist, round a weapon, or leave them hanging loose. Shoes are
 * lofted uppers on a separate sole: leather dress shoes or canvas sneakers.
 */
import type { Look } from './body';
import { KNUCKLE, MIDDLE, THUMB } from '../rig/skeleton';
import { blend, KIND, lerp, luma, MeshBuilder, paint, rigid, shade, smooth, tint, type P, type Ring, type SkinFn } from './MeshBuilder';

/** Per finger: z across the hand, knuckle drop, length past the knuckle, radius. Index first. */
const FINGERS: readonly (readonly [z: number, drop: number, length: number, r: number])[] = [
  [0.0282, 0.002, 0.077, 0.0089], [0.0096, 0, 0.085, 0.0093], [-0.0093, 0.0015, 0.079, 0.0089], [-0.0272, 0.007, 0.062, 0.0078],
];
/** Thickness down a finger, knuckle to tip, and how far the last joint already bends to the palm. */
const FINGER: readonly (readonly [along: number, girth: number, bend: number])[] = [
  [-0.34, 0.62, -0.002], [-0.16, 0.9, -0.001], [0, 1.07, 0], [0.24, 0.94, 0], [0.5, 1.04, 0], [0.64, 0.92, -0.001], [0.78, 0.95, -0.003], [0.9, 0.86, -0.0065], [1, 0.62, -0.0095],
];
const THUMB_PATH: readonly (readonly [x: number, y: number, z: number, r: number])[] = [
  [-0.004, -0.014, 0.018, 0.0125], [-0.008, -0.03, 0.03, 0.0132], [-0.0135, -0.048, 0.0425, 0.0112], [-0.0185, -0.062, 0.0505, 0.0112],
  [-0.0225, -0.074, 0.056, 0.0102], [-0.0255, -0.083, 0.059, 0.0072],
];
const PALM: readonly (readonly [y: number, x: number, rx: number, rz: number])[] = [
  [0.03, 0, 0.027, 0.021], [0.008, 0, 0.0272, 0.0232], [-0.012, 0, 0.0222, 0.0285], [-0.034, 0.0005, 0.0165, 0.036], [-0.06, 0.0015, 0.0148, 0.0395], [-0.084, 0.003, 0.0125, 0.0392], [-0.094, 0.003, 0.0095, 0.0365],
];

export function buildHands(b: MeshBuilder, look: Look): void {
  // Hands are a little drier and rougher than the face.
  const skin = paint(look.skinTone, KIND.skin, 0.58);
  const nail = paint(blend(tint(look.skinTone, 1.08, 0.98, 0.96), 0xf0c8c0, 0.35), KIND.skin, 0.28);
  const knuckle = tint(look.skinTone, 0.95, 0.82, 0.79);
  const k = Math.sqrt(b.p.w.limb);
  for (const side of ['L', 'R'] as const) {
    const x = side === 'L' ? 1 : -1;
    const w = b.at(`hand${side}`);
    const at = (px: number, py: number, pz: number): P => [w[0] + px * x * k, w[1] + py, w[2] + pz * k];
    const palm = rigid(`hand${side}`);
    b.sweep(PALM.map(([y, cx, rx, rz]) => ({ c: at(cx, y, 0), rx: rx * k, rz: rz * k, n: 2.6 })), { sides: 16, sub: 2, capStart: true, capEnd: true, dome: 0.6 }, palm, skin);
    // The balls of the thumb and of the little finger.
    b.ellipsoid(at(-0.0085, -0.037, 0.02), [0.0125 * k, 0.024, 0.0155 * k], palm, skin, { segs: 10, rot: [-0.35, 0, 0] });
    b.ellipsoid(at(-0.0085, -0.048, -0.022), [0.0095 * k, 0.026, 0.0125 * k], palm, skin, { segs: 9 });
    const bend: SkinFn = (p) => {
      const y = p[1] - w[1];
      const down = smooth(KNUCKLE[1] + 0.008, KNUCKLE[1] - 0.008, y);
      const tip = smooth(KNUCKLE[1] + MIDDLE[1] + 0.007, KNUCKLE[1] + MIDDLE[1] - 0.007, y);
      return [[`hand${side}`, 1 - down], [`fingers${side}`, down * (1 - tip)], [`tips${side}`, down * tip]];
    };
    for (const [z, drop, length, r] of FINGERS) {
      const y0 = KNUCKLE[1] - drop;
      const rings: Ring[] = FINGER.map(([u, girth, bent]) => ({ c: at(KNUCKLE[0] + bent, y0 - length * u, z * lerp(1, 0.94, Math.max(0, u))), rx: r * k * girth, rz: r * k * girth * 0.97 }));
      const tone = { ...skin, colorAt: (p: P) => {
        const u = (w[1] + y0 - p[1]) / length;
        const back = smooth(-0.002, 0.006, (p[0] - w[0]) * x);
        return blend(look.skinTone, knuckle, back * Math.max(Math.exp(-(((u - 0.02) / 0.09) ** 2)), 0.8 * Math.exp(-(((u - 0.51) / 0.07) ** 2)), 0.5 * Math.exp(-(((u - 0.79) / 0.05) ** 2))));
      } };
      b.sweep(rings, { sides: 8, sub: 2, capEnd: true, dome: 0.8 }, bend, tone);
      if (b.detail >= 1) b.ellipsoid(at(KNUCKLE[0] + r * 0.68 - 0.0045, y0 - length * 0.92, z * 0.94), [0.0016 * k, 0.0062, 0.0052 * k], bend, nail, { segs: 8, rot: [0, 0, -x * 0.32] });
    }
    const joint = THUMB[1];
    const thumb: SkinFn = (p) => {
      const t = smooth(joint + 0.01, joint - 0.012, p[1] - w[1]);
      return [[`hand${side}`, 1 - t], [`thumb${side}`, t]];
    };
    b.sweep(THUMB_PATH.map(([px, py, pz, r]) => ({ c: at(px, py, pz), rx: r * k, rz: r * k * 0.94 })), { sides: 9, sub: 2, capEnd: true, dome: 0.8 }, thumb, skin);
    if (b.detail >= 1) b.ellipsoid(at(-0.0185, -0.0765, 0.0635), [0.0052 * k, 0.0068, 0.0018 * k], thumb, nail, { segs: 8, rot: [0.5, x * 0.35, 0] });
  }
}

/** Shoe upper stations heel → toe: z from the ankle, half width, height above the ground, inward shift of the toe box. */
const SHOE: readonly (readonly [number, number, number, number])[] = [
  [-0.074, 0.024, 0.05, 0], [-0.066, 0.036, 0.07, 0], [-0.045, 0.04, 0.084, 0], [-0.015, 0.041, 0.094, -0.001],
  [0.02, 0.043, 0.092, -0.002], [0.06, 0.047, 0.078, -0.004], [0.1, 0.05, 0.058, -0.006], [0.14, 0.05, 0.045, -0.008],
  [0.172, 0.045, 0.037, -0.01], [0.196, 0.034, 0.031, -0.011], [0.21, 0.018, 0.025, -0.011],
];

export function buildFeet(b: MeshBuilder, look: Look): void {
  const color = look.shoeColor ?? 0x1a1a1a;
  const sneaker = luma(color) > 0.5 || look.bottom === 'shorts';
  const upper = sneaker ? paint(color, KIND.woven, 0.85) : paint(color, KIND.leather, 0.3);
  const soleColor = sneaker ? blend(0xe8e4dc, color, 0.15) : shade(color, 0.6);
  const sole = paint(soleColor, KIND.rubber, sneaker ? 0.85 : 0.6);
  const lace = paint(sneaker ? tint(color, 0.9, 0.9, 0.9) : shade(color, 0.7), KIND.woven, 0.8);
  const soleH = sneaker ? 0.022 : 0.012;
  const k = Math.sqrt(b.p.w.limb);
  for (const side of ['L', 'R'] as const) {
    const x = side === 'L' ? 1 : -1;
    const a = b.at(`foot${side}`);
    const bone = rigid(`foot${side}`);
    const ring = (z: number, hw: number, y0: number, y1: number, cx: number, n: number): Ring => ({
      c: [a[0] + cx * x * k, (y0 + y1) / 2, a[2] + z], rx: hw * k, rz: Math.max(0.002, (y1 - y0) / 2), n,
    });
    const opts = { sides: 16, sub: 2, capStart: true, capEnd: true, front: [0, 1, 0] as P, side: [1, 0, 0] as P };
    b.sweep(SHOE.map(([z, hw, ht, cx]) => ring(z, hw, soleH - 0.002, ht, cx, 2.5)), opts, bone, upper);
    b.sweep(SHOE.map(([z, hw, , cx]) => ring(z * 1.015, hw + 0.004, 0, soleH, cx, 5)), { ...opts, sides: 14 }, bone, sole);
    if (!sneaker) b.box([a[0], 0.014, a[2] - 0.05], [0.034 * k, 0.014, 0.024], bone, sole, { round: 0.3 });
    // Laces (or a strap seam on dress shoes) across the instep.
    for (let i = 0; i < (sneaker ? 4 : 2); i++) {
      const z = 0.012 + i * 0.022;
      const top = 0.094 - i * 0.008 - (sneaker ? 0 : 0.006);
      b.box([a[0] - 0.002 * x, top, a[2] + z], [0.017 * k, 0.0022, 0.0035], bone, lace, { round: 0.5, segs: 8, rot: [0.5, 0, 0] });
    }
  }
}
