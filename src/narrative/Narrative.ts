/**
 * The narrative module: story beats, dialogue, cutscenes, named NPCs, quests,
 * markers, the stall / payphone / pager hotspots and street chatter.
 * Inits last (every other system exists), updates first (story triggers see
 * this frame's state before anyone else acts on it).
 */
import type {
  GameContext, GameSystem, GameTime, INarrative, QuestMarker, QuestView,
} from '../core/types';
import { Clock } from './Clock';
import { isSceneId } from './cutscene/scenes';
import type { DialogueGraph, FlagValue } from './dialogue/types';
import type { QuestChange } from './QuestLog';
import { Activities } from './runtime/Activities';
import { Banter } from './runtime/Banter';
import { Barks } from './runtime/Barks';
import { CatHunt } from './runtime/CatHunt';
import { Companion, companionOf } from './runtime/Companion';
import { giveItem, makeEnv, type Rt } from './runtime/Env';
import { registerHotspots } from './runtime/Hotspots';
import { Markers } from './runtime/Markers';
import { Npcs } from './runtime/Npcs';
import { registerPhotoSpots } from './runtime/PhotoSpots';
import { anchor } from './runtime/place';
import { Session } from './runtime/Session';
import { liveTalkState, registerTalk } from './runtime/Talk';
import { Tutorial } from './runtime/Tutorial';
import { DIALOGUES, type DialogueId } from './scripts/index';
import { beatDef, type ChapterNo } from './story/beats';
import { CHAPTERS, chapterSkipPlan, type SkipPlan } from './story/chapters';
import { Director } from './story/Director';
import { OUT_FLAGS } from './story/sideQuests';
import { StoryState } from './StoryState';

type Parts = {
  rt: Rt; npcs: Npcs; companion: Companion; markers: Markers; director: Director; barks: Barks; banter: Banter; cat: CatHunt;
};

function isDialogueId(id: string): id is DialogueId {
  return Object.hasOwn(DIALOGUES, id);
}

export class Narrative implements INarrative, GameSystem {
  readonly name = 'narrative';
  private parts: Parts | null = null;
  /** Set while a debug chapter skip rewrites the quest log: no banners for quests nobody played. */
  private quiet = false;

  constructor(private readonly ctx: GameContext) {}

  private get p(): Parts {
    if (!this.parts) throw new Error('Narrative used before init()');
    return this.parts;
  }

  init(): void {
    const { ctx } = this;
    const story = new StoryState((c) => this.onQuestChange(c));
    const rt: Rt = { ctx, story, clock: new Clock(), env: makeEnv(ctx, story), session: new Session(), acts: new Activities() };
    const npcs = new Npcs(rt, (id) => companionOf(story.beat, (k) => story.getFlag(k)) === id);
    const companion = new Companion(rt, npcs);
    const cat = new CatHunt(rt, () => this.resync());
    const markers = new Markers(rt, npcs, cat);
    const talkState = liveTalkState(rt);
    const director = new Director(rt, npcs, companion, talkState, () => this.resync());
    const banter = new Banter(rt);
    this.parts = { rt, npcs, companion, markers, director, barks: new Barks(rt, npcs, () => banter.talking), banter, cat };
    new Tutorial(rt);
    ctx.save.register(story);
    registerTalk(rt, npcs, talkState, (npc) => director.talk(npc), (npc) => companion.isFollowing(npc));
    registerHotspots(rt, (task) => void director.run(task), {
      vendor: (r, id) => director.vendor(r, id),
      arrived: () => companion.bring(),
    });
    registerPhotoSpots(rt, (spot) => director.photo(spot));
  }

  update(time: GameTime): void {
    const { rt, director, barks, banter, cat } = this.p;
    rt.clock.tick(time.realDt);
    rt.acts.tick(rt.ctx, time.dt);
    director.update();
    cat.update(time.dt);
    banter.update();
    barks.update();
  }

  async startNewGame(): Promise<void> {
    const { rt, director } = this.p;
    const { ctx, story, session } = rt;
    session.bump();
    story.reset();
    this.p.cat.reset();
    const chapter = ctx.debug.chapter;
    if (chapter !== null) return this.skipTo(chapterSkipPlan(chapter));
    this.land(1, 'player_start');
    if (ctx.debug.skipIntro) return this.toFreeRoam();
    await director.run((r) => r.scene('intro'));
  }

