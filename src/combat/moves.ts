/**
 * Every strike in the game as data: player strings, enemy patterns and the
 * boss moveset. The runtime only interprets these records.
 */
import { WC_FLURRY_HITS } from './styleTiming';
import { STYLES } from './styles';
import type { AnimClip, FightingStyleId, HitEvent, SfxId } from '../core/types';

/** How a clean (unguarded, unarmoured) hit wants the target to react. */
export type ReactionKind = 'light' | 'heavy' | 'stagger' | 'knockback' | 'knockdown' | 'launch';
export type HitKind = HitEvent['kind'];

export interface MoveDef {
  readonly id: MoveId;
  readonly clip: AnimClip;
  /** Total damage, split evenly over the hits. */
  readonly damage: number;
  readonly kind: HitKind;
  /** Metres from the attacker's centre to the target's capsule surface. */
  readonly reach: number;
  /** Full width of the hit cone, radians. */
  readonly arc: number;
  /** Sweeps: hits everyone in the cone instead of only the best target. */
  readonly multi: boolean;
  /** Reaction of the last hit; earlier hits of a flurry are light. */
  readonly reaction: ReactionKind;
  /** Metres the target slides on knockback / knockdown. */
  readonly knockback: number;
  readonly guardBreak: boolean;
  /** Closing speed (m/s) towards the focus target until the strike lands. */
  readonly lunge: number;
  readonly hitsDowned: boolean;
  readonly sfx: SfxId;
  readonly whoosh: SfxId | null;
  /** Heat the player gains per connecting hit. */
  readonly heat: number;
  readonly hyperArmor: boolean;
  /** Extra windup seconds so the player can read it (enemy moves). */
  readonly telegraph: number;
  /** Weapon durability lost per connecting hit. */
  readonly wear: number;
  /** The active frame releases the held weapon as a projectile instead of striking. */
  readonly projectile: boolean;
  /** How much a clean hit counts towards a thug's breakout (1 = a full flinch). */
  readonly flinch: number;
  /** Normalised hit times; defaults to the clip's impactAt. */
  readonly hits?: readonly number[];
}

const DEG = Math.PI / 180;

const BASE = {
  kind: 'light',
  reach: 1.2,
  arc: 70 * DEG,
  multi: false,
  reaction: 'light',
  knockback: 0,
  guardBreak: false,
  lunge: 1.5,
  hitsDowned: false,
  sfx: 'punch_light',
  whoosh: 'whoosh',
  heat: 0,
  hyperArmor: false,
  telegraph: 0,
  wear: 0,
  projectile: false,
  flinch: 1,
} as const satisfies Omit<MoveDef, 'id' | 'clip' | 'damage'>;

const HEAVY = { kind: 'heavy', sfx: 'punch_heavy', whoosh: 'whoosh_heavy' } as const;
const KICK = { kind: 'heavy', sfx: 'kick', whoosh: 'whoosh_heavy' } as const;
const WEAPON = { kind: 'weapon', reach: 1.6, arc: 110 * DEG, reaction: 'heavy', sfx: 'chair_hit', whoosh: 'whoosh_heavy', wear: 1 } as const;

type Spec = Partial<Omit<MoveDef, 'id' | 'clip' | 'damage'>>;
const def = (clip: AnimClip, damage: number, spec: Spec = {}): Omit<MoveDef, 'id'> => ({ ...BASE, clip, damage, ...spec });

