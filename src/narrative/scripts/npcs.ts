/**
 * Named NPCs the narrative spawns, and where each one stands as the story
 * moves on. The first placement whose beat range (and flag) matches wins;
 * no match means the NPC is not in the world right now.
 */
import type { Vector3 } from 'three';
import type {
  AnimClip, AppearancePreset, CharacterAppearance, CharacterSpawnDef, Faction, LocationId,
} from '../../core/types';
import type { FlagValue } from '../dialogue/types';
import { beatInRange, type BeatId } from '../story/beats';

export interface NpcPlacement {
  at: LocationId;
  /**
   * World-space XZ offsets from the anchor, tried in order; the first
   * walkable one is used. Default: the anchor itself.
   */
  offsets?: ReadonlyArray<readonly [number, number]>;
  /** Beat range [from, until). */
  from?: BeatId;
  until?: BeatId;
  /** Only while this story flag is truthy. */
  flag?: string;
  /** Not while this one is (he stepped out for a fight). */
  unless?: string;
  /** What he does there (default: the NPC's own idle clip). */
  idle?: AnimClip;
}

export interface NpcDef {
  id: string;
  name: string;
  role: 'npc' | 'vendor';
  /** Default 'civilian'. */
  faction?: Faction;
  appearance: AppearancePreset | CharacterAppearance;
  idleClip?: AnimClip;
  placements: readonly NpcPlacement[];
}

/** 炒蟹強: stocky boat cook in a sweat-stained singlet. */
const CRAB_KEUNG: CharacterAppearance = {
  height: 1.68,
  build: 'heavy',
  skinTone: 0xb07a4f,
  hair: 'crew',
  hairColor: 0x1a1a1a,
  top: 'singlet',
  topColor: 0xf2efe6,
  bottom: 'shorts',
  bottomColor: 0x2f3b4c,
  shoeColor: 0x3a3a3a,
  accessories: ['watch'],
};

/** A 洪興 brother who turns up for the ending. */
export const BROTHER_APPEARANCE: CharacterAppearance = {
  height: 1.75,
  build: 'normal',
  skinTone: 0xc68e62,
  hair: 'short',
  hairColor: 0x111111,
  top: 'shirt',
  topColor: 0x1f2a44,
  topAccent: 0xffffff,
  bottom: 'jeans',
  bottomColor: 0x25324a,
  accessories: ['goldChain'],
};

/** 大佬B: only walks into the last scene; everyone has talked about him all night. */
export const DAI_LO_B: NpcDef = {
  id: 'npc_dai_lo_b',
  name: '大佬B',
  role: 'npc',
  faction: 'hungHing',
  appearance: 'daiLoB',
  placements: [],
};

const SIDE_STEP: ReadonlyArray<readonly [number, number]> = [[-2.5, 0], [2.5, 0], [0, 2.5], [0, -2.5], [0, 0]];

/** 山雞: in the world most of the story, and walked into two cutscenes. */
export const CHICKEN: NpcDef = {
  id: 'npc_chicken',
  name: '山雞',
  role: 'npc',
  faction: 'hungHing',
  appearance: 'chicken',
  idleClip: 'lean',
  placements: [
    { at: 'percy_informant', until: 'ch2_go_typhoon' },
    { at: 'percy_north', from: 'ch2_go_typhoon', until: 'ch3_page', idle: 'smoke' },
    // Tied up at the back of the alley; then on the phone; then at 浩南's side (see runtime/Companion.ts).
    { at: 'percy_alley', offsets: [[-4.5, -3], [-4, 2], [-3, 0], [0, 0]], from: 'ch3_rescue', until: 'ch3_tiger', idle: 'cower' },
    { at: 'percy_payphone', from: 'ch3_tiger', until: 'ch4_crossing', idle: 'phone' },
    { at: 'typhoon_promenade', from: 'ch4_crossing', until: 'ch4_boss', idle: 'idle' },
    { at: 'sogo_crossing', offsets: [[-3, 4], [3, 4], [0, 0]], from: 'ch4_boss', until: 'postgame', idle: 'crossArms' },
    { at: 'percy_informant', from: 'postgame' },
  ],
};

