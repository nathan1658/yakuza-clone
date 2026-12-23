/**
 * What forty years of tenants bolt onto a facade: concrete canopies,
 * dripping air conditioners, drain pipes, window cages, bamboo laundry
 * poles, shop awnings, scaffolding under green netting, and on the roofs
 * water tanks, fishbone aerials and huts that no plan ever showed. All
 * decoration, merged into the flat batch; nothing here is solid.
 */
import { LOTS, FLOOR_H, GROUND_FLOOR_H, type Lot } from '../data/buildings';
import { BULB_STRINGS, type BulbString } from '../data/furniture';
import { DANCE, RING, type FacadeStyle } from '../data/layout';
import { centerX, centerZ, depth, width } from '../data/rect';
import { mulberry32, pick, type Rng } from '../data/rng';
import type { Batcher } from '../rendering/Batcher';
import type { MatKey } from '../rendering/materials';
import { edge } from './buildings';
import { Kit } from './kit';

/** Window rhythm per facade style; must match FACADE_BAYS in shaders.ts: bay width, window width, height, sill. */
const BAY: Readonly<Record<FacadeStyle, readonly [number, number, number, number] | null>> = {
  tong: [3.2, 1.9, 1.5, 0.8],
  concrete: [1.6, 1.46, 1.25, 0.95],
  commercial: null,
  low: null,
};

/** Above this the player only sees silhouettes: no more clutter on the walls. */
const DETAIL_TOP = 24;
const CLOTHES = [0xd8d4c8, 0x9ab0c8, 0xb84a40, 0x3a4a6a, 0xe0c890, 0x7a9a7a, 0x2c2c30, 0xd0a0b0] as const;
const AWNINGS = [0x8a2a24, 0x24506e, 0x2f6a44, 0xa8742a, 0x5a5a60] as const;
const BAMBOO = 0xa88850;

interface Wall {
  readonly k: Kit;
  readonly len: number;
  readonly r: Rng;
  readonly lot: Lot;
}

/** Local x of bay `i`'s centre: bays are centred on the wall exactly as the facade shader lays them out. */
const bayX = (w: Wall, bay: number, i: number): number => -w.len / 2 + (w.len % bay) / 2 + (i + 0.5) * bay;

function airCon(k: Kit, r: Rng, x: number, y: number): void {
  k.box(k.flat, r() < 0.5 ? 0xb8b4a8 : 0x9a988e, x, 0.2, y, y + 0.42, 0.33, 0.2, 1, true);
  k.box(k.flat, 0x2c2e30, x, 0.405, y + 0.06, y + 0.36, 0.25, 0.006);
  for (const s of [-1, 1]) k.box(k.flat, 0x4a4c4e, x + s * 0.28, 0.2, y - 0.05, y, 0.02, 0.2, 1, true);
}

/** A welded cage round a window, with a pot plant or two on its floor. */
function windowCage(k: Kit, r: Rng, x: number, y: number, w: number, h: number): void {
  const d = 0.42;
  const hw = w / 2 + 0.05;
  k.box(k.flat, 0x6a6c68, x, d / 2, y - 0.06, y - 0.03, hw, d / 2, 1, true);
  k.box(k.flat, 0x6a6c68, x, d / 2, y + h, y + h + 0.03, hw, d / 2, 1, true);
  const bars = Math.round((hw * 2) / 0.24);
  for (let i = 0; i <= bars; i++) k.box(k.flat, 0x7c7e7a, x - hw + (i * hw * 2) / bars, d, y - 0.05, y + h, 0.009, 0.009);
  for (const s of [-1, 1]) k.box(k.flat, 0x7c7e7a, x + s * hw, d / 2, y + h * 0.5, y + h * 0.5 + 0.02, 0.009, d / 2);
  for (let i = 0; i < 2; i++) {
    if (r() < 0.4) continue;
    const px = x + (r() - 0.5) * w * 0.8;
    k.box(k.flat, 0x9a4a2a, px, 0.22, y - 0.03, y + 0.12, 0.08, 0.08);
    k.ball(0x3a6a34, px, y + 0.22, 0.22, 0.13, 0.9);
  }
}

