/**
 * Runs the story: fires the current beat from its trigger (talk, zone or
 * auto), advances the beat table, and owns the one-at-a-time story task.
 * Beats are re-entrant: nothing advances until a beat's script finishes,
 * so after a load the current beat simply fires again (a saved pending
 * fight resumes straight into the fight).
 */
import { duet } from '../cutscene/scenes';
import type { Companion } from '../runtime/Companion';
import { openShop, saveGame } from '../runtime/Converse';
import { giveItem, type Rt } from '../runtime/Env';
import type { Npcs } from '../runtime/Npcs';
import { talkOption, type TalkState } from '../runtime/Talk';
import type { HotspotDef, KaraokeResult } from '../../core/types';
import type { DialogueId } from '../scripts/index';
import { KARAOKE_GREAT_AT, KARAOKE_PASS } from '../scripts/karaoke';
import { BEATS, beatDef, beatIndex, nextBeat, type BeatId, type ChapterNo } from './beats';
import { CHAPTERS } from './chapters';
import { AUTOSAVE_TOAST, Run } from './Run';

type BeatScript = (r: Run) => Promise<boolean>;

/** Stall keepers who are also part of the story. */
const VENDOR_TALK: Partial<Record<HotspotDef['id'], string>> = { hs_curry_fishball: 'npc_auntie' };

const CHAPTER_WEATHER_SEC = 8;
const CREDITS_FADE_SEC = 1.5;

async function talkBeat(r: Run, id: DialogueId, npc: string): Promise<boolean> {
  return (await r.talk(id, npc)) !== null && r.alive();
}

async function ambush(r: Run): Promise<boolean> {
  const won = await r.sceneThenFight('ch2_ambush', 'typhoon_ambush');
  if (won) r.afterFight('typhoon_ambush');
  return won;
}

/** 蝦叔 offers 炒蟹強's crab; saying yes opens the boat's menu straight from the talk. */
async function meetShrimp(r: Run): Promise<boolean> {
  const end = await r.talk('ch2_shrimp', 'npc_shrimp', (e) => e === 'crab');
  if (end === 'crab' && r.alive()) await openShop(r.rt, 'shop_crab_boat', r.alive);
  return end !== null && r.alive();
}

/** 蝦叔 teaches by hitting: the bout, then what it was for. */
async function lesson(r: Run): Promise<boolean> {
  return (await r.sceneThenFight('ch2_lesson', 'train_wingchun')) && r.scene('ch2_lesson_after');
}

/** 山雞 is on his feet as soon as it kicks off, and fights beside him. */
async function rescue(r: Run): Promise<boolean> {
  const { combat, entities } = r.rt.ctx;
  combat.setAlly(entities.getCharacter('npc_chicken') ?? null);
  try {
    return (await r.sceneThenFight('ch3_rescue', 'mole_ambush')) && (await r.scene('ch3_rescue_after'));
  } finally {
    combat.setAlly(null);
  }
}

async function tigerFight(r: Run): Promise<boolean> {
  if (!(await r.sceneThenFight('ch3_tiger', 'mole_tiger'))) return false;
  r.afterFight('mole_tiger');
  r.clearAway('boss_tiger');
  return true;
}

async function crossing(r: Run): Promise<boolean> {
  const won = await r.sceneThenFight('ch4_crossing', 'sogo_goons');
  if (won) r.afterFight('sogo_goons');
  return won;
}

async function rollCredits(r: Run): Promise<void> {
  const { ctx } = r.rt;
  ctx.audio.playMusic('ending');
  if (!ctx.state.transition('credits')) return;
  ctx.entities.playerInputEnabled = false;
  try {
    await ctx.ui.showCredits();
  } finally {
    ctx.entities.playerInputEnabled = true;
  }
}

async function ending(r: Run): Promise<boolean> {
  const { ctx, clock } = r.rt;
  if (!(await r.scene('ending', true))) return false;
  await rollCredits(r);
  if (!r.alive()) return false;
  if (ctx.entities.getCharacter('boss_crow')) ctx.entities.despawn('boss_crow');
  ctx.state.transition('freeRoam');
  ctx.cameraRig.snapBehindTarget();
  void ctx.ui.fade(false, CREDITS_FADE_SEC);
  await clock.wait(CREDITS_FADE_SEC + 1);
  if (r.alive()) await r.talk('stinger', null);
  return r.alive();
}