/** 鬼仔輝: the best-dressed brother in the crew, always just off the phone. */
const FAI: NpcDef = {
  id: 'npc_fai',
  name: '鬼仔輝',
  role: 'npc',
  faction: 'hungHing',
  appearance: 'fai',
  idleClip: 'smoke',
  placements: [
    { at: 'percy_informant', offsets: [[-1.2, -2.4], [1.4, -2.4], [-1.6, 2]], until: 'ch2_go_typhoon' },
    { at: 'percy_north', offsets: [[2.4, 0.8], [-2.4, 0.8], [0, 2.4]], from: 'ch2_go_typhoon', until: 'ch3_rescue', idle: 'phone' },
    // Spared: he turns up once more before 烏鴉, then waits for a boat.
    { at: 'sogo_payphone', offsets: [[2.2, 0], [-2.2, 0], [0, -2]], from: 'ch4_boss', until: 'postgame', flag: 'fai_spared' },
    { at: 'typhoon_pier', offsets: [[0.8, 9], [0, 7], [1.5, 5]], from: 'postgame', flag: 'fai_spared' },
  ],
};

/** 阿炳: only the promenade ever sees him stand still. */
export const BING: NpcDef = {
  id: 'npc_bing',
  name: '阿炳',
  role: 'npc',
  appearance: 'laundryMan',
  idleClip: 'dance',
  placements: [{ at: 'typhoon_dance', offsets: [[-0.62, 0], [-0.62, 0.8], [0, 0]], flag: 'tail_dance' }],
};

/** 鐵膝阿泰 shadow-boxes in his own ring until somebody climbs in. */
const TAI: NpcDef = {
  id: 'npc_tai',
  name: '鐵膝阿泰',
  role: 'npc',
  appearance: 'thaiBoxer',
  idleClip: 'mtIdle',
  placements: [{ at: 'typhoon_ring', offsets: [[5, 0], [4, 2], [0, 0]], flag: 'ch3_done', unless: 'ring_on' }],
};