  async continueGame(): Promise<void> {
    const { rt, director } = this.p;
    const { ctx, story, session } = rt;
    session.bump();
    director.chapterEnv(beatDef(story.beat).chapter, 0);
    director.regrant();
    for (const f of OUT_FLAGS) story.setFlag(f, false);
    this.p.cat.reset();
    ctx.ui.setLetterbox(false);
    ctx.ui.setHudVisible(true);
    ctx.entities.playerInputEnabled = true;
    ctx.cameraRig.stopSequence();
    ctx.ui.hideDialogue();
    this.p.npcs.sync(true);
    this.p.companion.sync();
    this.p.companion.bring();
    this.toFreeRoam();
    await director.resume();
  }

  async startDialogue(dialogueId: string): Promise<void> {
    if (!isDialogueId(dialogueId)) return;
    const graph: DialogueGraph = DIALOGUES[dialogueId];
    await this.p.director.run((r) => r.talk(dialogueId, graph.with ?? null));
  }

  async playCutscene(cutsceneId: string): Promise<void> {
    if (!isSceneId(cutsceneId)) return;
    await this.p.director.run((r) => r.scene(cutsceneId));
  }

  getQuests(): QuestView[] {
    return this.p.rt.story.quests.views();
  }

  getActiveMarkers(): QuestMarker[] {
    return this.p.markers.get();
  }

  getTrackedObjective(): { titleZh: string; objectiveZh: string } | null {
    return this.p.rt.story.quests.tracked();
  }

  getFlag(key: string): FlagValue | undefined {
    return this.p.rt.story.getFlag(key);
  }

  setFlag(key: string, value: FlagValue): void {
    this.p.rt.story.setFlag(key, value);
    this.resync();
  }

  /** Story state changed: NPCs to their places, markers rebuilt. */
  private resync(): void {
    this.p.npcs.sync();
    this.p.companion.sync();
    this.p.markers.invalidate();
  }

  private onQuestChange(c: QuestChange): void {
    const { events } = this.ctx;
    this.parts?.markers.invalidate();
    if (this.quiet) return;
    if (c.type === 'completed') events.emit('quest:completed', { questId: c.id, kind: c.kind });
    else events.emit('quest:updated', { questId: c.id, status: c.status, objectiveZh: c.objectiveZh });
  }

  /** Player at `at`, the chapter's weather and crowd, NPCs re-placed. */
  private land(chapter: ChapterNo, at: SkipPlan['start']): void {
    const { rt, director, npcs, companion } = this.p;
    const a = anchor(rt.ctx, at);
    rt.ctx.entities.player.teleport(a.position, a.yaw);
    director.chapterEnv(chapter, 0);
    npcs.sync(true);
    companion.sync();
    companion.bring();
  }

  /** Debug ?chapter=N: the story as if chapters 1..N-1 were just played. */
  private skipTo(plan: SkipPlan): void {
    const { ctx, story } = this.p.rt;
    for (const [k, v] of Object.entries(plan.flags)) story.setFlag(k, v);
    story.beat = plan.beat;
    const quest = beatDef(plan.beat).quest;
    this.quiet = true;
    try {
      for (const q of plan.unlocked) story.quests.unlock(q);
      for (const q of plan.completed) story.quests.complete(q);
      if (quest) story.quests.advance(quest.id, quest.stage);
    } finally {
      this.quiet = false;
    }
    for (const [id, n] of plan.items) giveItem(ctx, id, n);
    ctx.inventory.addMoney(plan.money);
    for (const s of plan.styles) ctx.combat.progress.unlockStyle(s);
    ctx.combat.progress.addExp(plan.exp);
    this.land(plan.chapter, plan.start);
    this.toFreeRoam();
    const meta = CHAPTERS[plan.chapter];
    void ctx.ui.showChapterTitle(meta.numberZh, meta.titleZh, meta.titleEn);
  }

  private toFreeRoam(): void {
    const { ctx } = this;
    if (!ctx.state.is('freeRoam')) ctx.state.transition('freeRoam');
    ctx.cameraRig.snapBehindTarget();
    this.p.director.settle();
  }
}
