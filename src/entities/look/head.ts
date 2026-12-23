/**
 * The head. Its outline is two profile curves over height (how wide, how far
 * forward) instead of an egg, so the forehead, lips and chin stand on one
 * plumb line and the jaw has an edge; soft blobs then model brow, sockets,
 * cheekbones and muzzle. Head.surf() is that skull, and hair, caps, glasses
 * and headbands are built on it, so they all sit on the same shape.
 *
 * build() draws it on a grid that is finest round eyes, nose and mouth and
 * sculpts the nose and the creases of the face into it. Each vertex also
 * says how it follows the jaw, the eyelids, the brows and the gaze (Paint.face),
 * which the character shader animates (rig/FaceAnimator.ts drives it).
 */
import type { Look } from './body';
import {
  add, blend, cross, dot, KIND, lerp, luma, MeshBuilder, norm, paint, rigid, scale, smooth, sub, tint,
  type FaceWeights, type P, type Paint, type Ring, type V,
} from './MeshBuilder';

/** What makes one face different from the next. Factors are 1 for an ordinary face. */
export interface FaceShape {
  width?: number;
  /** Width of the lower face. */
  jaw?: number;
  /** How far the chin comes forward and down. */
  chin?: number;
  /** Full cheeks (over 1) or hollow ones. */
  cheeks?: number;
  cheekbones?: number;
  nose?: number;
  noseWidth?: number;
  eyes?: number;
  /** Radians the outer corner of the eye is raised. */
  tilt?: number;
  brows?: number;
  /** Radians the brows slope down to the nose: over 0 looks stern. */
  frown?: number;
  lips?: number;
  /** 0 smooth .. 1 deeply lined. */
  age?: number;
  hair?: 'moustache' | 'goatee' | 'stubble' | 'beard';
  lipstick?: number;
  /** A knife scar down the left cheek. */
  scar?: boolean;
}

/** Skull radii and centre offset from the head joint (reference metres). */
const HEAD_R: P = [0.0785, 0.117, 0.099];
export const HEAD_C: P = [0, 0.108, 0.006];

type Knot = readonly [x: number, y: number];

/** Smooth curve through knots given in descending x (Hermite with finite-difference tangents), flat outside. */
function curve(knots: readonly Knot[]): (x: number) => number {
  const n = knots.length;
  const m = knots.map((_k, i) => {
    const a = knots[Math.max(0, i - 1)];
    const b = knots[Math.min(n - 1, i + 1)];
    return i === 0 || i === n - 1 ? 0 : (b[1] - a[1]) / (b[0] - a[0]);
  });
  return (x) => {
    if (x >= knots[0][0]) return knots[0][1];
    for (let i = 1; i < n; i++) {
      const [x1, y1] = knots[i];
      if (x < x1) continue;
      const [x0, y0] = knots[i - 1];
      const h = x1 - x0;
      const t = (x - x0) / h;
      const t2 = t * t;
      const t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[i - 1] + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * h * m[i];
    }
    return knots[n - 1][1];
  };
}

/** Width and forward reach by height, as multiples of the plain ellipsoid. */
const WIDE_M = curve([[0.05, 1], [0.02, 0.985], [0, 0.955], [-0.015, 0.93], [-0.03, 0.905], [-0.045, 0.882], [-0.06, 0.855], [-0.075, 0.84], [-0.09, 0.855], [-0.1, 0.87], [-0.117, 0.86]]);
const WIDE_F = curve([[0.05, 1], [0.02, 0.985], [0, 0.95], [-0.015, 0.92], [-0.03, 0.885], [-0.045, 0.85], [-0.06, 0.82], [-0.075, 0.805], [-0.09, 0.81], [-0.1, 0.83], [-0.117, 0.82]]);
const DEEP_M = curve([[0.08, 1.02], [0.06, 1.02], [0.045, 1.01], [0.03, 0.99], [0.015, 0.952], [0, 0.936], [-0.015, 0.946], [-0.03, 0.975], [-0.045, 1.022], [-0.06, 1.075], [-0.075, 1.17], [-0.09, 1.375], [-0.1, 1.6], [-0.108, 1.8], [-0.117, 2]]);
const DEEP_F = curve([[0.08, 1.03], [0.06, 1.035], [0.045, 1.02], [0.03, 0.985], [0.015, 0.95], [0, 0.934], [-0.015, 0.943], [-0.03, 0.97], [-0.045, 1.018], [-0.06, 1.066], [-0.075, 1.15], [-0.09, 1.32], [-0.1, 1.5], [-0.108, 1.66], [-0.117, 1.8]]);

interface Blob {
  c: P;
  s: P;
  a: number;
}

const EYE_X = 0.0322;
const EYE_Y = 0.008;
const EYE_R = 0.0149;
/** The eyeball's centre this far under the floor of the socket. */
const EYE_SINK = 0.0048;
const MOUTH_Y = -0.0505;
/** Hinge of the jaw, relative to the skull centre. */
export const JAW_HINGE: P = [0, -0.012, 0.004];

