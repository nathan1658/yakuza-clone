/**
 * The two kung fu styles 陳浩南 learns on the street, plus the parry and the
 * knife work. Authored like attacks.ts (character space, IK targets), but each
 * style has a stance of its own that its strikes start from and return to:
 *  - 詠春 Wing Chun: narrow, upright, both hands guarding the centre line;
 *  - 洪拳 Hung Gar: a deep horse stance, claws high and low.
 */
import type { AnimClipDef, AnimKeyframe, Pose } from '../../../core/types';
import type { Euler3 } from '../ik';
import {
  ANKLE, FIGHT_STANCE, GUARD_R, STANCE_FEET, body, clip, fight, gaze, key,
  type ArmTarget, type BodySpec, type FootPlant,
} from '../poses';

const styled = (base: BodySpec) => (over: BodySpec): Pose => {
  const s = { ...base, ...over };
  return body({ ...gaze(s), ...s });
};

// ---------------------------------------------------------------------------
// 詠春

/** 二字鉗羊馬: feet shoulder-wide, toes and knees turned in, weight sunk straight down. */
const WC_FEET: readonly [FootPlant, FootPlant] = [
  { at: [0.15, ANKLE, 0.13], yaw: -0.3 },
  { at: [-0.15, ANKLE, -0.08], yaw: 0.22 },
];
const WC_STEP: readonly [FootPlant, FootPlant] = [
  { at: [0.13, ANKLE, 0.3], yaw: -0.2 },
  { at: [-0.14, ANKLE + 0.03, -0.12], yaw: 0.1, pitch: 0.25 },
];
/** 問手 out front, 護手 by the chest: both on the centre line. */
const MAN_SAU: ArmTarget = { at: [0.03, 1.3, 0.47], pole: [0.35, -1, 0], hand: [-0.2, -0.3, 0] };
const WU_SAU: ArmTarget = { at: [-0.02, 1.27, 0.25], pole: [-0.5, -1, 0], hand: [-0.6, 0.3, 0] };
const WC: BodySpec = {
  root: [0, -0.09, 0], hips: [-0.03, -0.12, 0], spine: [0.02, 0.04, 0], chest: [0, 0.04, 0],
  feet: WC_FEET, armL: MAN_SAU, armR: WU_SAU,
};
const wc = styled(WC);
const WC_STANCE = wc({});

const CENTRE: Euler3 = [0, 1.44, 1.3];
const BODY_LINE: Euler3 = [0, 1.18, 1.3];
const fistL = (at: Euler3, ext: number): ArmTarget => ({ at, ext, pole: [0.25, -1, 0], hand: [0, 0, 0] });
const fistR = (at: Euler3, ext: number): ArmTarget => ({ at, ext, pole: [-0.25, -1, 0], hand: [0, 0, 0] });
const BACK_L: ArmTarget = { at: [0.03, 1.26, 0.22], pole: [0.5, -1, 0] };
const BACK_R: ArmTarget = { at: [-0.03, 1.26, 0.22], pole: [-0.5, -1, 0] };

const wcIdle = clip('wcIdle', 1.8, true, [
  key(0, WC_STANCE, 'inOutQuad'),
  key(0.5, wc({
    root: [0, -0.1, 0.01], chest: [0.02, 0.05, 0],
    armL: { ...MAN_SAU, at: [0.03, 1.31, 0.49] }, armR: { ...WU_SAU, at: [-0.02, 1.26, 0.24] },
  }), 'inOutQuad'),
  key(1, WC_STANCE),
]);

