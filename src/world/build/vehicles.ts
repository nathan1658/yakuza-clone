/**
 * The two vehicles every Hong Kong street has: the red urban taxi with its
 * silver roof, and the cream sixteen-seater minibus with a red or green
 * roof. Lofted bodies in the gloss material so neon slides over them, lit
 * lamps and roof signs in the glow batch.
 */
import type { Furniture } from '../data/furniture';
import type { Kit } from './kit';

const GLASS = 0x0a0e14;
const CHROME = 0xb8bcc0;
const RUBBER = 0x16181a;
const HEAD = 0xfff4e0;
const TAIL = 0xff2010;
const AMBER = 0xff9a20;
const PLATE_FRONT = 0xf4f2ea;
const PLATE_BACK = 0xf0c820;
const SIDES = [-1, 1] as const;

export function taxi(k: Kit, f: Furniture): void {
  const red = [0xb81a18, 0xa81614, 0xc02420][f.variant % 3]!;
  const g = k.gloss;
  // Sill, doors swelling out to the waistline, then bonnet and boot tucked in.
  k.loft(g, RUBBER, 0, 0, [[0.2, 0.76, 2.0, -2.02], [0.32, 0.83, 2.14, -2.16]], false);
  k.loft(g, red, 0, 0, [[0.32, 0.83, 2.14, -2.16], [0.55, 0.868, 2.21, -2.2], [0.74, 0.872, 2.2, -2.2], [0.88, 0.85, 2.12, -2.13], [0.94, 0.8, 1.98, -2.02]]);
  // Glasshouse with raked screens, then the silver roof over it.
  k.loft(g, GLASS, 0, 0, [[0.93, 0.775, 1.12, -1.42], [1.34, 0.64, 0.42, -0.98]], false);
  k.loft(g, 0xc4c8cc, 0, 0, [[1.33, 0.655, 0.45, -1.01], [1.4, 0.63, 0.34, -0.9], [1.43, 0.54, 0.2, -0.76]]);
  for (const s of SIDES) {
    // Pillars, door seams, handles and mirrors.
    for (const [zb, zt] of [[1.12, 0.42], [-0.18, -0.2], [-1.42, -0.98]] as const) {
      k.quad(g, red, s > 0
        ? [[0.785, 0.93, zb + 0.05], [0.785, 0.93, zb - 0.05], [0.652, 1.34, zt - 0.05], [0.652, 1.34, zt + 0.05]]
        : [[-0.785, 0.93, zb - 0.05], [-0.785, 0.93, zb + 0.05], [-0.652, 1.34, zt + 0.05], [-0.652, 1.34, zt - 0.05]]);
    }
    for (const z of [1.0, -0.18, -1.2]) k.box(k.flat, 0x3a0808, s * 0.872, z, 0.4, 0.86, 0.004, 0.006);
    for (const z of [0.0, -1.05]) k.box(g, CHROME, s * 0.878, z, 0.73, 0.76, 0.008, 0.07);
    k.box(g, red, s * 0.9, 1.0, 0.93, 1.05, 0.09, 0.05);
    k.box(k.flat, RUBBER, s * 0.876, 0, 0.5, 0.56, 0.008, 1.85);
    for (const z of [1.38, -1.34]) k.wheel(s * 0.76, 0.3, z, 0.3, 0.1);
    // Lamps: headlight, indicator, tail cluster.
    k.box(k.glow, HEAD, s * 0.6, 2.2, 0.6, 0.74, 0.16, 0.012, 3.4);
    k.box(k.glow, AMBER, s * 0.79, 2.17, 0.6, 0.74, 0.03, 0.02, 0.9);
    k.box(k.glow, TAIL, s * 0.62, -2.2, 0.64, 0.8, 0.2, 0.012, 1.5);
  }
  k.box(k.flat, 0x101214, 0, 2.2, 0.58, 0.74, 0.4, 0.012);
  for (let i = 0; i < 3; i++) k.box(g, CHROME, 0, 2.214, 0.61 + i * 0.045, 0.622 + i * 0.045, 0.39, 0.004);
  for (const e of SIDES) k.box(g, CHROME, 0, e * 2.21, 0.34, 0.45, 0.84, 0.05);
  k.box(k.glow, PLATE_FRONT, 0, 2.27, 0.36, 0.46, 0.25, 0.006, 0.55);
  k.box(k.glow, PLATE_BACK, 0, -2.27, 0.48, 0.58, 0.25, 0.006, 0.55);
  // Roof sign and the lit "for hire" flag behind the windscreen.
  k.box(k.glow, 0xfff2c0, 0, -0.1, 1.45, 1.58, 0.24, 0.085, 2.4);
  k.box(k.flat, 0x202224, 0, -0.1, 1.42, 1.455, 0.26, 0.1);
  k.box(k.glow, 0xff3828, -0.36, 0.78, 1.0, 1.08, 0.1, 0.01, 2.2);
}