const EYE_WHITE = 0xf1ece4;
const MOUTH = 0x2a0d0c;
const TEETH = 0xe8e0d2;
const NO_FACE: FaceWeights = [0, 0, 0, 0];

/** The bridge, tip and base of the nose: how far it stands out of the face and its half width, by height. */
const NOSE_OUT = curve([[0.026, 0], [0.017, 0.0018], [0.007, 0.0048], [-0.003, 0.009], [-0.011, 0.0134], [-0.0175, 0.0168], [-0.0218, 0.0168], [-0.0256, 0.0126], [-0.0287, 0.0052], [-0.0315, 0]]);
const NOSE_WIDE = curve([[0.026, 0.0085], [0.017, 0.0068], [0.007, 0.0066], [-0.003, 0.0073], [-0.011, 0.0084], [-0.0175, 0.0096], [-0.0218, 0.0098], [-0.0256, 0.009], [-0.0315, 0.0075]]);

const gauss = (x: number, s: number): number => Math.exp(-(x / s) * (x / s));

/** Distance from (x, y) to a segment. */
function toSegment(x: number, y: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}

export class Head {
  /** Skull centre in rig space (reference metres). */
  readonly c: V;
  readonly skin: Paint;
  /** Centre of the character's left eye, relative to the skull centre. */
  readonly eye: V;
  /** How far round the eyeball the upper lid travels to close (radians). */
  readonly lidTravel: number;
  private readonly blobs: readonly Blob[];
  private readonly f: Required<Omit<FaceShape, 'hair' | 'lipstick' | 'scar'>>;

  constructor(private readonly b: MeshBuilder, private readonly look: Look) {
    const s = look.face ?? {};
    const heavy = look.build === 'heavy';
    this.f = {
      width: s.width ?? 1, jaw: s.jaw ?? (heavy ? 1.08 : 1), chin: s.chin ?? 1, cheeks: s.cheeks ?? (heavy ? 1.8 : 1),
      cheekbones: s.cheekbones ?? 1, nose: s.nose ?? 1, noseWidth: s.noseWidth ?? 1, eyes: s.eyes ?? 1, tilt: s.tilt ?? 0.06,
      brows: s.brows ?? 1, frown: s.frown ?? 0, lips: s.lips ?? 1, age: s.age ?? 0,
    };
    this.c = b.at('head', HEAD_C[0], HEAD_C[1], HEAD_C[2]);
    this.blobs = this.makeBlobs();
    const socket = sub(this.face(EYE_X, EYE_Y).p, this.c);
    this.eye = [socket[0], socket[1], socket[2] - EYE_SINK];
    this.lidTravel = this.slit().open - this.slit().under - 0.03;
    this.skin = paint(look.skinTone, KIND.skin, 0.5, 0, { colorAt: this.complexion(), face: (p) => this.follow(p) });
  }

  /** Rig-space point on the skull at polar `th` (from +Y) and azimuth `ph` (0 front, PI/2 left), `grow` out along the normal. */
  surf(th: number, ph: number, grow = 0): V {
    return add(this.c, this.local(th, ph, grow));
  }

  normal(th: number, ph: number): V {
    const e = 1e-3;
    const dt = sub(this.local(th + e, ph, 0), this.local(th - e, ph, 0));
    const dp = sub(this.local(th, ph + e, 0), this.local(th, ph - e, 0));
    let n = norm(cross(dp, dt));
    const base = this.local(th, ph, 0);
    if (dot(n, base) < 0) n = scale(n, -1);
    // Degenerate at the poles: fall back to the radial direction.
    return Math.abs(Math.sin(th)) < 1e-2 ? norm(base) : n;
  }

  /** Point on the face at head-local (x, y), pushed `out` along the surface normal, with that normal. */
  face(x: number, y: number, out = 0): { p: V; n: V; th: number; ph: number } {
    const [rx, ry] = HEAD_R;
    let th = Math.acos(Math.min(0.99, Math.max(-0.99, y / ry)));
    let ph = Math.asin(Math.min(0.95, Math.max(-0.95, x / (rx * this.wide(y) * Math.sin(th)))));
    for (let i = 0; i < 7; i++) {
      const p = this.local(th, ph, 0);
      th += Math.max(-0.1, Math.min(0.1, (p[1] - y) / (ry * Math.sin(th))));
      ph += Math.max(-0.2, Math.min(0.2, (x - p[0]) / (rx * this.wide(y) * Math.sin(th) * Math.max(0.3, Math.cos(ph)))));
    }
    const n = this.normal(th, ph);
    return { p: add(this.surf(th, ph), scale(n, out)), n, th, ph };
  }

  build(): void {
    const b = this.b;
    const { rows, cols } = this.lattice();
    const pts = rows.map((th) => cols.map((ph) => this.sculpt(this.local(th, ph, 0))));
    b.grid(pts.map((r) => r.map((p) => add(this.c, p))), pts, rigid('head'), this.skin);
    this.eyes();
    this.brows();
    this.mouth();
    this.ears();
    if (this.look.face?.hair) this.beard(this.look.face.hair);
  }

