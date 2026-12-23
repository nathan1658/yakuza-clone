/**
 * The street cat: one skinned mesh over a small skeleton, swept from rings
 * like the people are, painted per vertex (tabby bars, socks, bib). Authored
 * standing, nose towards +Z, a little over life size so it reads from the
 * street camera.
 */
import {
  Bone, BufferGeometry, Color, Float32BufferAttribute, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Skeleton,
  SkinnedMesh, SphereGeometry, Uint16BufferAttribute, Vector3, type Texture,
} from 'three';

export const CAT_BONES = [
  'pelvis', 'spine', 'chest', 'neck', 'head',
  'tail0', 'tail1', 'tail2', 'tail3',
  'armL', 'wristL', 'armR', 'wristR',
  'thighL', 'shankL', 'hockL', 'thighR', 'shankR', 'hockR',
] as const;
export type CatBone = (typeof CAT_BONES)[number];

type V3 = readonly [number, number, number];

/** Side-view joints (y, z); limbs sit `X` to either side. */
export const JOINT = {
  pelvis: [0.235, -0.135], spine: [0.245, -0.02], chest: [0.235, 0.09], neck: [0.27, 0.155], head: [0.335, 0.215],
  tail0: [0.25, -0.2], tail1: [0.235, -0.28], tail2: [0.225, -0.36], tail3: [0.235, -0.44],
  arm: [0.205, 0.12], wrist: [0.105, 0.118],
  thigh: [0.215, -0.14], shank: [0.125, -0.105], hock: [0.066, -0.185],
} as const;
/** The very end of the tail (y, z). */
export const TAIL_TIP = [0.252, -0.51] as const;
const X = { arm: 0.047, leg: 0.052 } as const;

const PARENT: Readonly<Record<CatBone, CatBone | null>> = {
  pelvis: null, spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck',
  tail0: 'pelvis', tail1: 'tail0', tail2: 'tail1', tail3: 'tail2',
  armL: 'chest', wristL: 'armL', armR: 'chest', wristR: 'armR',
  thighL: 'pelvis', shankL: 'thighL', hockL: 'shankL', thighR: 'pelvis', shankR: 'thighR', hockR: 'shankR',
};

/** Rest position of a joint, model space. */
export function restOf(b: CatBone): Vector3 {
  const side = b.endsWith('L') ? 1 : b.endsWith('R') ? -1 : 0;
  const base = (side ? b.slice(0, -1) : b) as keyof typeof JOINT;
  const [y, z] = JOINT[base];
  return new Vector3(side * (base === 'arm' || base === 'wrist' ? X.arm : X.leg), y, z);
}

interface Coat {
  readonly fur: number;
  readonly bars: number | null;
  /** Bib, socks, muzzle and belly. */
  readonly pale: number;
  /** How far up the pale parts reach: 0 none, 1 a proper dinner jacket. */
  readonly bib: number;
  /** How well it eats: 1 is a lean stray. */
  readonly girth: number;
  readonly nose: number;
  readonly eye: number;
}

const COATS: readonly Coat[] = [
  { fur: 0xd98630, bars: 0x9a4a14, pale: 0xf6e4c4, bib: 0.8, girth: 1.24, nose: 0xd87a70, eye: 0x9fc83a },
  { fur: 0x17161a, bars: null, pale: 0x17161a, bib: 0, girth: 1, nose: 0x201c20, eye: 0xe0b828 },
  { fur: 0x807a70, bars: 0x35322e, pale: 0xb8b0a2, bib: 0.5, girth: 0.95, nose: 0xa8605a, eye: 0x8fc060 },
  { fur: 0x1b1a1e, bars: null, pale: 0xf0ece4, bib: 1, girth: 1.06, nose: 0xd88a84, eye: 0x7fd0a0 },
];

type Weights = readonly (readonly [CatBone, number])[];

interface Ring {
  /** Centre (x, y, z), half width across, half depth along the normal of the path. */
  readonly c: V3;
  readonly w: number;
  readonly d: number;
  readonly skin: Weights;
}

type PaintFn = (p: V3, around: number, along: number) => number;

