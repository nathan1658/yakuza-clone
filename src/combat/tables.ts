/**
 * Combat tuning as data. Every number that shapes the feel of a fight lives
 * here so balancing never means hunting through runtime code.
 */
import type { AnimClip, AppearancePreset, CharacterRole, CombatStats, Difficulty, WeaponKind } from '../core/types';
import type { PatternId } from './moves';

export const PLAYER_ID = 'player';

/** Locomotion speed (m/s, before stats.speed) while circling in a fight. */
export const COMBAT_MOVE_SPEED = 3.2;
/** Horizontal speed that counts as sprinting (enables the running drop kick). */
export const SPRINT_SPEED_MIN = 5.5;
/** Seconds after an attack ends during which the next press continues the string. */
export const CHAIN_GRACE = 0.25;
/** Seconds without being hit after which accumulated poise damage is forgiven. */
export const POISE_RESET = 2;
/** Seconds spent lying on the ground before getting up. */
export const DOWNED_TIME = { player: 0.8, enemy: 1.1 } as const;
/** Getting up is protected so the player can't be juggled forever. */
export const GETUP_TIME = 1.0;
export const STAGGER_TIME = 0.9;
export const BLOCK_STUN = 0.25;
/**
 * A thug caught in a string shrugs off the Nth flinch in a row (hits under `gap`
 * seconds apart) and shoves the attacker away: mashing one button gets
 * interrupted, mixing in heavies, grabs and throws doesn't.
 */
export const BREAKOUT = { flinches: 3, gap: 1.0 } as const;
/**
 * Past this many thugs up, each one waits proportionally longer between strings,
 * so a big crowd presses about as hard as three do (the crowd is the threat, not the rate).
 */
export const CROWD = { norm: 3 } as const;

export const DODGE = {
  /** Metres travelled by a dodge. */
  distance: 2.2,
  /** Seconds the dodge slide lasts (the clip is a little longer). */
  slideDur: 0.4,
  /** Invulnerability window, seconds since the dodge started. */
  iFrom: 0.05,
  iTo: 0.3,
  /** A hit that arrives within this window is a perfect dodge (bullet time). */
  perfectTo: 0.15,
} as const;

/**
 * Parry: raise the guard just before a strike lands. The attacker is thrown
 * wide open and the next blow within `counter` seconds hits `mul` times as hard.
 */
export const PARRY = {
  window: 0.2,
  /** Seconds before the next press can parry again. */
  rest: 0.45,
  stagger: 1.15,
  counter: 1.1,
  mul: 1.6,
  mulSkill: 2.2,
  slowmo: { scale: 0.25, dur: 0.45 },
} as const;

/** 鯉魚打挺: seconds on the floor before it may be used. */
export const KIPUP = { after: 0.12, dur: 0.55 } as const;

export const HEAT = {
  max: 100,
  /** One heat action's worth: the [F] prompt appears from here. */
  ready: 33,
  cost: 33,
  light: 3,
  heavy: 6,
  weapon: 8,
  perfectDodge: 10,
  parry: 14,
  takeHit: -6,
  /** Seconds without gaining heat before it starts draining (only in a fight). */
  drainDelay: 8,
  /** Heat per second while draining. */
  drainRate: 1,
} as const;

/** Share of damage that gets through a guard. */
export const GUARD_FACTOR = 0.15;

/** Hitstop: gameplay slows to `scale` for a few real milliseconds on contact. */
export const HITSTOP = { scale: 0.05, light: 0.045, heavy: 0.08, blocked: 0.03 } as const;

/** Bullet time after a perfect dodge (scale, real seconds). */
export const PERFECT_DODGE_SLOWMO = { scale: 0.35, dur: 0.6 } as const;
/** Final-blow slow motion when an encounter is won. */
export const VICTORY_SLOWMO = { scale: 0.25, dur: 1.0 } as const;

export type ArchetypeId =
  | 'goon' | 'knifer' | 'bruiser' | 'lieutenant' | 'collector'
  | 'boxer' | 'tiger' | 'fai' | 'shrimp' | 'auntie' | 'thai' | 'boss';

export interface Archetype {
  displayName: string;
  role: Extract<CharacterRole, 'enemy' | 'boss'>;
  presets: readonly AppearancePreset[];
  stats: CombatStats;
  /** Always gets an attack token (doesn't wait for the goons' turn). */
  reservedToken: boolean;
  /** Chance to raise the guard against each player attack from the front. */
  guardChance: number;
  /** Chance to go for a weapon lying nearby when the fight starts. */
  pickupChance: number;
  /** Seconds between attacks (random in range). */
  cooldown: readonly [number, number];
  /**
   * A leader lets his boys go first: he circles wide and jeers until no more
   * than this many others are standing, or until someone lands a blow on him.
   */
  holdBack?: number;
  /** His strings (a held street weapon overrides them). */
  patterns: PatternId;
  /** What he has in his hand when he turns up. */
  weapon?: WeaponKind;
  /** Stance he waits in (default the boxing guard). */
  idle?: AnimClip;
  /** Too big to be grabbed unless he is reeling. */
  heavy?: boolean;
  /** Experience for beating him. */
  exp: number;
}

