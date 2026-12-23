/**
 * A cat that moves like one: walks and gallops along a path, sits, washes,
 * loafs, watches people. Poses are given as the world angles of each limb in
 * side view, so a leg always lands where the pose says whatever the back is
 * doing; gaits are swung on top.
 */
import { Group, Vector3, type Mesh, type Texture } from 'three';
import { damp, TAU, turnTowards, wrapAngle, yawTo } from '../../core/math';
import type { CatPose, GameTime, ICat } from '../../core/types';
import { contactShadow } from '../rig/CharacterRig';
import { buildCat, JOINT, TAIL_TIP, type CatBone, type CatModel } from './catModel';

/** Side-view angle of a limb: 0 hangs down, positive swings back. */
type Angle = number;

interface Shape {
  /** Hip height. */
  y: number;
  /** Nose-up tilt of the back at the hips, then what the spine and chest add. */
  tilt: number;
  arch: number;
  neck: number;
  head: number;
  /** Front leg: how far it is folded (0 = as straight as the shoulder height allows). */
  tuck: number;
  thigh: Angle;
  shank: Angle;
  hock: Angle;
  /** Tail: lift at the root, curl per joint, sideways wrap per joint. */
  tail: number;
  curl: number;
  wrap: number;
}

const KEYS = ['y', 'tilt', 'arch', 'neck', 'head', 'tuck', 'thigh', 'shank', 'hock', 'tail', 'curl', 'wrap'] as const;

const angleOf = (a: readonly [number, number], b: readonly [number, number]): Angle => Math.atan2(a[1] - b[1], a[0] - b[0]);
const TOE = [0, -0.16] as const;
const REST = {
  arm: angleOf(JOINT.arm, JOINT.wrist),
  thigh: angleOf(JOINT.thigh, JOINT.shank),
  shank: angleOf(JOINT.shank, JOINT.hock),
  hock: angleOf(JOINT.hock, TOE),
} as const;

const STAND: Shape = {
  y: JOINT.pelvis[0], tilt: 0, arch: 0, neck: 0, head: 0, tuck: 0,
  thigh: REST.thigh, shank: REST.shank, hock: REST.hock, tail: 0.5, curl: 0.28, wrap: 0,
};
const SIT: Shape = {
  y: 0.088, tilt: 0.6, arch: 0.1, neck: 0.1, head: 0, tuck: 0,
  thigh: -1.75, shank: 1.2, hock: -1.35, tail: -0.45, curl: -0.12, wrap: 0.62,
};
const POSES: Readonly<Record<CatPose, Shape>> = {
  stand: STAND,
  sit: SIT,
  groom: { ...SIT, neck: -0.45, head: -0.55 },
  crouch: {
    y: 0.135, tilt: 0.02, arch: 0.05, neck: -0.05, head: 0.1, tuck: 0.85,
    thigh: -1.15, shank: 1.25, hock: -1.3, tail: -0.3, curl: 0.06, wrap: 0.1,
  },
  sleep: {
    y: 0.115, tilt: -0.06, arch: 0.02, neck: -0.35, head: -0.25, tuck: 1,
    thigh: -1.3, shank: 1.35, hock: -1.35, tail: -0.35, curl: -0.04, wrap: 0.75,
  },
};

/** The tail's four lengths at rest: how long, how steep, and how far off the floor the far end of each has to stay. */
const TAIL = ([[JOINT.tail0, JOINT.tail1, 0.022], [JOINT.tail1, JOINT.tail2, 0.02], [JOINT.tail2, JOINT.tail3, 0.019], [JOINT.tail3, TAIL_TIP, 0.013]] as const)
  .map(([a, b, thick]) => ({ length: Math.hypot(b[0] - a[0], b[1] - a[1]), slope: Math.atan2(b[0] - a[0], a[1] - b[1]), thick }));
const TAIL_BONES = ['tail0', 'tail1', 'tail2', 'tail3'] as const;

/** Faster than this it stops walking and bounds. */
const RUN_FROM = 1.9;
const TURN = { walk: 5, run: 9 } as const;
const ARRIVE = 0.12;
const NECK_MAX = 1.1;

export class Cat implements ICat {
  readonly root = new Group();
  readonly position = this.root.position;
  pose: CatPose = 'stand';
  private readonly model: CatModel;
  private readonly shade = contactShadow();
  private readonly now: Shape = { ...STAND };
  private path: Vector3[] = [];
  private speed = 0;
  private phase = 0;
  private t = Math.random() * 20;
  private blink = 2;
  private target: Vector3 | null = null;
  private readonly look = { yaw: 0, pitch: 0 };