/** 日字衝拳: straight from the centre line, the other hand already coming back for the next. */
const wcPunchL = clip('wcPunchL', 0.27, false, [
  key(0, WC_STANCE, 'outCubic'),
  key(0.4, wc({ root: [0, -0.1, 0.07], hips: [0, -0.3, 0], spine: [0.08, -0.04, 0], feet: WC_STEP, armL: fistL(CENTRE, 0.97), armR: BACK_R }), 'inOutQuad'),
  key(0.6, wc({ root: [0, -0.1, 0.06], hips: [0, -0.26, 0], spine: [0.07, 0, 0], feet: WC_STEP, armL: fistL(CENTRE, 0.86), armR: BACK_R }), 'inOutQuad'),
  key(1, WC_STANCE),
], 0.4);
const wcPunchR = clip('wcPunchR', 0.27, false, [
  key(0, WC_STANCE, 'outCubic'),
  key(0.4, wc({ root: [0, -0.1, 0.07], hips: [0, 0.14, 0], spine: [0.08, 0.08, 0], feet: WC_STEP, armR: fistR(CENTRE, 0.97), armL: BACK_L }), 'inOutQuad'),
  key(0.6, wc({ root: [0, -0.1, 0.06], hips: [0, 0.1, 0], spine: [0.07, 0.05, 0], feet: WC_STEP, armR: fistR(CENTRE, 0.86), armL: BACK_L }), 'inOutQuad'),
  key(1, WC_STANCE),
], 0.4);

/** 批肘: the right elbow comes across at jaw height. */
const wcElbow = clip('wcElbow', 0.38, false, [
  key(0, WC_STANCE, 'outQuad'),
  key(0.18, wc({ hips: [0, -0.4, 0], spine: [0.05, -0.15, 0], armR: { at: [-0.3, 1.36, 0.12], pole: [-1, -0.1, -0.3] } }), 'outCubic'),
  key(0.44, wc({
    root: [0, -0.1, 0.12], hips: [0.03, 0.35, 0], spine: [0.1, 0.3, 0], chest: [0.03, 0.15, 0], feet: WC_STEP,
    armR: { at: [0.16, 1.43, 0.24], pole: [-0.5, 0.25, 1], hand: [0, 0.8, 0] }, armL: { at: [0.1, 1.3, 0.3], pole: [1, -0.6, 0] },
  }), 'inOutQuad'),
  key(0.66, wc({
    root: [0, -0.1, 0.1], hips: [0.03, 0.4, 0], spine: [0.1, 0.32, 0], feet: WC_STEP,
    armR: { at: [0.18, 1.42, 0.2], pole: [-0.5, 0.25, 1], hand: [0, 0.8, 0] },
  }), 'inOutQuad'),
  key(1, WC_STANCE),
], 0.44);

/** 抱牌掌: both palms, one high one low, with the whole body behind them. */
const wcPalm = clip('wcPalm', 0.52, false, [
  key(0, WC_STANCE, 'inOutQuad'),
  key(0.24, wc({
    root: [0, -0.16, -0.05], hips: [0.02, 0, 0], spine: [-0.02, 0, 0],
    armL: { at: [0.13, 1.28, 0.2], pole: [1, -0.8, -0.2], hand: [-0.8, 0, 0] }, armR: { at: [-0.13, 1.08, 0.18], pole: [-1, -0.6, -0.2], hand: [0.8, 0, 0] },
  }), 'outCubic'),
  key(0.44, wc({
    root: [0, -0.13, 0.18], hips: [0.06, 0, 0], spine: [0.16, 0, 0], chest: [0.05, 0, 0], feet: WC_STEP,
    armL: { at: [0.06, 1.42, 1.2], ext: 0.95, pole: [0.7, -1, 0], hand: [-1.2, 0, 0] },
    armR: { at: [-0.06, 1.12, 1.2], ext: 0.95, pole: [-0.7, -1, 0], hand: [1.1, 0, 0] },
  }), 'inOutQuad'),
  key(0.68, wc({
    root: [0, -0.12, 0.15], hips: [0.05, 0, 0], spine: [0.12, 0, 0], feet: WC_STEP,
    armL: { at: [0.06, 1.42, 1.2], ext: 0.85, pole: [0.7, -1, 0], hand: [-1.1, 0, 0] },
    armR: { at: [-0.06, 1.14, 1.2], ext: 0.85, pole: [-0.7, -1, 0], hand: [1, 0, 0] },
  }), 'inOutQuad'),
  key(1, WC_STANCE),
], 0.44);