const TABLE = {
  // --- Player: 陳浩南's brawler style ---------------------------------------
  jab: def('jab', 8, { heat: 3 }),
  cross: def('cross', 9, { reach: 1.25, heat: 3 }),
  hook: def('hook', 11, { reach: 1.25, arc: 100 * DEG, heat: 3 }),
  uppercut: def('uppercut', 16, { ...HEAVY, reaction: 'launch', knockback: 1.0, heat: 6 }),
  frontKick: def('frontKick', 18, { ...KICK, reach: 1.5, arc: 60 * DEG, reaction: 'stagger', knockback: 0.8, guardBreak: true, heat: 6 }),
  roundhouse: def('roundhouse', 22, { ...KICK, reach: 1.55, arc: 150 * DEG, multi: true, reaction: 'knockback', knockback: 2, heat: 6 }),
  spinKick: def('spinKick', 28, { ...KICK, reach: 1.6, arc: 300 * DEG, multi: true, reaction: 'knockdown', knockback: 1.6, heat: 6 }),
  stomp: def('stomp', 20, { ...HEAVY, sfx: 'stomp', reach: 1.3, arc: 90 * DEG, reaction: 'knockdown', hitsDowned: true, lunge: 2, heat: 6 }),
  dropKick: def('dropKick', 30, { ...KICK, reach: 1.6, reaction: 'knockdown', knockback: 3, lunge: 7, multi: true, guardBreak: true, heat: 6 }),

  // --- 詠春: light, quick, one man at a time --------------------------------
  wcPunch1: def('wcPunchL', 7, { reach: 1.2, arc: 60 * DEG, lunge: 2.5, heat: 2, flinch: 0.4 }),
  wcPunch2: def('wcPunchR', 7, { reach: 1.2, arc: 60 * DEG, lunge: 2.5, heat: 2, flinch: 0.4 }),
  wcElbow: def('wcElbow', 13, { reach: 1.15, arc: 90 * DEG, sfx: 'punch_heavy', reaction: 'heavy', lunge: 2.5, heat: 4, flinch: 0.5 }),
  wcPalmEnd: def('wcPalm', 20, { ...HEAVY, reach: 1.3, reaction: 'knockdown', knockback: 2.6, lunge: 3, heat: 6 }),
  wcKick: def('wcKick', 14, { ...KICK, reach: 1.35, arc: 60 * DEG, reaction: 'stagger', knockback: 0.4, guardBreak: true, heat: 5 }),
  wcPalm: def('wcPalm', 22, { ...HEAVY, reach: 1.35, reaction: 'knockback', knockback: 3.2, lunge: 3.5, heat: 6 }),
  wcFlurry: def('wcFlurry', 42, {
    ...HEAVY, sfx: 'punch_light', reach: 1.3, arc: 60 * DEG, reaction: 'knockdown', knockback: 2.4, lunge: 2.5, heat: 2, flinch: 0.2, hits: WC_FLURRY_HITS,
  }),

  // --- 洪拳: slow rakes that catch everyone in front -------------------------
  hgClawR: def('hgClawR', 15, { ...HEAVY, reach: 1.45, arc: 150 * DEG, multi: true, reaction: 'heavy', heat: 3 }),
  hgClawL: def('hgClawL', 16, { ...HEAVY, reach: 1.45, arc: 150 * DEG, multi: true, reaction: 'heavy', heat: 3 }),
  hgTwin: def('hgTwin', 26, { ...HEAVY, reach: 1.5, arc: 100 * DEG, multi: true, reaction: 'knockdown', knockback: 2.4, lunge: 3, heat: 5 }),
  hgHammer: def('hgHammer', 34, {
    ...HEAVY, reach: 1.5, arc: 80 * DEG, reaction: 'knockdown', knockback: 0.8, guardBreak: true, hyperArmor: true, hitsDowned: true, lunge: 2.5, heat: 6,
  }),
  hgSweep: def('hgSweep', 26, { ...KICK, reach: 1.7, arc: 360 * DEG, multi: true, reaction: 'knockdown', knockback: 1, hyperArmor: true, heat: 6 }),
  hgTiger: def('hgTiger', 40, {
    ...HEAVY, reach: 1.7, arc: 90 * DEG, multi: true, reaction: 'knockdown', knockback: 3.4, guardBreak: true, hyperArmor: true, lunge: 5, heat: 6,
  }),

  weaponSwing: def('weaponSwing', 22, { ...WEAPON, heat: 8 }),
  weaponSwing2: def('weaponSwing2', 22, { ...WEAPON, heat: 8 }),
  weaponOverhead: def('weaponOverhead', 35, { ...WEAPON, arc: 70 * DEG, reaction: 'knockdown', knockback: 1.4, guardBreak: true, wear: 2, heat: 8 }),
  grabPunch: def('grabPunch', 10, { ...HEAVY, whoosh: null, lunge: 0, heat: 3 }),
  throwToss: def('throwToss', 30, { kind: 'throw', sfx: 'throw', whoosh: 'whoosh_heavy', reaction: 'knockdown', knockback: 3, lunge: 0, heat: 6 }),
  /** A flying weapon connecting (not swung, so no clip timing). */
  thrownWeapon: def('weaponThrow', 25, { ...WEAPON, reaction: 'knockdown', knockback: 1.2, wear: 2, heat: 6, lunge: 0, projectile: true }),
  /** A thrown body bowling over whoever it lands on. */
  bowl: def('thrown', 10, { kind: 'throw', sfx: 'body_fall', whoosh: null, reaction: 'knockdown', knockback: 1.2 }),

  // --- 東星 street goons ------------------------------------------------------
  g_jab: def('jab', 6, { reach: 1.15, telegraph: 0.12 }),
  g_cross: def('cross', 6, { reach: 1.15, telegraph: 0.08 }),
  g_hook: def('hook', 6, { reach: 1.15, arc: 100 * DEG, telegraph: 0.1 }),
  g_kick: def('frontKick', 12, { ...KICK, reach: 1.45, reaction: 'stagger', knockback: 0.8, guardBreak: true, telegraph: 0.35 }),
  /** The breakout (see BREAKOUT): a push kick on hyper armour. Blockable, dodgeable. */
  g_shove: def('frontKick', 6, { ...KICK, reach: 1.4, reaction: 'knockback', knockback: 1.8, hyperArmor: true, lunge: 0, telegraph: 0.12 }),
  lt_roundhouse: def('roundhouse', 20, {
    ...KICK, reach: 1.55, arc: 150 * DEG, reaction: 'knockback', knockback: 1.8, guardBreak: true, hyperArmor: true, telegraph: 0.45,
  }),
  w_swing: def('weaponSwing', 13, { ...WEAPON, reach: 1.5, telegraph: 0.2 }),
  w_swing2: def('weaponSwing2', 12, { ...WEAPON, reach: 1.5, telegraph: 0.12 }),
  w_overhead: def('weaponOverhead', 19, { ...WEAPON, reach: 1.5, arc: 70 * DEG, reaction: 'knockdown', knockback: 1.2, guardBreak: true, wear: 2, telegraph: 0.4 }),

  // --- 刀仔: a melon knife and no patience ----------------------------------
  k_slash: def('weaponSwing', 14, { ...WEAPON, sfx: 'knife_slash', reach: 1.5, telegraph: 0.22, wear: 0 }),
  k_slash2: def('weaponSwing2', 13, { ...WEAPON, sfx: 'knife_slash', reach: 1.5, telegraph: 0.08, wear: 0 }),
  k_stab: def('stab', 24, { ...WEAPON, sfx: 'knife_slash', reach: 1.7, arc: 45 * DEG, lunge: 5.5, guardBreak: true, reaction: 'stagger', knockback: 0.6, telegraph: 0.5, wear: 0 }),

  // --- 大隻佬: slow, huge, does not care that you hit him --------------------
  h_hook: def('hook', 18, { ...HEAVY, reach: 1.4, arc: 130 * DEG, reaction: 'heavy', telegraph: 0.4, hyperArmor: true }),
  h_hammer: def('hgHammer', 32, { ...HEAVY, reach: 1.6, reaction: 'knockdown', knockback: 1.6, guardBreak: true, telegraph: 0.6, hyperArmor: true, lunge: 2.5 }),
  h_charge: def('hgTwin', 26, { ...HEAVY, reach: 1.5, reaction: 'knockdown', knockback: 3.2, telegraph: 0.6, hyperArmor: true, lunge: 6.5 }),

  // --- 笑面虎 (rematch): a butcher's grin and two hands full of steel --------
  t_slash: def('weaponSwing', 16, { ...WEAPON, sfx: 'knife_slash', reach: 1.6, telegraph: 0.14, wear: 0 }),
  t_slash2: def('weaponSwing2', 16, { ...WEAPON, sfx: 'knife_slash', reach: 1.6, telegraph: 0.06, wear: 0 }),
  t_lunge: def('stab', 28, { ...WEAPON, sfx: 'knife_slash', reach: 1.8, arc: 50 * DEG, lunge: 7, reaction: 'knockdown', knockback: 1.4, guardBreak: true, telegraph: 0.45, wear: 0 }),
  t_overhead: def('weaponOverhead', 30, { ...WEAPON, sfx: 'knife_slash', reach: 1.6, arc: 80 * DEG, reaction: 'knockdown', knockback: 1.6, guardBreak: true, telegraph: 0.42, wear: 0 }),
  t_counter: def('roundhouse', 18, { ...KICK, reach: 1.6, arc: 160 * DEG, reaction: 'knockback', knockback: 2, hyperArmor: true, lunge: 3 }),

  // --- 鬼仔輝: 詠春 turned against its own --------------------------------------
  f_punch1: def('wcPunchL', 7, { reach: 1.25, lunge: 2.5, telegraph: 0.1 }),
  f_punch2: def('wcPunchR', 7, { reach: 1.25, lunge: 2.5, telegraph: 0.03 }),
  f_elbow: def('wcElbow', 16, { ...HEAVY, reach: 1.25, reaction: 'heavy', lunge: 3, telegraph: 0.1 }),
  f_palm: def('wcPalm', 24, { ...HEAVY, reach: 1.45, reaction: 'knockdown', knockback: 3, guardBreak: true, lunge: 5, telegraph: 0.42 }),
  f_kick: def('wcKick', 14, { ...KICK, reach: 1.4, reaction: 'stagger', knockback: 0.4, guardBreak: true, telegraph: 0.3 }),
  f_flurry: def('wcFlurry', 32, { ...HEAVY, sfx: 'punch_light', reach: 1.35, reaction: 'knockdown', knockback: 2.4, lunge: 3.5, telegraph: 0.45, hits: WC_FLURRY_HITS }),
  f_counter: def('wcPalm', 18, { ...HEAVY, reach: 1.5, reaction: 'knockdown', knockback: 2.2, hyperArmor: true, lunge: 4 }),

  // --- 魚蛋嬸, teaching ----------------------------------------------------------
  a_claw: def('hgClawR', 12, { ...HEAVY, reach: 1.45, arc: 120 * DEG, reaction: 'heavy', telegraph: 0.28 }),
  a_claw2: def('hgClawL', 12, { ...HEAVY, reach: 1.45, arc: 120 * DEG, reaction: 'heavy', telegraph: 0.12 }),
  a_twin: def('hgTwin', 22, { ...HEAVY, reach: 1.5, reaction: 'knockdown', knockback: 2.4, telegraph: 0.5, hyperArmor: true, lunge: 3 }),
  a_sweep: def('hgSweep', 20, { ...KICK, reach: 1.65, arc: 360 * DEG, reaction: 'knockdown', knockback: 0.8, telegraph: 0.5, hyperArmor: true }),

  // --- 鐵膝阿泰: eight limbs, and the one you watch is never the one that lands --
  m_low: def('mtLowKick', 11, { ...KICK, reach: 1.4, arc: 110 * DEG, reaction: 'heavy', telegraph: 0.14 }),
  m_teep: def('frontKick', 12, { ...KICK, reach: 1.55, arc: 60 * DEG, reaction: 'knockback', knockback: 2.4, guardBreak: true, telegraph: 0.26 }),
  m_elbow: def('wcElbow', 17, { ...HEAVY, reach: 1.25, reaction: 'heavy', lunge: 3.5, telegraph: 0.12 }),
  m_round: def('roundhouse', 23, { ...KICK, reach: 1.6, arc: 150 * DEG, reaction: 'knockdown', knockback: 1.8, telegraph: 0.38 }),
  m_knee: def('mtKnee', 27, { ...HEAVY, sfx: 'kick', reach: 1.45, reaction: 'knockdown', knockback: 2.4, guardBreak: true, lunge: 7, telegraph: 0.44 }),
  m_counter: def('wcElbow', 18, { ...HEAVY, reach: 1.4, arc: 120 * DEG, reaction: 'knockdown', knockback: 1.4, hyperArmor: true, lunge: 4 }),

  // --- 山雞, on our side ----------------------------------------------------------
  c_jab: def('jab', 8, { lunge: 3 }),
  c_cross: def('cross', 9, { lunge: 3 }),
  c_hook: def('hook', 11, { lunge: 3 }),
  c_kick: def('roundhouse', 18, { ...KICK, reach: 1.55, arc: 120 * DEG, reaction: 'knockdown', knockback: 1.8, lunge: 4 }),

  // --- 烏鴉 ---------------------------------------------------------------------
  b_jab: def('jab', 14, { reach: 1.25, telegraph: 0.1 }),
  b_cross: def('cross', 14, { reach: 1.3, telegraph: 0.06 }),
  b_hook: def('hook', 14, { reach: 1.3, arc: 110 * DEG, telegraph: 0.08 }),
  b_heavy: def('heavyPunch', 28, { ...HEAVY, reach: 1.5, reaction: 'knockdown', knockback: 2.2, guardBreak: true, lunge: 2.5, telegraph: 0.45 }),
  b_rush: def('rushPunch', 22, {
    ...HEAVY, reach: 1.4, reaction: 'knockdown', knockback: 2.5, lunge: 6, telegraph: 0.5, hits: [0.2, 0.44, 0.68, 0.8],
  }),
  b_counter: def('hook', 18, { ...HEAVY, reach: 1.45, arc: 140 * DEG, reaction: 'knockdown', knockback: 1.8, hyperArmor: true, lunge: 3 }),
  b_grabPunch: def('grabPunch', 9, { ...HEAVY, whoosh: null, lunge: 0 }),
  b_throw: def('throwToss', 26, { kind: 'throw', sfx: 'throw', whoosh: 'whoosh_heavy', reaction: 'knockdown', knockback: 3, lunge: 0 }),
  /** The dai pai dong table Crow flips into the player. */
  b_tableFlip: def('throwToss', 35, {
    kind: 'environment', sfx: 'table_flip', whoosh: 'whoosh_heavy', reach: 4, arc: 70 * DEG, multi: true,
    reaction: 'knockdown', knockback: 2.5, guardBreak: true, hyperArmor: true, lunge: 0, telegraph: 0.6,
  }),
} satisfies Record<string, Omit<MoveDef, 'id'>>;

