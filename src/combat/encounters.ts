/**
 * Every fight in the game as data. The director only interprets these records.
 */
import type { EncounterId, LocationId, WeaponKind } from '../core/types';
import { ARCHETYPES, type ArchetypeId } from './tables';

export interface EnemySpec {
  archetype: ArchetypeId;
  hp: number;
  weapon?: WeaponKind;
  /** Name over his head, if he isn't who his archetype says (default: the archetype's). */
  name?: string;
}

export interface RandomSpec {
  count: readonly [number, number];
  hp: readonly [number, number];
  /** HK$ per enemy beaten. */
  rewardPer: readonly [number, number];
}

export interface EncounterDef {
  id: EncounterId;
  /** Arena centre; null = wherever the player is standing (street fights). */
  location: LocationId | null;
  /** A lone boss spawns at the centre facing this location (the way the player walks in). */
  faceToward?: LocationId;
  arenaRadius: number;
  /** Later waves spawn once the previous one is down. */
  waves: readonly (readonly EnemySpec[])[];
  reward: number;
  isBoss: boolean;
  /** Toast announcing the fight (the boss gets its health bar instead). */
  toast: string | null;
  random?: RandomSpec;
  /** Where the first wave appears, metres from the centre (default: close in). */
  spawnRing?: readonly [number, number];
  /** What the HUD shouts as each later wave arrives. */
  waveToasts?: readonly string[];
  /** One on one: a friend who tags along watches. */
  duel?: boolean;
  /** How hard the thugs press: divides their attack cooldowns (default 1, the first alley). */
  aggression?: number;
}

const goon = (hp: number, weapon?: WeaponKind): EnemySpec => ({ archetype: 'goon', hp, weapon });
const knifer = (hp: number): EnemySpec => ({ archetype: 'knifer', hp });
const collector = (hp: number, weapon?: WeaponKind): EnemySpec => ({ archetype: 'collector', hp, weapon });
const bruiser = (hp: number): EnemySpec => ({ archetype: 'bruiser', hp });
const minder = (spec: EnemySpec): EnemySpec => ({ ...spec, name: '睇場' });
const stuntman = (spec: EnemySpec): EnemySpec => ({ ...spec, name: '武師' });