class Builder {
  readonly pos: number[] = [];
  readonly col: number[] = [];
  readonly skI: number[] = [];
  readonly skW: number[] = [];
  readonly idx: number[] = [];
  private readonly c = new Color();

  vertex(p: V3, hex: number, skin: Weights): number {
    this.pos.push(...p);
    this.c.setHex(hex);
    this.col.push(this.c.r, this.c.g, this.c.b);
    const total = skin.reduce((n, s) => n + s[1], 0);
    for (let i = 0; i < 4; i++) {
      this.skI.push(skin[i] ? CAT_BONES.indexOf(skin[i]![0]) : 0);
      this.skW.push(skin[i] ? skin[i]![1] / total : 0);
    }
    return this.pos.length / 3 - 1;
  }

  /** A tube through rings lying in side view, domed shut at both ends. */
  tube(rings: readonly Ring[], sides: number, paint: PaintFn, sub = 3): void {
    const rs = smooth(rings, sub);
    const rows: number[][] = [];
    rs.forEach((r, i) => {
      const a = rs[Math.max(0, i - 1)]!.c;
      const b = rs[Math.min(rs.length - 1, i + 1)]!.c;
      const l = Math.hypot(b[1] - a[1], b[2] - a[2]) || 1;
      const n: V3 = [0, (b[2] - a[2]) / l, -(b[1] - a[1]) / l];
      const row: number[] = [];
      for (let k = 0; k < sides; k++) {
        const t = (k / sides) * Math.PI * 2;
        const [s, c] = [Math.sin(t) * r.w, Math.cos(t) * r.d];
        const p: V3 = [r.c[0] + s, r.c[1] + n[1] * c, r.c[2] + n[2] * c];
        row.push(this.vertex(p, paint(p, t, i / (rs.length - 1)), r.skin));
      }
      rows.push(row);
    });
    for (let i = 0; i < rows.length - 1; i++) this.strip(rows[i]!, rows[i + 1]!);
    for (const [end, inner] of [[0, 1], [rs.length - 1, rs.length - 2]] as const) {
      const r = rs[end]!;
      const o = rs[inner]!.c;
      const l = Math.hypot(r.c[1] - o[1], r.c[2] - o[2]) || 1;
      const k = Math.min(r.w, r.d) * 0.55;
      const tip: V3 = [r.c[0], r.c[1] + ((r.c[1] - o[1]) / l) * k, r.c[2] + ((r.c[2] - o[2]) / l) * k];
      const v = this.vertex(tip, paint(tip, 0, end ? 1 : 0), r.skin);
      const row = rows[end]!;
      for (let j = 0; j < sides; j++) {
        const [p, q] = [row[j]!, row[(j + 1) % sides]!];
        if (end) this.idx.push(p, q, v);
        else this.idx.push(q, p, v);
      }
    }
  }

  private strip(a: readonly number[], b: readonly number[]): void {
    for (let k = 0; k < a.length; k++) {
      const k1 = (k + 1) % a.length;
      this.idx.push(a[k]!, a[k1]!, b[k1]!, a[k]!, b[k1]!, b[k]!);
    }
  }

  /** A ball pushed out of shape by `form`, about `c`. */
  ball(c: V3, r: V3, seg: number, form: (d: V3) => V3, paint: (p: V3, d: V3) => number, skin: Weights): void {
    const rows: number[][] = [];
    for (let i = 0; i <= seg; i++) {
      const phi = (i / seg) * Math.PI;
      const row: number[] = [];
      for (let k = 0; k < seg * 2; k++) {
        const t = (k / (seg * 2)) * Math.PI * 2;
        const d: V3 = [Math.sin(phi) * Math.sin(t), Math.cos(phi), Math.sin(phi) * Math.cos(t)];
        const f = form(d);
        const p: V3 = [c[0] + f[0] * r[0], c[1] + f[1] * r[1], c[2] + f[2] * r[2]];
        row.push(this.vertex(p, paint(p, d), skin));
      }
      rows.push(row);
    }
    for (let i = 0; i < seg; i++) this.strip(rows[i + 1]!, rows[i]!);
  }