export function minibus(k: Kit, f: Furniture): void {
  const g = k.gloss;
  const roof = f.variant === 1 ? 0x1c7f3c : 0xb42020;
  const cream = 0xe8dfc0;
  const hd = f.d / 2;
  k.loft(g, RUBBER, 0, 0, [[0.24, 0.98, hd - 0.12, -hd + 0.12], [0.4, 1.04, hd - 0.02, -hd + 0.02]], false);
  k.loft(g, cream, 0, 0, [[0.4, 1.04, hd - 0.02, -hd + 0.02], [0.8, 1.08, hd, -hd], [1.28, 1.075, hd - 0.04, -hd + 0.02]], false);
  k.loft(g, GLASS, 0, 0, [[1.28, 1.07, hd - 0.05, -hd + 0.03], [2.12, 1.02, hd - 0.32, -hd + 0.1]], false);
  k.loft(g, roof, 0, 0, [[2.1, 1.035, hd - 0.28, -hd + 0.07], [2.36, 1.03, hd - 0.36, -hd + 0.1], [2.54, 0.94, hd - 0.55, -hd + 0.25], [2.58, 0.8, hd - 0.75, -hd + 0.45]]);
  for (const s of SIDES) {
    for (let i = 0; i <= 6; i++) {
      const z = -hd + 0.32 + i * ((f.d - 1.15) / 6);
      k.quad(g, cream, s > 0
        ? [[1.082, 1.26, z + 0.05], [1.082, 1.26, z - 0.05], [1.032, 2.13, z - 0.05], [1.032, 2.13, z + 0.05]]
        : [[-1.082, 1.26, z - 0.05], [-1.082, 1.26, z + 0.05], [-1.032, 2.13, z + 0.05], [-1.032, 2.13, z - 0.05]]);
    }
    k.box(g, roof, s * 1.08, 0, 1.0, 1.08, 0.008, hd - 0.1);
    k.box(k.flat, RUBBER, s * 1.085, 0, 0.62, 0.68, 0.01, hd - 0.3);
    for (const z of [hd - 1.25, -hd + 1.45]) k.wheel(s * 0.95, 0.4, z, 0.4, 0.13);
    k.box(g, 0x202224, s * 1.24, hd - 0.12, 1.3, 1.62, 0.06, 0.03);
    k.box(k.flat, 0x202224, s * 1.13, hd - 0.12, 1.55, 1.58, 0.1, 0.012);
    k.box(k.glow, HEAD, s * 0.78, hd + 0.002, 0.66, 0.84, 0.15, 0.012, 3.4);
    k.box(k.glow, AMBER, s * 0.98, hd - 0.01, 0.66, 0.84, 0.03, 0.02, 0.9);
    k.box(k.glow, TAIL, s * 0.86, -hd - 0.002, 0.7, 0.98, 0.1, 0.012, 1.4);
  }
  // The saloon's own light behind the side windows, seat backs standing dark against it.
  const pitch = (f.d - 1.15) / 6;
  for (const s of SIDES) {
    for (let i = 0; i < 6; i++) {
      const z0 = -hd + 0.4 + i * pitch;
      const z1 = z0 + pitch - 0.16;
      k.quad(k.glow, 0xdfe8c8, s > 0
        ? [[1.066, 1.58, z1], [1.066, 1.58, z0], [1.034, 2.06, z0], [1.034, 2.06, z1]]
        : [[-1.066, 1.58, z0], [-1.066, 1.58, z1], [-1.034, 2.06, z1], [-1.034, 2.06, z0]], 0.42);
    }
  }
  k.box(g, CHROME, 0, hd + 0.02, 0.36, 0.5, 1.0, 0.05);
  k.box(k.glow, PLATE_FRONT, 0, hd + 0.075, 0.38, 0.48, 0.25, 0.006, 0.55);
  k.box(k.glow, PLATE_BACK, 0, -hd - 0.012, 0.52, 0.62, 0.25, 0.006, 0.55);
  // Destination box over the windscreen and the hand-lettered price card.
  k.box(k.flat, 0x101214, 0, hd - 0.3, 2.14, 2.42, 0.74, 0.06);
  k.box(k.glow, 0xffb050, 0, hd - 0.235, 2.18, 2.38, 0.68, 0.006, 2.2);
  k.box(k.glow, 0xf0ead0, -0.7, hd - 0.12, 1.36, 1.56, 0.16, 0.006, 0.6);
}