  constructor(readonly id: string, coat: number, env: Texture | null, position: Vector3, yaw: number) {
    this.model = buildCat(coat, env);
    this.root.name = `cat:${id}`;
    this.shade.position.set(0, 0.012, -0.02);
    this.shade.scale.set(0.34, 1, 0.62);
    this.root.add(this.model.mesh, this.shade);
    this.teleport(position, yaw);
  }

  get facing(): number {
    return this.root.rotation.y;
  }

  set facing(yaw: number) {
    this.root.rotation.y = yaw;
  }

  get moving(): boolean {
    return this.path.length > 0;
  }

  /** The skin, for the shadow budget. */
  get mesh(): Mesh {
    return this.model.mesh;
  }

  go(path: readonly Vector3[], speed: number): void {
    this.path = path.map((p) => p.clone().setY(0));
    this.speed = speed;
  }

  stop(): void {
    this.path.length = 0;
  }

  teleport(position: Vector3, yaw = this.facing): void {
    this.stop();
    this.position.copy(position).setY(0);
    this.facing = yaw;
  }

  watch(target: Vector3 | null): void {
    this.target = target;
  }

  update(time: GameTime): void {
    const { dt } = time;
    this.t += dt;
    this.step(dt);
    const moving = this.moving;
    const want = moving ? STAND : POSES[this.pose];
    const rate = moving ? 14 : 5;
    for (const k of KEYS) this.now[k] = damp(this.now[k], want[k], rate, dt);
    this.turnHead(dt);
    this.apply(moving ? this.speed : 0);
    this.eyes(dt);
  }

  dispose(): void {
    this.root.removeFromParent();
    this.shade.material.dispose();
    this.model.dispose();
  }

  private step(dt: number): void {
    const to = this.path[0];
    if (!to) return;
    const d = Math.hypot(to.x - this.position.x, to.z - this.position.z);
    const run = this.speed > RUN_FROM;
    if (d < ARRIVE + this.speed * dt) {
      this.path.shift();
      if (!this.path.length) this.phase = 0;
      return;
    }
    this.facing = turnTowards(this.facing, yawTo(this.position, to), (run ? TURN.run : TURN.walk) * dt);
    // Straight at the corner whatever way it is still turning: it cuts, it never circles.
    this.position.x += ((to.x - this.position.x) / d) * this.speed * dt;
    this.position.z += ((to.z - this.position.z) / d) * this.speed * dt;
    // One stride carries it a body length at a walk, two at a gallop.
    this.phase = (this.phase + (this.speed * dt) / (run ? 1.15 : 0.42)) % 1;
  }

  private turnHead(dt: number): void {
    let yaw = 0;
    let pitch = 0;
    if (this.target && !(this.pose === 'sleep' && !this.moving)) {
      yaw = wrapAngle(yawTo(this.position, this.target) - this.facing);
      pitch = Math.atan2(this.target.y + 1.5 - 0.35, Math.hypot(this.target.x - this.position.x, this.target.z - this.position.z));
      if (Math.abs(yaw) > NECK_MAX * 1.9) yaw = pitch = 0;
      yaw = Math.max(-NECK_MAX, Math.min(NECK_MAX, yaw));
      pitch = Math.min(0.8, pitch);
    } else if (!this.moving && this.pose !== 'sleep') yaw = Math.sin(this.t * 0.31) * Math.sin(this.t * 0.17) * 0.9;
    this.look.yaw = damp(this.look.yaw, yaw, 7, dt);
    this.look.pitch = damp(this.look.pitch, pitch, 7, dt);
  }

  /** Sleepy cats keep them shut; the rest blink. */
  private eyes(dt: number): void {
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 4;
    const shut = this.blink < 0 || (this.pose === 'sleep' && !this.moving);
    for (const lid of this.model.lids) lid.visible = shut;
  }

  private rot(bone: CatBone, x: number, y = 0, z = 0): void {
    this.model.bones[bone].rotation.set(x, y, z);
  }