  tri(a: V3, b: V3, c: V3, hex: number, skin: Weights): void {
    const i = this.vertex(a, hex, skin);
    this.vertex(b, hex, skin);
    this.vertex(c, hex, skin);
    this.idx.push(i, i + 1, i + 2);
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new Uint16BufferAttribute(this.skI, 4));
    g.setAttribute('skinWeight', new Float32BufferAttribute(this.skW, 4));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

/**
 * Fur scatters: tipped towards the sky, the chin and the belly do not go
 * black under a street lamp. After the skinning, or a folded leg would carry
 * its patch of sky round with it.
 */
function furry(m: MeshStandardMaterial): MeshStandardMaterial {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <skinnormal_vertex>',
      '#include <skinnormal_vertex>\nobjectNormal = normalize(objectNormal + vec3(0.0, 0.45, 0.0));',
    );
  };
  m.customProgramCacheKey = () => 'cat-fur';
  return m;
}

/** Catmull-Rom between rings, so a dozen of them make a smooth back. */
function smooth(rings: readonly Ring[], sub: number): Ring[] {
  const out: Ring[] = [];
  const at = (a: number, b: number, c: number, d: number, t: number): number =>
    0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < rings.length - 1; i++) {
    const [p, q, r, s] = [rings[Math.max(0, i - 1)]!, rings[i]!, rings[i + 1]!, rings[Math.min(rings.length - 1, i + 2)]!];
    for (let k = 0; k < sub; k++) {
      const t = k / sub;
      const v = (f: (g: Ring) => number): number => at(f(p), f(q), f(r), f(s), t);
      const skin: [CatBone, number][] = [];
      for (const [b, w] of q.skin) skin.push([b, w * (1 - t)]);
      for (const [b, w] of r.skin) {
        const have = skin.find((e) => e[0] === b);
        if (have) have[1] += w * t;
        else skin.push([b, w * t]);
      }
      skin.sort((a, b) => b[1] - a[1]);
      out.push({ c: [v((g) => g.c[0]), v((g) => g.c[1]), v((g) => g.c[2])], w: v((g) => g.w), d: v((g) => g.d), skin: skin.slice(0, 4) });
    }
  }
  out.push(rings.at(-1)!);
  return out;
}

const mix = (a: number, b: number, t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  const ch = (s: number): number => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};
const step = (lo: number, hi: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};
const HEAD: V3 = [0, 0.345, 0.238];