  /** Rows by height and columns by azimuth: a couple of millimetres apart on the face, a centimetre or more on the scalp. */
  private lattice(): { rows: number[]; cols: number[] } {
    const { b } = this;
    const at = (y: number) => Math.acos(y / HEAD_R[1]);
    const rows: number[] = [];
    const span = (a: number, z: number, n: number, map: (v: number) => number) => {
      const m = b.segs(n, 2);
      for (let i = 0; i < m; i++) rows.push(map(lerp(a, z, i / m)));
    };
    span(0, at(0.045), 12, (v) => v);
    span(0.045, 0.02, 7, at);
    span(0.02, -0.0335, 25, at);
    span(-0.0335, MOUTH_Y + 0.0012, 6, at);
    // The lips part between these two rows.
    rows.push(at(MOUTH_Y + 0.0008), at(MOUTH_Y - 0.0008));
    span(MOUTH_Y - 0.0035, -0.106, 15, at);
    span(at(-0.106), Math.PI, 6, (v) => v);
    rows.push(Math.PI);
    const K = b.segs(70);
    const cols = Array.from({ length: K }, (_, k) => {
      const t = -1 + (2 * k) / K;
      return Math.PI * (0.27 * t + 0.73 * t * Math.abs(t) ** 1.35);
    });
    return { rows, cols };
  }

  private wide(y: number): number {
    const { width, jaw } = this.f;
    return (this.look.female ? WIDE_F : WIDE_M)(y) * width * (1 + (jaw - 1) * smooth(-0.01, -0.06, y));
  }

  private deep(y: number): number {
    const { chin } = this.f;
    return (this.look.female ? DEEP_F : DEEP_M)(y) * (1 + (chin - 1) * smooth(-0.062, -0.092, y));
  }

  private frontZ(x: number, y: number): number {
    const s = Math.sqrt(Math.max(0, 1 - (y / HEAD_R[1]) ** 2));
    return HEAD_R[2] * s * this.deep(y) * Math.sqrt(Math.max(0, 1 - (x / (HEAD_R[0] * s * this.wide(y))) ** 2));
  }

  private makeBlobs(): Blob[] {
    const { cheeks, cheekbones, age } = this.f;
    const f = Boolean(this.look.female);
    const k = f ? 0.5 : 1;
    const one = (x: number, y: number, s: P, a: number, z = this.frontZ(x, y)): Blob => ({ c: [x, y, z], s, a });
    const pair = (x: number, y: number, s: P, a: number, z?: number): Blob[] => [one(x, y, s, a, z), one(-x, y, s, a, z)];
    return [
      // Brow ridge and the dip above it.
      ...pair(0.029, 0.03, [0.026, 0.0105, 0.03], 0.0052 * k),
      one(0, 0.03, [0.018, 0.01, 0.03], 0.0022 * k),
      one(0, 0.048, [0.04, 0.012, 0.04], -0.0012 * k),
      // Sockets, deepest beside the nose.
      ...pair(EYE_X, EYE_Y + 0.001, [0.0205, 0.0135, 0.026], -0.0118),
      ...pair(0.0165, 0.013, [0.0085, 0.0095, 0.02], -0.0042),
      // Cheekbones, then the plane under them.
      ...pair(0.049, f ? -0.012 : -0.013, [0.0185, 0.0125, 0.028], (f ? 0.0058 : 0.0052) * cheekbones),
      ...pair(0.05, -0.044, [0.017, 0.019, 0.03], -0.0042 + 0.0044 * (cheeks - 1) - (f ? -0.002 : 0)),
      ...pair(0.033, -0.03, [0.018, 0.017, 0.03], 0.002 * cheeks),
      // Muzzle, the hollow under the lower lip, the chin.
      one(0, -0.047, [0.026, 0.019, 0.03], f ? 0.0044 : 0.0048),
      one(0, -0.0665, [0.017, 0.0062, 0.03], f ? -0.0022 : -0.003),
      one(0, -0.0895, [0.0165, 0.0135, 0.03], f ? 0.0026 : 0.0044),
      // Temples and the corner of the jaw.
      ...pair(0.066, 0.036, [0.02, 0.022, 0.03], -0.0038),
      ...pair(0.056, -0.057, [0.014, 0.017, 0.024], (f ? 0.0008 : 0.0042) * this.f.jaw, 0.022),
      // Bags, with the years.
      ...pair(0.033, -0.0105, [0.013, 0.005, 0.02], 0.0024 * age),
      ...pair(0.036, -0.066, [0.012, 0.014, 0.03], 0.0035 * age),
    ];
  }

