import { FURNITURE, RAILINGS, RAILING_HEIGHT, RAILING_THICKNESS } from '../data/furniture';
import type { Furniture, FurnitureKind } from '../data/furniture';
import { mulberry32 } from '../data/rng';
import { zoneAt } from '../data/zones';
import type { Batcher } from '../rendering/Batcher';
import type { LightSource } from '../rendering/LightRig';
import type { MatKey } from '../rendering/materials';
import { Kit } from './kit';
import { minibus, taxi } from './vehicles';

const SODIUM = 0xffac5c;
const MERCURY = 0xe0e8ff;
const WARM = 0xffc890;
const TUBE = 0xe8fff0;

const STEEL_GREEN = 0x3c5a48;
const STEEL = 0x9aa0a4;
const DARK = 0x1c1f22;
const TIMBER = 0x6a4a30;
const BAMBOO = 0xa88850;
const BAMBOO_KNOT = 0x8a6c3c;
const CANVAS = [0xa8302a, 0x2a5a8a, 0xc88a2a, 0x3a7a4a, 0xb8b0a0, 0x8a3a6a, 0x2a6a6a] as const;
const GOODS = [0xc84a3a, 0x3a6ab8, 0xe0c040, 0xe8e8e0, 0x4a9a5a, 0xd87aa0, 0x2a2a2a, 0xe08a30] as const;
const FRUIT = [0xe8891c, 0xc8281e, 0xe6c22c, 0x7ab03a, 0x8a3a6a, 0xd86a3a] as const;
const SIDES = [-1, 1] as const;

type Maker = (k: Kit, f: Furniture) => void;
type Rng = () => number;

const pickFrom = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length) % xs.length]!;

/** The red plastic lampshade over a bare bulb that hangs above every market stall. */
function redLamp(k: Kit, x: number, z: number, y: number, drop = 0.35): void {
  k.box(k.flat, DARK, x, z, y, y + drop, 0.006, 0.006);
  k.loft(k.flat, 0xb82018, x, z, [[y - 0.17, 0.15, 0.15, -0.15], [y - 0.06, 0.1, 0.1, -0.1], [y, 0.03, 0.03, -0.03]]);
  k.ball(0xffd8a0, x, y - 0.17, z, 0.05, 1.1, k.glow, 2.2);
}

/** Striped canvas falling from the back rail to a scalloped front edge. */
function awning(k: Kit, hw: number, back: number, front: number, yb: number, yf: number, hex: number, alt = 0xd8d2c4): void {
  const n = Math.max(4, Math.round(hw * 4));
  const step = (2 * hw) / n;
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? alt : hex;
    const [a, b] = [-hw + i * step, -hw + (i + 1) * step];
    k.sheet(k.flat, c, [[a, yf, front], [b, yf, front], [b, yb, back], [a, yb, back]]);
    k.sheet(k.flat, c, [[a + step * 0.1, yf - 0.16, front + 0.01], [b - step * 0.1, yf - 0.16, front + 0.01], [b, yf, front], [a, yf, front]]);
  }
}

/** A sloped tray of fruit or vegetables: a crate, then rows of rounds piled up toward the back. */
function produce(k: Kit, r: Rng, x0: number, x1: number, z0: number, z1: number, y: number): void {
  k.box(k.flat, 0x7a5a3a, (x0 + x1) / 2, (z0 + z1) / 2, y, y + 0.08, (x1 - x0) / 2 - 0.02, (z1 - z0) / 2);
  const hex = pickFrom(r, FRUIT);
  const size = 0.05 + r() * 0.03;
  const cols = Math.max(2, Math.floor((x1 - x0 - 0.06) / (size * 2)));
  const rows = Math.max(2, Math.floor((z1 - z0) / (size * 2)));
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      k.ball(hex, x0 + 0.05 + size + i * size * 2, y + 0.1 + (rows - 1 - j) * size * 0.75 + r() * 0.012, z0 + size + (rows - 1 - j) * -0 + (z1 - z0 - size * 2) * (1 - j / Math.max(1, rows - 1)), size, 0.94);
    }
  }
  // A cardboard price ticket on a wire.
  k.box(k.flat, 0x505050, (x0 + x1) / 2, z1 - 0.03, y + 0.1, y + 0.32, 0.004, 0.004);
  k.box(k.flat, 0xf0e4b0, (x0 + x1) / 2, z1 - 0.02, y + 0.27, y + 0.39, 0.08, 0.004);
}

/** Shirts, dresses and bags on hangers along a rail. */
function hangingClothes(k: Kit, r: Rng, hw: number, z: number, y: number): void {
  k.box(k.flat, STEEL, 0, z, y, y + 0.025, hw, 0.012);
  const n = Math.floor((hw * 2 - 0.2) / 0.3);
  for (let i = 0; i < n; i++) {
    const x = -hw + 0.25 + i * 0.3;
    const c = pickFrom(r, GOODS);
    const len = 0.5 + r() * 0.35;
    const w = 0.13 + r() * 0.04;
    const o = (r() - 0.5) * 0.05;
    k.sheet(k.flat, c, [[x - w * 1.05, y - len, z + o], [x + w * 1.05, y - len, z + o], [x + w, y - 0.06, z], [x - w, y - 0.06, z]]);
    for (const s of SIDES) k.sheet(k.flat, c, [[x + s * w * 1.7 - 0.05, y - 0.26, z], [x + s * w * 1.7 + 0.05, y - 0.26, z], [x + s * w + 0.03, y - 0.06, z], [x + s * w - 0.05, y - 0.06, z]]);
  }
}

function cardboard(k: Kit, x: number, z: number, y: number, size: number, r: Rng): void {
  k.box(k.flat, 0x9a7850, x, z, y, y + size * 0.8, size / 2, size / 2 * (0.8 + r() * 0.3));
  k.box(k.flat, 0xc8b080, x, z, y + size * 0.8, y + size * 0.8 + 0.004, 0.03, size / 2 * 0.8);
}

/** A plastic stool: four splayed legs and a square seat. */
function stool(k: Kit, x: number, z: number, hex: number): void {
  // The red plastic stool: a rounded top with a finger hole, splayed channel legs, a skirt tying them.
  k.loft(k.gloss, hex, x, z, [[0.36, 0.158, 0.158, -0.158], [0.425, 0.152, 0.152, -0.152], [0.443, 0.14, 0.14, -0.14], [0.45, 0.115, 0.115, -0.115]]);
  k.cyl(0x1a0a08, x, z, 0.449, 0.452, 0.018, 8);
  for (const sx of SIDES) for (const sz of SIDES) {
    const [tx, tz, bx, bz] = [sx * 0.13, sz * 0.13, sx * 0.168, sz * 0.168];
    const w = 0.028;
    for (const az of [false, true]) {
      k.sheet(k.gloss, hex, [
        [x + bx - (az ? 0 : sx * w), 0, z + bz - (az ? sz * w : 0)], [x + bx, 0, z + bz],
        [x + tx, 0.37, z + tz], [x + tx - (az ? 0 : sx * w * 1.6), 0.37, z + tz - (az ? sz * w * 1.6 : 0)],
      ]);
    }
  }
  for (const s of SIDES) {
    k.box(k.gloss, hex, x, z + s * 0.147, 0.17, 0.2, 0.13, 0.004);
    k.box(k.gloss, hex, x + s * 0.147, z, 0.17, 0.2, 0.004, 0.13);
  }
}

/** Steam rises from these (dressing only: soup pots, a wok on a ring of blue flame). */
function gasRing(k: Kit, x: number, z: number, y: number): void {
  k.cyl(DARK, x, z, y, y + 0.05, 0.24, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    k.box(k.glow, 0x3a7aff, x + Math.sin(a) * 0.17, z + Math.cos(a) * 0.17, y + 0.05, y + 0.1, 0.02, 0.02, 2.2);
  }
}

function wok(k: Kit, x: number, z: number, y: number): void {
  k.loft(k.flat, 0x24262a, x, z, [[y, 0.1, 0.1, -0.1], [y + 0.07, 0.24, 0.24, -0.24], [y + 0.13, 0.33, 0.33, -0.33]], false);
  k.loft(k.flat, 0x6a4a24, x, z, [[y + 0.08, 0.26, 0.26, -0.26], [y + 0.085, 0.26, 0.26, -0.26]]);
  k.box(k.flat, TIMBER, x + 0.48, z, y + 0.11, y + 0.14, 0.17, 0.018);
}