function geometry(coat: Coat): BufferGeometry {
  const b = new Builder();
  const barred = (hex: number, s: number, amount = 1): number =>
    coat.bars === null ? hex : mix(hex, coat.bars, step(0.35, 0.85, s) * amount);
  const { bib, girth } = coat;
  // Weight goes on the belly, less on the ribs, none on the neck.
  const fat = (z: number): number => 1 + (girth - 1) * Math.exp(-(((z + 0.05) / 0.12) ** 2));

  // Trunk: haunches, a belly that has met a lot of fish balls, ribs, neck.
  const lean: readonly Ring[] = [
    { c: [0, 0.232, -0.205], w: 0.036, d: 0.04, skin: [['pelvis', 1]] },
    { c: [0, 0.226, -0.165], w: 0.072, d: 0.075, skin: [['pelvis', 1]] },
    { c: [0, 0.222, -0.105], w: 0.083, d: 0.086, skin: [['pelvis', 0.8], ['spine', 0.2]] },
    { c: [0, 0.216, -0.03], w: 0.083, d: 0.087, skin: [['pelvis', 0.35], ['spine', 0.65]] },
    { c: [0, 0.217, 0.045], w: 0.077, d: 0.082, skin: [['spine', 0.6], ['chest', 0.4]] },
    { c: [0, 0.226, 0.105], w: 0.07, d: 0.077, skin: [['chest', 1]] },
    { c: [0, 0.25, 0.15], w: 0.058, d: 0.063, skin: [['chest', 0.6], ['neck', 0.4]] },
    { c: [0, 0.29, 0.183], w: 0.05, d: 0.052, skin: [['neck', 0.9], ['chest', 0.1]] },
    { c: [0, 0.325, 0.212], w: 0.045, d: 0.045, skin: [['neck', 0.3], ['head', 0.7]] },
  ];
  b.tube(lean.map((r) => ({ ...r, c: [r.c[0], r.c[1] - (fat(r.c[2]) - 1) * 0.03, r.c[2]] as const, w: r.w * fat(r.c[2]), d: r.d * fat(r.c[2]) })), 18, (p, a) => {
    const top = Math.cos(a);
    const bars = Math.sin(p[2] * 88 + Math.sin(p[0] * 60) * 0.7 + top * 0.6) * 0.5 + 0.5;
    const spine = step(0.9, 0.99, top);
    const coatHex = barred(coat.fur, Math.max(bars * step(-0.5, 0.2, top), spine), 0.9);
    const under = step(-0.35, -0.85, top) + step(0.09, 0.15, p[2]) * step(0.25, -0.3, top);
    return mix(coatHex, coat.pale, Math.min(1, under) * bib);
  });

  // Tail: ringed, dark at the tip.
  b.tube([
    { c: [0, 0.252, -0.185], w: 0.026, d: 0.026, skin: [['tail0', 0.6], ['pelvis', 0.4]] },
    { c: [0, 0.243, -0.235], w: 0.023, d: 0.023, skin: [['tail0', 1]] },
    { c: [0, 0.23, -0.32], w: 0.021, d: 0.021, skin: [['tail1', 1]] },
    { c: [0, 0.228, -0.4], w: 0.02, d: 0.02, skin: [['tail2', 1]] },
    { c: [0, 0.24, -0.47], w: 0.018, d: 0.018, skin: [['tail3', 1]] },
    { c: [0, 0.252, -0.51], w: 0.011, d: 0.011, skin: [['tail3', 1]] },
  ], 10, (p, _a, t) => (coat.bars === null ? coat.fur : mix(barred(coat.fur, Math.sin(p[2] * 120) * 0.5 + 0.5), coat.bars, step(0.86, 0.95, t))), 4);

  for (const [side, s] of [['L', 1], ['R', -1]] as const) {
    const arm: CatBone = `arm${side}`;
    const wrist: CatBone = `wrist${side}`;
    const sock = (p: V3, hex: number): number => mix(hex, coat.pale, step(0.085, 0.055, p[1]) * (bib > 0.3 ? 1 : 0));
    b.tube([
      // Wholly the leg's own from the top: rings shared with the chest crumple when it folds.
      { c: [s * 0.03, 0.246, 0.106], w: 0.012, d: 0.018, skin: [[arm, 1]] },
      { c: [s * 0.04, 0.216, 0.113], w: 0.026, d: 0.036, skin: [[arm, 1]] },
      { c: [s * 0.045, 0.172, 0.119], w: 0.025, d: 0.032, skin: [[arm, 1]] },
      { c: [s * 0.047, 0.115, 0.118], w: 0.0195, d: 0.022, skin: [[arm, 0.6], [wrist, 0.4]] },
      { c: [s * 0.047, 0.06, 0.12], w: 0.018, d: 0.019, skin: [[wrist, 1]] },
      { c: [s * 0.047, 0.026, 0.126], w: 0.02, d: 0.022, skin: [[wrist, 1]] },
      { c: [s * 0.047, 0.013, 0.145], w: 0.023, d: 0.0125, skin: [[wrist, 1]] },
      { c: [s * 0.047, 0.012, 0.163], w: 0.017, d: 0.01, skin: [[wrist, 1]] },
    ], 10, (p) => sock(p, barred(coat.fur, Math.sin(p[1] * 130) * 0.5 + 0.5, step(0.07, 0.11, p[1]))));
    const [thigh, shank, hock] = [`thigh${side}`, `shank${side}`, `hock${side}`] as [CatBone, CatBone, CatBone];
    b.tube([
      { c: [s * 0.036, 0.262, -0.146], w: 0.014, d: 0.03, skin: [[thigh, 1]] },
      { c: [s * 0.047, 0.232, -0.142], w: 0.034, d: 0.057, skin: [[thigh, 1]] },
      { c: [s * 0.055, 0.186, -0.13], w: 0.036, d: 0.057, skin: [[thigh, 1]] },
      { c: [s * 0.056, 0.13, -0.118], w: 0.027, d: 0.036, skin: [[thigh, 0.6], [shank, 0.4]] },
      { c: [s * 0.054, 0.093, -0.15], w: 0.02, d: 0.024, skin: [[shank, 1]] },
      { c: [s * 0.052, 0.062, -0.182], w: 0.0165, d: 0.0175, skin: [[shank, 0.4], [hock, 0.6]] },
      { c: [s * 0.052, 0.03, -0.177], w: 0.0175, d: 0.0175, skin: [[hock, 1]] },
      { c: [s * 0.052, 0.014, -0.16], w: 0.022, d: 0.0135, skin: [[hock, 1]] },
      { c: [s * 0.052, 0.012, -0.135], w: 0.018, d: 0.0105, skin: [[hock, 1]] },
    ], 10, (p) => sock(p, barred(coat.fur, Math.sin(p[1] * 105 + p[2] * 30) * 0.5 + 0.5, step(0.05, 0.1, p[1]))));
  }
  head(b, coat, barred);
  return b.build();
}

