/**
 * What he carries in his left hand: the 冰室's takeaway bag, and an old SLR.
 * Both hang from the fist and swing a little; `hang()` keeps them plumb
 * whatever the arm is doing.
 */
import {
  BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Mesh, MeshStandardMaterial,
  Quaternion, TubeGeometry, Vector2, Vector3, type Object3D, type Texture,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { CarryKind } from '../../core/types';

const tint = (g: BufferGeometry, hex: number): BufferGeometry => {
  const c = new Color(hex);
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  return g.index ? g.toNonIndexed() : g;
};
const merge = (...gs: BufferGeometry[]): BufferGeometry => {
  const g = mergeGeometries(gs);
  if (!g) throw new Error('carried parts do not merge');
  return g;
};

/** Paper cup with a domed lid and a straw, standing on y = 0. */
const cup = (x: number, z: number, hex: number, straw: number): BufferGeometry[] => [
  tint(new LatheGeometry([[0.001, 0], [0.026, 0], [0.034, 0.1], [0.0345, 0.103]].map(([r, y]) => new Vector2(r, y)), 16).translate(x, 0, z), hex),
  tint(new LatheGeometry([[0.036, 0.1], [0.036, 0.107], [0.028, 0.114], [0.001, 0.115]].map(([r, y]) => new Vector2(r, y)), 16).translate(x, 0, z), 0xf4f2ec),
  tint(new CylinderGeometry(0.0028, 0.0028, 0.09, 6).rotateZ(0.16).translate(x + 0.008, 0.145, z), straw),
];

/** A thin carrier bag: gathered at the handles, bellied out by what is in it, creased all the way round. */
function bagSkin(): BufferGeometry {
  const rows = 14;
  const cols = 44;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const white = new Color(0xf2f0ea);
  const red = new Color(0xc81e28);
  for (let i = 0; i <= rows; i++) {
    const v = i / rows;
    // Up from the bottom: full, full, then drawn in towards the handles.
    const full = v < 0.55 ? Math.min(1, 0.72 + v * 1.6) : 1 - ((v - 0.55) / 0.45) ** 1.5 * 0.74;
    for (let k = 0; k <= cols; k++) {
      const a = (k / cols) * Math.PI * 2;
      const crease = 1 + Math.sin(a * 9 + v * 3) * 0.022 * (0.4 + v * 2.4) + Math.sin(a * 5 - v * 7) * 0.02;
      const sq = 1 / Math.max(Math.abs(Math.cos(a)) ** 0.75 + Math.abs(Math.sin(a)) ** 0.75, 0.6) ** 0.55;
      pos.push(Math.sin(a) * 0.102 * full * crease * sq * 1.25, v * 0.25, Math.cos(a) * 0.075 * full * crease * sq * 1.25);
      // Red stripes down it: 紅白膠袋, the takeaway bag of every 冰室.
      const c = Math.sin(a * 11) > 0.1 ? white : red;
      col.push(c.r, c.g, c.b);
    }
  }
  const n = cols + 1;
  for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) {
    const [a, b, c, d] = [i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k];
    idx.push(a, b, c, a, c, d);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function takeaway(env: Texture | null): Object3D {
  const g = new Group();
  const solid = new Mesh(
    merge(
      tint(new RoundedBoxGeometry(0.15, 0.052, 0.115, 2, 0.01).translate(0, 0.034, 0), 0xf0eee6),
      tint(new RoundedBoxGeometry(0.146, 0.03, 0.11, 2, 0.01).translate(0.004, 0.074, 0), 0xf8f6f0),
      ...cup(-0.038, 0.004, 0xb98a5c, 0xd03038).map((c) => c.translate(0, 0.088, 0)),
      ...cup(0.042, -0.006, 0x7a3c1c, 0x2a6ab0).map((c) => c.translate(0, 0.088, 0)),
    ),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
  );
  const film = new Mesh(bagSkin(), new MeshStandardMaterial({
    vertexColors: true, roughness: 0.28, transparent: true, opacity: 0.62, side: DoubleSide, depthWrite: false, envMap: env, envMapIntensity: 0.9,
  }));
  // Two loops over the fingers.
  const loop = (z: number): BufferGeometry => tint(new TubeGeometry(new CatmullRomCurve3([
    new Vector3(-0.034, 0.24, z), new Vector3(-0.03, 0.31, z * 0.7), new Vector3(0, 0.345, 0), new Vector3(0.03, 0.31, z * 0.7), new Vector3(0.034, 0.24, z),
  ]), 14, 0.0042, 6), 0xf0ece4);
  const handles = new Mesh(merge(loop(0.02), loop(-0.02)), new MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
  for (const m of [solid, film, handles]) m.position.y = -0.345;
  solid.castShadow = true;
  g.add(solid, handles, film);
  return g;
}

function camera(env: Texture | null): Object3D {
  const g = new Group();
  const metal = new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.8, envMap: env, envMapIntensity: 1 });
  const hide = new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const body = new Mesh(merge(
    tint(new RoundedBoxGeometry(0.142, 0.03, 0.048, 3, 0.008).translate(0, 0.036, 0), 0xc8ccd0),
    tint(new RoundedBoxGeometry(0.052, 0.034, 0.052, 3, 0.01).translate(0, 0.058, 0.002), 0xc8ccd0),
    tint(new CylinderGeometry(0.011, 0.011, 0.012, 18).translate(0.05, 0.056, 0), 0xb0b4b8),
    tint(new CylinderGeometry(0.009, 0.009, 0.01, 18).translate(-0.05, 0.055, 0), 0xb0b4b8),
    tint(new CylinderGeometry(0.031, 0.033, 0.018, 28).rotateX(Math.PI / 2).translate(0, 0.004, 0.034), 0x9a9ea2),
  ), metal);
  const grip = new Mesh(merge(
    tint(new RoundedBoxGeometry(0.143, 0.058, 0.047, 3, 0.009).translate(0, -0.006, 0), 0x17171a),
    tint(new CylinderGeometry(0.029, 0.031, 0.04, 28).rotateX(Math.PI / 2).translate(0, 0.004, 0.06), 0x101012),
    tint(new CylinderGeometry(0.0315, 0.0315, 0.012, 28).rotateX(Math.PI / 2).translate(0, 0.004, 0.066), 0x232326),
  ), hide);
  const glass = new Mesh(
    new LatheGeometry([[0.001, 0.0045], [0.012, 0.0035], [0.0235, 0]].map(([r, y]) => new Vector2(r, y)), 24).rotateX(Math.PI / 2).translate(0, 0.004, 0.0785),
    new MeshStandardMaterial({ color: 0x2a2050, roughness: 0.03, metalness: 0.4, envMap: env, envMapIntensity: 2.4, side: DoubleSide }),
  );
  const strap = new Mesh(tint(new TubeGeometry(new CatmullRomCurve3([
    new Vector3(-0.072, 0.036, 0), new Vector3(-0.06, 0.12, 0), new Vector3(0, 0.175, 0), new Vector3(0.06, 0.12, 0), new Vector3(0.072, 0.036, 0),
  ]), 20, 0.0048, 6).scale(1, 1, 1.6), 0x3a2416), hide);
  for (const m of [body, grip, glass, strap]) {
    m.position.y = -0.175;
    m.castShadow = true;
  }
  g.add(body, grip, glass, strap);
  return g;
}

const BUILD: Readonly<Record<CarryKind, (env: Texture | null) => Object3D>> = { takeaway, camera };

const _q = new Quaternion();
const _swing = new Quaternion();
const _x = new Vector3(1, 0, 0);
const _up = new Vector3(0, 1, 0);

/** Something hanging from a fist. */
export class Carried {
  readonly object: Object3D;
  private angle = 0;
  private rate = 0;
  private last = 0;

  constructor(readonly kind: CarryKind, env: Texture | null) {
    this.object = new Group();
    this.object.name = `carried:${kind}`;
    this.object.add(BUILD[kind](env));
  }

  /** Plumb line from the hand, trailing when he sets off and swinging when he stops. */
  hang(yaw: number, speed: number, dt: number): void {
    const parent = this.object.parent;
    if (!parent) return;
    if (dt > 0) {
      const push = (speed - this.last) / dt;
      this.last = speed;
      this.rate += (-this.angle * 62 - this.rate * 4.5 + Math.max(-30, Math.min(30, push)) * 1.1) * dt;
      this.angle = Math.max(-0.7, Math.min(0.7, this.angle + this.rate * dt));
    }
    parent.getWorldQuaternion(_q).invert();
    _swing.setFromAxisAngle(_up, yaw).multiply(_wobble.setFromAxisAngle(_x, this.angle));
    this.object.quaternion.copy(_q).multiply(_swing);
  }

  dispose(): void {
    this.object.removeFromParent();
    this.object.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      (o.geometry as BufferGeometry).dispose();
      (o.material as MeshStandardMaterial).dispose();
    });
  }
}
const _wobble = new Quaternion();