export const ARCHETYPES: Readonly<Record<ArchetypeId, Archetype>> = {
  goon: {
    displayName: '東星打仔',
    role: 'enemy',
    presets: ['tsGoonA', 'tsGoonB', 'tsGoonC', 'tsGoonD'],
    stats: { power: 1, defense: 1, speed: 1, poise: 0 },
    reservedToken: false,
    guardChance: 0.15,
    pickupChance: 0.2,
    cooldown: [2.0, 3.6],
    patterns: 'goon',
    exp: 40,
  },
  knifer: {
    displayName: '東星刀手',
    role: 'enemy',
    presets: ['tsKnife'],
    stats: { power: 1, defense: 1.05, speed: 1.15, poise: 0 },
    reservedToken: false,
    guardChance: 0.05,
    pickupChance: 0,
    cooldown: [1.8, 3.2],
    patterns: 'knife',
    weapon: 'melon_knife',
    exp: 60,
  },
  bruiser: {
    displayName: '東星大隻佬',
    role: 'enemy',
    presets: ['tsBruiser'],
    stats: { power: 1.1, defense: 0.85, speed: 0.8, poise: 55 },
    reservedToken: true,
    guardChance: 0,
    pickupChance: 0,
    cooldown: [2.4, 4.0],
    patterns: 'bruiser',
    idle: 'hgIdle',
    heavy: true,
    exp: 120,
  },
  lieutenant: {
    displayName: '笑面虎',
    role: 'enemy',
    presets: ['tsLieutenant'],
    // Softened after typhoon_ambush killed the play-test masher (he dealt half of it).
    stats: { power: 1.1, defense: 0.9, speed: 1.05, poise: 30 },
    reservedToken: true,
    guardChance: 0.4,
    pickupChance: 0,
    cooldown: [1.6, 3.0],
    // Watches his boys work the player over, then steps in (or the moment he's hit).
    holdBack: 0,
    patterns: 'lieutenant',
    exp: 200,
  },
  collector: {
    displayName: '收數佬',
    role: 'enemy',
    presets: ['tsGoonB', 'tsGoonD'],
    stats: { power: 1.1, defense: 1, speed: 1, poise: 0 },
    reservedToken: false,
    guardChance: 0.25,
    pickupChance: 0,
    cooldown: [1.4, 3.0],
    patterns: 'goon',
    exp: 60,
  },
  boxer: {
    displayName: '擂台拳手',
    role: 'enemy',
    presets: ['boxerA', 'boxerB'],
    stats: { power: 1.1, defense: 0.95, speed: 1.1, poise: 20 },
    reservedToken: false,
    guardChance: 0.4,
    pickupChance: 0,
    cooldown: [1.4, 2.6],
    patterns: 'boxer',
    exp: 90,
  },
  tiger: {
    displayName: '笑面虎',
    role: 'boss',
    presets: ['tsLieutenant'],
    stats: { power: 1, defense: 0.85, speed: 1.12, poise: 45 },
    reservedToken: true,
    guardChance: 0.3,
    pickupChance: 0,
    cooldown: [0.9, 1.8],
    patterns: 'tiger1',
    weapon: 'melon_knife',
    exp: 400,
  },
  fai: {
    displayName: '鬼仔輝',
    role: 'boss',
    presets: ['fai'],
    stats: { power: 1, defense: 0.9, speed: 1.15, poise: 35 },
    reservedToken: true,
    guardChance: 0.45,
    pickupChance: 0,
    cooldown: [0.9, 1.7],
    patterns: 'fai1',
    idle: 'wcIdle',
    exp: 400,
  },
  shrimp: {
    displayName: '蝦叔',
    role: 'boss',
    presets: ['fishermanUncle'],
    stats: { power: 0.5, defense: 1, speed: 1.1, poise: 30 },
    reservedToken: true,
    guardChance: 0.5,
    pickupChance: 0,
    cooldown: [1.2, 2.2],
    patterns: 'shrimp',
    idle: 'wcIdle',
    exp: 200,
  },
  auntie: {
    displayName: '魚蛋嬸',
    role: 'boss',
    presets: ['vendorAuntie'],
    stats: { power: 0.6, defense: 0.85, speed: 0.9, poise: 60 },
    reservedToken: true,
    guardChance: 0.2,
    pickupChance: 0,
    cooldown: [1.4, 2.6],
    patterns: 'auntie',
    idle: 'hgIdle',
    exp: 300,
  },
  thai: {
    displayName: '鐵膝阿泰',
    role: 'boss',
    presets: ['thaiBoxer'],
    stats: { power: 1, defense: 0.88, speed: 1.12, poise: 40 },
    reservedToken: true,
    guardChance: 0.35,
    pickupChance: 0,
    cooldown: [0.9, 1.7],
    patterns: 'thai1',
    idle: 'mtIdle',
    exp: 450,
  },
  boss: {
    displayName: '烏鴉',
    role: 'boss',
    presets: ['crow'],
    // 1.05 from live bot fights: a dodge-and-punish player took ~2 HP/s at 1.3 and died in phase 3 of a ~145 s fight.
    stats: { power: 1.05, defense: 0.8, speed: 1.1, poise: 60 },
    reservedToken: true,
    guardChance: 0.35,
    pickupChance: 0,
    cooldown: [0.8, 1.6],
    patterns: 'boss1',
    exp: 800,
  },
};

export interface DifficultyDef {
  /** Damage the player takes. */
  readonly hurt: number;
  readonly enemyHp: number;
  readonly aggression: number;
}
export const DIFFICULTY: Readonly<Record<Difficulty, DifficultyDef>> = {
  easy: { hurt: 0.6, enemyHp: 0.85, aggression: 0.85 },
  normal: { hurt: 1, enemyHp: 1, aggression: 1 },
  hard: { hurt: 1.4, enemyHp: 1.2, aggression: 1.25 },
};

/** Every loss to the same fight takes this much off what its enemies' blows do, down to the floor. Not on hard. */
export const MERCY = { step: 0.15, floor: 0.55 } as const;

/** How many enemies may be winding up an attack on the player at once. */
export const MAX_ATTACK_TOKENS = 2;