const BEAT_SCRIPTS: Record<BeatId, BeatScript> = {
  ch1_meet_chicken: (r) => talkBeat(r, 'ch1_chicken', 'npc_chicken'),
  ch1_alley: (r) => r.sceneThenFight('ch1_alley', 'prologue_alley'),
  ch1_aftermath: (r) => r.scene('ch1_after'),
  ch2_go_typhoon: (r) => r.scene('ch2_card'),
  ch2_ambush: ambush,
  ch2_shrimp: meetShrimp,
  ch2_lesson: lesson,
  ch3_page: (r) => r.scene('ch3_page'),
  ch3_rescue: rescue,
  ch3_tiger: tigerFight,
  ch3_fai: (r) => r.sceneThenFight('ch3_fai', 'mole_fai'),
  ch3_truth: (r) => r.scene('ch3_truth'),
  ch4_crossing: crossing,
  ch4_boss: (r) => r.sceneThenFight('ch4_crow', 'sogo_boss'),
  ch4_ending: ending,
  postgame: async () => false,
};

/** 收數佬 turn up after 魚蛋佬 refuses to pay; beating them wins the IOU. */
async function debtFight(r: Run): Promise<void> {
  if (!(await r.sceneThenFight('debt_collectors', 'substory_debt'))) return;
  r.afterFight('substory_debt');
  giveItem(r.rt.ctx, 'debt_iou');
  r.rt.story.quests.advance('sub_debt', 'iou');
  saveGame(r.rt, AUTOSAVE_TOAST);
}

/** 陳導's last fight scene. */
async function filmFight(r: Run): Promise<void> {
  if (!(await r.sceneThenFight('film_action', 'substory_film'))) return;
  if (await r.scene('film_after')) saveGame(r.rt, AUTOSAVE_TOAST);
}

/** 魚蛋嬸 leaves her stall for as long as the bout takes. */
async function auntieFight(r: Run, changed: () => void): Promise<void> {
  const { story } = r.rt;
  story.setFlag('auntie_out', true);
  changed();
  try {
    if (!(await r.sceneThenFight('hunggar_spar', 'train_hunggar'))) return;
    if (await r.scene('hunggar_after')) saveGame(r.rt, AUTOSAVE_TOAST);
  } finally {
    if (r.alive()) story.setFlag('auntie_out', false);
  }
}

/** Which way 莉莉 takes it. */
export function karaokeVerdict(score: number, done: boolean): DialogueId {
  if (score < KARAOKE_PASS) return 'karaoke_bad';
  if (done) return 'karaoke_encore';
  return score >= KARAOKE_GREAT_AT ? 'karaoke_great' : 'karaoke_good';
}

async function sing(r: Run): Promise<void> {
  const { story } = r.rt;
  let result: KaraokeResult | null = null;
  await r.perform('karaoke', async (k) => {
    result = await duet(k);
  });
  const score = (result as KaraokeResult | null)?.score;
  if (score === undefined || !r.alive()) return;
  story.setFlag('karaoke_best', Math.max(score, Number(story.getFlag('karaoke_best') ?? 0)));
  await r.talk(karaokeVerdict(score, story.quests.status('sub_karaoke') === 'completed'), 'npc_singer');
  if (r.alive()) saveGame(r.rt, AUTOSAVE_TOAST);
}

