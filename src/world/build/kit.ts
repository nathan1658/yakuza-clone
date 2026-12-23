/**
 * Local-space kit for one street item: front is local +Z, `w` runs along
 * local X. Parts land in the batch cells of the item itself, and the lights
 * it carries are collected for the light rig.
 */
import type { Furniture } from '../data/furniture';
import type { Batcher } from '../rendering/Batcher';
import type { LightSource } from '../rendering/LightRig';
import type { MatKey } from '../rendering/materials';
import type { MeshBuilder } from '../rendering/MeshBuilder';

export type LoftRing = readonly [y: number, halfWidth: number, front: number, back: number];

export class Kit {
  flat!: MeshBuilder;
  glow!: MeshBuilder;
  gloss!: MeshBuilder;
  f!: Pick<Furniture, 'x' | 'z' | 'yaw'>;
  private c = 1;
  private s = 0;

  constructor(private readonly batch: Batcher<MatKey>, readonly lights: LightSource[]) {}

  begin(f: Pick<Furniture, 'x' | 'z' | 'yaw'>): void {
    this.f = f;
    this.c = Math.cos(f.yaw);
    this.s = Math.sin(f.yaw);
    this.flat = this.batch.at('flat', f.x, f.z).data(0);
    this.glow = this.batch.at('glow', f.x, f.z).data(0);
    this.gloss = this.batch.at('gloss', f.x, f.z).data(0);
  }

  x(lx: number, lz: number): number {
    return this.f.x + lx * this.c + lz * this.s;
  }

  z(lx: number, lz: number): number {
    return this.f.z - lx * this.s + lz * this.c;
  }

  /** Box from y0 to y1 centred at local (lx, lz) with half width/depth. */
  box(m: MeshBuilder, hex: number, lx: number, lz: number, y0: number, y1: number, hw: number, hd: number, scale = 1, bottom = false): void {
    m.color(hex, scale).box(this.x(lx, lz), (y0 + y1) / 2, this.z(lx, lz), hw, (y1 - y0) / 2, hd, this.f.yaw, bottom);
  }

  cyl(hex: number, lx: number, lz: number, y0: number, y1: number, r: number, segments = 6, m = this.flat): void {
    m.color(hex).cylinder(this.x(lx, lz), this.z(lx, lz), y0, y1, r, segments);
  }

  ball(hex: number, lx: number, y: number, lz: number, r: number, squash = 1, m = this.flat, scale = 1): void {
    // Fruit-sized things get by with a coarser ball.
    m.color(hex, scale).ball(this.x(lx, lz), y, this.z(lx, lz), r, squash, r < 0.09 ? 5 : 7, r < 0.09 ? 3 : 4);
  }

  loft(m: MeshBuilder, hex: number, lx: number, lz: number, rings: readonly LoftRing[], top = true): void {
    m.color(hex).loft(this.x(lx, lz), this.z(lx, lz), this.f.yaw, rings, top);
  }

  wheel(lx: number, y: number, lz: number, r: number, half: number): void {
    this.flat.color(0x121314).wheel(this.x(lx, lz), y, this.z(lx, lz), r, half, this.f.yaw);
    this.gloss.color(0xa8acb0).wheel(this.x(lx, lz), y, this.z(lx, lz), r * 0.56, half + 0.012, this.f.yaw, 10);
  }

  /** Quad from four local points [x, y, z], counter-clockwise from the front. */
  quad(m: MeshBuilder, hex: number, pts: ReadonlyArray<readonly [number, number, number]>, scale = 1): void {
    const w = pts.map(([lx, y, lz]) => [this.x(lx, lz), y, this.z(lx, lz)] as const);
    m.color(hex, scale).quad(...w[0]!, ...w[1]!, ...w[2]!, ...w[3]!);
  }

  /** Quad with its own normals, colour already set: one facet of a curved skin (hull.ts). */
  face(m: MeshBuilder, pts: ReadonlyArray<readonly [number, number, number]>, normals: ReadonlyArray<readonly [number, number, number]>): void {
    m.facet(
      pts.map(([lx, y, lz]) => [this.x(lx, lz), y, this.z(lx, lz)] as const),
      normals.map(([nx, ny, nz]) => [nx * this.c + nz * this.s, ny, -nx * this.s + nz * this.c] as const),
    );
  }

  /** Square bar of half thickness `t` between two local points: tripod legs, trestles, stays. */
  strut(m: MeshBuilder, hex: number, a: readonly [number, number, number], b: readonly [number, number, number], t: number): void {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const l = Math.hypot(...d) || 1;
    // Any two directions square to it: the first lies flat unless the bar stands bolt upright.
    const flat = Math.hypot(d[0], d[2]);
    const u = flat > 1e-4 ? ([-d[2] / flat, 0, d[0] / flat] as const) : ([1, 0, 0] as const);
    const v = [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l] as const;
    const at = (p: readonly [number, number, number], i: number, j: number): readonly [number, number, number] =>
      [p[0] + (u[0] * i + v[0] * j) * t, p[1] + (u[1] * i + v[1] * j) * t, p[2] + (u[2] * i + v[2] * j) * t];
    for (const [i, j] of [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const) {
      this.quad(m, hex, [at(a, i, j), at(a, -j, i), at(b, -j, i), at(b, i, j)]);
    }
  }

  /** Both faces of a thin sheet (cloth, paper, canvas). */
  sheet(m: MeshBuilder, hex: number, pts: ReadonlyArray<readonly [number, number, number]>): void {
    this.quad(m, hex, pts);
    this.quad(m, hex, [pts[1]!, pts[0]!, pts[3]!, pts[2]!]);
  }

  light(lx: number, y: number, lz: number, color: number, intensity: number): void {
    this.lights.push({ x: this.x(lx, lz), y, z: this.z(lx, lz), color, intensity });
  }
}