const MAKERS: Readonly<Record<FurnitureKind, Maker>> = {
  lamp(k, f) {
    const hex = zoneAt(f.x, f.z) === 'sogo' ? MERCURY : SODIUM;
    k.cyl(0x4c5054, 0, 0, 0, 0.9, 0.14, 10);
    k.cyl(0x5a5e62, 0, 0, 0.9, 7.9, 0.085, 8);
    k.box(k.flat, 0x3a3d40, 0, 0.13, 0.35, 0.75, 0.05, 0.02);
    k.box(k.flat, 0x5a5e62, 0, 0.8, 7.78, 7.86, 0.04, 0.8);
    k.loft(k.flat, 0x34363a, 0, 1.6, [[7.62, 0.2, 0.42, -0.36], [7.78, 0.18, 0.38, -0.34], [7.9, 0.08, 0.2, -0.3]]);
    k.box(k.glow, hex, 0, 1.6, 7.56, 7.62, 0.15, 0.3, 6, true);
    k.light(0, 7.3, 1.6, hex, 160);
  },
  wallLamp(k) {
    // Conduit up the wall, a tin shade on a bracket, one tube under it.
    k.box(k.flat, 0x4a4e52, 0, -0.04, 0, 4.4, 0.03, 0.03);
    k.box(k.flat, 0x3a3d40, 0, -0.02, 1.1, 1.35, 0.1, 0.05);
    k.box(k.flat, 0x34363a, 0, 0.3, 4.36, 4.42, 0.025, 0.36);
    k.box(k.flat, 0x5a6064, 0, 0.62, 4.3, 4.4, 0.5, 0.14);
    k.box(k.glow, 0xffe2b0, 0, 0.62, 4.25, 4.3, 0.46, 0.05, 5, true);
    k.light(0, 3.7, 1.9, 0xffd8a0, 17);
  },
  signalPole(k) {
    k.cyl(0x4a4c50, 0, 0, 0, 3.6, 0.07, 8);
    // Black and white bands, as Hong Kong paints them.
    for (let i = 0; i < 4; i++) k.cyl(i % 2 ? 0xd8d8d0 : 0x18191b, 0, 0, 0.1 + i * 0.4, 0.5 + i * 0.4, 0.078, 8);
    k.box(k.flat, 0x141618, 0, 0, 2.3, 3.2, 0.17, 0.14);
    for (const side of SIDES) {
      k.box(k.glow, 0xff3018, 0, side * 0.145, 2.8, 3.1, 0.11, 0.006, 3);
      k.box(k.flat, 0x103018, 0, side * 0.145, 2.4, 2.7, 0.11, 0.006);
      k.box(k.flat, 0x141618, 0, side * 0.22, 3.1, 3.13, 0.14, 0.09);
      k.box(k.flat, 0x141618, 0, side * 0.22, 2.7, 2.73, 0.14, 0.09);
    }
    k.box(k.flat, 0xd8a020, 0, 0.09, 1.0, 1.25, 0.06, 0.04);
  },
  bin(k) {
    k.cyl(0xc85a1c, 0, 0, 0.05, 0.9, 0.27, 12);
    k.cyl(0x2a2a2a, 0, 0, 0, 0.06, 0.22, 12);
    k.cyl(0x9a4414, 0, 0, 0.88, 1.0, 0.3, 12);
    k.box(k.flat, 0x0c0c0c, 0, 0.262, 0.62, 0.8, 0.15, 0.03);
    k.box(k.flat, 0xe8e4d8, 0, 0.268, 0.3, 0.5, 0.09, 0.02);
  },
  hydrant(k) {
    k.cyl(0xb02a1e, 0, 0, 0, 0.08, 0.2, 10);
    k.cyl(0xb02a1e, 0, 0, 0.08, 0.52, 0.13, 10);
    k.cyl(0xd0a834, 0, 0, 0.52, 0.6, 0.15, 10);
    k.ball(0xb02a1e, 0, 0.6, 0, 0.12, 0.9);
    k.box(k.flat, 0xb02a1e, 0, 0, 0.32, 0.44, 0.22, 0.05);
    for (const s of SIDES) k.box(k.flat, 0xd0a834, s * 0.22, 0, 0.3, 0.46, 0.02, 0.07);
  },
  payphone(k) {
    k.box(k.flat, STEEL, 0, -0.27, 0, 2.1, 0.45, 0.02);
    for (const s of SIDES) {
      k.box(k.flat, STEEL, s * 0.44, -0.02, 0.75, 2.1, 0.012, 0.26);
      k.box(k.flat, 0x505458, s * 0.42, 0.2, 0, 0.75, 0.02, 0.02);
      k.box(k.gloss, 0x20343c, s * 0.426, 0.0, 1.05, 1.8, 0.004, 0.2);
    }
    k.box(k.flat, 0x1c6a9a, 0, 0.0, 2.1, 2.3, 0.48, 0.3);
    k.box(k.glow, 0xd8f0ff, 0, 0.305, 2.13, 2.27, 0.42, 0.006, 1.7);
    // The phone itself: body, keypad, handset on its cradle, armoured cord.
    k.loft(k.flat, 0x2c3034, 0.06, -0.14, [[1.0, 0.17, 0.08, -0.1], [1.5, 0.17, 0.05, -0.1]]);
    k.box(k.flat, 0xb8bcc0, 0.1, -0.055, 1.12, 1.28, 0.075, 0.008);
    k.box(k.glow, 0x9adf60, 0.1, -0.068, 1.36, 1.42, 0.07, 0.006, 0.7);
    k.loft(k.flat, 0x141618, -0.19, -0.08, [[1.08, 0.03, 0.06, -0.03], [1.14, 0.026, 0.02, -0.03], [1.36, 0.026, 0.02, -0.03], [1.42, 0.03, 0.06, -0.03]]);
    k.box(k.flat, 0x808488, -0.19, -0.07, 0.86, 1.08, 0.008, 0.008);
    k.box(k.flat, 0xe0d8a0, 0.05, -0.1, 0.78, 0.94, 0.2, 0.03);
    k.light(0, 2.0, 0.9, 0xe0f0ff, 10);
  },
  stall(k, f) {
    const r = mulberry32(0x57a11 + f.variant * 97 + Math.round(f.x * 7 + f.z * 13));
    const hw = f.w / 2;
    const hd = f.d / 2;
    const canvas = CANVAS[f.variant % CANVAS.length]!;
    // The green steel hawker box: a skirted counter, back wall and corner posts.
    k.box(k.flat, STEEL_GREEN, 0, -0.1, 0, 0.72, hw, hd - 0.12);
    for (let i = 0; i < 5; i++) k.box(k.flat, 0x2e4538, -hw + 0.1 + i * ((f.w - 0.2) / 4), hd - 0.21, 0.04, 0.7, 0.02, 0.012);
    k.box(k.flat, 0x8a7a60, 0, 0, 0.72, 0.77, hw + 0.06, hd);
    k.box(k.flat, STEEL_GREEN, 0, -hd + 0.05, 0.77, 2.25, hw, 0.04);
    for (const s of SIDES) k.box(k.flat, STEEL_GREEN, s * (hw - 0.03), hd - 0.08, 0.77, 2.12, 0.025, 0.025);
    awning(k, hw + 0.2, -hd, hd + 0.42, 2.5, 2.14, canvas);
    const kind = f.variant % 4;
    if (kind === 0 || kind === 3) {
      const n = 6;
      const step = (f.w - 0.1) / n;
      for (let i = 0; i < n; i++) {
        produce(k, r, -hw + 0.05 + i * step, -hw + 0.05 + (i + 1) * step, 0.02, hd - 0.04, 0.77);
        if (r() < 0.8) produce(k, r, -hw + 0.05 + i * step, -hw + 0.05 + (i + 1) * step, -hd + 0.12, -0.04, 1.02);
      }
      for (let i = 0; i < 3; i++) cardboard(k, -hw + 0.5 + i * 0.62, hd + 0.02, 0, 0.36, r);
    } else if (kind === 1) {
      hangingClothes(k, r, hw - 0.05, hd - 0.1, 2.02);
      hangingClothes(k, r, hw - 0.05, -0.15, 2.1);
      for (let i = 0; i < 7; i++) {
        const x = -hw + 0.35 + i * ((f.w - 0.7) / 6);
        for (let j = 0; j < 4; j++) k.box(k.flat, pickFrom(r, GOODS), x + (r() - 0.5) * 0.03, 0.3, 0.77 + j * 0.045, 0.812 + j * 0.045, 0.2, 0.17);
      }
    } else {
      // Watches, lighters and toys in tilted glass-topped trays, handbags behind.
      for (let i = 0; i < 4; i++) {
        const x = -hw + 0.5 + i * ((f.w - 1) / 3);
        k.box(k.flat, 0x3a1c1c, x, 0.25, 0.77, 0.9, 0.42, 0.34);
        for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) {
          const c = r();
          k.box(c > 0.5 ? k.gloss : k.flat, c > 0.75 ? 0xd8b040 : pickFrom(r, GOODS), x - 0.32 + a * 0.16, 0.04 + b * 0.14, 0.9, 0.93 + r() * 0.05, 0.045, 0.035);
        }
      }
      for (let i = 0; i < 8; i++) {
        const x = -hw + 0.3 + i * ((f.w - 0.6) / 7);
        const y = 1.3 + (i % 2) * 0.36;
        k.loft(k.flat, pickFrom(r, GOODS), x, -hd + 0.2, [[y, 0.16, 0.07, -0.07], [y + 0.22, 0.12, 0.04, -0.05]]);
        k.box(k.flat, DARK, x, -hd + 0.2, y + 0.22, y + 0.34, 0.06, 0.008);
      }
    }
    for (const x of [-hw * 0.6, 0, hw * 0.6]) redLamp(k, x, 0.35, 1.98, 0.25);
    // Over the customers' heads and clear of the awning, like every lamp at a stall: any nearer and it burns them white.
    k.light(0, 3.1, hd + 1.7, WARM, 26);
  },
  stallClosed(k, f) {
    const hw = f.w / 2;
    const hd = f.d / 2;
    k.box(k.flat, STEEL_GREEN, 0, 0, 0.1, 2.0, hw, hd);
    k.loft(k.flat, 0x2e4538, 0, 0, [[2.0, hw + 0.06, hd + 0.08, -hd - 0.05], [2.12, hw, hd - 0.1, -hd]]);
    for (let i = 0; i < 12; i++) k.box(k.flat, 0x34503f, 0, hd + 0.008, 0.22 + i * 0.145, 0.26 + i * 0.145, hw - 0.08, 0.01);
    for (const x of [-hw / 2, hw / 2]) {
      k.box(k.flat, 0xb89a30, x, hd + 0.03, 1.0, 1.08, 0.035, 0.018);
      k.box(k.flat, 0x202020, x, hd + 0.022, 1.08, 1.12, 0.05, 0.012);
    }
    // Fly-posted bills and a hawker licence plate.
    k.box(k.flat, 0xd8d0b8, -hw * 0.4, hd + 0.022, 1.25, 1.65, 0.15, 0.004);
    k.box(k.flat, 0xc86a5a, -hw * 0.4 + 0.24, hd + 0.022, 1.2, 1.55, 0.12, 0.004);
    k.box(k.flat, 0xe8e4d0, hw * 0.55, hd + 0.022, 1.6, 1.74, 0.16, 0.004);
    for (const s of SIDES) k.wheel(s * (hw - 0.4), 0.12, hd - 0.2, 0.12, 0.04);
  },
  newsstand(k, f) {
    const r = mulberry32(0x9e55);
    const hw = f.w / 2;
    const hd = f.d / 2;
    k.box(k.flat, 0x4a5a50, 0, -hd + 0.05, 0, 2.2, hw, 0.05);
    for (const s of SIDES) k.box(k.flat, 0x4a5a50, s * (hw - 0.04), -0.15, 0, 2.2, 0.04, hd - 0.2);
    awning(k, hw + 0.15, -hd, hd + 0.3, 2.5, 2.2, 0x2c5a8a);
    // Newspapers stacked on a low step, magazines clipped up behind, sweets and cigarettes between.
    k.box(k.flat, TIMBER, 0, hd - 0.3, 0, 0.38, hw - 0.05, 0.3);
    for (let i = 0; i < 7; i++) {
      const x = -hw + 0.28 + i * ((f.w - 0.56) / 6);
      const h = 0.06 + r() * 0.16;
      k.box(k.flat, 0xd0ccc0, x, hd - 0.3, 0.38, 0.38 + h, 0.17, 0.24);
      k.box(k.flat, i % 3 ? 0x8a8a88 : 0xb83a30, x, hd - 0.24, 0.38 + h, 0.384 + h, 0.15, 0.06);
      k.box(k.flat, 0x3a3a3a, x, hd - 0.38, 0.38 + h, 0.384 + h, 0.14, 0.05);
    }
    k.box(k.flat, TIMBER, 0, -0.1, 0.38, 0.85, hw - 0.08, 0.3);
    for (let i = 0; i < 14; i++) k.box(k.gloss, pickFrom(r, GOODS), -hw + 0.25 + i * ((f.w - 0.5) / 13), 0.0, 0.85, 0.93 + r() * 0.06, 0.07, 0.14);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
      const x = -hw + 0.24 + i * ((f.w - 0.48) / 8);
      const y = 1.05 + row * 0.36;
      const z = -hd + 0.14 + (2 - row) * 0.05;
      const c = pickFrom(r, GOODS);
      k.box(k.gloss, c, x, z, y, y + 0.31, 0.125, 0.006);
      k.box(k.flat, 0xe8d8c8, x, z + 0.008, y + 0.06, y + 0.2, 0.06, 0.004);
      k.box(k.flat, c === 0xe0c040 ? 0xb02020 : 0xf0d040, x, z + 0.008, y + 0.24, y + 0.29, 0.1, 0.004);
    }
    k.box(k.glow, 0xfff4e0, 0, hd * 0.4, 2.16, 2.2, hw - 0.3, 0.03, 1.9, true);
    k.light(0, 3.1, hd + 1.7, 0xfff0dc, 22);
  },
  fishballCart(k) {
    // Stainless trolley, two simmering pots, skewers in jars, a sauce rack and a big patched umbrella.
    k.box(k.gloss, 0xb0b6ba, 0, 0, 0.34, 0.9, 0.88, 0.5);
    k.box(k.gloss, 0xc4cacd, 0, 0.02, 0.9, 0.94, 0.94, 0.56);
    for (let i = 0; i < 3; i++) k.box(k.flat, 0x70767a, -0.58 + i * 0.58, 0.505, 0.4, 0.84, 0.26, 0.006);
    for (const sx of SIDES) k.wheel(sx * 0.93, 0.27, -0.12, 0.27, 0.03);
    k.box(k.flat, STEEL, -0.8, 0.4, 0, 0.34, 0.025, 0.025);
    k.box(k.flat, STEEL, 0.8, 0.4, 0, 0.34, 0.025, 0.025);
    k.cyl(0xc0c6ca, -0.42, 0.05, 0.94, 1.16, 0.27, 14, k.gloss);
    k.cyl(0xc0c6ca, 0.2, 0.05, 0.94, 1.12, 0.24, 14, k.gloss);
    k.cyl(0xb06a1c, -0.42, 0.05, 1.15, 1.165, 0.245, 14);
    k.cyl(0x8a4a1c, 0.2, 0.05, 1.11, 1.125, 0.215, 14);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4;
      const d = 0.05 + (i % 5) * 0.042;
      k.ball(0xe0a848, -0.42 + Math.sin(a) * d, 1.17, 0.05 + Math.cos(a) * d, 0.034);
      if (i < 10) k.box(k.flat, 0xc87a3a, 0.2 + Math.sin(a) * d * 0.9, 0.05 + Math.cos(a) * d * 0.9, 1.12, 1.15, 0.035, 0.028);
    }
    for (let i = 0; i < 4; i++) {
      k.cyl(i % 2 ? 0xb02018 : 0x5a3018, 0.58 + (i % 2) * 0.15, -0.2 + Math.floor(i / 2) * 0.16, 0.94, 1.1, 0.05, 8);
    }
    k.cyl(0xe8e4d8, 0.66, 0.3, 0.94, 1.06, 0.06, 8);
    for (let i = 0; i < 7; i++) k.box(k.flat, 0xd8b878, 0.64 + (i % 3) * 0.02, 0.29 + (i % 2) * 0.02, 1.06, 1.22, 0.004, 0.004);
    k.cyl(0x707478, -0.05, -0.42, 0.9, 2.42, 0.022, 6);
    for (let i = 0; i < 8; i++) {
      const [a, b] = [(i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2];
      const R = 1.35;
      k.sheet(k.flat, i % 2 ? 0xe8c030 : 0xc8281e, [
        [-0.05 + Math.sin(a) * R, 2.06, -0.42 + Math.cos(a) * R], [-0.05 + Math.sin(b) * R, 2.06, -0.42 + Math.cos(b) * R], [-0.05, 2.44, -0.42], [-0.05, 2.44, -0.42],
      ]);
    }
    redLamp(k, 0.35, 0.05, 1.86, 0.3);
    k.light(0.35, 3, 1.9, WARM, 20);
  },
  hawkerCart(k) {
    k.box(k.flat, TIMBER, 0, 0, 0.32, 0.86, 0.86, 0.46);
    k.box(k.flat, 0x8a6a44, 0, 0, 0.86, 0.91, 0.92, 0.52);
    for (const sx of SIDES) k.wheel(sx * 0.92, 0.27, 0, 0.27, 0.03);
    // Roast chestnuts: a deep black wok with its shovel, sweet potatoes round the drum.
    gasRing(k, -0.35, 0, 0.9);
    wok(k, -0.35, 0, 0.98);
    for (let i = 0; i < 18; i++) k.ball(0x4a2410, -0.35 + Math.sin(i * 2.4) * 0.05 * (i % 5), 1.08, Math.cos(i * 2.4) * 0.05 * (i % 5), 0.026);
    k.cyl(0x5a4238, 0.42, 0, 0.91, 1.25, 0.26, 12);
    for (let i = 0; i < 7; i++) k.ball(0x8a4a30, 0.42 + Math.sin(i * 0.9) * 0.17, 1.28, Math.cos(i * 0.9) * 0.17, 0.055, 0.8);
    k.box(k.flat, 0xe8dcc0, 0, 0.48, 0.45, 0.78, 0.4, 0.008);
    k.cyl(0x606060, 0.8, -0.4, 0.9, 2.05, 0.02, 6);
    k.box(k.flat, 0x606060, 0.6, -0.4, 2.03, 2.05, 0.22, 0.012);
    redLamp(k, 0.4, -0.4, 1.86, 0.18);
    k.light(0.4, 2.9, 1.7, WARM, 18);
  },
  counter(k, f) {
    const hw = f.w / 2;
    const hd = f.d / 2;
    k.box(k.flat, 0x7a3426, 0, 0, 0, 0.88, hw, hd);
    for (let i = 0; i < Math.round(f.w / 0.3); i++) k.box(k.flat, 0x5a2418, -hw + 0.15 + i * 0.3, hd + 0.004, 0.08, 0.82, 0.01, 0.006);
    // A glass display case with trays under its own tube.
    k.box(k.flat, 0xd8d2c4, 0, 0, 0.88, 0.92, hw + 0.02, hd + 0.02);
    k.box(k.glow, 0xfff0d0, 0, -hd * 0.4, 1.3, 1.33, hw - 0.06, 0.02, 2.4, true);
    k.box(k.flat, 0xb8b4a8, 0, -hd + 0.03, 0.92, 1.36, hw, 0.02);
    k.box(k.flat, 0xb8b4a8, 0, -hd * 0.3, 1.34, 1.37, hw, hd * 0.7);
    for (const s of SIDES) k.box(k.flat, 0xb8b4a8, s * (hw - 0.01), 0, 0.92, 1.36, 0.01, hd * 0.9);
    for (let i = 0; i < Math.round(f.w / 0.24); i++) k.ball([0xe0a040, 0xd87830, 0xe8d090][i % 3]!, -hw + 0.16 + i * 0.24, 0.96, 0, 0.075, 0.65);
    k.light(0, 2.9, hd + 1.5, WARM, 21);
  },
  cookStall(k, f) {
    const hw = f.w / 2;
    const hd = f.d / 2;
    const back = -hd + 0.5;
    k.box(k.flat, STEEL_GREEN, 0, back, 0, 0.9, hw, 0.46);
    k.box(k.gloss, 0xa8aeb2, 0, back, 0.9, 0.95, hw + 0.02, 0.5);
    for (let i = 0; i < 6; i++) k.box(k.flat, 0x2e4538, -hw + 0.6 + i * ((f.w - 1.2) / 5), back + 0.47, 0.08, 0.84, 0.5, 0.008);
    k.box(k.flat, 0xb8bcb0, 0, -hd + 0.05, 0.95, 2.3, hw, 0.05);
    for (let y = 1.15; y < 2.2; y += 0.2) k.box(k.flat, 0x9aa094, 0, -hd + 0.102, y, y + 0.012, hw, 0.004);
    for (const x of [-hw + 1.1, -hw + 2.1]) {
      gasRing(k, x, back, 0.95);
      wok(k, x, back, 1.04);
    }
    // Stock pots, bowls in towers, bottles, a chopping block with its cleaver.
    for (const [x, r, h] of [[-hw + 3.0, 0.24, 0.46], [-hw + 3.6, 0.2, 0.36]] as const) {
      k.cyl(0xb8bec2, x, back, 0.95, 0.95 + h, r, 14, k.gloss);
      k.cyl(0x8a929a, x, back, 0.95 + h, 0.98 + h, r + 0.012, 14, k.gloss);
      k.cyl(DARK, x, back, 0.98 + h, 1.02 + h, 0.03, 6);
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) k.cyl(j % 2 ? 0xe8e4da : 0xd8d2c4, hw - 0.4 - i * 0.26, back - 0.1, 0.95 + j * 0.05, 0.99 + j * 0.05, 0.1, 8);
    for (let i = 0; i < 8; i++) k.cyl([0x3a1408, 0x5a3018, 0xb02018, 0x2a5a30][i % 4]!, 0.2 + i * 0.13, back + 0.3, 0.95, 1.18, 0.035, 6);
    k.cyl(0x9a7448, hw - 1.7, back, 0.95, 1.05, 0.2, 12);
    k.box(k.gloss, 0xc8ccd0, hw - 1.7, back, 1.05, 1.17, 0.09, 0.004);
    k.box(k.flat, DARK, hw - 1.56, back, 1.12, 1.16, 0.06, 0.012);
    // Roast goose and char siu hung from the rail.
    k.box(k.flat, STEEL, hw - 2.4, back + 0.2, 1.98, 2.0, 1.1, 0.012);
    for (let i = 0; i < 6; i++) k.loft(k.gloss, i % 3 === 2 ? 0x9a1c14 : 0x8a4212, hw - 3.3 + i * 0.34, back + 0.2, [[1.5, 0.05, 0.05, -0.05], [1.6, 0.1, 0.09, -0.09], [1.78, 0.075, 0.07, -0.07], [1.96, 0.02, 0.02, -0.02]]);
    for (const sx of SIDES) k.cyl(0x505458, sx * (hw - 0.05), hd - 0.05, 0, 2.3, 0.035, 6);
    awning(k, hw + 0.25, -hd - 0.05, hd + 0.5, 2.72, 2.26, 0x2e6a4a, 0x2a6044);
    for (const sx of SIDES) k.box(k.glow, TUBE, sx * hw * 0.5, 0.3, 2.22, 2.26, 0.6, 0.025, 2.4, true);
    for (const x of [-hw * 0.7, 0, hw * 0.7]) redLamp(k, x, back + 0.35, 1.94, 0.35);
    k.light(0, 3.1, hd + 2, TUBE, 34);
  },
  tableSet(k, f) {
    // Folding round table: laminate top, chrome rim, crossed legs; bowls, chopsticks, a beer bottle or two.
    const r = mulberry32(Math.round(f.x * 31 + f.z * 17) >>> 0);
    k.cyl(0xb0b4b8, 0, 0, 0.715, 0.75, 0.56, 28, k.gloss);
    k.cyl(0xc8b89a, 0, 0, 0.75, 0.762, 0.545, 28);
    for (const sx of SIDES) for (const sz of SIDES) k.box(k.flat, STEEL, sx * 0.24, sz * 0.24, 0, 0.72, 0.016, 0.016);
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      stool(k, sx * 0.74, sz * 0.74, pickFrom(r, [0xb82a22, 0x2a62a8, 0xb82a22, 0x2f8a4a]));
      if (r() < 0.75) {
        k.cyl(0xe8e4d8, sx * 0.33, sz * 0.33, 0.762, 0.82, 0.065, 8);
        k.box(k.flat, 0x8a3a20, sx * 0.33 + 0.1, sz * 0.33, 0.762, 0.772, 0.005, 0.1);
      }
    }
    k.cyl(0xd8d4c8, 0.02, 0.03, 0.762, 0.79, 0.13, 12);
    for (let i = 0; i < 5; i++) k.ball(pickFrom(r, [0xc8501c, 0x4a7a2a, 0xe0b060]), 0.02 + Math.sin(i * 1.3) * 0.06, 0.8, 0.03 + Math.cos(i * 1.3) * 0.06, 0.03, 0.8);
    for (let i = 0; i < 2; i++) {
      const [x, z] = [-0.16 - i * 0.09, -0.12 + i * 0.05];
      k.cyl(0x2a5a28, x, z, 0.762, 0.95, 0.032, 8, k.gloss);
      k.cyl(0x2a5a28, x, z, 0.95, 1.04, 0.013, 6, k.gloss);
    }
    k.cyl(0xb82a22, 0.2, -0.2, 0.762, 0.86, 0.04, 8);
  },
  bench(k, f) {
    const hd = f.d / 2;
    for (let i = 0; i < 4; i++) k.box(k.flat, i % 2 ? 0x6a4a30 : 0x74523a, 0, -hd + 0.07 + i * 0.12, 0.43, 0.47, f.w / 2, 0.05);
    for (let i = 0; i < 2; i++) k.box(k.flat, 0x6a4a30, 0, -hd - 0.02, 0.58 + i * 0.14, 0.68 + i * 0.14, f.w / 2, 0.016);
    for (const sx of SIDES) {
      k.box(k.flat, 0x2c3034, sx * (f.w / 2 - 0.2), 0, 0, 0.43, 0.03, hd - 0.04);
      k.box(k.flat, 0x2c3034, sx * (f.w / 2 - 0.2), -hd + 0.0, 0.43, 0.84, 0.03, 0.016);
    }
  },
  planter(k, f) {
    const hw = f.w / 2;
    const hd = f.d / 2;
    const r = mulberry32(0x91a + Math.round(f.x));
    k.loft(k.flat, 0x8a867e, 0, 0, [[0, hw, hd, -hd], [0.42, hw, hd, -hd]], false);
    k.loft(k.flat, 0xa8a49a, 0, 0, [[0.42, hw + 0.05, hd + 0.05, -hd - 0.05], [0.5, hw + 0.05, hd + 0.05, -hd - 0.05]]);
    k.box(k.flat, 0x2c2018, 0, 0, 0.5, 0.52, hw - 0.2, hd - 0.2);
    for (let i = 0; i < 26; i++) {
      const x = (r() - 0.5) * (f.w - 0.8);
      const z = (r() - 0.5) * (f.d - 0.8);
      k.ball(pickFrom(r, [0x2c5a30, 0x38703a, 0x224a28, 0x4a7a34]), x, 0.62 + r() * 0.4, z, 0.2 + r() * 0.16, 0.85);
      if (r() < 0.35) k.ball(0xd84a7a, x, 0.98 + r() * 0.2, z, 0.05);
    }
    // A palm in the middle.
    k.cyl(0x5a4a34, 0, 0, 0.5, 3.3, 0.09, 8);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const [sx, sz] = [Math.sin(a), Math.cos(a)];
      const w = 0.16;
      for (const [d0, y0, d1, y1] of [[0.05, 3.3, 0.7, 3.62], [0.7, 3.62, 1.45, 3.2]] as const) {
        k.sheet(k.flat, i % 2 ? 0x34703a : 0x2c5e34, [
          [sx * d0 - sz * w, y0, sz * d0 + sx * w], [sx * d0 + sz * w, y0, sz * d0 - sx * w],
          [sx * d1 + sz * w * 0.5, y1, sz * d1 - sx * w * 0.5], [sx * d1 - sz * w * 0.5, y1, sz * d1 + sx * w * 0.5],
        ]);
      }
    }
  },
  taxi,
  minibus,
  barrier(k, f) {
    const hw = f.w / 2;
    for (const [y0, y1] of [[0.42, 0.62], [0.78, 0.98]] as const) {
      const n = Math.max(2, Math.round(f.w / 0.4));
      const seg = f.w / n;
      for (let i = 0; i < n; i++) k.box(k.flat, i % 2 ? 0xe0dcd0 : 0xc82820, -hw + seg * (i + 0.5), 0, y0, y1, seg / 2, 0.02);
    }
    const feet = Math.max(2, Math.round(f.w / 2) + 1);
    for (let i = 0; i < feet; i++) {
      const x = -hw + 0.08 + i * ((f.w - 0.16) / (feet - 1));
      k.box(k.flat, 0xd8a020, x, 0, 0, 1.02, 0.025, 0.025);
      k.box(k.flat, DARK, x, 0, 0, 0.06, 0.05, f.d / 2 + 0.05);
      k.ball(0xffa018, x, 1.09, 0, 0.065, 1, k.glow, 2.6);
    }
  },
  tramShelter(k, f) {
    const hw = f.w / 2;
    for (const s of SIDES) for (const x of [hw - 0.1, hw * 0.35]) k.cyl(0x2c5a44, s * x, 0, 0, 2.45, 0.045, 8);
    k.box(k.gloss, 0x2a4048, 0, -0.02, 0.5, 1.9, hw * 0.35, 0.01);
    k.box(k.flat, 0x2c5a44, 0, 0, 1.9, 1.95, hw - 0.1, 0.03);
    k.loft(k.flat, 0x2a5a3a, 0, 0.45, [[2.4, hw + 0.12, 0.72, -0.62], [2.48, hw + 0.12, 0.72, -0.62], [2.62, hw - 0.1, 0.35, -0.3]]);
    k.box(k.glow, 0xfff4e0, 0, 0.45, 2.36, 2.4, hw * 0.7, 0.03, 2.6, true);
    // A backlit film poster and the route map.
    k.box(k.flat, DARK, hw - 0.75, 0.02, 0.5, 2.05, 0.58, 0.05);
    k.box(k.glow, 0xc83a58, hw - 0.75, 0.075, 0.58, 1.97, 0.52, 0.004, 1.1);
    k.box(k.glow, 0xf0d8b8, hw - 0.88, 0.081, 1.05, 1.75, 0.16, 0.004, 1.2);
    k.box(k.glow, 0x141428, hw - 0.6, 0.081, 0.85, 1.6, 0.17, 0.004, 1);
    k.box(k.glow, 0xffe060, hw - 0.75, 0.085, 0.66, 0.8, 0.44, 0.004, 1.5);
    k.box(k.flat, 0xe8e4d4, -hw + 0.7, 0.03, 1.1, 1.75, 0.42, 0.012);
    for (let i = 0; i < 4; i++) k.box(k.flat, i % 2 ? 0xb02020 : 0x1c5a38, -hw + 0.7, 0.045, 1.2 + i * 0.13, 1.22 + i * 0.13, 0.34, 0.004);
    k.box(k.flat, 0x8a6a48, 0, 0.25, 0.44, 0.48, hw * 0.34, 0.14);
    for (const s of SIDES) k.box(k.flat, 0x2c5a44, s * hw * 0.28, 0.25, 0, 0.44, 0.02, 0.12);
  },
  karaokeFront(k, f) {
    // Mirror-tiled jambs, a double tube round the arch, posters of the week's hits, stairs going down into pink light.
    const hw = f.w / 2;
    k.box(k.gloss, 0x241420, 0, 0, 0, 3.2, hw, 0.08);
    for (const s of SIDES) {
      for (let y = 0; y < 10; y++) k.box(k.gloss, y % 2 ? 0xb8a0c8 : 0x7a5a8a, s * (hw - 0.18), 0.1, 0.06 + y * 0.31, 0.32 + y * 0.31, 0.13, 0.02);
      k.box(k.glow, 0xff3c9a, s * 0.98, 0.12, 0.05, 2.5, 0.025, 0.025, 4.2);
      k.box(k.glow, 0x38e8ff, s * 1.08, 0.12, 0.05, 2.62, 0.02, 0.02, 3.4);
      k.box(k.glow, 0xf0c8a0, s * 1.55, 0.11, 0.9, 2.1, 0.33, 0.006, 0.9);
      k.box(k.glow, s < 0 ? 0xc02a5a : 0x2a4ac0, s * 1.55, 0.118, 1.25, 2.02, 0.27, 0.004, 1.1);
      k.box(k.glow, 0xffe9a0, s * 1.55, 0.122, 0.98, 1.12, 0.27, 0.004, 1.4);
    }
    k.box(k.glow, 0xff3c9a, 0, 0.12, 2.48, 2.53, 1.0, 0.025, 4.2);
    k.box(k.glow, 0x38e8ff, 0, 0.12, 2.6, 2.64, 1.1, 0.02, 3.4);
    k.box(k.flat, 0x0a0408, 0, 0.085, 0, 2.46, 0.95, 0.01);
    for (let i = 0; i < 6; i++) k.box(k.glow, 0xc02060, 0, 0.1, 0.05 + i * 0.2, 0.09 + i * 0.2, 0.9 - i * 0.07, 0.006, 1.5 - i * 0.2);
    k.box(k.glow, 0xffd23c, 0, 0.1, 1.55, 1.75, 0.5, 0.006, 1.6);
    // A mirror ball over the step.
    k.ball(0xe0e8ff, 0, 2.86, 0.42, 0.16, 1, k.gloss);
    for (let i = 0; i < 8; i++) k.box(k.glow, [0xff70b0, 0x70e8ff, 0xffe070][i % 3]!, Math.sin(i * 0.8) * 0.15, 0.42 + Math.cos(i * 0.8) * 0.15, 2.8 + (i % 3) * 0.05, 2.83 + (i % 3) * 0.05, 0.018, 0.018, 3);
    k.light(0, 2.4, 1.1, 0xff5ca8, 70);
  },
  karaokeBox(k, f) {
    // Laserdisc karaoke machine on castors: TV on top, two speakers, mic on its hook.
    const [hw, hd] = [f.w / 2, f.d / 2];
    k.box(k.flat, 0x1c1a20, 0, 0, 0.08, 0.86, hw, hd);
    for (const s of SIDES) {
      k.cyl(0x34343a, s * 0.24, hd + 0.006, 0.2, 0.52, 0.001, 6);
      k.loft(k.flat, 0x08080a, s * 0.22, hd, [[0.18, 0.17, 0.02, 0], [0.54, 0.17, 0.02, 0]]);
      k.box(k.glow, 0xff3c9a, s * 0.22, hd + 0.02, 0.14, 0.16, 0.17, 0.004, 2.4);
      for (const sz of SIDES) k.ball(0x101010, s * (hw - 0.07), 0.05, sz * (hd - 0.07), 0.045);
    }
    k.box(k.gloss, 0x3a3a42, 0, hd + 0.005, 0.6, 0.8, hw - 0.06, 0.01);
    for (let i = 0; i < 6; i++) k.box(k.glow, i % 2 ? 0x40ff80 : 0xffb030, -0.3 + i * 0.12, hd + 0.02, 0.68, 0.72, 0.02, 0.004, 3);
    k.loft(k.flat, 0x26262c, 0, -0.02, [[0.86, 0.36, 0.24, -0.26], [1.5, 0.34, 0.24, -0.16], [1.56, 0.28, 0.18, -0.1]]);
    k.box(k.glow, 0x3a68ff, 0, 0.225, 0.94, 1.44, 0.29, 0.008, 1.7);
    k.box(k.glow, 0xffffff, 0, 0.236, 1.0, 1.05, 0.22, 0.004, 1.9);
    k.box(k.glow, 0xff70b0, -0.07, 0.236, 1.18, 1.34, 0.09, 0.004, 1.5);
    k.cyl(0x18181a, hw + 0.05, 0.12, 0.7, 0.9, 0.018, 6);
    k.ball(0xb8bcc4, hw + 0.05, 0.94, 0.12, 0.04, 1.1, k.gloss);
    k.light(0, 1.3, 0.8, 0x7090ff, 26);
  },
  filmCamera(k) {
    // 35 mm camera on a wooden tripod: twin magazine, matte box, an eyecup worn smooth.
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const [sx, sz] = [Math.sin(a), Math.cos(a)];
      for (const o of SIDES) k.strut(k.flat, 0x8a6236, [sx * 0.4 + sz * o * 0.02, 0, sz * 0.4 - sx * o * 0.02], [sx * 0.05 + sz * o * 0.05, 1.14, sz * 0.05 - sx * o * 0.05], 0.014);
      k.strut(k.flat, 0x3a3c40, [sx * 0.24, 0.5, sz * 0.24], [0, 0.44, 0], 0.008);
    }
    k.cyl(0x3a3c40, 0, 0, 1.12, 1.24, 0.1, 10);
    k.box(k.gloss, 0x24262a, 0, 0, 1.24, 1.56, 0.1, 0.22);
    for (const z of [-0.13, 0.13]) k.flat.color(0x1a1c20).wheel(k.x(0, z), 1.66, k.z(0, z), 0.14, 0.07, k.f.yaw);
    k.box(k.flat, 0x101214, 0, 0.34, 1.32, 1.52, 0.13, 0.03);
    k.box(k.gloss, 0x3a4a6a, 0, 0.29, 1.36, 1.48, 0.06, 0.09);
    k.box(k.flat, 0x101214, 0.13, -0.22, 1.42, 1.48, 0.03, 0.08);
    k.box(k.glow, 0xff2020, 0.105, 0.1, 1.5, 1.53, 0.012, 0.012, 5);
    k.box(k.flat, 0x8a6236, 0.16, -0.36, 1.18, 1.21, 0.014, 0.24);
  },
  filmLight(k) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      k.strut(k.flat, 0x9aa0a4, [Math.sin(a) * 0.34, 0, Math.cos(a) * 0.34], [0, 0.6, 0], 0.012);
    }
    k.cyl(0x9aa0a4, 0, 0, 0.4, 2.2, 0.022, 6);
    k.box(k.flat, 0x1a1c1e, 0, 0, 2.05, 2.6, 0.3, 0.12);
    k.box(k.glow, 0xfff2d8, 0, 0.13, 2.1, 2.55, 0.26, 0.012, 6.5);
    for (const s of SIDES) k.sheet(k.flat, 0x141618, [[s * 0.3, 2.05, 0.12], [s * 0.5, 2.0, 0.34], [s * 0.5, 2.65, 0.34], [s * 0.3, 2.6, 0.12]]);
    k.light(0, 2.75, 1.7, 0xfff0d8, 105);
  },
  filmCrates(k) {
    k.box(k.flat, 0x3a3e44, -0.3, 0, 0, 0.5, 0.38, 0.32);
    k.box(k.gloss, 0xa8acb0, -0.3, 0.325, 0.22, 0.28, 0.1, 0.01);
    k.box(k.flat, 0x7a5a3a, 0.4, 0.05, 0, 0.42, 0.28, 0.28);
    k.box(k.flat, 0x3a3e44, -0.2, 0, 0.5, 0.94, 0.32, 0.26);
    // The clapperboard, chalked for the next take.
    k.box(k.flat, 0x101214, 0.4, 0.05, 0.42, 0.72, 0.18, 0.012);
    for (let i = 0; i < 4; i++) k.box(k.flat, i % 2 ? 0x101214 : 0xe8e4d8, 0.27 + i * 0.09, 0.05, 0.73, 0.78, 0.045, 0.014);
    k.box(k.flat, 0xe8e4d8, 0.4, 0.064, 0.5, 0.52, 0.14, 0.003);
    k.box(k.flat, 0xe8e4d8, 0.36, 0.064, 0.58, 0.6, 0.1, 0.003);
  },
  laundryRack(k, f) {
    // Two rails of finished suits under polythene, parcels tied with string, the iron cooling on its board.
    const hw = f.w / 2;
    const r = mulberry32(0x1a0d);
    for (const s of SIDES) {
      k.cyl(STEEL, s * (hw - 0.05), -0.05, 0, 1.98, 0.018, 6);
      k.box(k.flat, STEEL, s * (hw - 0.05), 0, 0, 0.03, 0.02, 0.32);
    }
    k.box(k.flat, STEEL, 0, -0.05, 1.95, 1.98, hw - 0.05, 0.016);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const x = -hw + 0.24 + i * 0.19;
      const c = pickFrom(r, [0x1c2438, 0x34302c, 0xe8e4da, 0x5a2430, 0x2c4038, 0xb8b0a4]);
      const len = 1.0 + r() * 0.3;
      k.box(k.flat, STEEL, x, -0.05, 1.85, 1.95, 0.004, 0.004);
      // Hung edge-on, shoulders across the rail; the polythene is a paler, glossier skin just outside.
      k.loft(k.flat, c, x, -0.05, [[1.86 - len, 0.035, 0.2, -0.2], [1.68, 0.045, 0.21, -0.21], [1.8, 0.035, 0.17, -0.17], [1.85, 0.02, 0.05, -0.05]]);
      if (i % 3) k.loft(k.gloss, 0xb8c4cc, x, -0.05, [[1.8 - len, 0.01, 0.225, -0.225], [1.72, 0.052, 0.225, -0.225], [1.86, 0.02, 0.1, -0.1]]);
    }
    k.box(k.flat, 0xf0e8d0, -hw + 1.0, 0.18, 1.3, 1.42, 0.16, 0.004);
    k.box(k.flat, 0xc02020, -hw + 1.0, 0.186, 1.34, 1.38, 0.13, 0.003);
    // The board, a shirt on it, brown paper parcels under.
    const bx = hw - 0.6;
    k.loft(k.flat, 0xd8d4c8, bx, 0.02, [[0.84, 0.48, 0.17, -0.17], [0.89, 0.48, 0.17, -0.17]]);
    k.loft(k.flat, 0x8ab0d8, bx - 0.08, 0.02, [[0.89, 0.27, 0.14, -0.14], [0.9, 0.26, 0.13, -0.13]]);
    for (const s of SIDES) {
      k.sheet(k.flat, STEEL, [[bx + s * 0.32 - 0.02, 0, 0.12], [bx + s * 0.32 + 0.02, 0, 0.12], [bx - s * 0.2 + 0.02, 0.84, -0.08], [bx - s * 0.2 - 0.02, 0.84, -0.08]]);
    }
    k.loft(k.gloss, 0xc8ccd0, bx + 0.3, 0.02, [[0.89, 0.12, 0.06, -0.06], [0.94, 0.09, 0.045, -0.045]]);
    k.box(k.flat, 0x1c1c20, bx + 0.32, 0.02, 0.99, 1.02, 0.08, 0.016);
    k.box(k.flat, 0x1c1c20, bx + 0.39, 0.02, 0.93, 1.0, 0.012, 0.014);
    for (let i = 0; i < 5; i++) {
      const [x, y] = [bx - 0.28 + (i % 3) * 0.3, i < 3 ? 0 : 0.18];
      k.box(k.flat, i % 2 ? 0xb08850 : 0xa07840, x + (i < 3 ? 0 : 0.14), 0.03, y, y + 0.17, 0.13, 0.15);
      k.box(k.flat, 0xe8dcc0, x + (i < 3 ? 0 : 0.14), 0.03, y + 0.17, y + 0.174, 0.012, 0.15);
      k.box(k.flat, 0xe8dcc0, x + (i < 3 ? 0 : 0.14), 0.03, y + 0.17, y + 0.174, 0.13, 0.012);
    }
    redLamp(k, 0.2, 0.25, 2.35);
  },
  diceTable(k, f) {
    // A trestle, the cloth with its six pictures, the bowl upside down on its plate, a biscuit tin of money.
    const [hw, hd] = [f.w / 2 - 0.5, f.d / 2];
    for (const s of SIDES) {
      k.sheet(k.flat, TIMBER, [[s * (hw - 0.2) - 0.03, 0, hd - 0.08], [s * (hw - 0.2) + 0.03, 0, hd - 0.08], [s * (hw - 0.2) + 0.03, 0.7, -hd + 0.2], [s * (hw - 0.2) - 0.03, 0.7, -hd + 0.2]]);
      k.sheet(k.flat, TIMBER, [[s * (hw - 0.2) - 0.03, 0, -hd + 0.08], [s * (hw - 0.2) + 0.03, 0, -hd + 0.08], [s * (hw - 0.2) + 0.03, 0.7, hd - 0.2], [s * (hw - 0.2) - 0.03, 0.7, hd - 0.2]]);
    }
    k.box(k.flat, 0x7a5a38, 0, 0, 0.69, 0.72, hw, hd, 1, true);
    k.box(k.flat, 0x1c5a3a, 0, 0.02, 0.72, 0.726, hw - 0.03, hd - 0.03);
    // The cloth hangs over the front edge.
    k.quad(k.flat, 0x1c5a3a, [[-hw + 0.03, 0.42, hd + 0.02], [hw - 0.03, 0.42, hd + 0.02], [hw - 0.03, 0.726, hd + 0.004], [-hw + 0.03, 0.726, hd + 0.004]]);
    k.box(k.flat, 0xe8c040, 0, hd + 0.02, 0.43, 0.455, hw - 0.05, 0.003);
    const picture = [0xd83a2a, 0xe87a3a, 0xd84a5a, 0x5ac07a, 0xe0b030, 0xe05a30];
    for (let i = 0; i < 6; i++) {
      const [x, z] = [-0.26 + (i % 3) * 0.26, i < 3 ? 0.02 : 0.24];
      k.box(k.flat, 0xb8ae94, x, z, 0.726, 0.729, 0.115, 0.095);
      k.ball(picture[i]!, x, 0.73, z, 0.05, 0.12);
      k.box(k.flat, picture[i]!, x + 0.045, z, 0.729, 0.732, 0.022, 0.03);
    }
    k.cyl(0xe8e4dc, 0, -0.24, 0.726, 0.745, 0.12, 20, k.gloss);
    k.loft(k.gloss, 0x2a4a9a, 0, -0.24, [[0.745, 0.085, 0.085, -0.085], [0.79, 0.075, 0.075, -0.075], [0.82, 0.045, 0.045, -0.045], [0.835, 0.045, 0.045, -0.045]]);
    k.cyl(0xb03028, -hw + 0.18, -0.22, 0.726, 0.84, 0.085, 16, k.gloss);
    for (let i = 0; i < 4; i++) k.box(k.flat, [0x7a9a6a, 0xb06a5a, 0x6a80a8, 0xa89050][i]!, -hw + 0.13 + i * 0.03, -0.22, 0.84, 0.87 + (i % 2) * 0.02, 0.006, 0.05);
    for (const [x, z] of [[-0.42, 0.16], [-0.36, 0.2], [0.44, 0.1]] as const) k.cyl(0xd8dce0, x, z, 0.726, 0.734, 0.016, 10, k.gloss);
    for (const s of SIDES) stool(k, s * (hw + 0.3), 0.2, s > 0 ? 0xb82a22 : 0x2a62a8);
    // A hurricane lamp on the corner: his customers see his face, and the dice, last.
    k.cyl(0x8a2a20, hw - 0.16, -0.24, 0.726, 0.78, 0.055, 12);
    k.cyl(0xffd890, hw - 0.16, -0.24, 0.79, 0.88, 0.036, 10, k.glow);
    k.cyl(0x8a2a20, hw - 0.16, -0.24, 0.89, 0.92, 0.05, 12);
    k.light(0.1, 2.3, 1.2, WARM, 12);
  },
  boombox(k) {
    // Twin-deck cassette player on a beer crate, spare tapes beside it.
    k.box(k.flat, 0xc8a020, 0, 0, 0, 0.28, 0.25, 0.18);
    k.box(k.flat, 0xb89018, 0, 0, 0.28, 0.56, 0.25, 0.18);
    for (let y = 0; y < 2; y++) for (let i = 0; i < 4; i++) k.box(k.flat, 0x3a2c08, -0.17 + i * 0.113, 0.181, 0.07 + y * 0.28, 0.2 + y * 0.28, 0.035, 0.002);
    k.loft(k.gloss, 0x9aa0a8, 0, 0.02, [[0.565, 0.33, 0.08, -0.07], [0.58, 0.34, 0.09, -0.08], [0.8, 0.34, 0.09, -0.08], [0.815, 0.33, 0.08, -0.07]]);
    for (const s of SIDES) {
      for (const [rad, hex, d] of [[0.088, 0x101114, 0.112], [0.066, 0x2c2e34, 0.116], [0.026, 0xb8bcc4, 0.12]] as const) k.flat.color(hex).wheel(k.x(s * 0.225, d - 0.004), 0.675, k.z(s * 0.225, d - 0.004), rad, 0.004, k.f.yaw + Math.PI / 2, 18);
      k.box(k.flat, 0x14161a, s * 0.066, 0.112, 0.6, 0.68, 0.056, 0.003);
      k.box(k.flat, 0xe8dcc0, s * 0.066, 0.116, 0.625, 0.655, 0.036, 0.002);
      k.box(k.gloss, 0x9aa0a8, s * 0.27, 0, 0.815, 0.9, 0.014, 0.014);
    }
    k.box(k.gloss, 0x9aa0a8, 0, 0, 0.9, 0.925, 0.285, 0.016);
    k.box(k.glow, 0xffa040, 0, 0.112, 0.71, 0.745, 0.11, 0.003, 1.6);
    for (let i = 0; i < 5; i++) k.box(k.glow, i < 3 ? 0x50ff60 : 0xff5040, -0.08 + i * 0.022, 0.114, 0.76, 0.775, 0.007, 0.003, 3.4);
    for (let i = 0; i < 4; i++) k.box(k.flat, [0xd8405a, 0x3a70c0, 0xe0c040, 0x50a070][i]!, 0.44, -0.02 + i * 0.004, i * 0.02, 0.018 + i * 0.02, 0.055, 0.035);
  },
  bulbPole(k) {
    k.cyl(0x4a4c50, 0, 0, 0, 0.16, 0.15, 12);
    k.cyl(BAMBOO, 0, 0, 0.16, 3.55, 0.032, 8);
    for (let y = 0.7; y < 3.5; y += 0.55) k.cyl(BAMBOO_KNOT, 0, 0, y, y + 0.025, 0.038, 8);
    k.light(0, 3.2, 0, 0xffc070, 16);
  },
  ringPost(k, f) {
    // A pier timber stood in an oil drum full of cement, padded where a head would hit it.
    const blue = f.x < 38 === f.z < -160;
    k.cyl(blue ? 0x2a4a8a : 0x8a2a24, 0, 0, 0, 0.62, 0.29, 18);
    for (const y of [0.02, 0.3, 0.58]) k.cyl(DARK, 0, 0, y, y + 0.035, 0.302, 18);
    k.cyl(0x9a968c, 0, 0, 0.62, 0.635, 0.27, 18);
    k.box(k.flat, 0x5a4430, 0, 0, 0.62, 3.72, 0.085, 0.085);
    k.cyl(blue ? 0x2850b0 : 0xb82822, 0, 0, 0.72, 1.5, 0.15, 14);
    for (const y of [0.86, 1.1, 1.34]) k.cyl(0xe0dcd0, 0, 0, y, y + 0.02, 0.154, 14);
    k.box(k.flat, 0x1a1c1e, 0, 0, 3.4, 3.62, 0.2, 0.2);
    k.ball(0xfff0d0, 0, 3.36, 0, 0.1, 1, k.glow, 6);
    k.light(f.x < 38 ? 2.2 : -2.2, 3.3, f.z < -160 ? 2.2 : -2.2, 0xffe4b8, 95);
  },
  ringRope(k, f) {
    // Three runs of trawler rope, sagging between lashings.
    const n = Math.max(3, Math.round(f.w / 0.8));
    const hw = f.w / 2;
    for (const [i, y] of [0.5, 0.85, 1.2].entries()) {
      const hex = [0xd8d0b8, 0xb83028, 0xd8d0b8][i]!;
      for (let j = 0; j < n; j++) {
        const [a, b] = [-hw + (j * f.w) / n, -hw + ((j + 1) * f.w) / n];
        const sag = (x: number): number => y - 0.07 * (1 - (x / hw) ** 2);
        k.strut(k.flat, hex, [a, sag(a), 0], [b, sag(b), 0], 0.021);
      }
    }
    for (let x = -hw + 1.6; x < hw - 1; x += 1.6) k.box(k.flat, 0xa89c80, x, 0, 0.44, 1.18, 0.008, 0.03);
  },
  ringTable(k, f) {
    // The bell, a spit bucket, the odds chalked up on a board.
    const [hw, hd] = [f.w / 2, f.d / 2];
    for (const s of SIDES) for (const z of SIDES) k.box(k.flat, STEEL, s * (hw - 0.06), z * (hd - 0.06), 0, 0.74, 0.016, 0.016);
    k.box(k.flat, 0x7a2420, 0, 0, 0.74, 0.77, hw, hd, 1, true);
    k.box(k.flat, 0x5a4030, -0.38, 0, 0.77, 0.8, 0.16, 0.12);
    k.loft(k.gloss, 0xd0a848, -0.38, 0, [[0.82, 0.12, 0.12, -0.12], [0.87, 0.105, 0.105, -0.105], [0.91, 0.06, 0.06, -0.06], [0.93, 0.02, 0.02, -0.02]]);
    k.box(k.flat, 0x3a2a1c, -0.2, 0.06, 0.785, 0.8, 0.09, 0.012);
    k.box(k.flat, 0x14181a, 0.32, -0.1, 0.77, 1.4, 0.34, 0.016);
    k.box(k.flat, TIMBER, 0.32, -0.1, 1.4, 1.43, 0.36, 0.02);
    const rows = [0.24, 0.3, 0.18, 0.27];
    for (const [i, w] of rows.entries()) {
      k.box(k.flat, 0xe8e4d8, 0.32 - 0.3 + w / 2, -0.082, 1.28 - i * 0.12, 1.31 - i * 0.12, w / 2, 0.002);
      k.box(k.flat, 0xf0c040, 0.56, -0.082, 1.27 - i * 0.12, 1.32 - i * 0.12, 0.045, 0.002);
    }
    k.cyl(0x3a5a8a, hw + 0.28, 0, 0, 0.3, 0.15, 14);
    k.cyl(0x101418, hw + 0.28, 0, 0.27, 0.302, 0.135, 14);
    for (let i = 0; i < 3; i++) k.cyl(0x2a5a28, 0.05 + i * 0.09, 0.18, 0.77, 0.98, 0.032, 8, k.gloss);
  },
  photoTripod(k) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const [sx, sz] = [Math.sin(a), Math.cos(a)];
      k.strut(k.gloss, 0xa8acb0, [sx * 0.38, 0, sz * 0.38], [sx * 0.2, 0.62, sz * 0.2], 0.009);
      k.strut(k.gloss, 0x2a2c30, [sx * 0.23, 0.52, sz * 0.23], [sx * 0.03, 1.22, sz * 0.03], 0.014);
      k.strut(k.flat, 0x6a6e74, [sx * 0.17, 0.72, sz * 0.17], [0, 0.66, 0], 0.005);
      k.ball(0x101012, sx * 0.38, 0.014, sz * 0.38, 0.016);
    }
    k.cyl(0x2a2c30, 0, 0, 1.2, 1.36, 0.026, 8);
    k.loft(k.gloss, 0xb8bcc0, 0, 0, [[1.36, 0.085, 0.034, -0.034], [1.375, 0.09, 0.038, -0.038], [1.4, 0.09, 0.038, -0.038]]);
    k.box(k.flat, 0x17171a, 0, 0, 1.4, 1.46, 0.09, 0.037);
    k.loft(k.gloss, 0xb8bcc0, 0, 0, [[1.46, 0.09, 0.038, -0.038], [1.48, 0.085, 0.034, -0.034], [1.485, 0.034, 0.03, -0.03], [1.515, 0.026, 0.026, -0.026]]);
    k.box(k.flat, 0x101012, 0, 0.085, 1.385, 1.465, 0.04, 0.05);
    k.box(k.gloss, 0x3a3468, 0, 0.136, 1.395, 1.455, 0.03, 0.002);
    // His bag, and a flask of tea for the wait.
    k.loft(k.flat, 0x5a4a30, 0.5, 0.1, [[0, 0.17, 0.11, -0.11], [0.2, 0.16, 0.1, -0.1], [0.26, 0.14, 0.05, -0.05]]);
    k.cyl(0xa83028, 0.28, 0.24, 0, 0.24, 0.045, 12, k.gloss);
    k.cyl(0xd8d8d0, 0.28, 0.24, 0.24, 0.29, 0.038, 12, k.gloss);
  },
};

