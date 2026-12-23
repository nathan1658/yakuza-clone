/**
 * Everything the narrative persists (save key 'narrative'): the current beat,
 * a story fight that was in progress when the autosave was written, flags and
 * the quest log. deserialize() validates field by field and falls back to
 * new-game values, so a stale or hand-edited save can never wedge the story.
 * Version 1 saves (three chapters) are carried over to the matching new beat.
 */
import type { EncounterId, ISaveable } from '../core/types';
import type { FlagValue } from './dialogue/types';
import { QuestLog, type QuestChange, type QuestLogData } from './QuestLog';
import { BEATS, BEAT_IDS, beatDef, beatIndex, isBeatId, type BeatId } from './story/beats';

export interface StoryData {
  v: 2;
  beat: BeatId;
  pendingFight: EncounterId | null;
  flags: Record<string, FlagValue>;
  quests: QuestLogData;
}

/** Encounters the story can be waiting on when a save is written. */
const RESUMABLE: readonly EncounterId[] = [
  ...BEATS.flatMap((b) => (b.encounter ? [b.encounter] : [])), 'substory_debt', 'substory_film', 'train_hunggar', 'substory_dice', 'substory_ring',
];

/** Where a beat of the three-chapter story picks up in this one. */
const V1_BEATS: Readonly<Record<string, BeatId>> = {
  ch3_crossing: 'ch3_page',
  ch3_boss: 'ch4_boss',
  ch3_ending: 'ch4_ending',
};

export class StoryState implements ISaveable {
  readonly saveKey = 'narrative';
  beat: BeatId = BEAT_IDS[0];
  pendingFight: EncounterId | null = null;
  readonly quests: QuestLog;
  private flags: Record<string, FlagValue> = {};

  constructor(onQuestChange?: (change: QuestChange) => void) {
    this.quests = new QuestLog(onQuestChange);
  }

  getFlag(key: string): FlagValue | undefined {
    return this.flags[key];
  }

  setFlag(key: string, value: FlagValue): void {
    this.flags[key] = value;
  }

  serialize(): StoryData {
    return {
      v: 2,
      beat: this.beat,
      pendingFight: this.pendingFight,
      flags: { ...this.flags },
      quests: this.quests.serialize(),
    };
  }

  deserialize(data: unknown): void {
    this.reset();
    if (!isRecord(data) || (data.v !== 1 && data.v !== 2)) return;
    const beat = data.v === 1 && typeof data.beat === 'string' ? V1_BEATS[data.beat] ?? data.beat : data.beat;
    if (isBeatId(beat)) this.beat = beat;
    if (RESUMABLE.includes(data.pendingFight as EncounterId)) this.pendingFight = data.pendingFight as EncounterId;
    this.flags = validFlags(data.flags);
    this.quests.deserialize(data.quests);
    // Side stories may have been written since: whatever the beats behind this one unlock by now.
    for (const b of BEATS.slice(0, beatIndex(this.beat))) for (const q of b.unlocks ?? []) this.quests.unlock(q, true);
    if (data.v === 1) this.catchUp();
  }

  /** Everything the beats before this one would have set, for a save from before they existed. */
  private catchUp(): void {
    const here = beatDef(this.beat);
    if (this.pendingFight !== here.encounter && this.pendingFight !== 'substory_debt') this.pendingFight = null;
    for (const b of BEATS.slice(0, beatIndex(this.beat))) {
      for (const [k, v] of Object.entries(b.sets ?? {})) this.flags[k] ??= v;
      if (b.quest && b.quest.id !== here.quest?.id) this.quests.complete(b.quest.id, true);
    }
    if (here.quest) this.quests.start(here.quest.id, here.quest.stage, true);
  }

  reset(): void {
    this.beat = BEAT_IDS[0];
    this.pendingFight = null;
    this.flags = {};
    this.quests.reset();
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function validFlags(raw: unknown): Record<string, FlagValue> {
  const out: Record<string, FlagValue> = {};
  if (!isRecord(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'boolean' || typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))) out[k] = v;
  }
  return out;
}
