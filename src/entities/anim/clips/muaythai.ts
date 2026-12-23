/**
 * 泰拳, for the champion of the promenade ring: tall and square on, the weight
 * on the back foot so the front one can check or push, hands high. His strikes
 * start from and return to that stance, and he throws with shin, knee and
 * elbow rather than fists. Authored like attacks.ts.
 */
import type { AnimClipDef, Pose } from '../../../core/types';
import {
  ANKLE, body, clip, gaze, key, type ArmTarget, type BodySpec, type FootPlant,
} from '../poses';

const FEET: readonly [FootPlant, FootPlant] = [
  { at: [0.12, ANKLE + 0.03, 0.17], yaw: -0.05, pitch: 0.3 },
  { at: [-0.16, ANKLE, -0.13], yaw: -0.55 },
];
/** Gloves at the brows, elbows wide enough to catch a kick. */
const HIGH_L: ArmTarget = { at: [0.11, 1.56, 0.36], pole: [0.7, -1, 0.2], hand: [0.2, -0.5, 0] };
const HIGH_R: ArmTarget = { at: [-0.1, 1.55, 0.27], pole: [-0.7, -1, 0.2], hand: [0.2, 0.5, 0] };
const MT: BodySpec = {
  root: [-0.01, -0.045, -0.02], hips: [-0.02, -0.22, 0], spine: [0.06, 0.06, 0], chest: [0.05, 0.05, 0],
  feet: FEET, armL: HIGH_L, armR: HIGH_R,
};
const mt = (over: BodySpec): Pose => {
  const s = { ...MT, ...over };
  return body({ ...gaze(s), ...s });
};
const STANCE = mt({});

/** The front foot taps time while he waits. */
const mtIdle = clip('mtIdle', 1.1, true, [
  key(0, STANCE, 'inOutQuad'),
  key(0.3, mt({
    root: [-0.02, -0.03, -0.03], feet: [{ at: [0.12, ANKLE + 0.13, 0.19], yaw: -0.05, pitch: 0.2 }, FEET[1]],
    armL: { ...HIGH_L, at: [0.11, 1.59, 0.38] },
  }), 'inOutQuad'),
  key(0.6, mt({ root: [0, -0.06, 0], armR: { ...HIGH_R, at: [-0.1, 1.53, 0.29] } }), 'inOutQuad'),
  key(1, STANCE),
]);

/** One hand sweeps down behind him to swing the hips through. */
const SWEEP_R: ArmTarget = { at: [-0.42, 0.92, -0.18], pole: [0, -1, -1] };

/** 掃脛: the shin chops down across the thigh. */
const mtLowKick = clip('mtLowKick', 0.5, false, [
  key(0, STANCE, 'outQuad'),
  key(0.24, mt({
    root: [0.06, -0.05, 0.03], hips: [0, 0.35, -0.12], spine: [0.05, -0.1, 0],
    feet: [{ at: [0.14, ANKLE + 0.02, 0.19], yaw: 0.5, pitch: 0.2 }, { at: [-0.28, 0.42, -0.02], pitch: 0.8 }], armR: SWEEP_R,
  }), 'outCubic'),
  key(0.46, mt({
    root: [0.1, -0.05, 0.06], hips: [0.04, 1.05, -0.18], spine: [0.08, -0.3, 0], chest: [0.03, -0.15, 0],
    feet: [{ at: [0.14, ANKLE + 0.03, 0.19], yaw: 1.1, pitch: 0.3 }, { at: [0.06, 0.52, 0.74], pitch: 0.9 }], armR: SWEEP_R,
  }), 'inOutQuad'),
  key(0.7, mt({
    root: [0.05, -0.05, 0.02], hips: [0, 0.4, -0.08], spine: [0.05, -0.1, 0],
    feet: [{ at: [0.13, ANKLE + 0.02, 0.18], yaw: 0.4, pitch: 0.2 }, { at: [-0.22, 0.3, 0.16], pitch: 0.5 }],
  }), 'inOutQuad'),
  key(1, STANCE),
], 0.46);

const PULL_L: ArmTarget = { at: [0.12, 1.36, 0.36], pole: [0.8, -1, 0] };
const PULL_R: ArmTarget = { at: [-0.12, 1.34, 0.34], pole: [-0.8, -1, 0] };

/** 飛膝: off the back foot, both hands dragging the head down on to it. */
const mtKnee = clip('mtKnee', 0.75, false, [
  key(0, STANCE, 'outQuad'),
  key(0.24, mt({
    root: [0, -0.24, 0.02], hips: [0.2, -0.1, 0], spine: [0.22, 0, 0],
    feet: [{ at: [0.12, ANKLE, 0.2] }, { at: [-0.14, ANKLE + 0.04, -0.22], pitch: 0.7 }],
    armL: { at: [0.2, 1.4, 0.5], pole: [0.6, -1, 0] }, armR: { at: [-0.2, 1.4, 0.48], pole: [-0.6, -1, 0] },
  }), 'outCubic'),
  key(0.46, mt({
    root: [0, 0.2, 0.14], hips: [-0.34, 0.24, 0], spine: [0.18, -0.05, 0], chest: [0.12, -0.05, 0],
    feet: [{ at: [0.1, 0.34, -0.3], pitch: 1.1 }, { at: [-0.05, 0.84, 0.12], pitch: 1.0 }], armL: PULL_L, armR: PULL_R,
  }), 'inOutQuad'),
  key(0.58, mt({
    root: [0, 0.12, 0.13], hips: [-0.28, 0.18, 0], spine: [0.2, -0.03, 0], chest: [0.12, -0.03, 0],
    feet: [{ at: [0.1, 0.24, -0.2], pitch: 0.9 }, { at: [-0.05, 0.78, 0.12], pitch: 0.9 }], armL: PULL_L, armR: PULL_R,
  }), 'inQuad'),
  key(0.78, mt({ root: [0, -0.16, 0.04], hips: [0.1, -0.1, 0], spine: [0.18, 0, 0], feet: [{ at: [0.12, ANKLE, 0.16] }, { at: [-0.15, ANKLE, 0] }] }), 'inOutQuad'),
  key(1, STANCE),
], 0.46);

export const THAI_ATTACK_DEFS: readonly AnimClipDef[] = [mtLowKick, mtKnee];
export const THAI_CLIP_DEFS: readonly AnimClipDef[] = [mtIdle];
