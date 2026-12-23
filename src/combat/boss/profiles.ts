/**
 * Everyone who gets a health bar and phases. BossBrain and BossPhases read
 * these records; adding a boss means adding a row, not a class.
 */
import type { ArchetypeId } from '../tables';
import type { MoveId, PatternId } from '../moves';

export interface PhaseDef {
  readonly cooldown: readonly [number, number];
  readonly guardChance: number;
  readonly speedMul: number;
  /** Every attack gets hyper armour. */
  readonly armor: boolean;
  /** Seconds between 掀桌 table flips; Infinity = never. */
  readonly flipCooldown: number;
  /** He grabs (and punishes a turtling player). */
  readonly grab: boolean;
  readonly patterns: PatternId;
}

export interface BossProfile {
  /** Character id while the fight is on (and after it, until the story clears him away). */
  readonly id: string;
  readonly archetype: ArchetypeId;
  readonly name: string;
  readonly title: string;
  readonly nameEn: string;
  readonly phases: readonly PhaseDef[];
  /** HP share at which each later phase starts. */
  readonly ratios: readonly number[];
  /** Spoken on entering phase i + 2. */
  readonly lines: readonly string[];
  readonly kneelLine: string;
  /** Riposte after a blocked hit. */
  readonly counter: MoveId;
  /** Gap closer. */
  readonly rush: MoveId | null;
  /** Ends on one knee, waiting for the finisher, instead of simply going down. */
  readonly finisher: boolean;
}

export type BossId = 'crow' | 'tiger' | 'fai' | 'shrimp' | 'auntie' | 'thai';

export const BOSSES: Readonly<Record<BossId, BossProfile>> = {
  crow: {
    id: 'boss_crow', archetype: 'boss', name: '烏鴉', title: '東星 ・ 瘋狗烏鴉', nameEn: 'CROW — The Mad Dog of Tung Shing',
    phases: [
      { cooldown: [0.8, 1.6], guardChance: 0.35, speedMul: 1, armor: false, flipCooldown: Infinity, grab: false, patterns: 'boss1' },
      { cooldown: [0.7, 1.4], guardChance: 0.3, speedMul: 1, armor: true, flipCooldown: 8, grab: false, patterns: 'boss2' },
      { cooldown: [0.5, 1.1], guardChance: 0.25, speedMul: 1.15, armor: true, flipCooldown: 5, grab: true, patterns: 'boss2' },
    ],
    ratios: [0.66, 0.33],
    lines: ['好！有啲料到！不過我烏鴉唔係講玩㗎！', '仆街！今晚唔係你死就係我亡！'],
    kneelLine: '……咳…你…你好嘢……',
    counter: 'b_counter', rush: 'b_rush', finisher: true,
  },
  tiger: {
    id: 'boss_tiger', archetype: 'tiger', name: '笑面虎', title: '東星 ・ 笑住斬人', nameEn: 'SMILING TIGER — Tung Shing Enforcer',
    phases: [
      { cooldown: [1.0, 1.9], guardChance: 0.3, speedMul: 1, armor: false, flipCooldown: Infinity, grab: false, patterns: 'tiger1' },
      { cooldown: [0.7, 1.4], guardChance: 0.2, speedMul: 1.12, armor: false, flipCooldown: Infinity, grab: false, patterns: 'tiger2' },
    ],
    ratios: [0.5],
    lines: ['嘻嘻嘻……痛呀！好耐冇人打到我咁痛喇！再嚟！'],
    kneelLine: '',
    counter: 't_counter', rush: 't_lunge', finisher: false,
  },
  fai: {
    id: 'boss_fai', archetype: 'fai', name: '鬼仔輝', title: '洪興 ・ 內鬼', nameEn: 'GWAI-ZAI FAI — The Mole',
    phases: [
      { cooldown: [1.0, 1.8], guardChance: 0.45, speedMul: 1, armor: false, flipCooldown: Infinity, grab: false, patterns: 'fai1' },
      { cooldown: [0.7, 1.3], guardChance: 0.4, speedMul: 1.12, armor: false, flipCooldown: Infinity, grab: false, patterns: 'fai2' },
    ],
    ratios: [0.5],
    lines: ['你以為淨係你識詠春？B哥教我嗰陣，你仲喺街邊踢波呀！'],
    kneelLine: '',
    counter: 'f_counter', rush: 'f_palm', finisher: false,
  },
  shrimp: {
    id: 'boss_shrimp', archetype: 'shrimp', name: '蝦叔', title: '避風塘 ・ 詠春過江龍', nameEn: 'UNCLE HAR — Wing Chun of the Shelter',
    phases: [{ cooldown: [1.3, 2.2], guardChance: 0.5, speedMul: 1, armor: false, flipCooldown: Infinity, grab: false, patterns: 'shrimp' }],
    ratios: [], lines: [], kneelLine: '', counter: 'f_counter', rush: null, finisher: false,
  },
  auntie: {
    id: 'boss_auntie', archetype: 'auntie', name: '魚蛋嬸', title: '波斯富街 ・ 鐵砂掌', nameEn: 'FISHBALL AUNTIE — Iron Palm of Percy Street',
    phases: [
      { cooldown: [1.4, 2.4], guardChance: 0.2, speedMul: 1, armor: false, flipCooldown: Infinity, grab: false, patterns: 'auntie' },
      { cooldown: [1.0, 1.9], guardChance: 0.15, speedMul: 1.1, armor: true, flipCooldown: Infinity, grab: false, patterns: 'auntie' },
    ],
    ratios: [0.45], lines: ['後生仔！阿嬸仲未出力㗎！食我一爪！'], kneelLine: '', counter: 'a_claw2', rush: 'a_twin', finisher: false,
  },
  thai: {
    id: 'boss_tai', archetype: 'thai', name: '鐵膝阿泰', title: '海旁擂台 ・ 七屆擂主', nameEn: 'IRON-KNEE TAI — Seven-Time Champion of the Ring',
    phases: [
      { cooldown: [1.0, 1.8], guardChance: 0.35, speedMul: 1, armor: false, flipCooldown: Infinity, grab: false, patterns: 'thai1' },
      { cooldown: [0.7, 1.3], guardChance: 0.25, speedMul: 1.12, armor: false, flipCooldown: Infinity, grab: false, patterns: 'thai2' },
    ],
    ratios: [0.5], lines: ['好！好耐冇人逼到我用膝頭喇！'], kneelLine: '', counter: 'm_counter', rush: 'm_knee', finisher: false,
  },
};

/** The profile fighting as this archetype, if he is a boss. */
export function bossFor(archetype: ArchetypeId): BossProfile | null {
  for (const b of Object.values(BOSSES)) if (b.archetype === archetype) return b;
  return null;
}
