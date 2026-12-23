/** How the hands are held, by clip: curl at the knuckles and at the middle joints (radians), and how far the thumb folds over. */
export type Grip = [knuckles: number, middles: number, thumb: number];

const FIST: Readonly<Grip> = [1.52, 1.62, 1];
const LOOSE: Readonly<Grip> = [0.38, 0.5, 0.15];
const OPEN: Readonly<Grip> = [0.06, 0.12, 0];
const CLAW: Readonly<Grip> = [0.12, 1.15, 0.2];
/** Round a cup, a phone, a cigarette. */
const HOLD: Readonly<Grip> = [0.95, 0.85, 0.45];

type Pair = readonly [left: Readonly<Grip>, right: Readonly<Grip>];
const both = (g: Readonly<Grip>): Pair => [g, g];

const HANDS: Readonly<Record<string, Pair>> = {
  fist: both(FIST),
  combatIdle: both(FIST), combatWalkF: both(FIST), combatWalkB: both(FIST), combatWalkL: both(FIST), combatWalkR: both(FIST), guard: both(FIST), guardHit: both(FIST),
  run: both([0.9, 1, 0.5]), sprint: both([1.1, 1.2, 0.6]), dodgeF: both(FIST), dodgeB: both(FIST), dodgeL: both(FIST), dodgeR: both(FIST),
  wcIdle: both(OPEN), wcPalm: both(OPEN), parry: both(OPEN), hgIdle: both(CLAW), hgClawL: both(CLAW), hgClawR: both(CLAW), hgTiger: both(CLAW),
  grabHold: both(CLAW), throwToss: both(CLAW), cheer: both(FIST), victory: both(FIST), cower: both(OPEN), flee: both(OPEN), shrug: both(OPEN), talk: both([0.2, 0.3, 0.05]),
  point: [LOOSE, OPEN], bow: both(OPEN), taunt: both(OPEN), eat: both(HOLD), drink: both(HOLD), phone: both(HOLD), smoke: both([0.6, 0.4, 0.3]), sing: [LOOSE, FIST], talkAngry: [LOOSE, FIST],
  hitLight: both(CLAW), hitHeavy: both(CLAW), hitBack: both(CLAW), knockdown: both(OPEN), thrown: both(OPEN),
};

/** The grip of one hand during a clip; blows are struck with the fist unless the clip says otherwise. */
export function grip(clip: string, strikes: boolean, side: 'left' | 'right' = 'left'): Readonly<Grip> {
  const pair = HANDS[clip] ?? both(strikes ? FIST : LOOSE);
  return pair[side === 'left' ? 0 : 1];
}
