/**
 * One character's skeleton, skinned mesh, animator and soft contact shadow.
 * Two draw calls (three while outlined). The rig root is the character's
 * object3d.
 */
import {
  Bone, Color, DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D,
  PlaneGeometry, Quaternion, Skeleton, SkinnedMesh, Sphere, Vector3, type BufferGeometry,
} from 'three';
import type { AnimClip, AnimClipDef, BoneName, ICharacterRig, PlayAnimOptions } from '../../core/types';
import { CLIP_LIBRARY } from '../anim/library';
import type { Look } from '../look/body';
import { acquireLook, releaseLook } from '../look/build';
import { Animator } from './Animator';
import { damp } from '../../core/math';
import { FaceAnimator, moodOf } from './FaceAnimator';
import { grip, type Grip } from './hands';
import { createBodyMaterial, createOutlineMaterial, faceUniforms } from './materials';
import { BONES, boneIndex, FINGER_BONES, parentOf, REF_HEIGHT, SKIN_BONES } from './skeleton';

/** The hollow of the fist, from the wrist: how far down, and in toward the palm. */
const PALM_DROP = 0.074;
const PALM_IN = 0.025;
/** How far head and eyes turn to look at something, and how fast. */
const LOOK_YAW = 1.05;
const LOOK_PITCH = 0.42;
const LOOK_RATE = 6;
/** The eyes take this share of a look, the neck and head the rest. */
const EYES_SHARE = 0.25;
/** Contact shadow: darkness, radius (m, scaled by height) and how far the body's length stretches it. */
const BLOB_OPACITY = 0.62;
const BLOB_R = 0.42;
const BLOB_STRETCH = 1.1;

let blobTexture: DataTexture | null = null;
const blobGeometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** A soft black disc, darkest in the middle; no DOM needed, so it builds in tests too. */
function blobMap(): DataTexture {
  if (blobTexture) return blobTexture;
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2);
      const t = Math.min(1, Math.max(0, (d - 0.15) / 0.85));
      data[(y * n + x) * 4 + 3] = Math.round(255 * (1 - t * t * (3 - 2 * t)) ** 1.5);
    }
  }
  blobTexture = new DataTexture(data, n, n);
  blobTexture.magFilter = LinearFilter;
  blobTexture.minFilter = LinearMipmapLinearFilter;
  blobTexture.generateMipmaps = true;
  blobTexture.needsUpdate = true;
  return blobTexture;
}