/** Bamboo poles pushed out of a window with the week's washing on them. */
function laundry(k: Kit, r: Rng, x: number, y: number): void {
  const out = 1.3 + r() * 0.5;
  for (const dx of [-0.3, 0.3]) {
    k.box(k.flat, BAMBOO, x + dx, out / 2, y, y + 0.03, 0.014, out / 2, 1, true);
    for (let z = 0.45; z < out - 0.15; z += 0.4) {
      if (r() < 0.3) continue;
      const c = pick(r, CLOTHES);
      const h = 0.45 + r() * 0.45;
      const w = 0.16 + r() * 0.05;
      const sway = (r() - 0.5) * 0.08;
      k.sheet(k.flat, c, [[x + dx + sway, y - h, z - w], [x + dx + sway, y - h, z + w], [x + dx, y, z + w], [x + dx, y, z - w]]);
    }
  }
}

function pipes(w: Wall, top: number): void {
  const { k, len, r } = w;
  const x = -len / 2 + 0.25 + r() * 0.3;
  k.box(k.flat, 0x6e6a62, x, 0.07, 0.3, top, 0.055, 0.055);
  if (r() < 0.6) k.box(k.flat, 0x7e7a70, x + 0.2, 0.06, 2.4, top, 0.035, 0.035);
  for (let y = GROUND_FLOOR_H + 1; y < top; y += FLOOR_H) k.box(k.flat, 0x5a5650, x, 0.08, y, y + 0.08, 0.09, 0.07);
}

/** Bamboo scaffolding lashed over the front, half hidden by green netting. */
function scaffold(w: Wall, top: number): void {
  const { k, len, r } = w;
  const z = 0.85;
  const n = Math.max(3, Math.round(len / 1.7));
  for (let i = 0; i <= n; i++) {
    const x = -len / 2 + (i * len) / n;
    for (const d of [0.15, z]) k.box(k.flat, BAMBOO, x + (r() - 0.5) * 0.08, d, d < 0.5 ? GROUND_FLOOR_H : 4.4, top + 0.6, 0.035, 0.035);
  }
  for (let y = GROUND_FLOOR_H + 0.1; y < top + 0.6; y += 1.5) {
    k.box(k.flat, BAMBOO, 0, z + 0.05, y, y + 0.06, len / 2 + 0.2, 0.03, 1, true);
    k.box(k.flat, 0x8a7248, 0, z / 2, y + 0.06, y + 0.09, len / 2, z / 2, 1, true);
  }
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [-len / 2 + (i * len) / n, -len / 2 + ((i + 1) * len) / n];
    for (let y = GROUND_FLOOR_H + 1.6; y + 3 < top; y += 3) {
      if (r() < 0.35) continue;
      const sag = 0.1 + r() * 0.12;
      k.sheet(k.flat, r() < 0.5 ? 0x2c6a48 : 0x347a54, [[x0, y, z + sag], [x1, y, z + sag * 0.6], [x1, y + 2.9, z + 0.06], [x0, y + 2.9, z + 0.06]]);
    }
  }
}

function shopAwning(w: Wall): void {
  const { k, len, r } = w;
  const span = Math.min(len - 1, 3 + r() * 4);
  const x = (r() - 0.5) * (len - span - 0.6);
  const hex = pick(r, AWNINGS);
  const n = Math.max(3, Math.round(span / 0.5));
  for (let i = 0; i < n; i++) {
    const a = x - span / 2 + (i * span) / n;
    const b = a + span / n;
    const c = i % 2 && w.lot.style === 'tong' ? 0xcfc8b8 : hex;
    k.sheet(k.flat, c, [[a, 2.95, 1.15], [b, 2.95, 1.15], [b, 3.42, 0.02], [a, 3.42, 0.02]]);
    k.sheet(k.flat, c, [[a, 2.78, 1.16], [b, 2.78, 1.16], [b, 2.95, 1.15], [a, 2.95, 1.15]]);
  }
}

