/**
 * '對話' prompts on the named NPCs. Whether an NPC has anything to say is a
 * pure function of the story state, so the prompt only shows when talking
 * actually does something.
 */
import { Vector3 } from 'three';
import type { ItemId } from '../../core/types';
import type { QuestStatus } from '../QuestLog';
import type { DialogueId } from '../scripts/index';
import { NPCS } from '../scripts/npcs';
import type { QuestId } from '../scripts/quests';
import { beatDef, beatInRange, type BeatId } from '../story/beats';
import type { Rt } from './Env';
import type { Npcs } from './Npcs';

export interface TalkState {
  readonly beat: BeatId;
  flag(key: string): unknown;
  status(id: QuestId): QuestStatus;
  stage(id: QuestId): string;
  count(id: ItemId): number;
}

/** Talking either plays the current story beat or runs a side dialogue. */
export type TalkOption = { kind: 'beat' } | { kind: 'dialogue'; id: DialogueId };

const TALK_LABEL = '對話';
const TALK_RADIUS = 2.2;
/** Reached through their stall's own prompt instead. */
const BEHIND_COUNTER: ReadonlySet<string> = new Set(['npc_auntie']);
/** Where a despawned NPC's (disabled) prompt lives. */
const NOWHERE = new Vector3(0, -1000, 0);

const say = (id: DialogueId): TalkOption => ({ kind: 'dialogue', id });

function chickenOption(s: TalkState): TalkOption | null {
  if (s.beat === 'postgame') return say(s.flag('chicken_with') ? 'chicken_with' : 'chicken_post');
  if (s.beat === 'ch4_crossing') return say('chicken_ch4');
  if (s.beat === 'ch4_boss') return say('chicken_hold');
  return beatInRange(s.beat, 'ch2_go_typhoon', 'ch3_page') ? say('chicken_ch2') : null;
}

function faiOption(s: TalkState): TalkOption | null {
  if (s.beat === 'postgame') return say('fai_post');
  if (s.beat === 'ch4_boss') return s.flag('fai_gift') ? null : say('fai_sogo');
  if (beatInRange(s.beat, 'ch2_go_typhoon', 'ch3_page')) return say('fai_ch2');
  return beatInRange(s.beat, 'ch1_alley', 'ch2_go_typhoon') ? say('fai_ch1') : null;
}

function shrimpOption(s: TalkState): TalkOption | null {
  if (s.beat === 'postgame') return say('shrimp_post');
  return beatInRange(s.beat, 'ch3_page') ? say('shrimp_later') : null;
}

/** 魚蛋嬸 is reached over her counter (see Hotspots), so this only matters to the stall. */
function auntieOption(s: TalkState): TalkOption | null {
  const status = s.status('sub_hunggar');
  if (status === 'active') return say('hunggar_again');
  return status === 'available' ? say('hunggar_intro') : null;
}

function directorOption(s: TalkState): TalkOption | null {
  if (s.flag('film_done')) return say('film_post');
  const status = s.status('sub_film');
  if (status === 'active') return say('film_again');
  return status === 'available' ? say('film_intro') : null;
}

function singerOption(s: TalkState): TalkOption | null {
  const status = s.status('sub_karaoke');
  if (status === 'available') return say('karaoke_intro');
  return status === 'locked' ? null : say('karaoke_again');
}

function debtorOption(s: TalkState): TalkOption | null {
  if (s.flag('debt_done')) return null;
  if (s.count('debt_iou') > 0) return say('debt_after_fight');
  const status = s.status('sub_debt');
  if (status === 'active') return say('debt_again');
  return status === 'available' ? say('debt_intro') : null;
}

function pagerOwnerOption(s: TalkState): TalkOption | null {
  if (s.flag('pager_done')) return null;
  if (s.count('pager_lost') > 0) return say(s.stage('sub_pager') === 'return' ? 'pager_return' : 'pager_return_surprise');
  const status = s.status('sub_pager');
  if (status === 'active') return s.stage('sub_pager') === 'find' ? say('pager_waiting') : null;
  return status === 'available' ? say('pager_intro') : null;
}

const SIDE_TALK: Record<string, (s: TalkState) => TalkOption | null> = {
  npc_chicken: chickenOption,
  npc_fai: faiOption,
  npc_shrimp: shrimpOption,
  npc_auntie: auntieOption,
  npc_director: directorOption,
  npc_singer: singerOption,
  npc_debtor: debtorOption,
  npc_pager_owner: pagerOwnerOption,
};

export function talkOption(npc: string, s: TalkState): TalkOption | null {
  const trigger = beatDef(s.beat).trigger;
  if (trigger.kind === 'talk' && trigger.npc === npc) return { kind: 'beat' };
  return SIDE_TALK[npc]?.(s) ?? null;
}

/** A TalkState that reads the live story and inventory. */
export function liveTalkState(rt: Rt): TalkState {
  const { story, ctx } = rt;
  return {
    get beat() {
      return story.beat;
    },
    flag: (key) => story.getFlag(key),
    status: (id) => story.quests.status(id),
    stage: (id) => story.quests.stage(id),
    count: (id) => ctx.inventory.count(id),
  };
}

export function registerTalk(rt: Rt, npcs: Npcs, state: TalkState, onTalk: (npc: string) => void, tagging: (npc: string) => boolean): void {
  for (const def of NPCS) {
    if (BEHIND_COUNTER.has(def.id)) continue;
    rt.ctx.interactions.register({
      id: `talk_${def.id}`,
      label: TALK_LABEL,
      radius: TALK_RADIUS,
      // Whoever walks with you is always the nearest: he waits until there is nobody else to talk to.
      get priority() {
        return tagging(def.id) ? -1 : 0;
      },
      getPosition: () => npcs.get(def.id)?.position ?? NOWHERE,
      isEnabled: () => npcs.get(def.id) !== null && talkOption(def.id, state) !== null,
      interact: () => onTalk(def.id),
    });
  }
}
