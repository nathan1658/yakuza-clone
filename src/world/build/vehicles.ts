/**
 * The two vehicles every Hong Kong street has: the red urban taxi with its
 * silver roof, and the cream sixteen-seater minibus with a red or green
 * roof. Curved bodies in the gloss material so neon slides over them, lit
 * lamps and roof signs in the glow batch.
 */
import type { Furniture } from '../data/furniture';
import { bumper, carWheel, hull, lettering, wheelArch, type P3 } from './hull';
import type { Kit } from './kit';

const GLASS = 0x0a0e14;
const CHROME = 0xb8bcc0;
const RUBBER = 0x16181a;
const SEAM = 0x240606;
const HEAD = 0xfff4e0;
const TAIL = 0xff2010;
const AMBER = 0xff9a20;
const PLATE_FRONT = 0xf4f2ea;
const PLATE_BACK = 0xf0c820;
const SIDES = [-1, 1] as const;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** A lamp under glass: a chrome bezel, the lit lens a little proud of it. */
function lamp(k: Kit, hex: number, scale: number, x: number, z: number, y0: number, y1: number, hw: number): void {
  const s = Math.sign(z);
  k.box(k.gloss, CHROME, x, z, y0 - 0.014, y1 + 0.014, hw + 0.014, 0.012, 1, true);
  k.box(k.glow, hex, x, z + s * 0.012, y0, y1, hw, 0.008, scale);
}

/** Front (white) and back (yellow) plates with the same registration. */
function plates(k: Kit, text: string, zf: number, yf: number, zb: number, yb: number): void {
  k.box(k.glow, PLATE_FRONT, 0, zf, yf, yf + 0.11, 0.26, 0.006, 0.5);
  lettering(k, k.flat, 0x101010, text, [0, yf + 0.055, zf + 0.0075], 'front', 0.068);
  k.box(k.glow, PLATE_BACK, 0, zb, yb, yb + 0.11, 0.26, 0.006, 0.5);
  lettering(k, k.flat, 0x101010, text, [0, yb + 0.055, zb - 0.0075], 'back', 0.068);
}

/** Taxi, nose to tail: z, half width, height of bonnet, belt line or boot, and how far up the roof has risen there. */
const SALOON: readonly (readonly [z: number, w: number, deck: number, roof: number])[] = [
  [2.24, 0, 0.7, 0], [2.24, 0.74, 0.7, 0], [2.21, 0.79, 0.755, 0], [2.1, 0.825, 0.795, 0], [1.75, 0.845, 0.845, 0], [1.35, 0.852, 0.885, 0], [1.0, 0.856, 0.915, 0],
  [0.4, 0.858, 0.93, 1], [-0.3, 0.86, 0.935, 1.02], [-0.96, 0.858, 0.935, 1],
  [-1.5, 0.854, 0.935, 0], [-1.85, 0.846, 0.93, 0], [-2.12, 0.82, 0.915, 0], [-2.2, 0.79, 0.87, 0], [-2.22, 0.74, 0.8, 0], [-2.22, 0, 0.8, 0],
];
const WIND = 6;
const REAR = 9;

function saloonRow([z, w, deck, roof]: (typeof SALOON)[number]): P3[] {
  const side: P3[] = [[w * 0.94, 0.22, z], [w * 0.985, 0.33, z], [w, 0.56, z], [w, deck - 0.12, z], [w * 0.985, deck - 0.045, z], [w * 0.93, deck, z]];
  const flat = [0.8, 0.72, 0.42, 0].map((u): P3 => [w * u, deck + 0.016 * (1 - u * u), z]);
  const up: P3[] = [[0.665, 1.35, z], [0.615, 1.405, z], [0.4, 1.435, z], [0, 1.447, z]];
  return [...side, ...flat.map((p, i): P3 => [lerp(p[0], up[i]![0], Math.min(1, roof)), lerp(p[1], up[i]![1], roof), z])];
}

