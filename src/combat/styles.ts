/**
 * 陳浩南's three fighting styles as data: strings, finishers, stance and the
 * passive that makes each one worth switching to. Pure, so the move picker
 * is unit tested.
 *  - 街頭 the brawler he always was: balanced, heavies grow with the string.
 *  - 詠春 fast hands on one man: flinches count half, long string, wide parry.
 *  - 洪拳 slow and rooted: rakes a crowd, armour on the heavies, hurts less.
 */
import type { AnimClip, FightingStyleId } from '../core/types';
import type { MoveId } from './moves';

export interface StyleDef {
  readonly id: FightingStyleId;
  readonly nameZh: string;
  readonly nameEn: string;
  readonly descZh: string;
  readonly color: number;
  readonly idle: AnimClip;
  /** The light string; the last entry ends it. */
  readonly light: readonly MoveId[];
  /** Longer string once its skill is learnt. */
  readonly lightPlus: readonly MoveId[];
  /** Heavy finisher by lights already thrown; the last entry covers the rest. */
  readonly heavy: readonly MoveId[];
  /** Heavy while sprinting. */
  readonly dash: MoveId;
  /** Locomotion speed in a fight. */
  readonly speed: number;
  /** Damage taken multiplier. */
  readonly hurt: number;
  /** Parry window multiplier. */
  readonly parry: number;
}

export const STYLES: Readonly<Record<FightingStyleId, StyleDef>> = {
  brawler: {
    id: 'brawler', nameZh: '街頭', nameEn: 'Street Brawler',
    descZh: '銅鑼灣打出嚟嘅拳頭。攻守平均，連得越耐，收尾越重。',
    color: 0x4aa8ff, idle: 'combatIdle',
    light: ['jab', 'cross', 'hook', 'uppercut'],
    lightPlus: ['jab', 'cross', 'hook', 'jab', 'cross', 'uppercut'],
    heavy: ['frontKick', 'roundhouse', 'roundhouse', 'spinKick'],
    dash: 'dropKick', speed: 1, hurt: 1, parry: 1,
  },
  wingChun: {
    id: 'wingChun', nameZh: '詠春', nameEn: 'Wing Chun',
    descZh: '蝦叔真傳。守中線、快手快腳，單打獨鬥最啱用，格擋特別易中。',
    color: 0xff5c9e, idle: 'wcIdle',
    light: ['wcPunch1', 'wcPunch2', 'wcPunch1', 'wcPunch2', 'wcElbow'],
    lightPlus: ['wcPunch1', 'wcPunch2', 'wcPunch1', 'wcPunch2', 'wcElbow', 'wcPunch1', 'wcPunch2', 'wcPalmEnd'],
    heavy: ['wcKick', 'wcPalm', 'wcPalm', 'wcFlurry'],
    dash: 'wcPalm', speed: 1.12, hurt: 1.08, parry: 1.5,
  },
  hungGar: {
    id: 'hungGar', nameZh: '洪拳', nameEn: 'Hung Gar',
    descZh: '魚蛋嬸秘傳。橋馬硬淨，一爪掃低成班，重招唔怕捱打。',
    color: 0xffb02e, idle: 'hgIdle',
    light: ['hgClawR', 'hgClawL', 'hgTwin'],
    lightPlus: ['hgClawR', 'hgClawL', 'hgClawR', 'hgTwin'],
    heavy: ['hgHammer', 'hgSweep', 'hgTiger'],
    dash: 'hgTiger', speed: 0.88, hurt: 0.82, parry: 0.8,
  },
};

export const STYLE_ORDER: readonly FightingStyleId[] = ['brawler', 'wingChun', 'hungGar'];

/** The next unlocked style after `from`, or null when it is the only one. */
export function nextStyle(from: FightingStyleId, unlocked: (id: FightingStyleId) => boolean): FightingStyleId | null {
  const i = STYLE_ORDER.indexOf(from);
  for (let k = 1; k < STYLE_ORDER.length; k++) {
    const id = STYLE_ORDER[(i + k) % STYLE_ORDER.length];
    if (unlocked(id)) return id;
  }
  return null;
}

export const cssColor = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