/** Crates, sacks and rubbish bags pushed up against the wall (shallow enough to brush past). */
function litter(w: Wall): void {
  const { k, len, r } = w;
  const n = Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * (len - 1.2);
    if (r() < 0.5) {
      const h = 0.26 + r() * 0.14;
      for (let j = 0; j < 1 + Math.floor(r() * 3); j++) k.box(k.flat, pick(r, [0x9a7850, 0xb82a22, 0x2a62a8, 0x8a7048]), x + (r() - 0.5) * 0.06, 0.2, j * h, (j + 1) * h - 0.015, 0.24, 0.17);
    } else {
      for (let j = 0; j < 2 + Math.floor(r() * 2); j++) k.ball(0x141618, x + j * 0.3, 0.17, 0.2, 0.2, 0.85, k.gloss);
    }
  }
}

function tenement(w: Wall): void {
  const { k, len, r, lot } = w;
  const spec = BAY[lot.style];
  if (!spec) return;
  const [bay, winW, winH, sill] = spec;
  const top = Math.min(lot.height - 1, DETAIL_TOP);
  // The canopy over the pavement, its edge stained dark.
  k.box(k.flat, 0x7a766c, 0, 0.45, GROUND_FLOOR_H - 0.08, GROUND_FLOOR_H + 0.12, len / 2, 0.45, 1, true);
  pipes(w, lot.height - 0.5);
  const covered = r() < 0.09;
  if (covered) scaffold(w, Math.min(lot.height, 19));
  const bays = Math.floor(len / bay);
  for (let y = GROUND_FLOOR_H; y + FLOOR_H <= top; y += FLOOR_H) {
    for (let i = 0; i < bays; i++) {
      const x = bayX(w, bay, i);
      const h = r();
      if (lot.style === 'tong') {
        if (h < 0.34) airCon(k, r, x + (r() - 0.5) * 0.6, y + 0.18);
        else if (h < 0.5 && !covered) windowCage(k, r, x, y + sill, winW, winH);
        else if (h < 0.66 && !covered) laundry(k, r, x, y + sill + winH + 0.12);
      } else if (h < 0.16) airCon(k, r, x, y + 0.3);
      else if (h < 0.22 && !covered) laundry(k, r, x, y + sill + winH + 0.15);
    }
    if (lot.style === 'concrete') k.box(k.flat, 0x7c7870, 0, 0.09, y - 0.05, y + 0.08, len / 2, 0.09, 1, true);
  }
}

function aerial(k: Kit, r: Rng, x: number, z: number, y: number): void {
  const h = 2.2 + r() * 1.6;
  k.box(k.flat, 0x3a3c3e, x, z, y, y + h, 0.02, 0.02);
  for (let i = 0; i < 5; i++) k.box(k.flat, 0x3a3c3e, x, z, y + h - 0.1 - i * 0.17, y + h - 0.085 - i * 0.17, 0.5 - i * 0.06, 0.01, 1, true);
}

/** Roof line: parapet, tank house, huts and aerials against the glow of the sky. */
function rooftop(k: Kit, lot: Lot, r: Rng): void {
  const y = lot.height;
  const hw = width(lot.rect) / 2;
  const hd = depth(lot.rect) / 2;
  for (const s of [-1, 1]) {
    k.box(k.flat, 0x5c5850, 0, s * (hd - 0.1), y, y + 0.9, hw, 0.1);
    k.box(k.flat, 0x5c5850, s * (hw - 0.1), 0, y, y + 0.9, 0.1, hd - 0.2);
  }
  const room = Math.min(hw, hd) - 1.2;
  if (room < 1) return;
  const x = (r() - 0.5) * (hw - 1.6);
  const z = (r() - 0.5) * (hd - 1.6);
  k.box(k.flat, 0x6a665e, x, z, y, y + 2.8, 1.6, 1.4);
  k.box(k.flat, 0x84807a, x, z, y + 2.8, y + 4.4, 1.2, 1.1);
  if (r() < 0.55) k.box(k.flat, pick(r, [0x5a4a3a, 0x3c5a48, 0x4a5a6a]), -x * 0.8, -z * 0.8, y, y + 2.3, 1.8, 1.3);
  const n = 1 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) aerial(k, r, (r() - 0.5) * hw * 1.6, (r() - 0.5) * hd * 1.6, y);
  if (r() < 0.2) k.box(k.glow, 0xff2010, x, z, y + 4.4, y + 4.55, 0.07, 0.07, 3);
}

