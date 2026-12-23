import { Euler, Quaternion, Vector3, type BufferGeometry } from 'three';
import type { AppearancePreset, CharacterAppearance, HairStyle } from '../../core/types';
import { bindPosition, boneIndex, parentOf, proportions, SKIN_BONES, type Proportions, type SkinBone } from '../rig/skeleton';
import { buildAccessories } from './accessories';
import { bakeAO } from './ao';
import { buildBody, type Look } from './body';
import { bottomLegCover, buildBottom } from './bottoms';
import { buildHair } from './hair';
import { Head } from './head';
import { MeshBuilder, type V } from './MeshBuilder';
import { PRESETS, randomLook } from './presets';
import { buildTop, topArmCover, topReachesNeck, topTucked } from './tops';

/** Pedestrians: about a third of the triangles of a named character. */
const CROWD_DETAIL = 0.6;

export function resolveLook(a: AppearancePreset | CharacterAppearance): Look {
  if (typeof a !== 'string') return a;
  return a === 'pedestrian' ? { ...randomLook(), detail: CROWD_DETAIL } : PRESETS[a];
}

export interface BuiltLook {
  geometry: BufferGeometry;
  proportions: Proportions;
  /** Where the face turns (reference metres, bind pose): skull centre, and the left eye relative to it. */
  face: { centre: V; eye: V; lidTravel: number };
}

/** Styles with volume on top get flattened to a crop under a cap. */
const UNDER_CAP: ReadonlySet<HairStyle> = new Set<HairStyle>(['spiky', 'perm', 'bun', 'slick', 'short']);

/** Built meshes by look. Everyone in the same clothes shares one: building it takes a fifth of a second. */
const built = new WeakMap<Look, BuiltLook & { users: number }>();

/** The shared mesh of `look`; give it back with `releaseLook`. */
export function acquireLook(look: Look): BuiltLook {
  let b = built.get(look);
  if (!b) built.set(look, (b = { ...buildCharacterGeometry(look), users: 0 }));
  b.users++;
  return b;
}

/** The last one out frees the GPU copy; the next to wear it uploads it again. */
export function releaseLook(look: Look): void {
  const b = built.get(look);
  if (b && --b.users <= 0) b.geometry.dispose();
}

export function buildCharacterGeometry(look: Look): BuiltLook {
  const p = proportions(look);
  const b = new MeshBuilder(p, look.detail);
  const accessories = look.accessories ?? [];
  buildBody(b, look, { arm: topArmCover(look), leg: bottomLegCover(look), tattoo: accessories.includes('tattooArms'), dressed: topReachesNeck(look) });
  const head = new Head(b, look);
  head.build();
  buildBottom(b, look, topTucked(look));
  buildTop(b, look);
  const capped = accessories.includes('cap');
  buildHair(b, capped && UNDER_CAP.has(look.hair) ? { ...look, hair: 'crew' } : look, head, capped);
  buildAccessories(b, look, head);
  const posed = relaxed(b, p);
  return { geometry: b.build(bakeAO(posed.pos, posed.nrm, b.idx)), proportions: p, face: { centre: head.c, eye: head.eye, lidTravel: head.lidTravel } };
}

/** The stance occlusion is baked in: arms off the hips, feet apart, as a character mostly stands. */
const AO_POSE: Partial<Record<SkinBone, readonly [number, number, number]>> = {
  upperArmL: [0, 0, 0.42], upperArmR: [0, 0, -0.42], thighL: [0, 0, 0.1], thighR: [0, 0, -0.1],
  fingersL: [0, 0, -0.45], fingersR: [0, 0, 0.45], tipsL: [0, 0, -0.5], tipsR: [0, 0, 0.5],
};

/** Linear-blend skin the built mesh into AO_POSE. */
function relaxed(b: MeshBuilder, p: Proportions): { pos: Float32Array; nrm: Float32Array } {
  const rot = SKIN_BONES.map(() => new Quaternion());
  const joint = SKIN_BONES.map(() => new Vector3());
  const bind = SKIN_BONES.map((name) => new Vector3(...bindPosition(p, name)));
  SKIN_BONES.forEach((name, i) => {
    const local = new Quaternion().setFromEuler(new Euler(...(AO_POSE[name] ?? [0, 0, 0])));
    const parent = parentOf(name);
    if (!parent) {
      rot[i].copy(local);
      joint[i].copy(bind[i]);
      return;
    }
    const pi = boneIndex(parent);
    rot[i].copy(rot[pi]).multiply(local);
    joint[i].copy(bind[i]).sub(bind[pi]).applyQuaternion(rot[pi]).add(joint[pi]);
  });
  const n = b.vertexCount;
  const pos = new Float32Array(n * 3);
  const nrm = new Float32Array(n * 3);
  const v = new Vector3();
  const acc = new Vector3();
  const accN = new Vector3();
  for (let i = 0; i < n; i++) {
    acc.set(0, 0, 0);
    accN.set(0, 0, 0);
    for (let j = 0; j < 4; j++) {
      const w = b.skW[i * 4 + j];
      if (w <= 0) continue;
      const bi = b.skI[i * 4 + j];
      v.set(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]).sub(bind[bi]).applyQuaternion(rot[bi]).add(joint[bi]);
      acc.addScaledVector(v, w);
      v.set(b.nrm[i * 3], b.nrm[i * 3 + 1], b.nrm[i * 3 + 2]).applyQuaternion(rot[bi]);
      accN.addScaledVector(v, w);
    }
    accN.normalize();
    acc.toArray(pos, i * 3);
    accN.toArray(nrm, i * 3);
  }
  return { pos, nrm };
}