export const NPCS: readonly NpcDef[] = [
  CHICKEN,
  FAI,
  {
    id: 'npc_shrimp',
    name: '蝦叔',
    role: 'npc',
    appearance: 'fishermanUncle',
    idleClip: 'smoke',
    placements: [{ at: 'typhoon_pier', from: 'ch2_go_typhoon', until: 'ch2_lesson' }, { at: 'typhoon_pier', from: 'ch3_page' }],
  },
  {
    id: 'npc_auntie',
    name: '魚蛋嬸',
    role: 'vendor',
    appearance: 'vendorAuntie',
    idleClip: 'vendorIdle',
    placements: [{ at: 'percy_curry_fishball', unless: 'auntie_out' }],
  },
  {
    id: 'npc_ctt_boss',
    name: '冰室老闆',
    role: 'vendor',
    appearance: 'chaChaanTengBoss',
    idleClip: 'vendorIdle',
    placements: [{ at: 'percy_cha_chaan_teng' }],
  },
  {
    id: 'npc_newsstand',
    name: '報紙檔伯伯',
    role: 'vendor',
    appearance: 'newsstandUncle',
    idleClip: 'vendorIdle',
    placements: [{ at: 'hennessy_newsstand' }],
  },
  {
    id: 'npc_crab',
    name: '炒蟹強',
    role: 'vendor',
    appearance: CRAB_KEUNG,
    idleClip: 'vendorIdle',
    placements: [{ at: 'typhoon_crab_boat' }],
  },
  {
    id: 'npc_debtor',
    name: '魚蛋佬',
    role: 'npc',
    appearance: 'debtor',
    idleClip: 'crossArms',
    placements: [{ at: 'substory_debt', offsets: SIDE_STEP, flag: 'substories_unlocked' }],
  },
  {
    id: 'npc_pager_owner',
    name: '阿芝',
    role: 'npc',
    appearance: 'pagerOwner',
    idleClip: 'phone',
    placements: [
      {
        at: 'hennessy_center',
        offsets: [[4, -9.5], [4, 9.5], [-4, -9.5], [4, -6], [0, 0]],
        flag: 'substories_unlocked',
      },
    ],
  },
  {
    id: 'npc_director',
    name: '陳導',
    role: 'npc',
    appearance: 'director',
    idleClip: 'talkAngry',
    placements: [
      { at: 'hennessy_film', flag: 'film_done', idle: 'crossArms' },
      { at: 'hennessy_film', flag: 'substories_unlocked' },
    ],
  },
  {
    id: 'npc_singer',
    name: '莉莉',
    role: 'npc',
    appearance: 'singer',
    idleClip: 'sing',
    placements: [{ at: 'percy_karaoke', flag: 'ch2_done' }],
  },
  {
    id: 'npc_laundry',
    name: '玲姐',
    role: 'npc',
    appearance: 'laundryLady',
    idleClip: 'crossArms',
    placements: [
      // Every night after: right foot, left foot.
      { at: 'typhoon_dance', offsets: [[0.62, 0], [0.62, 0.8], [0, 0]], flag: 'tail_dance', idle: 'dance' },
      { at: 'percy_laundry', flag: 'ch2_done' },
    ],
  },
  BING,
  {
    id: 'npc_dicer',
    name: '骰王明',
    role: 'npc',
    appearance: 'diceDealer',
    idleClip: 'vendorIdle',
    placements: [{ at: 'typhoon_dice', flag: 'ch2_done' }],
  },
  {
    id: 'npc_photographer',
    name: '阿樂',
    role: 'npc',
    appearance: 'photographer',
    idleClip: 'smoke',
    placements: [{ at: 'hennessy_photo', flag: 'ch3_done' }],
  },
  {
    id: 'npc_promoter',
    name: '肥波',
    role: 'npc',
    appearance: 'promoter',
    idleClip: 'crossArms',
    placements: [{ at: 'typhoon_ring', offsets: [[-10.2, 2.4], [-10.2, -2.6], [-11, 0]], flag: 'ch3_done' }],
  },
  TAI,
];

/** The 洪興 brother who only exists in the ending cutscene. */
export const BROTHER: NpcDef = {
  id: 'npc_brother_1',
  name: '洪興兄弟',
  role: 'npc',
  faction: 'hungHing',
  appearance: BROTHER_APPEARANCE,
  placements: [],
};

/** Characters that only exist inside cutscenes (spawned and removed by the scene). */
export const CUTSCENE_ONLY_IDS: readonly string[] = [BROTHER.id, DAI_LO_B.id];

export function npcDef(id: string): NpcDef {
  const def = NPCS.find((n) => n.id === id);
  if (!def) throw new Error(`unknown NPC ${id}`);
  return def;
}

/** Where `def` stands at `beat`, or null when absent. */
export function placementFor(def: NpcDef, beat: BeatId, getFlag: (key: string) => FlagValue | undefined): NpcPlacement | null {
  return def.placements.find((p) =>
    beatInRange(beat, p.from, p.until) && (!p.flag || Boolean(getFlag(p.flag))) && !(p.unless && getFlag(p.unless))) ?? null;
}

export function spawnDefOf(def: NpcDef, position: Vector3, yaw: number, idle = def.idleClip ?? 'idle'): CharacterSpawnDef & { id: string } {
  return {
    id: def.id,
    name: def.name,
    role: def.role,
    faction: def.faction ?? 'civilian',
    appearance: def.appearance,
    position,
    yaw,
    idleClip: idle,
  };
}