function distXZ(a: { x: number; z: number }, b: { x: number; z: number }): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export class Director {
  constructor(
    private readonly rt: Rt,
    private readonly npcs: Npcs,
    private readonly companion: Companion,
    private readonly talkState: TalkState,
    /** Story state changed: resync NPCs and markers. */
    private readonly changed: () => void,
  ) {}

  /** Run a story task; ignored while another one owns the story. */
  run(task: (r: Run) => Promise<unknown>): Promise<void> {
    const { ctx, session } = this.rt;
    if (session.busy) return Promise.resolve();
    return session.exclusive(async (alive) => {
      ctx.combat.setRandomEncountersEnabled(false);
      try {
        await task(new Run(this.rt, alive, this.npcs));
      } finally {
        if (alive()) this.settle();
      }
    });
  }

  /** Back to a playable free roam after a task (or a load). */
  settle(): void {
    const { ctx, story } = this.rt;
    if (ctx.state.is('cutscene', 'dialogue', 'shop')) ctx.state.transition('freeRoam');
    ctx.combat.setRandomEncountersEnabled(Boolean(story.getFlag('random_on')));
    this.changed();
  }

  /** Zone triggers are polled: robust even when the player is already standing inside. */
  update(): void {
    const { ctx, session, story } = this.rt;
    if (session.busy || !ctx.state.is('freeRoam')) return;
    const trigger = beatDef(story.beat).trigger;
    if (trigger.kind !== 'zone') return;
    const at = ctx.world.getLocation(trigger.at).position;
    if (distXZ(ctx.entities.player.position, at) > trigger.radius) return;
    this.companion.bring();
    void this.playBeat();
  }

  talk(npc: string): void {
    const opt = talkOption(npc, this.talkState);
    if (!opt) return;
    if (opt.kind === 'beat') {
      void this.playBeat();
      return;
    }
    void this.run((r) => this.sideTalk(r, opt.id, npc));
  }

  /** A side conversation and whatever it leads straight into. */
  private async sideTalk(r: Run, id: DialogueId, npc: string): Promise<void> {
    const end = await r.talk(id, npc, (e) => e === 'fight' || e === 'sing');
    if (!r.alive()) return;
    if (end === 'sing') return sing(r);
    if (end === 'shop') return openShop(this.rt, 'shop_curry_fishball', r.alive);
    if (end !== 'fight') return;
    if (npc === 'npc_debtor') await debtFight(r);
    if (npc === 'npc_director') await filmFight(r);
    if (npc === 'npc_auntie') await auntieFight(r, this.changed);
  }

  /** A stall keeper with something to say says it before selling anything. */
  async vendor(r: Run, id: HotspotDef['id']): Promise<boolean> {
    const npc = VENDOR_TALK[id];
    const opt = npc && this.npcs.get(npc) ? talkOption(npc, this.talkState) : null;
    if (!npc || opt?.kind !== 'dialogue') return false;
    await this.sideTalk(r, opt.id, npc);
    return true;
  }

  /** Play the current beat, then any 'auto' beats after it; autosave once the chain stops. */
  playBeat(): Promise<void> {
    return this.run(async (r) => {
      let advanced = false;
      do {
        const beat = this.rt.story.beat;
        if (!(await BEAT_SCRIPTS[beat](r)) || !r.alive()) break;
        this.complete(beat);
        advanced = true;
      } while (beatDef(this.rt.story.beat).trigger.kind === 'auto');
      if (advanced && r.alive()) saveGame(this.rt, AUTOSAVE_TOAST);
    });
  }

  /** After a load: resume a saved fight, or an 'auto' beat that was interrupted. */
  resume(): Promise<void> {
    const { story } = this.rt;
    if (story.pendingFight === 'substory_debt') return this.run(debtFight);
    if (story.pendingFight === 'substory_film') return this.run(filmFight);
    if (story.pendingFight === 'train_hunggar') return this.run((r) => auntieFight(r, this.changed));
    const def = beatDef(story.beat);
    if (story.pendingFight !== def.encounter) story.pendingFight = null;
    if (story.pendingFight || def.trigger.kind === 'auto') return this.playBeat();
    return Promise.resolve();
  }

  /** Styles the story has already taught (a save from before styles existed has none of them). */
  regrant(): void {
    const { ctx, story } = this.rt;
    for (const b of BEATS.slice(0, beatIndex(story.beat))) if (b.style) ctx.combat.progress.unlockStyle(b.style);
    if (story.quests.status('sub_hunggar') === 'completed') ctx.combat.progress.unlockStyle('hungGar');
  }

  chapterEnv(n: ChapterNo, transitionSec: number): void {
    const { ctx } = this.rt;
    ctx.world.setWeather(CHAPTERS[n].weather, transitionSec);
    ctx.entities.setPedestrianDensity(CHAPTERS[n].pedestrianDensity);
  }

  private complete(done: BeatId): void {
    const { ctx, story } = this.rt;
    const def = beatDef(done);
    for (const [k, v] of Object.entries(def.sets ?? {})) story.setFlag(k, v);
    for (const q of def.unlocks ?? []) story.quests.unlock(q);
    if (def.style) ctx.combat.progress.unlockStyle(def.style);
    const next = nextBeat(done);
    if (!next) return;
    const nd = beatDef(next);
    if (def.quest && def.quest.id !== nd.quest?.id) story.quests.complete(def.quest.id);
    story.beat = next;
    if (nd.quest) story.quests.advance(nd.quest.id, nd.quest.stage);
    if (nd.chapter !== def.chapter) {
      this.chapterEnv(nd.chapter, CHAPTER_WEATHER_SEC);
      ctx.events.emit('chapter:start', { chapter: nd.chapter, titleZh: CHAPTERS[nd.chapter].titleZh });
    }
    this.changed();
  }
}