  private local(th: number, ph: number, grow: number): V {
    const [rx, ry, rz] = HEAD_R;
    const st = Math.sin(th);
    const y0 = ry * Math.cos(th);
    const w = rx * this.wide(y0);
    const cos = Math.cos(ph);
    const front = smooth(-0.25, 0.25, cos);
    const d0 = rz * lerp((1 - 0.4 * smooth(-0.02, -0.11, y0)) * (1 + 0.05 * gauss(y0 - 0.03, 0.05)), this.deep(y0), front);
    const x = w * st * Math.sin(ph);
    const z = d0 * st * cos;
    // The jaw line climbs from the chin to under the ear.
    const y = y0 + 0.037 * smooth(0.068, -0.012, z) * smooth(-0.045, -0.117, y0);
    const nb = norm([x / (w * w), y0 / (ry * ry), z / (d0 * d0)]);
    let d = grow;
    for (const bl of this.blobs) {
      const dx = (x - bl.c[0]) / bl.s[0];
      const dy = (y - bl.c[1]) / bl.s[1];
      const dz = (z - bl.c[2]) / bl.s[2];
      const e = dx * dx + dy * dy + dz * dz;
      if (e < 9) d += bl.a * Math.exp(-e);
    }
    return [x + nb[0] * d, y + nb[1] * d, z + nb[2] * d];
  }

  /** The nose and the fine creases, on top of the skull. `p` is relative to the skull centre. */
  private sculpt(p: V): V {
    const [x, y, z] = p;
    if (z < 0.02) return p;
    const f = this.f;
    const ax = Math.abs(x);
    const k = (this.look.female ? 0.86 : 1) * f.nose;
    const w = (this.look.female ? 0.9 : 1) * f.noseWidth;
    let out = NOSE_OUT(y) * k * Math.exp(-(((ax / (NOSE_WIDE(y) * w)) ** 2.3) * 0.85));
    // Wings of the nose, tucked into the cheek by a crease.
    out += 0.0072 * k * gauss(ax - 0.0128 * w, 0.0047) * gauss(y + 0.0228, 0.0052);
    out -= 0.0014 * gauss(Math.hypot(ax - 0.0128 * w, (y + 0.0225) * 0.9) - 0.0095, 0.0018) * smooth(0.0135 * w, 0.017 * w, ax);
    // Nostrils: two dents in the underside.
    out -= 0.0042 * k * gauss(ax - 0.0062 * w, 0.0026) * gauss(y + 0.0282, 0.0017);
    // Philtrum, corners of the mouth, the fold from nose to mouth.
    out -= 0.0009 * gauss(ax, 0.0028) * gauss(y + 0.0375, 0.006);
    out -= 0.0022 * gauss(ax - 0.0245, 0.004) * gauss(y - MOUTH_Y + 0.0005, 0.0045);
    const fold = toSegment(ax, y, 0.0185, -0.0215, 0.0315, -0.052);
    out -= (0.0006 + 0.0022 * f.age) * gauss(fold, 0.0026);
    if (f.age > 0) {
      // Forehead lines and crow's feet.
      const line = Math.sin((y - 0.044) * 700) * smooth(0.036, 0.046, y) * smooth(0.078, 0.066, y) * smooth(0.05, 0.03, ax);
      const feet = Math.sin(Math.atan2(y - 0.008, ax - 0.04) * 11) * gauss(Math.hypot(ax - 0.0545, y - 0.007), 0.0065);
      out -= f.age * (0.0007 * Math.max(0, line) + 0.0009 * Math.max(0, feet));
    }
    if (this.look.face?.scar) out -= 0.0012 * gauss(toSegment(x, y, 0.034, -0.018, 0.047, -0.046), 0.0014);
    // Between the lips the skin dives in: when the jaw drops, this is the dark of the mouth.
    out -= 0.0065 * gauss(y - MOUTH_Y, 0.0021) * smooth(0.0225, 0.016, ax);
    return [x, y, z + out];
  }

  /** How a point of the face (rig space) follows jaw and brows. */
  private follow(p: P): FaceWeights {
    const x = Math.abs(p[0] - this.c[0]);
    const y = p[1] - this.c[1];
    const z = p[2] - this.c[2];
    const front = smooth(-0.03, 0.03, z);
    if (front <= 0 || y > 0.06) return NO_FACE;
    const inMouth = y < MOUTH_Y ? smooth(0.0225, 0.011, x) : 0;
    const cheek = smooth(lerp(MOUTH_Y, -0.03, smooth(0.02, 0.045, x)), lerp(-0.082, -0.07, smooth(0.02, 0.045, x)), y);
    const brow = 0.8 * gauss(y - 0.031, 0.011) * smooth(0.002, 0.012, x) * smooth(0.064, 0.05, x);
    return [front * Math.max(inMouth, cheek), 0, front * brow, 0];
  }

  /** Where the lids stop, in radians round the eyeball from its equator. */
  private slit(): { open: number; under: number } {
    const { eyes } = this.f;
    return this.look.female ? { open: 0.4 * eyes, under: -0.335 * (0.5 + 0.5 * eyes) } : { open: 0.335 * eyes, under: -0.295 * (0.5 + 0.5 * eyes) };
  }