/** Round skull, cheeks, a short muzzle, two ears with pink insides, whiskers. */
function head(b: Builder, coat: Coat, barred: (hex: number, s: number, amount?: number) => number): void {
  const skin: Weights = [['head', 1]];
  b.ball(HEAD, [0.064, 0.055, 0.057], 14, (d) => {
    const front = Math.max(0, d[2]);
    const muzzle = front ** 5 * step(0.35, -0.25, d[1]) * step(-0.85, -0.3, d[1]);
    const cheek = step(0.25, -0.25, d[1]) * step(0.4, 0.8, Math.abs(d[0])) * 0.13;
    const flat = front ** 3 * step(-0.1, 0.4, d[1]) * 0.16;
    return [d[0] * (1 + cheek - muzzle * 0.1), d[1] * (1 - 0.06 * front), d[2] * (1 - flat) + muzzle * 0.36];
  }, (p, d) => {
    const x = p[0] - HEAD[0];
    // The M on a tabby's forehead, and the stripe out of the corner of each eye.
    const brow = d[2] > -0.6 && d[1] > 0.3 ? Math.cos(x * 190) * 0.5 + 0.5 : 0;
    const temple = Math.abs(d[0]) > 0.6 ? Math.sin(d[1] * 13 + 1) * 0.5 + 0.5 : 0;
    const muzzle = step(0.72, 0.9, d[2]) * step(0.12, -0.12, d[1]) + step(-0.45, -0.8, d[1]) * step(-0.2, 0.3, d[2]);
    const blaze = coat.bib >= 1 ? step(0.02, 0.008, Math.abs(x)) * step(0.3, 0.8, d[2]) : 0;
    return mix(barred(coat.fur, Math.max(brow, temple), 0.85), coat.pale, Math.min(1, Math.max(muzzle, blaze)) * (coat.bib > 0 ? 1 : 0));
  }, skin);
  const nose: V3 = [0, HEAD[1] - 0.008, HEAD[2] + 0.0745];
  b.ball(nose, [0.0085, 0.006, 0.006], 5, (d) => d, () => coat.nose, skin);
  for (const s of [1, -1]) {
    // Ears: a bent shell, fur outside and skin inside.
    const [inB, outB, tip]: [V3, V3, V3] = [[s * 0.014, HEAD[1] + 0.046, HEAD[2] + 0.006], [s * 0.06, HEAD[1] + 0.02, HEAD[2] - 0.006], [s * 0.05, HEAD[1] + 0.084, HEAD[2] + 0.004]];
    const back: V3 = [s * 0.036, HEAD[1] + 0.04, HEAD[2] - 0.026];
    const wind = (p: V3, q: V3, r: V3, hex: number): void => (s > 0 ? b.tri(p, q, r, hex, skin) : b.tri(p, r, q, hex, skin));
    wind(inB, tip, back, barred(coat.fur, 0.3));
    wind(back, tip, outB, barred(coat.fur, 0.5));
    const lift = (p: V3): V3 => [p[0], p[1] + 0.002, p[2] + 0.001];
    wind(lift(inB), lift(outB), lift(tip), mix(coat.nose, coat.fur, 0.35));
    for (const [dy, dz] of [[0.002, 0.004], [-0.004, 0], [-0.01, -0.004]] as const) {
      const root: V3 = [s * 0.018, HEAD[1] - 0.016 + dy * 0.4, HEAD[2] + 0.062];
      const end: V3 = [s * 0.088, HEAD[1] - 0.012 + dy * 3.4, HEAD[2] + 0.05 + dz * 3];
      const thick: V3 = [root[0], root[1] + 0.0012, root[2]];
      b.tri(root, end, thick, 0xf4f0e8, skin);
      b.tri(thick, end, root, 0xf4f0e8, skin);
    }
  }
}