/** 正腳: a short stop-kick at the knee; the hands never leave the centre line. */
const wcKick = clip('wcKick', 0.4, false, [
  key(0, WC_STANCE, 'outQuad'),
  key(0.2, wc({ root: [0.05, -0.08, 0.02], hips: [-0.08, 0, 0], feet: [WC_FEET[0], { at: [-0.05, 0.38, 0.2], pitch: -0.2 }] }), 'outQuad'),
  key(0.42, wc({
    root: [0.06, -0.08, 0.03], hips: [-0.22, 0.05, 0], spine: [0.1, 0, 0],
    feet: [WC_FEET[0], { at: [-0.02, 0.56, 0.78], pitch: -1.0, yaw: -0.3 }],
  }), 'inOutQuad'),
  key(0.66, wc({ root: [0.05, -0.08, 0.02], hips: [-0.1, 0, 0], feet: [WC_FEET[0], { at: [-0.05, 0.36, 0.25], pitch: -0.2 }] }), 'inOutQuad'),
  key(1, WC_STANCE),
], 0.42);

/** 連環衝拳: eight fists down the same line; combat reads the beats from WC_FLURRY_HITS. */
export const WC_FLURRY_HITS: readonly number[] = [0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.74];
const wcFlurry = ((): AnimClipDef => {
  const keys: AnimKeyframe[] = [key(0, WC_STANCE, 'outQuad')];
  WC_FLURRY_HITS.forEach((t, i) => {
    const left = i % 2 === 0;
    const last = i === WC_FLURRY_HITS.length - 1;
    const aim = i % 3 === 1 ? BODY_LINE : CENTRE;
    const push = 0.05 + i * 0.014 + (last ? 0.06 : 0);
    keys.push(key(t, wc({
      root: [0, -0.11, push], hips: [0.02, left ? -0.28 : 0.14, 0], spine: [0.1, left ? -0.04 : 0.1, 0], feet: WC_STEP,
      ...(left ? { armL: fistL(aim, 0.97), armR: BACK_R } : { armR: fistR(aim, 0.97), armL: BACK_L }),
    }), 'inOutQuad'));
  });
  keys.push(key(0.84, wc({ root: [0, -0.11, 0.13], hips: [0.02, -0.24, 0], feet: WC_STEP, armL: fistL(CENTRE, 0.88), armR: BACK_R }), 'inOutQuad'));
  keys.push(key(1, WC_STANCE));
  return clip('wcFlurry', 1.05, false, keys, WC_FLURRY_HITS[0]);
})();

// ---------------------------------------------------------------------------
// 洪拳

/** 四平大馬: the deep, square horse stance. */
const HG_FEET: readonly [FootPlant, FootPlant] = [
  { at: [0.3, ANKLE, 0.14], yaw: 0.35 },
  { at: [-0.32, ANKLE, -0.12], yaw: -0.45 },
];
/** 子午馬: driving forward onto the lead leg. */
const HG_BOW: readonly [FootPlant, FootPlant] = [
  { at: [0.2, ANKLE, 0.42], yaw: 0.05 },
  { at: [-0.24, ANKLE + 0.03, -0.34], yaw: -0.6, pitch: 0.2 },
];
const CLAW_HIGH: ArmTarget = { at: [0.2, 1.42, 0.4], pole: [0.9, -0.8, 0], hand: [-0.7, -0.3, 0] };
const CLAW_LOW: ArmTarget = { at: [-0.2, 1.08, 0.26], pole: [-1, -0.6, -0.2], hand: [-0.5, 0.4, 0] };
const HG: BodySpec = {
  root: [0, -0.24, 0], hips: [0.04, -0.3, 0], spine: [0.08, 0.1, 0], chest: [0.02, 0.08, 0],
  feet: HG_FEET, armL: CLAW_HIGH, armR: CLAW_LOW,
};
const hg = styled(HG);
const HG_STANCE = hg({});