export function taxi(k: Kit, f: Furniture): void {
  const red = [0xb81a18, 0xa81614, 0xc02420][f.variant % 3]!;
  const g = k.gloss;
  hull(k, g, SALOON.map(saloonRow), (i, j) => {
    if (j === 0) return RUBBER;
    const cabin = i >= WIND && i <= REAR;
    if (!cabin || j < 5) return red;
    if (j === 5) return GLASS;
    if (i === WIND || i === REAR) return GLASS;
    return j === 6 ? red : 0xc4c8cc;
  }, 0.7, 1.4, -1.6);
  for (const s of SIDES) {
    // Pillars over the glass: A leaning back, B upright, C thick.
    const post = (zb0: number, zb1: number, zt0: number, zt1: number): void => {
      const q: P3[] = [[0.803, 0.925, zb0], [0.803, 0.925, zb1], [0.672, 1.355, zt1], [0.672, 1.355, zt0]];
      k.quad(g, red, (s > 0 ? q : [q[1]!, q[0]!, q[3]!, q[2]!].map(([x, y, z]): P3 => [-x, y, z])));
    };
    post(1.04, 0.95, 0.4, 0.31);
    post(-0.17, -0.26, -0.2, -0.27);
    post(-1.16, -1.52, -0.82, -0.98);
    // Chrome along the belt and the gutter, rubbing strip, seams, handles.
    k.box(g, CHROME, s * 0.806, -0.25, 0.925, 0.938, 0.006, 1.24);
    k.box(k.flat, RUBBER, s * 0.862, 0.02, 0.5, 0.55, 0.008, 0.92);
    for (const z of [0.98, -0.2, -1.22]) k.box(k.flat, SEAM, s * 0.861, z, 0.36, 0.86, 0.002, 0.005);
    k.box(k.flat, SEAM, s * 0.857, -0.12, 0.345, 0.355, 0.002, 1.1);
    for (const z of [-0.04, -1.06]) {
      k.box(k.flat, SEAM, s * 0.86, z, 0.715, 0.755, 0.003, 0.075);
      k.box(g, CHROME, s * 0.868, z, 0.735, 0.752, 0.01, 0.068, 1, true);
    }
    // Mirror on its stalk.
    k.box(k.flat, RUBBER, s * 0.87, 0.92, 0.935, 0.965, 0.06, 0.018, 1, true);
    k.loft(g, red, s * 0.95, 0.92, [[0.93, 0.07, 0.03, -0.02], [0.96, 0.085, 0.045, -0.02], [1.04, 0.08, 0.04, -0.02], [1.055, 0.06, 0.02, -0.02]]);
    k.box(g, 0x8a98a8, s * 0.95, 0.898, 0.95, 1.04, 0.068, 0.002);
    for (const z of [1.4, -1.36]) {
      wheelArch(k, red, s * 0.852, 0.3, z, 0.36, 0.22);
      carWheel(k, s * 0.862, 0.3, z, 0.3, 0.2);
    }
    // Paired headlamps, indicators round the corner, tall tail clusters.
    lamp(k, HEAD, 1.7, s * 0.6, 2.24, 0.555, 0.675, 0.125);
    lamp(k, HEAD, 1.0, s * 0.4, 2.24, 0.555, 0.675, 0.05);
    k.box(k.glow, AMBER, s * 0.775, 2.2, 0.555, 0.675, 0.03, 0.035, 0.8);
    lamp(k, TAIL, 1.4, s * 0.66, -2.22, 0.6, 0.77, 0.085);
    lamp(k, AMBER, 0.7, s * 0.525, -2.22, 0.6, 0.77, 0.028);
    k.box(k.glow, 0xf0f0e8, s * 0.45, -2.232, 0.6, 0.77, 0.028, 0.008, 0.35);
  }
  // Grille: chrome surround, slats, the maker's badge.
  k.box(g, CHROME, 0, 2.242, 0.55, 0.69, 0.33, 0.01, 1, true);
  k.box(k.flat, 0x08090a, 0, 2.247, 0.562, 0.678, 0.315, 0.008);
  for (let i = 0; i < 5; i++) k.box(g, CHROME, 0, 2.254, 0.572 + i * 0.021, 0.58 + i * 0.021, 0.312, 0.004);
  k.box(g, CHROME, 0, 2.262, 0.595, 0.65, 0.035, 0.004);
  // Bonnet and boot shut lines, wipers, aerial.
  for (const s of SIDES) k.box(k.flat, SEAM, s * 0.6, 1.5, 0.8, 0.86, 0.003, 0.5);
  for (const [x, a] of [[-0.42, 0.3], [0.16, 0.3]] as const) k.quad(k.flat, 0x0c0d0e, [[x, 0.945, 1.015], [x + 0.022, 0.94, 1.02], [x + a + 0.022, 1.125, 0.8], [x + a, 1.13, 0.795]]);
  k.box(k.flat, 0x2a2c2e, -0.7, 0.98, 0.9, 1.75, 0.004, 0.004);
  bumper(k, g, 0x2a2c2f, [[0.845, 1.86], [0.845, 2.08], [0.8, 2.2], [0.68, 2.245], [0, 2.255]], 0.3, 0.47, 0.06);
  bumper(k, g, CHROME, [[0.862, 1.86], [0.862, 2.08], [0.815, 2.21], [0.69, 2.262], [0, 2.272]], 0.375, 0.405, 0.055);
  bumper(k, g, 0x2a2c2f, [[0.845, -1.84], [0.845, -2.06], [0.8, -2.17], [0.68, -2.215], [0, -2.225]], 0.32, 0.5, 0.06);
  k.cyl(0x55585c, -0.5, -2.2, 0.2, 0.25, 0.028, 8);
  plates(k, ['DK4286', 'EV1997', 'FL3388'][f.variant % 3]!, 2.33, 0.385, -2.225, 0.655);
  // Roof sign, and the lit "for hire" flag behind the windscreen.
  k.box(k.flat, 0x202224, 0, -0.1, 1.44, 1.468, 0.27, 0.11);
  k.loft(k.glow, 0xfff2c0, 0, -0.1, [[1.468, 0.25, 0.1, -0.1], [1.6, 0.22, 0.06, -0.06]]);
  k.glow.color(0xfff2c0, 1.5);
  for (const face of ['front', 'back'] as const) lettering(k, k.flat, 0x8a0c0c, 'TAXI', [0, 1.534, face === 'front' ? -0.012 : -0.188], face, 0.085, 1, 0.17);
  k.box(k.glow, 0xff3828, -0.36, 0.8, 1.0, 1.08, 0.1, 0.01, 2);
}

