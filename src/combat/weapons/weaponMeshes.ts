/**
 * Street weapons. Each model is centred on its collider (the root's origin)
 * and extends along +Y away from where the hand grips it: the rig's palm
 * socket points +Y forward out of the fist, so a held weapon needs no extra
 * rotation, only an offset that puts the grip in the palm. Parts of one
 * material are merged, so a weapon costs two to four draw calls.
 */
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  MeshStandardMaterial, Shape, TubeGeometry, Vector2, Vector3, type Material, type Texture,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { WeaponKind } from '../../core/types';

export interface WeaponModel {
  readonly root: Group;
  /** Collider half extents. */
  readonly half: Vector3;
  /** Grip point in root space; while held the root sits at -grip in the socket. */
  readonly grip: Vector3;
  /** What its broken pieces are made of. */
  readonly shardMaterial: Material;
}

interface Part {
  readonly geo: BufferGeometry;
  readonly mat: Material;
}

interface Blueprint {
  readonly half: readonly [number, number, number];
  readonly grip: readonly [number, number, number];
  readonly parts: readonly Part[];
}

type V3 = readonly [number, number, number];

/** What the steel and glass mirror. Without it metal has nothing to reflect and renders black. */
let surroundings: Texture | null = null;

const mat = (color: number, roughness: number, metalness = 0, opacity = 1): MeshStandardMaterial =>
  new MeshStandardMaterial({ color, roughness, metalness, transparent: opacity < 1, opacity, envMap: surroundings });

/** Everything of one material as one geometry; indexed and unindexed pieces mix. */
function part(material: Material, ...geos: BufferGeometry[]): Part {
  const merged = mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)));
  if (!merged) throw new Error('weapon parts do not merge');
  return { geo: merged, mat: material };
}

/** Bent steel tube through the given points, corners rounded by the curve. */
function tube(points: readonly V3[], r: number, closed = false, steps = points.length * 6): BufferGeometry {
  return new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed, 'catmullrom', 0.12), steps, r, 8, closed);
}

/** A slab with rounded corners in XY and soft edges, centred on z. */
function pad(w: number, h: number, d: number, r: number, bevel: number): BufferGeometry {
  const [x, y] = [w / 2 - bevel, h / 2 - bevel];
  const s = new Shape();
  s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 5 });
  return g.translate(0, 0, -d / 2 + bevel);
}

const lathe = (profile: readonly (readonly [number, number])[], segments = 18): BufferGeometry =>
  new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments);

/** 摺凳: chromed tube, folded flat, with a maroon vinyl seat and back. */
function chair(): Blueprint {
  const steel = mat(0xc4c9d0, 0.24, 0.85);
  const vinyl = mat(0x8e2323, 0.42);
  const rubber = mat(0x151617, 0.9);
  // Two hairpins of tube nested in each other: the back frame and the legs that fold into it.
  const back = tube([[-0.19, -0.42, 0], [-0.19, 0.3, 0], [-0.185, 0.4, 0], [-0.13, 0.422, 0], [0.13, 0.422, 0], [0.185, 0.4, 0], [0.19, 0.3, 0], [0.19, -0.42, 0]], 0.0115);
  const legs = tube([[-0.155, -0.415, -0.024], [-0.155, 0.08, -0.024], [-0.14, 0.12, -0.024], [0.14, 0.12, -0.024], [0.155, 0.08, -0.024], [0.155, -0.415, -0.024]], 0.0105);
  const rungs = [[-0.33, 0.19, 0], [-0.27, 0.155, -0.024], [0.02, 0.19, 0]].map(([y, x, z]) => new CylinderGeometry(0.008, 0.008, 2 * x!, 8).rotateZ(Math.PI / 2).translate(0, y!, z!));
  const rivets = [-1, 1].map((s) => new CylinderGeometry(0.011, 0.011, 0.05, 10).rotateX(Math.PI / 2).translate(s * 0.172, -0.02, -0.012));
  const feet = [[0.19, 0], [-0.19, 0], [0.155, -0.024], [-0.155, -0.024]].map(([x, z]) => new CylinderGeometry(0.016, 0.017, 0.035, 10).translate(x!, -0.412, z!));
  return {
    half: [0.22, 0.43, 0.05],
    grip: [0, -0.4, 0],
    parts: [
      part(steel, back, legs, ...rungs, ...rivets),
      part(vinyl, pad(0.345, 0.3, 0.038, 0.05, 0.012).translate(0, -0.14, 0.022), pad(0.35, 0.17, 0.026, 0.045, 0.009).translate(0, 0.305, 0.012)),
      part(rubber, ...feet),
    ],
  };
}