const hgIdle = clip('hgIdle', 2.4, true, [
  key(0, HG_STANCE, 'inOutQuad'),
  key(0.5, hg({
    root: [0, -0.265, 0.01], spine: [0.1, 0.12, 0],
    armL: { ...CLAW_HIGH, at: [0.18, 1.4, 0.43] }, armR: { ...CLAW_LOW, at: [-0.22, 1.05, 0.23] },
  }), 'inOutQuad'),
  key(1, HG_STANCE),
]);

/** 虎爪: a full-body rake from the shoulder down across the front. */
const hgClawR = clip('hgClawR', 0.56, false, [
  key(0, HG_STANCE, 'inOutQuad'),
  key(0.26, hg({
    root: [0, -0.18, -0.04], hips: [0.02, -0.75, 0], spine: [0, -0.25, 0], chest: [0, -0.1, 0],
    armR: { at: [-0.42, 1.68, -0.05], pole: [-0.6, -0.3, -0.8], hand: [-0.8, 0, 0] },
  }), 'inQuad'),
  key(0.46, hg({
    root: [0, -0.26, 0.14], hips: [0.08, 0.25, 0], spine: [0.22, 0.25, 0], chest: [0.05, 0.12, 0], feet: HG_BOW,
    armR: { at: [0.02, 1.34, 0.62], pole: [-0.8, -0.6, 0], hand: [-0.9, 0.2, 0] },
    armL: { at: [0.26, 1.16, 0.18], pole: [1, -0.6, -0.2] },
  }), 'outQuad'),
  key(0.68, hg({
    root: [0, -0.28, 0.12], hips: [0.1, 0.4, 0], spine: [0.26, 0.32, 0], feet: HG_BOW,
    armR: { at: [0.3, 1.0, 0.42], pole: [-0.4, -1, 0.2], hand: [-0.5, 0.2, 0] },
    armL: { at: [0.26, 1.16, 0.18], pole: [1, -0.6, -0.2] },
  }), 'inOutQuad'),
  key(1, HG_STANCE),
], 0.46);
/** The other claw, rising from the hip. */
const hgClawL = clip('hgClawL', 0.56, false, [
  key(0, HG_STANCE, 'inOutQuad'),
  key(0.26, hg({
    root: [0, -0.3, -0.02], hips: [0.08, 0.35, 0], spine: [0.16, 0.25, 0], feet: HG_BOW,
    armL: { at: [0.4, 0.98, 0.02], pole: [0.8, -0.4, -0.7], hand: [-0.6, 0, 0] },
  }), 'inQuad'),
  key(0.46, hg({
    root: [0, -0.2, 0.14], hips: [0.02, -0.55, 0], spine: [0.08, -0.22, 0], chest: [0, -0.12, 0], feet: HG_BOW,
    armL: { at: [-0.02, 1.5, 0.62], pole: [0.8, -0.6, 0], hand: [-1.0, -0.2, 0] },
    armR: { at: [-0.26, 1.12, 0.14], pole: [-1, -0.6, -0.2] },
  }), 'outQuad'),
  key(0.68, hg({
    root: [0, -0.2, 0.12], hips: [0.02, -0.7, 0], spine: [0.04, -0.3, 0], feet: HG_BOW,
    armL: { at: [-0.26, 1.62, 0.42], pole: [0.6, -0.8, 0.2], hand: [-0.8, -0.2, 0] },
  }), 'inOutQuad'),
  key(1, HG_STANCE),
], 0.46);