/** The pool of dark under anything that stands on the ground; scale and place it yourself. */
export function contactShadow(): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const mesh = new Mesh(blobGeometry, new MeshBasicMaterial({
    color: 0x000000, map: blobMap(), transparent: true, depthWrite: false, opacity: BLOB_OPACITY,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  mesh.name = 'contactShadow';
  mesh.renderOrder = -1;
  return mesh;
}

const _head = new Vector3();
const _dir = new Vector3();
const _parent = new Quaternion();
const _turn = new Quaternion();
const _inv = new Quaternion();
const _pitch = new Quaternion();
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);

const HEAD = boneIndex('head');
/** From the hips to the neck: what the head is carried by. */
const LOOK_CHAIN = (['hips', 'spine', 'chest', 'neck'] as const).map(boneIndex);
const FINGERS_AT = boneIndex(FINGER_BONES[0]);

export class CharacterRig implements ICharacterRig {
  readonly root = new Group();
  readonly animator: Animator;
  readonly height: number;
  private readonly bones: Bone[];
  private readonly hipsBind = new Vector3();
  private readonly mesh: SkinnedMesh;
  private readonly material: MeshStandardMaterial;
  private outline: SkinnedMesh<BufferGeometry, MeshBasicMaterial> | null = null;
  private readonly sockets: Record<'left' | 'right', Object3D>;
  private readonly blob: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly scale: number;
  private readonly flashColor = new Color();
  private flashLeft = 0;
  private flashDur = 1;
  private readonly face = new FaceAnimator();
  private readonly faceUniforms = faceUniforms();
  private readonly hands: Record<'left' | 'right', Grip> = { left: [...grip('idle', false)], right: [...grip('idle', false)] };
  private readonly lookTarget = new Vector3();
  private looking = false;
  private lookYaw = 0;
  private lookPitch = 0;

  constructor(private readonly look: Look, initial: AnimClip = 'idle') {
    const { geometry, proportions: p, face } = acquireLook(look);
    this.height = p.H;
    this.bones = SKIN_BONES.map((name) => {
      const b = new Bone();
      b.name = name;
      b.position.fromArray(p.offsets[name]);
      return b;
    });
    for (const name of SKIN_BONES) {
      const parent = parentOf(name);
      (parent ? this.bones[boneIndex(parent)] : this.root).add(this.bones[boneIndex(name)]);
    }
    this.hipsBind.copy(this.bones[0].position);
    const s = p.H / REF_HEIGHT;
    this.sockets = { left: this.socket('handL', s, 1), right: this.socket('handR', s, -1) };
    this.root.updateMatrixWorld(true);

    const u = this.faceUniforms;
    u.head.set(face.centre[0] * s, face.centre[1] * s, face.centre[2] * s, s);
    u.eye.set(...face.eye, face.lidTravel);
    this.material = createBodyMaterial(u);
    this.mesh = new SkinnedMesh(geometry, this.material);
    this.mesh.castShadow = true;
    this.mesh.boundingSphere = new Sphere(new Vector3(0, p.H / 2, 0), p.H * 1.1);
    this.mesh.bind(new Skeleton(this.bones));
    this.root.add(this.mesh);

    this.scale = s;
    this.blob = contactShadow();
    this.root.add(this.blob);

    this.animator = new Animator(CLIP_LIBRARY[initial], s);
    this.update(0);
  }

  get currentClip(): string {
    return this.animator.def.name;
  }

  get progress(): number {
    return this.animator.progress;
  }

  get finished(): boolean {
    return this.animator.finished;
  }

  play(clip: AnimClip | AnimClipDef, opts?: PlayAnimOptions): void {
    this.animator.play(typeof clip === 'string' ? CLIP_LIBRARY[clip] : clip, opts);
  }

  getClipDef(clip: AnimClip): AnimClipDef {
    return CLIP_LIBRARY[clip];
  }

  getBone(bone: BoneName): Object3D {
    return this.bones[boneIndex(bone)];
  }

  getBoneWorldPosition(bone: BoneName, out = new Vector3()): Vector3 {
    const b = this.bones[boneIndex(bone)];
    b.updateWorldMatrix(true, false);
    return out.setFromMatrixPosition(b.matrixWorld);
  }

  /**
   * Palm socket: +Y runs along the grip (out of the thumb side of the fist),
   * +Z points toward the fingertips. Model weapons with the handle at the
   * origin and the length along +Y. Attaching resets the object's local
   * transform; detaching (null) re-parents to the scene keeping world pose.
   */
  attachToHand(hand: 'left' | 'right', obj: Object3D | null): void {
    const socket = this.sockets[hand];
    for (const child of [...socket.children]) {
      if (child !== obj) this.release(child);
    }
    if (!obj || obj.parent === socket) return;
    socket.add(obj);
    obj.position.set(0, 0, 0);
    obj.quaternion.identity();
  }

  flash(color: number, duration: number): void {
    this.flashColor.set(color);
    this.flashDur = Math.max(1e-3, duration);
    this.flashLeft = this.flashDur;
  }

  setOutline(on: boolean, color = 0xff3030): void {
    if (!on && !this.outline) return;
    if (!this.outline) {
      this.outline = new SkinnedMesh(this.mesh.geometry, createOutlineMaterial(color));
      this.outline.boundingSphere = this.mesh.boundingSphere;
      this.outline.bind(this.mesh.skeleton, this.mesh.bindMatrix);
      this.root.add(this.outline);
    }
    this.outline.visible = on;
    this.outline.material.color.set(color);
  }

  speak(seconds: number): void {
    this.face.speak(seconds);
  }

  get speaking(): boolean {
    return this.face.speaking;
  }

  lookAt(target: Vector3 | null): void {
    this.looking = target !== null;
    if (target) this.lookTarget.copy(target);
  }

  get castShadow(): boolean {
    return this.mesh.castShadow;
  }

  setCastShadow(on: boolean): void {
    this.mesh.castShadow = on;
  }

  update(dt: number): void {
    const a = this.animator;
    a.update(dt);
    for (let i = 0; i < BONES.length; i++) this.bones[i].quaternion.fromArray(a.pose, i * 4);
    this.bones[0].position.set(this.hipsBind.x + a.root[0], this.hipsBind.y + a.root[1], this.hipsBind.z + a.root[2]);
    const strikes = a.def.impactAt !== undefined;
    this.face.update(dt, moodOf(a.def.name, strikes));
    this.turnHead(dt);
    this.closeHands(dt, a.def.name, strikes);
    const f = this.face;
    this.faceUniforms.pose.set(f.jaw, f.lids, f.brows, f.corners);
    this.placeBlob();
    if (this.flashLeft <= 0) return;
    this.flashLeft = Math.max(0, this.flashLeft - dt);
    // Bright enough to read as a hit, dim enough that the face survives it.
    this.material.emissive.copy(this.flashColor).multiplyScalar((0.5 * this.flashLeft) / this.flashDur);
  }

  dispose(): void {
    this.attachToHand('left', null);
    this.attachToHand('right', null);
    this.root.removeFromParent();
    releaseLook(this.look);
    this.material.dispose();
    this.blob.material.dispose();
    this.outline?.material.dispose();
  }

  /** Head and eyes toward the look target, on top of whatever the clip does with them. */
  private turnHead(dt: number): void {
    let yaw = 0;
    let pitch = 0;
    if (this.looking) {
      this.root.worldToLocal(_dir.copy(this.lookTarget));
      this.getBoneWorldPosition('head', _head);
      _dir.sub(this.root.worldToLocal(_head));
      yaw = Math.atan2(_dir.x, _dir.z);
      pitch = Math.atan2(_dir.y, Math.hypot(_dir.x, _dir.z));
      // Nobody looks over their own back.
      if (Math.abs(yaw) > LOOK_YAW * 1.7) yaw = pitch = 0;
      yaw = Math.max(-LOOK_YAW, Math.min(LOOK_YAW, yaw));
      pitch = Math.max(-LOOK_PITCH, Math.min(LOOK_PITCH, pitch));
    }
    this.lookYaw = damp(this.lookYaw, yaw, LOOK_RATE, dt);
    this.lookPitch = damp(this.lookPitch, pitch, LOOK_RATE, dt);
    this.faceUniforms.gaze.set(this.face.gazeX + this.lookYaw * EYES_SHARE, this.face.gazeY + this.lookPitch * EYES_SHARE);
    if (Math.abs(this.lookYaw) + Math.abs(this.lookPitch) < 1e-3) return;
    _parent.identity();
    for (const b of LOOK_CHAIN) _parent.multiply(this.bones[b].quaternion);
    const k = 1 - EYES_SHARE;
    _turn.setFromAxisAngle(Y, this.lookYaw * k).multiply(_pitch.setFromAxisAngle(X, -this.lookPitch * k));
    // The turn is about the body's own axes: carry it into the frame of the neck.
    const head = this.bones[HEAD].quaternion;
    head.premultiply(_parent).premultiply(_turn).premultiply(_inv.copy(_parent).invert());
  }

  /** Fingers follow what the body is doing: fists in a fight, loose otherwise, closed round anything held. */
  private closeHands(dt: number, clip: string, strikes: boolean): void {
    for (const side of ['left', 'right'] as const) {
      const holds = this.sockets[side].children.length > 0;
      const to = holds ? grip('fist', true) : grip(clip, strikes, side);
      const now = this.hands[side];
      for (let i = 0; i < 3; i++) now[i] = damp(now[i], to[i], 16, dt);
      const x = side === 'left' ? 1 : -1;
      const at = side === 'left' ? FINGERS_AT : FINGERS_AT + 3;
      this.bones[at].rotation.z = -x * now[0];
      this.bones[at + 1].rotation.z = -x * now[1];
      const t = now[2];
      this.bones[at + 2].rotation.set(-0.95 * t, -x * 0.5 * t, -x * 0.7 * t);
    }
  }

  /** Under the body between hips and head, stretched when lying down, fading as the body leaves the ground. */
  private placeBlob(): void {
    const hips = this.bones[0].position;
    this.getBoneWorldPosition('head', _head);
    this.root.worldToLocal(_head);
    const dx = _head.x - hips.x;
    const dz = _head.z - hips.z;
    const along = Math.hypot(dx, dz);
    const r = BLOB_R * this.scale * 2;
    this.blob.position.set(hips.x + dx * 0.5, 0.012, hips.z + dz * 0.5);
    this.blob.rotation.y = Math.atan2(dx, dz);
    this.blob.scale.set(r, 1, r + along * BLOB_STRETCH);
    const lift = Math.max(0, hips.y - this.hipsBind.y);
    this.blob.material.opacity = BLOB_OPACITY * Math.max(0, 1 - lift / (0.9 * this.scale));
  }

  private socket(hand: BoneName, s: number, side: 1 | -1): Object3D {
    const o = new Object3D();
    o.name = `${hand}Socket`;
    o.position.set(-side * PALM_IN * s, -PALM_DROP * s, 0);
    o.rotation.x = Math.PI / 2;
    this.bones[boneIndex(hand)].add(o);
    return o;
  }

  private release(child: Object3D): void {
    const scene = this.root.parent;
    if (scene) scene.attach(child);
    else child.removeFromParent();
  }
}