const geometries = new Map<number, BufferGeometry>();
const eyeball = new SphereGeometry(0.0132, 12, 10);
{
  // Slit pupil painted on the ball, looking down its +Z.
  const p = eyeball.getAttribute('position');
  const c: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const slit = Math.abs(p.getX(i)) < 0.0026 && p.getZ(i) > 0.006 && Math.abs(p.getY(i)) < 0.0098;
    c.push(...(slit ? [0.01, 0.01, 0.01] : [1, 1, 1]));
  }
  eyeball.setAttribute('color', new Float32BufferAttribute(c, 3));
}

export interface CatModel {
  readonly mesh: SkinnedMesh;
  readonly bones: Readonly<Record<CatBone, Bone>>;
  readonly lids: readonly Mesh[];
  dispose(): void;
}

export function buildCat(coatIndex: number, env: Texture | null): CatModel {
  const n = ((coatIndex % COATS.length) + COATS.length) % COATS.length;
  const coat = COATS[n]!;
  let g = geometries.get(n);
  if (!g) geometries.set(n, (g = geometry(coat)));
  const material = furry(new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, envMap: env, envMapIntensity: 0.7 }));
  const mesh = new SkinnedMesh(g, material);
  mesh.name = 'cat';
  const bones = {} as Record<CatBone, Bone>;
  for (const name of CAT_BONES) {
    const bone = new Bone();
    bone.name = name;
    const parent = PARENT[name];
    const at = restOf(name);
    if (parent) {
      bone.position.copy(at).sub(restOf(parent));
      bones[parent].add(bone);
    } else {
      bone.position.copy(at);
      mesh.add(bone);
    }
    bones[name] = bone;
  }
  mesh.bind(new Skeleton(CAT_BONES.map((b) => bones[b]), CAT_BONES.map((b) => new Matrix4().makeTranslation(restOf(b).negate()))), new Matrix4());
  // Skinned bounds follow the bones; the body never leaves this box.
  mesh.frustumCulled = false;
  // Eyes catch any light behind you: brighter than the street, so they are the first thing you see of it.
  const iris = new MeshBasicMaterial({ vertexColors: true, color: new Color(coat.eye).multiplyScalar(1.5) });
  const lidMat = new MeshStandardMaterial({ color: coat.fur, roughness: 0.8 });
  const lids: Mesh[] = [];
  const headRest = restOf('head');
  for (const s of [1, -1]) {
    const eye = new Mesh(eyeball, iris);
    eye.position.set(s * 0.0265, HEAD[1] + 0.009, HEAD[2] + 0.041).sub(headRest);
    eye.rotation.y = s * 0.32;
    const lid = new Mesh(eyeball, lidMat);
    lid.scale.setScalar(1.12);
    lid.visible = false;
    eye.add(lid);
    lids.push(lid);
    bones.head.add(eye);
  }
  return {
    mesh,
    bones,
    lids,
    dispose() {
      mesh.skeleton.dispose();
      material.dispose();
      iris.dispose();
      lidMat.dispose();
    },
  };
}