/** 雙弓千字: both fists slam out from the hips. */
const hgTwin = clip('hgTwin', 0.68, false, [
  key(0, HG_STANCE, 'inOutQuad'),
  key(0.32, hg({
    root: [0, -0.3, -0.08], hips: [0, 0, 0], spine: [-0.06, 0, 0], chest: [-0.06, 0, 0],
    armL: { at: [0.3, 1.02, -0.06], pole: [0.8, 0, -1] }, armR: { at: [-0.3, 1.02, -0.06], pole: [-0.8, 0, -1] },
  }), 'inQuad'),
  key(0.5, hg({
    root: [0, -0.27, 0.2], hips: [0.1, 0, 0], spine: [0.2, 0, 0], chest: [0.06, 0, 0], feet: HG_BOW,
    armL: { at: [0.1, 1.34, 1.3], ext: 0.97, pole: [0.8, -0.8, 0], hand: [0, -0.8, 0] },
    armR: { at: [-0.1, 1.34, 1.3], ext: 0.97, pole: [-0.8, -0.8, 0], hand: [0, 0.8, 0] },
  }), 'inOutQuad'),
  key(0.72, hg({
    root: [0, -0.26, 0.18], hips: [0.1, 0, 0], spine: [0.18, 0, 0], feet: HG_BOW,
    armL: { at: [0.1, 1.34, 1.3], ext: 0.9, pole: [0.8, -0.8, 0], hand: [0, -0.8, 0] },
    armR: { at: [-0.1, 1.34, 1.3], ext: 0.9, pole: [-0.8, -0.8, 0], hand: [0, 0.8, 0] },
  }), 'inOutQuad'),
  key(1, HG_STANCE),
], 0.5);

/** 掛搥: the fist goes all the way up and comes down like a mallet. */
const hgHammer = clip('hgHammer', 0.82, false, [
  key(0, HG_STANCE, 'inOutQuad'),
  key(0.36, hg({
    root: [0, -0.06, -0.06], hips: [-0.1, -0.5, 0], spine: [-0.18, -0.1, 0], chest: [-0.12, 0, 0],
    armR: { at: [-0.16, 2.02, -0.1], pole: [-0.6, 0, -1] }, armL: { at: [0.16, 1.46, 0.42], pole: [1, -1, 0] },
  }), 'inCubic'),
  key(0.56, hg({
    root: [0, -0.36, 0.18], hips: [0.3, 0.1, 0], spine: [0.36, 0.12, 0], chest: [0.12, 0.05, 0], feet: HG_BOW,
    armR: { at: [-0.02, 1.0, 0.64], pole: [-0.6, -0.6, 0], hand: [0.2, 0, 0] }, armL: { at: [0.3, 1.0, 0.1], pole: [1, -0.4, -0.5] },
  }), 'inOutQuad'),
  key(0.76, hg({
    root: [0, -0.36, 0.16], hips: [0.3, 0.1, 0], spine: [0.34, 0.12, 0], feet: HG_BOW,
    armR: { at: [-0.02, 0.96, 0.58], pole: [-0.6, -0.6, 0], hand: [0.2, 0, 0] },
  }), 'inOutQuad'),
  key(1, HG_STANCE),
], 0.56);

/** 掃堂腿: dropped to the floor, the right leg scythes a full circle. */
const low = (yaw: number, foot: FootPlant): Pose => hg({
  root: [0.05, -0.5, 0.02], hips: [0.25, yaw, 0], spine: [0.35, 0.1, 0], chest: [0.1, 0, 0],
  neck: [-0.3, 0, 0], head: [-0.1, 0, 0],
  feet: [{ at: [0.12, ANKLE + 0.05, 0.08], yaw, pitch: 0.5 }, foot],
  armL: { at: [0.42, 0.75, 0.2], pole: [1, 0.2, -0.5] }, armR: { at: [-0.42, 0.95, 0.05], pole: [-1, 0.2, -0.5] },
});
const hgSweep = clip('hgSweep', 0.9, false, [
  key(0, HG_STANCE, 'inQuad'),
  key(0.22, low(-1.1, { at: [-0.6, ANKLE, -0.35], pitch: 0.2 }), 'linear'),
  key(0.38, low(0.6, { at: [-0.7, ANKLE, 0.35], pitch: 0.2 }), 'linear'),
  key(0.5, low(1.7, { at: [0.05, ANKLE, 0.85], pitch: 0.2 }), 'linear'),
  key(0.64, low(3.4, { at: [0.75, ANKLE, 0.05], pitch: 0.2 }), 'linear'),
  key(0.78, low(5.0, { at: [-0.1, ANKLE, -0.7], pitch: 0.3 }), 'outQuad'),
  key(1, hg({ hips: [0.04, 2 * Math.PI - 0.3, 0] })),
], 0.5);