/** Wooden stool: a dished seat, four splayed legs, two levels of stretcher. */
function stool(): Blueprint {
  const wood = mat(0x9a6034, 0.62);
  const end = mat(0x6e4022, 0.75);
  const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
  const legs = corners.map(([x, z]) => {
    const g = new BoxGeometry(0.036, 0.45, 0.036);
    // Taper to the foot and splay outwards: slide each end of the leg on its own.
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const foot = p.getY(i) < 0;
      const k = foot ? 0.78 : 1;
      p.setXYZ(i, p.getX(i) * k + x * (foot ? 0.148 : 0.122), p.getY(i) - 0.02, p.getZ(i) * k + z * (foot ? 0.148 : 0.122));
    }
    g.computeVertexNormals();
    return g;
  });
  const bars = ([[-0.09, 0], [-0.02, 1]] as const).flatMap(([y, across]) =>
    [-1, 1].map((s) => {
      const g = new BoxGeometry(0.25, 0.024, 0.016).translate(0, y, s * 0.136);
      return across ? g.rotateY(Math.PI / 2) : g;
    }));
  return {
    half: [0.17, 0.25, 0.17],
    // Swung by one leg.
    grip: [0.14, -0.21, 0.14],
    parts: [
      part(wood, pad(0.34, 0.34, 0.038, 0.03, 0.009).rotateX(-Math.PI / 2).translate(0, 0.226, 0), ...legs),
      part(end, ...bars, ...[-1, 1].map((s) => new BoxGeometry(0.25, 0.04, 0.014).translate(0, 0.186, s * 0.122)), ...[-1, 1].map((s) => new BoxGeometry(0.014, 0.04, 0.25).translate(s * 0.122, 0.186, 0))),
    ],
  };
}

/** Traffic cone, held by its tip: two white collars, a scuffed rubber foot. */
function cone(): Blueprint {
  const orange = mat(0xf25c0c, 0.55);
  const at = (y: number): number => 0.022 + ((y + 0.32) / 0.6) * 0.125;
  const band = (y0: number, y1: number): BufferGeometry => lathe([[at(y0) + 0.002, y0], [at(y1) + 0.002, y1]], 20);
  return {
    half: [0.18, 0.32, 0.18],
    // Held by the tip, base out: the business end.
    grip: [0, -0.3, 0],
    parts: [
      part(orange, lathe([[0.001, -0.322], [0.018, -0.32], [at(-0.31), -0.305], [at(0.27), 0.265], [0.162, 0.285]], 20)),
      part(mat(0xf0f0ea, 0.35), band(-0.17, -0.07), band(0.03, 0.13)),
      part(mat(0x17181a, 0.9), pad(0.36, 0.36, 0.036, 0.05, 0.01).rotateX(-Math.PI / 2).translate(0, 0.3, 0)),
    ],
  };
}