/** A sagging flex with a bulb every so often. */
function bulbs(k: Kit, s: BulbString): void {
  const [dx, dy, dz] = [s.to[0] - s.from[0], s.to[1] - s.from[1], s.to[2] - s.from[2]];
  const len = Math.hypot(dx, dz);
  const n = Math.max(4, Math.round(len / 0.62));
  const sag = len * 0.045;
  k.begin({ x: s.from[0], z: s.from[2], yaw: Math.atan2(-dz, dx) });
  const at = (u: number): number => s.from[1] + dy * u - sag * 4 * u * (1 - u);
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n];
    k.sheet(k.flat, 0x141618, [[a * len, at(a) - 0.007, 0], [b * len, at(b) - 0.007, 0], [b * len, at(b) + 0.007, 0], [a * len, at(a) + 0.007, 0]]);
    const u = (a + b) / 2;
    k.box(k.flat, 0x141618, u * len, 0, at(u) - 0.05, at(u), 0.012, 0.012);
    k.ball(s.hue[i % s.hue.length]!, u * len, at(u) - 0.085, 0, 0.042, 1.2, k.glow, 3.4);
  }
}

/** Painted lines and a tarpaulin a finger off the concrete, where the promenade has been given a job. */
function floors(k: Kit): void {
  k.begin({ x: RING.x, z: RING.z, yaw: 0 });
  const half = RING.half - 0.35;
  k.box(k.flat, 0x54706e, 0, 0, 0, 0.006, half, half);
  for (const s of [-1, 1]) {
    k.box(k.flat, 0xe0dccc, 0, s * (half - 0.5), 0.006, 0.009, half - 0.44, 0.06);
    k.box(k.flat, 0xe0dccc, s * (half - 0.5), 0, 0.006, 0.009, 0.06, half - 0.44);
    // Where the two of them start from.
    k.box(k.flat, 0xe0dccc, s * 1.4, 0, 0.006, 0.009, 0.05, 0.7);
  }
  // Seams of the canvas.
  for (let i = -3; i <= 3; i++) k.box(k.flat, 0x46605e, i * 2.1, 0, 0.006, 0.0075, 0.02, half);
  k.begin({ x: DANCE.x, z: DANCE.z, yaw: 0 });
  // Offcuts of lino, laid like a chessboard, so their shoes slide.
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) k.box(k.flat, (i + j) % 2 ? 0x8a3a34 : 0xb8a888, -3 + i * 1.2, -2.4 + j * 1.2, 0, 0.006, 0.59, 0.59);
}

export function buildDressing(b: Batcher<MatKey>): void {
  const k = new Kit(b, []);
  for (const lot of LOTS) {
    if (!lot.front) continue;
    const r = mulberry32(lot.seed ^ 0xd4e55);
    const [x0, z0, x1, z1] = edge(lot.rect, lot.front);
    const len = Math.hypot(x1 - x0, z1 - z0);
    // Local +Z out of the wall, local +X along it.
    k.begin({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: Math.atan2(-(z1 - z0), x1 - x0) });
    const w: Wall = { k, len, r, lot };
    if (!lot.backdrop) {
      tenement(w);
      if (lot.style !== 'commercial' && len > 4.5 && r() < 0.45) shopAwning(w);
      if (lot.grit > 0.25 || r() < 0.35) litter(w);
    }
    k.begin({ x: centerX(lot.rect), z: centerZ(lot.rect), yaw: 0 });
    rooftop(k, lot, r);
  }
  for (const s of BULB_STRINGS) bulbs(k, s);
  floors(k);
}