/** Minibus columns, sill to roof centre: half width and height. */
const VAN: readonly (readonly [x: number, y: number])[] = [
  [0.98, 0.26], [1.035, 0.4], [1.06, 0.85], [1.06, 1.18], [1.045, 1.26], [1.0, 2.06], [0.985, 2.16], [0.93, 2.34], [0.78, 2.47], [0.45, 2.53], [0, 2.55],
];
const BELT = 4;
const HEADER = 5;

export function minibus(k: Kit, f: Furniture): void {
  const g = k.gloss;
  const roof = f.variant === 1 ? 0x1c7f3c : 0xb42020;
  const cream = 0xe8dfc0;
  const hd = f.d / 2;
  // The nose leans back above the lamps; plan corners are rounded front and rear.
  const rake = (y: number): number => 0.02 + 0.3 * Math.max(0, (y - 1.05) / 1.5) ** 1.15 + 0.03 * Math.max(0, 0.5 - y);
  const lean = (y: number): number => 0.09 * Math.max(0, (y - 1.2) / 1.35);
  const nose = [[0, 0], [0.62, 0.012], [0.86, 0.05], [0.95, 0.12], [1, 0.27], [1, 0.8]] as const;
  const rows: P3[][] = [
    ...nose.map(([u, d]) => VAN.map(([x, y]): P3 => [x * u, y, hd - rake(y) - d])),
    VAN.map(([x, y]): P3 => [x, y, 0]),
    ...[...nose].reverse().map(([u, d]) => VAN.map(([x, y]): P3 => [x * u, y, -hd + lean(y) + d * 0.8])),
  ];
  const n = nose.length;
  hull(k, g, rows, (i, j) => {
    if (j === 0) return RUBBER;
    if (j > HEADER) return roof;
    if (j === BELT) {
      // Screen and side glass; painted posts at the four corners.
      if (i === 3 || i === 2 * n - 4) return cream;
      return GLASS;
    }
    return j === HEADER ? roof : cream;
  }, 1.2, hd - 1, -hd + 1);
  const pitch = (f.d - 1.55) / 6;
  const slope = (y: number): number => 1.046 - ((y - 1.26) / 0.8) * 0.045;
  for (const s of SIDES) {
    const wall = (hex: number, m = g, z0: number, z1: number, y0: number, y1: number, out: number, scale = 1): void => {
      const q: P3[] = [[slope(y0) + out, y0, z1], [slope(y0) + out, y0, z0], [slope(y1) + out, y1, z0], [slope(y1) + out, y1, z1]];
      k.quad(m, hex, s > 0 ? q : [q[1]!, q[0]!, q[3]!, q[2]!].map(([x, y, z]): P3 => [-x, y, z]), scale);
    };
    for (let i = 0; i <= 6; i++) {
      const z = -hd + 0.62 + i * pitch;
      wall(cream, g, z - 0.045, z + 0.045, 1.25, 2.07, 0.006);
      if (i === 6) continue;
      // The saloon's own light behind the glass; seat backs and heads of the standing-room-only crowd dark against it.
      wall(0xdfe8c8, k.glow, z + 0.07, z + pitch - 0.07, 1.34, 2.03, 0.004, 0.4);
      wall(0x2a3a4a, k.flat, z + 0.12, z + pitch * 0.52, 1.34, 1.62, 0.006);
      if ((i + f.variant + (s > 0 ? 1 : 0)) % 3) {
        const c = z + pitch * 0.62;
        wall(0x18191c, k.flat, c - 0.14, c + 0.14, 1.34, 1.52, 0.008);
        wall(0x14110f, k.flat, c - 0.07, c + 0.07, 1.5, 1.72, 0.008);
      }
      wall(0x9a9c98, g, z + 0.05, z + pitch - 0.05, 1.76, 1.775, 0.009);
    }
    // Waist stripe with the company's lettering under it, rubbing strip, skirts.
    k.box(g, roof, s * 1.062, -0.1, 1.02, 1.11, 0.006, hd - 0.42);
    k.box(k.flat, RUBBER, s * 1.064, -0.1, 0.58, 0.63, 0.01, hd - 0.5);
    lettering(k, k.flat, roof, 'PUBLIC LIGHT BUS', [s * 1.069, 0.84, -0.15], s > 0 ? 'left' : 'right', 0.13);
    for (const z of [hd - 1.3, -hd + 1.5]) {
      wheelArch(k, cream, s * 1.056, 0.4, z, 0.47, 0.26);
      carWheel(k, s * 1.066, 0.4, z, 0.4, 0.24);
    }
    // Truck mirrors on bent arms.
    k.box(k.flat, RUBBER, s * 1.14, hd - 0.3, 1.86, 1.885, 0.14, 0.014, 1, true);
    k.box(k.flat, RUBBER, s * 1.27, hd - 0.3, 1.5, 1.9, 0.075, 0.03, 1, true);
    k.box(g, 0x8a98a8, s * 1.27, hd - 0.332, 1.53, 1.87, 0.062, 0.003);
    lamp(k, HEAD, 1.7, s * 0.76, hd - 0.045, 0.62, 0.8, 0.14);
    k.box(k.glow, AMBER, s * 0.955, hd - 0.12, 0.62, 0.8, 0.03, 0.04, 0.8);
    lamp(k, TAIL, 1.3, s * 0.84, -hd + 0.03, 0.72, 1.0, 0.07);
    lamp(k, AMBER, 0.7, s * 0.84, -hd + 0.03, 0.62, 0.7, 0.07);
  }
  // Folding door on the kerb side, wipers, grille.
  for (const z of [hd - 2.55, hd - 2.12, hd - 1.88]) k.box(k.flat, 0x3a3830, -1.064, z, 0.42, 1.2, 0.004, 0.006);
  k.box(k.flat, 0x08090a, 0, hd - 0.02, 0.64, 0.78, 0.5, 0.012);
  for (let i = 0; i < 4; i++) k.box(g, CHROME, 0, hd - 0.006, 0.655 + i * 0.033, 0.668 + i * 0.033, 0.49, 0.004);
  for (const x of [-0.6, 0.12]) k.quad(k.flat, 0x0c0d0e, [[x, 1.27, hd - 0.055], [x + 0.03, 1.27, hd - 0.055], [x + 0.48, 1.6, hd - 0.13], [x + 0.45, 1.6, hd - 0.13]]);
  bumper(k, g, 0x3a3c40, [[1.06, hd - 0.7], [1.06, hd - 0.28], [1.0, hd - 0.08], [0.82, hd - 0.01], [0, hd + 0.01]], 0.3, 0.52, 0.06);
  bumper(k, g, 0x3a3c40, [[1.06, -hd + 0.7], [1.06, -hd + 0.26], [1.0, -hd + 0.08], [0.82, -hd + 0.03], [0, -hd + 0.02]], 0.32, 0.52, 0.05);
  plates(k, f.variant === 1 ? 'GB5512' : 'HA8168', hd + 0.075, 0.355, -hd + 0.01, 0.58);
  // Destination box over the windscreen, and the hand-lettered price card.
  k.box(k.flat, 0x101214, 0, hd - 0.34, 2.12, 2.43, 0.72, 0.09);
  k.box(k.glow, 0xffb050, 0, hd - 0.245, 2.155, 2.395, 0.67, 0.006, 1.7);
  lettering(k, k.flat, 0x7a0808, f.variant === 1 ? '40X' : '118', [0.4, 2.275, hd - 0.236], 'front', 0.15, 1, 0.17);
  lettering(k, k.flat, 0x7a0808, f.variant === 1 ? '山頂' : '旺角', [-0.27, 2.275, hd - 0.236], 'front', 0.17, 1, 0.11, 1.5);
  k.box(k.glow, 0xf0ead0, -0.7, hd - 0.075, 1.31, 1.48, 0.14, 0.006, 0.55);
  lettering(k, k.flat, 0xb01010, '6', [-0.7, 1.395, hd - 0.067], 'front', 0.11, 1, 0.18);
}