  private eyes(): void {
    const b = this.b;
    const { look, f } = this;
    const head = rigid('head');
    const female = Boolean(look.female);
    const R = EYE_R * (0.97 + 0.03 * f.eyes);
    const { open, under } = this.slit();
    const lidTone = tint(look.skinTone, 0.95, 0.88, 0.86);
    const lined = tint(look.skinTone, 0.2, 0.15, 0.14);
    const irisHex = look.eyeColor ?? 0x4a2a16;
    for (const side of [1, -1]) {
      const e = add(this.c, [side * this.eye[0], this.eye[1], this.eye[2]]);
      // The eye's own axes: along the slit (outward), and the lids wrapping back round the face.
      const X = norm([side * Math.cos(f.tilt), Math.sin(f.tilt), -0.2]);
      const Y = norm(sub([0, 1, 0], scale(X, X[1])));
      const Z = norm(cross(X, Y)).map((v) => v * side) as V;
      const on = (u: number, a: number, r: number): V =>
        add(e, add(scale(X, Math.cos(u) * r), add(scale(Y, Math.sin(u) * Math.sin(a) * r), scale(Z, Math.sin(u) * Math.cos(a) * r))));
      const lift = (p: P) => Math.atan2(p[1] - e[1], p[2] - e[2]);

      // White, shaded where the upper lid hangs over it.
      b.ellipsoid(e, [R, R, R], head, paint(EYE_WHITE, KIND.eye, 0.34), {
        segs: 16, polar: [0, 1.45], rot: [Math.PI / 2, 0, 0],
        bright: (p) => lerp(0.5, 0.96, smooth(0.0062, -0.0005, p[1] - e[1])) * lerp(0.75, 1, smooth(R, R * 0.6, Math.abs(p[0] - e[0]))),
      });
      this.iris(e, R + 0.0003, irisHex, open);
      b.ellipsoid(add(e, scale(norm([0.2, 0.26, 1]), R + 0.0006)), [0.00125, 0.00125, 0.0005], head, paint(0xffffff, KIND.plain, 0.3, 0, { glow: 1.1 }), { segs: 6 });

      const K = b.segs(18, 8);
      const us = Array.from({ length: K + 1 }, (_, k) => lerp(0.02, Math.PI - 0.02, k / K));
      const lid = (angles: readonly number[], radii: readonly number[], hex: (i: number, k: number) => number, follow: (p: P) => FaceWeights) => {
        const pts = angles.map((a, i) => us.map((u) => on(u, a, radii[i])));
        b.grid(pts, pts.map((row) => row.map((p) => sub(p, e))), head, paint(lidTone, KIND.skin, 0.46, 0, { face: follow }), undefined, undefined, true, hex);
      };
      const r = R + 0.0013;
      const shadow = look.face?.lipstick !== undefined ? blend(lidTone, look.face.lipstick, 0.28) : tint(lidTone, 0.94, 0.88, 0.88);
      // Upper lid from the crease to the lash line, then its thickness; it closes by sliding down the ball.
      const shut: (p: P) => FaceWeights = (p) => [0, smooth(1.3, open + 0.25, lift(p)), 0, 0];
      lid([1.5, 1.15, 0.86, open + 0.22, open + 0.06, open, open], [r - 0.0004, r, r + 0.0002, r + 0.0002, r, r, R + 0.0002],
        (i) => (i < 2 ? lidTone : i < 4 ? shadow : i === 4 ? blend(shadow, lined, female ? 0.75 : 0.45) : lined), shut);
      lid([under, under, under - 0.1, under - 0.5, under - 1.1], [R + 0.0002, r - 0.0002, r, r, r - 0.0006],
        (i) => (i < 2 ? tint(look.skinTone, 0.78, 0.6, 0.58) : i === 2 ? tint(look.skinTone, 0.92, 0.8, 0.8) : lidTone), (p) => [0, -0.12 * smooth(-1.3, under, lift(p)), 0, 0]);
      // Lashes: a dark edge that sweeps out past the corner.
      const reach = female ? 0.0026 : 0.0009;
      const lash: Ring[] = [0.03, 0.35, 0.8, 1.3, 1.8, 2.3, 2.75].map((u) => ({
        c: on(u, open + 0.01, r + reach * 0.5 * smooth(2.9, 0.6, u)), rx: 0.0003 + reach * smooth(2.9, 0.5, u), rz: female ? 0.0006 : 0.0005, n: 3,
        f: norm(add(scale(Y, 1), scale(Z, -0.5))),
      }));
      b.sweep(lash, { sides: 5, sub: 2, side: Z }, head, paint(0x0c0808, KIND.plain, 0.8, 0, { face: () => [0, 1, 0, 0] }));
    }
  }

  /** Pupil, iris and its dark rim as one coloured cap; the gaze turns it round the ball. */
  private iris(e: P, r: number, hex: number, open: number): void {
    const { b } = this;
    const rows: readonly (readonly [angle: number, hex: number])[] = [
      [0, 0x040303], [0.165, 0x040303], [0.19, blend(hex, 0x040303, 0.45)], [0.27, blend(hex, 0xc08040, 0.22)], [0.35, hex],
      [0.415, blend(hex, 0x0a0606, 0.75)], [0.445, 0x120b08], [0.485, blend(EYE_WHITE, 0x2a1a14, 0.45)],
    ];
    const K = b.segs(20, 10);
    const pts = rows.map(([a]) => Array.from({ length: K }, (_, k): V => {
      const t = (Math.PI * 2 * k) / K;
      return add(e, [Math.sin(a) * Math.sin(t) * r, Math.sin(a) * Math.cos(t) * r, Math.cos(a) * r]);
    }));
    const gaze: Paint = paint(hex, KIND.eye, 0.2, 0, { face: () => [0, 0, 0, 1] });
    const top = Math.sin(open) * r;
    b.grid(pts, pts.map((row) => row.map((p) => sub(p, e))), rigid('head'), gaze,
      (_i, _k, p) => lerp(0.5, 1.1, smooth(top, top * -0.4, p[1] - e[1])), undefined, false, (i) => rows[i][1]);
  }