export type MoveId = keyof typeof TABLE;

export const MOVES = Object.fromEntries(
  Object.entries(TABLE).map(([id, m]) => [id, { id, ...m }]),
) as unknown as Readonly<Record<MoveId, MoveDef>>;

/** Enemy strings: a random pattern is picked each time the enemy gets a token. */
export const PATTERNS = {
  goon: [['g_jab', 'g_cross'], ['g_jab', 'g_cross', 'g_hook'], ['g_kick']],
  weapon: [['w_swing'], ['w_swing', 'w_swing2'], ['w_overhead']],
  lieutenant: [['g_jab', 'g_cross', 'g_hook'], ['lt_roundhouse'], ['g_jab', 'g_kick']],
  boss1: [['b_jab', 'b_cross', 'b_hook'], ['b_heavy'], ['b_jab', 'b_cross', 'b_heavy']],
  boss2: [['b_jab', 'b_cross', 'b_hook'], ['b_heavy'], ['b_rush'], ['b_jab', 'b_heavy']],
  knife: [['k_slash'], ['k_slash', 'k_slash2'], ['k_stab']],
  bruiser: [['h_hook'], ['h_hook', 'h_hammer'], ['h_charge'], ['h_hammer']],
  tiger1: [['t_slash', 't_slash2'], ['t_lunge'], ['t_overhead']],
  tiger2: [['t_slash', 't_slash2', 't_slash'], ['t_lunge'], ['t_slash', 't_overhead'], ['t_slash', 't_slash2', 't_lunge']],
  fai1: [['f_punch1', 'f_punch2', 'f_punch1'], ['f_kick', 'f_elbow'], ['f_palm']],
  fai2: [['f_punch1', 'f_punch2', 'f_punch1', 'f_elbow'], ['f_flurry'], ['f_kick', 'f_palm'], ['f_punch1', 'f_punch2', 'f_palm']],
  shrimp: [['f_punch1', 'f_punch2'], ['f_punch1', 'f_punch2', 'f_elbow'], ['f_palm']],
  auntie: [['a_claw', 'a_claw2'], ['a_twin'], ['a_sweep']],
  boxer: [['g_jab', 'g_cross'], ['g_jab', 'g_hook'], ['g_jab', 'g_cross', 'g_hook'], ['g_hook', 'lt_roundhouse']],
  thai1: [['m_low', 'm_low'], ['m_teep'], ['m_low', 'm_elbow'], ['m_round']],
  thai2: [['m_low', 'm_low', 'm_round'], ['m_knee'], ['m_teep', 'm_knee'], ['m_elbow', 'm_elbow', 'm_round'], ['m_low', 'm_elbow', 'm_knee']],
  ally: [['c_jab', 'c_cross', 'c_hook'], ['c_jab', 'c_kick'], ['c_kick']],
} as const satisfies Record<string, readonly (readonly MoveId[])[]>;