/** 猛虎出林: a leaping double claw, high and low. */
const hgTiger = clip('hgTiger', 0.95, false, [
  key(0, HG_STANCE, 'inOutQuad'),
  key(0.28, hg({
    root: [0, -0.38, -0.12], hips: [0.2, -0.4, 0], spine: [0.15, -0.1, 0],
    armL: { at: [0.34, 1.3, -0.1], pole: [0.8, 0.2, -1], hand: [-0.8, 0, 0] }, armR: { at: [-0.34, 1.1, -0.12], pole: [-0.8, 0.2, -1], hand: [-0.8, 0, 0] },
  }), 'outQuad'),
  key(0.42, hg({
    root: [0, 0.02, 0.12], hips: [0.05, -0.2, 0], spine: [0.05, 0, 0],
    feet: [{ at: [0.16, 0.42, 0.42], pitch: 0.2 }, { at: [-0.18, 0.2, -0.28], pitch: 0.9 }],
    armL: { at: [0.26, 1.8, 0.2], pole: [1, 0, -0.4], hand: [-0.8, 0, 0] }, armR: { at: [-0.3, 1.4, 0.1], pole: [-1, 0, -0.4], hand: [-0.8, 0, 0] },
  }), 'inQuad'),
  key(0.54, hg({
    root: [0, -0.3, 0.26], hips: [0.16, 0, 0], spine: [0.26, 0, 0], chest: [0.08, 0, 0], feet: HG_BOW,
    armL: { at: [0.08, 1.46, 1.2], ext: 0.95, pole: [0.9, -0.7, 0], hand: [-1.1, 0, 0] },
    armR: { at: [-0.08, 1.08, 1.2], ext: 0.95, pole: [-0.9, -0.7, 0], hand: [-1.1, 0, 0] },
  }), 'inOutQuad'),
  key(0.76, hg({
    root: [0, -0.3, 0.24], hips: [0.16, 0, 0], spine: [0.24, 0, 0], feet: HG_BOW,
    armL: { at: [0.08, 1.4, 1.2], ext: 0.86, pole: [0.9, -0.7, 0], hand: [-1.1, 0, 0] },
    armR: { at: [-0.08, 1.04, 1.2], ext: 0.86, pole: [-0.9, -0.7, 0], hand: [-1.1, 0, 0] },
  }), 'inOutQuad'),
  key(1, HG_STANCE),
], 0.54);

// ---------------------------------------------------------------------------
// Shared

/** 拍手: the lead forearm slaps the strike aside while the rear hand loads. */
const parry = clip('parry', 0.42, false, [
  key(0, FIGHT_STANCE, 'outCubic'),
  key(0.22, fight({
    root: [0.02, -0.12, 0.06], hips: [0, 0.05, 0], spine: [0.12, 0.25, 0], chest: [0.04, 0.15, 0],
    armL: { at: [-0.14, 1.52, 0.46], pole: [1, -0.4, 0], hand: [-0.4, 0.4, 0] },
    armR: { at: [-0.3, 1.2, -0.05], pole: [-0.6, -1, -0.5] },
  }), 'outQuad'),
  key(0.55, fight({
    root: [0.02, -0.12, 0.04], hips: [0, -0.1, 0], spine: [0.12, 0.2, 0],
    armL: { at: [-0.2, 1.46, 0.4], pole: [1, -0.4, 0], hand: [-0.4, 0.4, 0] },
    armR: { at: [-0.3, 1.2, -0.05], pole: [-0.6, -1, -0.5] },
  }), 'inOutQuad'),
  key(1, FIGHT_STANCE),
]);