  private apply(speed: number): void {
    const s = this.now;
    const run = speed > RUN_FROM;
    const w = this.phase * TAU;
    const breath = speed > 0 ? 0 : Math.sin(this.t * 2.1) * 0.012;
    // Bounding: the back opens and closes like a bow; walking it only sways.
    const flex = run ? Math.sin(w) * 0.3 : 0;
    const bob = run ? Math.max(0, Math.sin(w + 0.6)) * 0.055 : speed > 0 ? Math.sin(2 * w) * 0.004 : 0;
    const { pelvis } = this.model.bones;
    pelvis.position.y = s.y + bob;
    pelvis.position.x = speed > 0 && !run ? Math.sin(w) * 0.006 : 0;
    // Pitches are nose-up positive here; the bones turn the other way about X.
    const back = s.tilt + flex * 0.5;
    this.rot('pelvis', -back, 0, speed > 0 && !run ? Math.sin(w) * 0.05 : 0);
    this.rot('spine', -(s.arch * 0.5 - flex) - breath, speed > 0 && !run ? Math.sin(w) * 0.05 : 0);
    this.rot('chest', -(s.arch * 0.5 - flex * 0.7) + breath);
    const chest = back + s.arch - flex * 1.7;
    this.rot('neck', chest * 0.55 - s.neck - this.look.pitch * 0.35, this.look.yaw * 0.45);
    const lick = this.pose === 'groom' && speed === 0 ? Math.max(0, Math.sin(this.t * 5)) * 0.16 : 0;
    this.rot('head', chest * 0.45 - s.head - this.look.pitch * 0.45 + lick, this.look.yaw * 0.55, this.look.yaw * -0.12);
    this.tail(back, speed);
    this.front(chest, speed, run, w);
    this.hind(back, speed, run, w);
  }

  /** Down is down whatever the hips are doing, and where there is pavement it lies along it. */
  private tail(back: number, speed: number): void {
    const s = this.now;
    const sway = speed > 0 ? Math.sin(this.phase * TAU) * 0.12 : Math.sin(this.t * 1.3) * 0.1 + Math.sin(this.t * 0.47) * 0.12;
    const [up, aft] = [JOINT.tail0[0] - JOINT.pelvis[0], JOINT.pelvis[1] - JOINT.tail0[1]];
    let height = this.model.bones.pelvis.position.y + up * Math.cos(back) - aft * Math.sin(back);
    // Pitch in the world so far; the root bone starts from the tilt of the hips.
    let was = -back;
    let pitch = s.tail;
    for (const [i, bone] of TAIL_BONES.entries()) {
      const { length, slope, thick } = TAIL[i]!;
      if (i > 0) pitch += s.curl * (1.2 - i * 0.2);
      const lowest = Math.asin(Math.max(-1, Math.min(1, (thick - height) / length))) - slope;
      pitch = Math.max(pitch, lowest);
      height += Math.sin(pitch + slope) * length;
      this.rot(bone, pitch - was, i === 0 ? s.wrap * 0.6 + sway * 0.5 : s.wrap + sway * (0.25 + i * 0.35));
      was = pitch;
    }
  }

  /** Two equal bones between the shoulder and the floor: they fold as far as the height says. */
  private front(chest: number, speed: number, run: boolean, w: number): void {
    const s = this.now;
    const shoulder = s.y + Math.sin(chest * 0.8) * 0.25 - 0.03;
    const reach = 0.205;
    const bend = Math.acos(Math.min(1, Math.max(0.12, shoulder / reach))) * (1 - s.tuck * 0.1);
    for (const [side, off] of [['L', 0], ['R', Math.PI]] as const) {
      const g = run ? off * 0.22 : off;
      const swing = speed > 0 ? Math.sin(w + g) * (run ? 0.95 : 0.42) : 0;
      const lift = speed > 0 ? Math.max(0, Math.cos(w + g)) * (run ? 1 : 0.6) : 0;
      let upper = bend + swing;
      let lower = -bend * (1 + s.tuck * 0.35) + swing * 0.7 - lift;
      if (this.pose === 'groom' && speed === 0 && side === 'L') {
        upper = -1.15;
        lower = -2.5 - Math.max(0, Math.sin(this.t * 5)) * 0.2;
      }
      this.rot(`arm${side}`, chest + upper - REST.arm);
      this.rot(`wrist${side}`, lower - upper);
    }
  }

  private hind(back: number, speed: number, run: boolean, w: number): void {
    const s = this.now;
    for (const [side, off] of [['L', Math.PI * 0.5], ['R', Math.PI * 1.5]] as const) {
      const g = run ? Math.PI + off * 0.15 : off;
      const swing = speed > 0 ? Math.sin(w + g) * (run ? 1 : 0.4) : 0;
      const lift = speed > 0 ? Math.max(0, Math.cos(w + g)) * (run ? 0.7 : 0.4) : 0;
      const thigh = s.thigh + swing - lift * 0.4;
      const shank = s.shank + swing * 0.7 + lift * 0.5;
      const hock = s.hock + swing * 0.6;
      this.rot(`thigh${side}`, back + thigh - REST.thigh);
      this.rot(`shank${side}`, shank - REST.shank - (thigh - REST.thigh));
      this.rot(`hock${side}`, hock - REST.hock - (shank - REST.shank));
    }
  }
}