export type PatternId = keyof typeof PATTERNS;

export interface PlayerMoveContext {
  grabbing: boolean;
  grabPunches: number;
  weapon: boolean;
  weaponSwings: number;
  targetDowned: boolean;
  sprinting: boolean;
  /** Light attacks already landed in the current string. */
  chain: number;
  style: FightingStyleId;
  /** The style's string-extending skill is learnt. */
  longString: boolean;
}

/** Grab punches before the victim is automatically thrown. */
export const MAX_GRAB_PUNCHES = 3;

const lightOf = (s: Pick<PlayerMoveContext, 'style' | 'longString'>): readonly MoveId[] =>
  s.longString ? STYLES[s.style].lightPlus : STYLES[s.style].light;

/** Picks the player's move for a light/heavy press in the current context. */
export function selectPlayerMove(input: 'light' | 'heavy', s: PlayerMoveContext): MoveId {
  if (s.grabbing) return input === 'light' && s.grabPunches < MAX_GRAB_PUNCHES ? 'grabPunch' : 'throwToss';
  if (s.weapon) return input === 'heavy' ? 'weaponOverhead' : s.weaponSwings % 2 === 0 ? 'weaponSwing' : 'weaponSwing2';
  if (s.targetDowned) return s.style === 'hungGar' && input === 'heavy' ? 'hgHammer' : 'stomp';
  const style = STYLES[s.style];
  if (input === 'heavy' && s.sprinting) return style.dash;
  if (input === 'light') {
    const chain = lightOf(s);
    return chain[Math.min(s.chain, chain.length - 1)];
  }
  return style.heavy[Math.min(s.chain, style.heavy.length - 1)];
}

/** Length of the light string after throwing `id` at position `chain`; 0 once it has ended. */
export function chainAfter(id: MoveId, s: PlayerMoveContext): number {
  if (s.grabbing || s.weapon) return 0;
  const chain = lightOf(s);
  return s.chain < chain.length - 1 && chain[s.chain] === id ? s.chain + 1 : 0;
}