function railings(b: Batcher<MatKey>): void {
  const t = RAILING_THICKNESS / 2;
  for (const r of RAILINGS) {
    const dx = r.x1 - r.x0;
    const dz = r.z1 - r.z0;
    const len = Math.hypot(dx, dz);
    const rot = Math.atan2(-dz, dx);
    const cx = (r.x0 + r.x1) / 2;
    const cz = (r.z0 + r.z1) / 2;
    const m = b.at('flat', cx, cz).color(0x7a8284).data(0);
    m.box(cx, RAILING_HEIGHT - 0.03, cz, len / 2, 0.03, t, rot);
    m.box(cx, 0.5, cz, len / 2, 0.02, t * 0.6, rot);
    const posts = Math.max(1, Math.round(len / 2));
    for (let i = 0; i <= posts; i++) {
      const u = i / posts;
      m.box(r.x0 + dx * u, RAILING_HEIGHT / 2, r.z0 + dz * u, t, RAILING_HEIGHT / 2, t, rot);
    }
  }
}

/** Every furniture item and railing as merged static meshes; returns the light sources they carry. */
export function buildFurniture(b: Batcher<MatKey>): LightSource[] {
  const kit = new Kit(b, []);
  for (const f of FURNITURE) {
    kit.begin(f);
    MAKERS[f.kind](kit, f);
  }
  railings(b);
  return kit.lights;
}