export const ENCOUNTERS: Readonly<Record<EncounterId, EncounterDef>> = {
  prologue_alley: {
    id: 'prologue_alley',
    location: 'percy_alley',
    arenaRadius: 9,
    waves: [[goon(60), goon(70), goon(60)]],
    reward: 300,
    isBoss: false,
    toast: '後巷混戰：東星打仔 ×3',
  },
  typhoon_ambush: {
    id: 'typhoon_ambush',
    location: 'typhoon_promenade',
    arenaRadius: 14,
    // Chapter 2: lighter than it looks. Four thugs at once plus 笑面虎 is already the pressure.
    waves: [[goon(60), goon(70), goon(60), goon(70), { archetype: 'lieutenant', hp: 200 }]],
    reward: 800,
    isBoss: false,
    toast: '避風塘伏擊：笑面虎帶隊',
  },
  train_wingchun: {
    id: 'train_wingchun',
    location: null,
    arenaRadius: 8,
    waves: [[{ archetype: 'shrimp', hp: 240 }]],
    duel: true,
    reward: 0,
    isBoss: true,
    toast: null,
    spawnRing: [3, 4.5],
  },
  train_hunggar: {
    id: 'train_hunggar',
    location: null,
    arenaRadius: 8,
    waves: [[{ archetype: 'auntie', hp: 360 }]],
    duel: true,
    reward: 0,
    isBoss: true,
    toast: null,
    spawnRing: [3, 4.5],
  },
  mole_ambush: {
    id: 'mole_ambush',
    location: 'percy_alley',
    arenaRadius: 10,
    waves: [[goon(80), knifer(80), goon(80)], [bruiser(260), knifer(90)]],
    reward: 900,
    isBoss: false,
    toast: '後巷救人：東星打仔同刀手',
    waveToasts: ['大隻佬嚟喇！佢出招唔會停，睇準先打！'],
    aggression: 1.1,
  },
  mole_tiger: {
    id: 'mole_tiger',
    location: 'percy_north',
    faceToward: 'percy_alley',
    arenaRadius: 13,
    waves: [[{ archetype: 'tiger', hp: 500 }]],
    reward: 1500,
    isBoss: true,
    toast: null,
  },
  mole_fai: {
    id: 'mole_fai',
    location: 'typhoon_promenade',
    faceToward: 'typhoon_entry',
    arenaRadius: 13,
    waves: [[{ archetype: 'fai', hp: 540 }]],
    reward: 2000,
    isBoss: true,
    toast: null,
  },
  substory_film: {
    id: 'substory_film',
    location: null,
    arenaRadius: 12,
    waves: [
      [goon(60, 'folding_chair'), goon(60, 'beer_bottle')].map(stuntman),
      [goon(70), goon(70), bruiser(200)].map(stuntman),
    ],
    reward: 800,
    isBoss: false,
    toast: '第一場：混戰！',
    waveToasts: ['第二場：大隻佬登場！導演話唔使留手！'],
    spawnRing: [5, 9],
    aggression: 1.1,
  },
  sogo_goons: {
    id: 'sogo_goons',
    location: 'sogo_crossing',
    arenaRadius: 14,
    waves: [[goon(80), goon(80), knifer(90)], [goon(90), knifer(90), bruiser(260)]],
    waveToasts: ['東星刀手同大隻佬一齊上！'],
    reward: 900,
    isBoss: false,
    toast: '崇光十字路口：東星攔路',
    aggression: 1.3,
  },
  sogo_boss: {
    id: 'sogo_boss',
    location: 'sogo_plaza',
    faceToward: 'sogo_plaza_entry',
    arenaRadius: 14,
    waves: [[{ archetype: 'boss', hp: 1200 }]],
    reward: 3000,
    isBoss: true,
    toast: null,
  },
  substory_debt: {
    id: 'substory_debt',
    location: 'substory_debt',
    arenaRadius: 12,
    waves: [[collector(90, 'beer_bottle'), collector(90, 'wooden_stool')]],
    reward: 500,
    isBoss: false,
    toast: '收數佬嚟找數',
    aggression: 1.15,
  },
  substory_dice: {
    id: 'substory_dice',
    location: null,
    arenaRadius: 11,
    waves: [
      [collector(90), collector(90, 'beer_bottle')].map(minder),
      [bruiser(220), goon(80, 'folding_chair')].map(minder),
    ],
    waveToasts: ['大隻佬都起身喇！'],
    reward: 400,
    isBoss: false,
    toast: '骰王明嘅睇場埋身！',
    spawnRing: [3, 6],
    aggression: 1.15,
  },
  substory_ring: {
    id: 'substory_ring',
    location: 'typhoon_ring',
    // Inside the ropes.
    arenaRadius: 8,
    waves: [
      [{ archetype: 'boxer', hp: 110, name: '拳館虎仔' }, { archetype: 'boxer', hp: 110, name: '拳館細威' }],
      [{ archetype: 'bruiser', hp: 280, name: '碼頭大隻榮' }],
      [{ archetype: 'thai', hp: 540 }],
    ],
    waveToasts: ['第二場：碼頭大隻榮！一拳可以打冧條船！', '決賽：七屆擂主，鐵膝阿泰！'],
    reward: 0,
    isBoss: true,
    toast: '第一場：拳館孖寶，一次過打兩個！',
    spawnRing: [3, 5],
    aggression: 1.1,
  },
  random_street: {
    id: 'random_street',
    location: null,
    arenaRadius: 12,
    waves: [],
    reward: 0,
    isBoss: false,
    toast: '東星打仔埋身！',
    random: { count: [2, 4], hp: [60, 90], rewardPer: [150, 400] },
    // Street thugs step out of the crowd a little way off, then close in.
    spawnRing: [9, 14],
  },
};

type Rand = () => number;

const between = (r: readonly [number, number], rand: Rand): number => r[0] + (r[1] - r[0]) * rand();
const roundTo10 = (n: number): number => Math.round(n / 10) * 10;

/** The waves of an encounter; random fights roll a fresh pack of goons. */
export function resolveWaves(def: EncounterDef, rand: Rand): EnemySpec[][] {
  if (!def.random) return def.waves.map((w) => w.slice());
  const n = Math.round(between(def.random.count, rand));
  const wave: EnemySpec[] = [];
  for (let i = 0; i < n; i++) wave.push(goon(roundTo10(between(def.random.hp, rand))));
  return [wave];
}

/** Money paid out for winning with `enemyCount` enemies beaten. */
export function rewardFor(def: EncounterDef, enemyCount: number, rand: Rand): number {
  if (!def.random) return def.reward;
  return roundTo10(between(def.random.rewardPer, rand) * enemyCount);
}

/** Experience for beating everyone, before the rank's multiplier. */
export function expFor(waves: readonly (readonly EnemySpec[])[]): number {
  let n = 0;
  for (const w of waves) for (const e of w) n += ARCHETYPES[e.archetype].exp;
  return n;
}

/** Seconds a decent player takes: wearing down that much HP, plus closing in on each of them. */
export function parTime(waves: readonly (readonly EnemySpec[])[]): number {
  let hp = 0;
  let n = 0;
  for (const w of waves) for (const e of w) {
    hp += e.hp / ARCHETYPES[e.archetype].stats.defense;
    n++;
  }
  return 6 + hp / 11 + n * 3;
}