  private brows(): void {
    const { b, look, f } = this;
    const hair = look.hairColor;
    // Bleached or grey hair keeps darker brows.
    const color = luma(hair) > 0.45 ? blend(hair, 0x2a2018, 0.7) : hair;
    const female = Boolean(look.female);
    const paintAt = (t: number) => paint(blend(color, look.skinTone, t), KIND.hair, 0.72, 0, { face: () => [0, 0, 1, 0] });
    const arch: readonly Knot[] = female
      ? [[0.054, 0.0268], [0.046, 0.0318], [0.038, 0.0335], [0.026, 0.0318], [0.0125, 0.027]]
      : [[0.056, 0.0245], [0.046, 0.0298], [0.036, 0.0312], [0.024, 0.0292], [0.0105, 0.0258]];
    const line = curve(arch);
    const thick = (female ? 0.0019 : 0.0031) * f.brows;
    const N = b.detail < 1 ? 0 : female ? 11 : 13;
    for (const side of [1, -1]) {
      const at = (x: number, dy: number, out: number) => this.face(side * x, line(x) - f.frown * (0.03 - x) + dy, out);
      // A soft bed under the hairs (all there is on a passer-by), then the hairs: upright by the nose, laid flat toward the temple.
      const bed: Ring[] = arch.map(([x], i) => {
        const s = at(x, 0, 0.0004);
        return { c: s.p, rx: thick * [0.3, 0.62, 0.8, 0.86, 0.6][i], rz: 0.0008, n: 3, f: s.n };
      });
      b.sweep(bed, { sides: 6, sub: 2, capStart: true, capEnd: true }, rigid('head'), paintAt(N ? 0.32 : 0.16));
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const x = lerp(0.0118, 0.05, u);
        const lean = lerp(0.25, 1, smooth(0, 0.35, u));
        const len = lerp(0.0062, 0.0085, u);
        const root = at(x, -thick * 0.62 * (1 - u * 0.4), 0.0005);
        const mid = at(x + len * 0.5 * lean, thick * 0.1, 0.0011);
        const tip = at(Math.min(0.058, x + len * lean), thick * lerp(0.95, -0.1, u), 0.0006);
        const w = thick * lerp(0.42, 0.3, u);
        b.sweep([root, mid, tip].map((s, j): Ring => ({ c: s.p, rx: w * [0.8, 1, 0.25][j], rz: 0.0006, n: 2.5, f: s.n })), { sides: 4 }, rigid('head'), paintAt(0.04 + 0.1 * (i % 3)));
      }
    }
  }

  private mouth(): void {
    const { b, look } = this;
    const head = rigid('head');
    const female = Boolean(look.female);
    const stick = look.face?.lipstick;
    const full = this.f.lips * (female ? 1.12 : 1);
    const tone = stick !== undefined ? blend(look.skinTone, stick, 0.8) : blend(look.skinTone, female ? 0xb0484e : 0x96504a, female ? 0.5 : 0.36);
    const w = (female ? 0.0212 : 0.0228) * (0.7 + 0.3 * this.f.lips);
    const xs = [-1, -0.8, -0.5, -0.24, 0, 0.24, 0.5, 0.8, 1];
    /** Lower lip and teeth of the jaw move with it, less toward the corners, which stay put. */
    const jaw = (p: P): FaceWeights => [smooth(w, w * 0.45, Math.abs(p[0] - this.c[0])), 0, 0, 0];
    const line = (y: (u: number) => number, half: (u: number) => number, out: number, depth: number, pt: Paint, span = w) => {
      const rings: Ring[] = xs.map((u) => {
        const s = this.face(u * span, y(u), out);
        return { c: s.p, rx: depth, rz: half(u), n: 2.1, f: [0, 1, 0] };
      });
      b.sweep(rings, { sides: 10, sub: 3, capStart: true, capEnd: true, side: [0, 0, 1] }, head, pt);
    };
    const lens = (u: number) => Math.sqrt(Math.max(0, 1 - u * u));
    // Upper lip with its bow: two peaks beside the philtrum.
    const bow = (u: number) => 0.0009 * gauss(Math.abs(u) - 0.26, 0.2) - 0.0002;
    const gloss = stick !== undefined ? 0.24 : 0.36;
    line((u) => MOUTH_Y + 0.0028 * full + bow(u) - 0.0012 * u * u, (u) => 0.0007 + (0.0026 * lens(u) + bow(u)) * full, -0.0009, 0.0028, paint(tint(tone, 0.92, 0.88, 0.88), KIND.skin, gloss));
    line((u) => MOUTH_Y - 0.0036 * full + 0.0034 * u * u * full, (u) => 0.0006 + 0.0036 * lens(u) * full, -0.0011, 0.0036, paint(tone, KIND.skin, gloss - 0.06, 0, { face: jaw }));
    // Where the lips meet.
    line((u) => MOUTH_Y + 0.0002 - 0.0009 * u * u, () => 0.0006, 0.0006, 0.0014, paint(blend(MOUTH, look.skinTone, 0.12), KIND.skin, 0.7), w * 0.98);
    if (b.detail < 1) return;
    const teeth = paint(TEETH, KIND.plain, 0.25);
    line(() => MOUTH_Y - 0.0006, (u) => 0.0032 * (1 - 0.35 * u * u), -0.0052, 0.0016, teeth, w * 0.74);
    line(() => MOUTH_Y - 0.0062, (u) => 0.0026 * (1 - 0.35 * u * u), -0.0064, 0.0016, { ...teeth, face: () => [1, 0, 0, 0] }, w * 0.62);
  }

  private ears(): void {
    const b = this.b;
    const head = rigid('head');
    const tone = this.look.skinTone;
    const skin = paint(tint(tone, 1.03, 0.92, 0.9), KIND.skin, 0.55);
    const inner = paint(tint(tone, 0.8, 0.66, 0.63), KIND.skin, 0.62);
    for (const side of [1, -1]) {
      const th = Math.PI / 2 + 0.06;
      const ph = side * (Math.PI / 2 + 0.16);
      const c = this.surf(th, ph, 0.002);
      // The ear's own plane: up, back, and out from the skull, flaring away behind.
      const back = norm([side * 0.42, 0.06, -1]);
      const up = norm([0, 1, -0.16]);
      const outw = norm(cross(up, back)).map((v) => v * side * -1) as V;
      const o: V = outw[0] * side < 0 ? scale(outw, -1) : outw;
      const at = (u: number, v: number, w: number): V => add(c, add(scale(back, u), add(scale(up, v), scale(o, w))));
      // The dish behind everything, then the rolled rim from its root round to the lobe, and the fold inside it.
      b.sweep([
        { c: at(0.002, 0.03, 0.001), rx: 0.006, rz: 0.0028 }, { c: at(0.0055, 0.019, 0.0026), rx: 0.0118, rz: 0.0034 },
        { c: at(0.0055, 0.003, 0.0026), rx: 0.0118, rz: 0.0036 }, { c: at(0.001, -0.013, 0.0022), rx: 0.0082, rz: 0.0038 },
        { c: at(-0.0012, -0.024, 0.0024), rx: 0.0064, rz: 0.004 }, { c: at(-0.0015, -0.031, 0.0024), rx: 0.004, rz: 0.003 },
      ].map((r) => ({ ...r, f: o })), { sides: 10, sub: 2, side: back, capStart: true, capEnd: true, dome: 0.8 }, head, skin);
      const rim: readonly (readonly [number, number, number])[] = [
        [-0.007, 0.004, 0.0026], [-0.0055, 0.018, 0.003], [0.0005, 0.03, 0.0032], [0.0095, 0.0315, 0.0034], [0.0165, 0.021, 0.0034], [0.017, 0.006, 0.003], [0.0115, -0.009, 0.0026], [0.004, -0.021, 0.0024],
      ];
      b.sweep(rim.map(([u, v, r]) => ({ c: at(u, v, 0.0055), rx: r, rz: r, f: o })), { sides: 7, sub: 2, side: back, capStart: true, capEnd: true }, head, skin);
      b.ellipsoid(at(0.0025, 0.0005, 0.0048), [0.0065, 0.0105, 0.0022], head, inner, { segs: 9, rot: [0.15, side * 1.15, 0] });
      if (b.detail < 1) continue;
      b.sweep([[0.006, 0.023], [0.0098, 0.012], [0.0088, -0.002], [0.003, -0.0125]].map(([u, v]) => ({ c: at(u, v, 0.006), rx: 0.0022, rz: 0.0022, f: o })), { sides: 6, sub: 2, side: back, capStart: true, capEnd: true }, head, skin);
      b.ellipsoid(at(-0.0058, -0.0045, 0.0058), [0.0026, 0.0045, 0.0026], head, skin, { segs: 7 });
    }
  }

  /** Short hairs standing on the lip and chin. */
  private beard(kind: NonNullable<FaceShape['hair']>): void {
    if (kind === 'stubble') return;
    const { b, look } = this;
    const color = luma(look.hairColor) > 0.45 ? blend(look.hairColor, 0x4a4038, 0.35) : look.hairColor;
    const stroke = (x: number, y: number, dx: number, dy: number, w: number, jaw: number, k: number) => {
      const a = this.face(x, y, 0.0004);
      const m = this.face(x + dx * 0.5, y + dy * 0.5, 0.0026);
      const t = this.face(x + dx, y + dy, 0.0022);
      b.sweep([a, m, t].map((s, i): Ring => ({ c: s.p, rx: w * [0.9, 1, 0.3][i], rz: 0.0011, n: 2.4, f: s.n })), { sides: 4 }, rigid('head'),
        paint(blend(color, look.skinTone, 0.04 + 0.07 * (k % 3)), KIND.hair, 0.7, 0, { face: () => [jaw, 0, 0, 0] }));
    };
    const lip = kind !== 'goatee' ? 1 : 0.8;
    for (const side of [1, -1]) {
      const n = b.segs(15);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        for (const row of [0, 1, 2]) stroke(side * lerp(0.0012, 0.0235, (u + row * 0.02) / 1.05), -0.034 - 0.0026 * row - 0.0038 * u * u, side * lerp(0.0012, 0.0062, u) * lip, -0.0066, 0.00115, 0, i + row);
      }
    }
    if (kind === 'moustache') return;
    const wide = kind === 'beard' ? 0.046 : 0.017;
    const rows = kind === 'beard' ? 8 : 7;
    for (let r = 0; r < rows; r++) {
      const n = b.segs(kind === 'beard' ? 29 : 13);
      for (let i = 0; i < n; i++) {
        const u = lerp(-1, 1, (i + 0.5 * (r % 2)) / (n - 0.5));
        const y = -0.0655 - r * 0.0047 + 0.022 * Math.abs(u) ** 2 * (kind === 'beard' ? 1 : 0.15);
        stroke(u * wide * (1 - 0.035 * r), y, u * 0.0016, -0.0095, 0.0014, 1, i + r);
      }
    }
  }

  /** Skin colour across the head: warm cheeks and nose, shade under the eyes, a beard's shadow, freckles of age. */
  private complexion(): (p: P) => number {
    const { look, c, f } = this;
    const skin = look.skinTone;
    const female = Boolean(look.female);
    const warm = tint(skin, 1.06, 0.82, 0.79);
    const stubble = blend(tint(skin, 0.68, 0.7, 0.76), look.hairColor, 0.12);
    const under = tint(skin, 0.84, 0.76, 0.8);
    const deep = tint(skin, 0.62, 0.45, 0.42);
    const scar = tint(skin, 1.12, 0.86, 0.84);
    const beardy = { moustache: 0.16, goatee: 0.26, stubble: 0.5, beard: 0.5 }[look.face?.hair ?? 'moustache'] ?? 0;
    const shadow = female ? 0 : look.face?.hair ? beardy : 0.15;
    return (p) => {
      const x0 = p[0] - c[0];
      const x = Math.abs(x0);
      const y = p[1] - c[1];
      const z = p[2] - c[2];
      const front = smooth(-0.01, 0.04, z);
      if (front <= 0) return skin;
      const g = (dx: number, dy: number) => Math.exp(-(dx * dx + dy * dy));
      let col = blend(skin, warm, front * Math.max((female ? 0.42 : 0.3) * g((x - 0.043) / 0.019, (y + 0.022) / 0.016), 0.32 * g(x / 0.012, (y + 0.019) / 0.009)));
      col = blend(col, under, (0.24 + 0.4 * f.age) * front * g((x - 0.031) / 0.0145, (y + 0.0075) / 0.0055));
      col = blend(col, under, 0.4 * front * g((x - 0.018) / 0.007, (y - 0.014) / 0.008));
      if (shadow > 0) {
        const jaw = smooth(-0.034, -0.056, y) * smooth(-0.03, 0.02, z) * (1 - 0.6 * g(x / 0.026, (y - MOUTH_Y) / 0.008));
        const lip = front * g(x / 0.021, (y + 0.039) / 0.006);
        col = blend(col, stubble, Math.min(0.75, shadow * 1.1 * Math.max(jaw, lip)));
      }
      const w = (female ? 0.9 : 1) * f.noseWidth;
      col = blend(col, deep, 0.85 * g((x - 0.0062 * w) / 0.0028, (y + 0.0286) / 0.0021) * smooth(0.06, 0.08, z));
      col = blend(col, deep, (0.16 + 0.3 * f.age) * gauss(toSegment(x, y, 0.0185, -0.0215, 0.0305, -0.05), 0.0022));
      if (look.face?.scar) col = blend(col, scar, 0.8 * gauss(toSegment(x0, y, 0.034, -0.018, 0.047, -0.046), 0.0016));
      if (look.face?.hair && look.face.hair !== 'stubble') {
        // The skin under a beard is dark with it, so no pink shows between the hairs.
        const full = look.face.hair === 'beard';
        const chin = look.face.hair === 'moustache' ? 0 : smooth(-0.0635, -0.068, y - (full ? 0.018 * (x / 0.046) ** 2 : 0)) * smooth(full ? 0.05 : 0.0185, full ? 0.043 : 0.0155, x);
        const lip = smooth(-0.0325, -0.0345, y) * smooth(-0.0465, -0.044, y - 0.002) * smooth(0.0255, 0.0225, x);
        col = blend(col, look.hairColor, 0.72 * front * Math.max(chin, lip));
      }
      return y > MOUTH_Y - 0.0024 && y < MOUTH_Y + 0.0024 && x < 0.021 ? blend(col, MOUTH, smooth(0.0024, 0.0012, Math.abs(y - MOUTH_Y)) * smooth(0.021, 0.018, x)) : col;
    };
  }
}