/** Large beer bottle, neck in the fist: turned glass, crown cap, front and neck labels. */
function bottle(): Blueprint {
  const glass = mat(0x1d5a22, 0.06, 0, 0.86);
  const label = (r: number, y0: number, y1: number): BufferGeometry => lathe([[r, y0], [r, y1]], 18);
  return {
    half: [0.035, 0.12, 0.035],
    // Held by the neck.
    grip: [0, -0.1, 0],
    parts: [
      part(glass, lathe([[0.001, 0.112], [0.022, 0.114], [0.031, 0.119], [0.035, 0.113], [0.0355, 0.02], [0.034, 0.002], [0.027, -0.022], [0.017, -0.048], [0.0135, -0.07], [0.013, -0.108], [0.0155, -0.11], [0.0155, -0.118], [0.012, -0.12]])),
      part(mat(0xd8b048, 0.3, 0.8), lathe([[0.001, -0.127], [0.013, -0.1265], [0.0165, -0.123], [0.0165, -0.116]], 14)),
      part(mat(0xe9dfba, 0.7), label(0.0362, 0.03, 0.095)),
      part(mat(0xb01818, 0.6), label(0.0366, 0.048, 0.078), label(0.0166, -0.066, -0.05)),
    ],
  };
}

/** 西瓜刀: a long blade ground to an edge, square at the tip, on a cloth-taped handle. */
function knife(): Blueprint {
  const steel = mat(0xc2cad4, 0.26, 0.85);
  const edge = mat(0xf2f6fa, 0.12, 0.8);
  const tape = mat(0x86201c, 0.9);
  const brass = mat(0xc09a4c, 0.34, 0.85);
  // Cross-section: a 4 mm spine at -x, flat sides, ground from x = 0.012 down to nothing at the edge.
  const strip = (pts: readonly (readonly [number, number])[], y0: number, y1: number, slant: number): BufferGeometry => {
    const pos: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i]!, pts[i + 1]!];
      const top = (p: readonly [number, number]): number => y1 - slant * (p[0] + 0.028);
      pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], top(b), b[1], a[0], y0, a[1], b[0], top(b), b[1], a[0], top(a), a[1]);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
    g.computeVertexNormals();
    return g;
  };
  const flat = strip([[0.014, -0.0016], [-0.028, -0.002], [-0.028, 0.002], [0.014, 0.0016]].reverse() as [number, number][], -0.125, 0.27, 0.35);
  const ground = strip([[0.014, -0.0016], [0.029, 0], [0.014, 0.0016]], -0.115, 0.27, 0.35);
  const tip = new BoxGeometry(0.042, 0.002, 0.0034).rotateZ(-0.336).translate(-0.007, 0.2625, 0);
  const wraps = Array.from({ length: 9 }, (_, i) => pad(0.0325 + (i % 2) * 0.0015, 0.0165, 0.0225 + (i % 2) * 0.0015, 0.004, 0.003).rotateZ(i % 2 ? 0.12 : -0.08).translate(-0.004, -0.264 + i * 0.0152, 0));
  return {
    half: [0.03, 0.27, 0.012],
    grip: [0, -0.21, 0],
    parts: [
      part(steel, flat, tip),
      part(edge, ground),
      part(tape, new BoxGeometry(0.029, 0.14, 0.019).translate(-0.004, -0.2, 0), ...wraps),
      part(brass, pad(0.044, 0.012, 0.026, 0.003, 0.002).translate(-0.004, -0.126, 0), new CylinderGeometry(0.012, 0.014, 0.01, 12).translate(-0.004, -0.274, 0)),
    ],
  };
}

const BUILDERS: Readonly<Record<WeaponKind, () => Blueprint>> = {
  folding_chair: chair,
  wooden_stool: stool,
  traffic_cone: cone,
  beer_bottle: bottle,
  melon_knife: knife,
};

/** Geometry and materials are built once per kind and shared by every copy. */
const cache = new Map<WeaponKind, Blueprint>();

export function buildWeaponModel(kind: WeaponKind, env: Texture | null): WeaponModel {
  let bp = cache.get(kind);
  if (!bp) {
    surroundings = env;
    bp = BUILDERS[kind]();
    cache.set(kind, bp);
  }
  const root = new Group();
  root.name = `weapon:${kind}`;
  for (const p of bp.parts) {
    const m = new Mesh(p.geo, p.mat);
    m.castShadow = true;
    root.add(m);
  }
  return {
    root,
    half: new Vector3(...bp.half),
    grip: new Vector3(...bp.grip),
    shardMaterial: bp.parts[0].mat,
  };
}