/** A low, stepping knife thrust with the weapon hand. */
const stab = clip('stab', 0.6, false, [
  key(0, FIGHT_STANCE, 'inOutQuad'),
  key(0.32, fight({
    root: [0, -0.14, -0.08], hips: [0.02, -0.7, 0], spine: [0.1, -0.2, 0],
    armR: { at: [-0.32, 1.05, -0.12], pole: [-0.4, 0, -1], hand: [1.2, 0, 0] }, armL: { at: [0.12, 1.36, 0.42], pole: [0.6, -1, 0] },
  }), 'inQuad'),
  key(0.5, fight({
    root: [0, -0.18, 0.2], hips: [0.08, 0.3, 0], spine: [0.25, 0.25, 0], chest: [0.05, 0.1, 0],
    feet: [{ at: [0.13, ANKLE, 0.36], yaw: -0.05 }, { ...STANCE_FEET[1], pitch: 0.7 }],
    armR: { at: [0, 1.12, 1.3], ext: 0.96, pole: [-0.5, -1, 0], hand: [1.4, 0, 0] },
  }), 'inOutQuad'),
  key(0.7, fight({
    root: [0, -0.16, 0.14], hips: [0.06, 0.2, 0], spine: [0.2, 0.2, 0],
    feet: [{ at: [0.13, ANKLE, 0.36], yaw: -0.05 }, { ...STANCE_FEET[1], pitch: 0.7 }],
    armR: { at: [0, 1.12, 1.3], ext: 0.8, pole: [-0.5, -1, 0], hand: [1.3, 0, 0] },
  }), 'inOutQuad'),
  key(1, FIGHT_STANCE),
], 0.5);

/** 鯉魚打挺: whipped up off the back onto the feet. */
const kipUp = clip('kipUp', 0.55, false, [
  key(0, body({
    root: [0, -0.7, -0.3], hips: [-1.9, 0, 0], spine: [0.5, 0, 0], neck: [0.3, 0, 0],
    feet: [{ at: [0.12, 1.1, -0.35], pitch: 0.2 }, { at: [-0.12, 1.1, -0.35], pitch: 0.2 }],
    armL: { at: [0.28, 0.2, -0.75], pole: [1, 1, 0] }, armR: { at: [-0.28, 0.2, -0.75], pole: [-1, 1, 0] },
  }), 'outQuad'),
  key(0.45, body({
    root: [0, -0.2, -0.1], hips: [-0.7, 0, 0], spine: [-0.3, 0, 0], neck: [0.5, 0, 0],
    feet: [{ at: [0.14, 0.25, 0.3], pitch: 0.4 }, { at: [-0.14, 0.25, 0.3], pitch: 0.4 }],
    armL: { at: [0.5, 1.2, -0.3], pole: [0, -1, -1] }, armR: { at: [-0.5, 1.2, -0.3], pole: [0, -1, -1] },
  }), 'inQuad'),
  key(0.72, fight({ root: [0, -0.3, 0], hips: [0.25, -0.2, 0], spine: [0.3, 0, 0], armR: GUARD_R })),
  key(1, FIGHT_STANCE),
]);

export const STYLE_ATTACK_DEFS: readonly AnimClipDef[] = [
  wcPunchL, wcPunchR, wcElbow, wcPalm, wcKick, wcFlurry,
  hgClawR, hgClawL, hgTwin, hgHammer, hgSweep, hgTiger, stab,
];
export const STYLE_CLIP_DEFS: readonly AnimClipDef[] = [wcIdle, hgIdle, parry, kipUp];
