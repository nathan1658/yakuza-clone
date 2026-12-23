/** Where 波子 goes to ground, how he gets from one place to the next, and what is said about it. */
import { Vector3 } from 'three';

export interface CatSpot {
  readonly at: Vector3;
  readonly yaw: number;
  /** Something always goes off just as the player gets there. */
  readonly startles?: boolean;
  /** Points to pass on the way here from the spot before. */
  readonly via: readonly Vector3[];
}

const v = (x: number, z: number): Vector3 => new Vector3(x, 0, z);

export const CAT_SPOTS: readonly CatSpot[] = [
  { at: v(-42, 2.2), yaw: 0.6, startles: true, via: [] },
  // By the fishball cart, for the smell.
  { at: v(-59, -29.4), yaw: -1.2, via: [v(-50, 1.8), v(-59.5, 0.4), v(-61, -14), v(-61.4, -27.5)] },
  // As far back in the alley as it goes.
  { at: v(-90, -57.5), yaw: 1.4, via: [v(-61.8, -34), v(-66, -50), v(-71, -58.5), v(-80, -59)] },
];

/** The papers' end of the newsstand's pavement. */
export const CAT_HOME = v(-32.2, 2.2);
export const CAT_HOME_YAW = 0.4;

/** From one spot to the next, or back to the one before. */
export function catPath(from: number, to: number): Vector3[] {
  if (to > from) return [...CAT_SPOTS[to].via, CAT_SPOTS[to].at];
  return [...[...CAT_SPOTS[from].via].reverse(), CAT_SPOTS[to].at];
}

export const CAT_LINES = {
  feed: '餵魚乾',
  pet: '摸波子',
  startled: '電車叮叮一聲，波子嚇到成隻彈起，走咗入波斯富街！',
  bolted: '波子嚇親走咗！唔好跑，行兩步停一停。',
  fed: '波子聞咗聞條魚乾，食到一啖都唔剩。佢跟住你喇！',
  home: '波子打咗個喊露，坐返低洗面，當冇事發生過。',
  creepHint: '慢慢行近，唔好跑',
  waitHint: '佢望住你！企定先！',
  feedHint: '餵條魚乾佢食',
  petted: ['波子捲住你隻腳，咕嚕咕嚕。', '波子打咗個喊露，繼續瞓喺馬經上面。', '波子望咗你一眼，好似話：「魚乾呢？」'],
} as const;
