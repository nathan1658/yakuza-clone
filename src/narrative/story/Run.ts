/**
 * What a story task (a beat, a side talk, a substory fight) can do. Every
 * step respects the task's liveness, so a task superseded by a load or a
 * new game quietly stops.
 */
import { playScene, type Script } from '../cutscene/Cutscene';
import { SCENES, type SceneId } from '../cutscene/scenes';
import type { Activity } from '../runtime/Activities';
import { converse, saveGame } from '../runtime/Converse';
import type { Rt } from '../runtime/Env';
import type { Npcs } from '../runtime/Npcs';
import { AFTER_FIGHT, LEAD_INS, type StoryEncounter } from '../scripts/fights';
import type { DialogueId } from '../scripts/index';
import { speaker } from '../scripts/speakers';

export const AUTOSAVE_TOAST = '自動儲存';
/** How long the resumed fight's taunt stays up; the fight starts part-way through it. */
const LEAD_IN_SEC = 3;
const AFTER_FIGHT_SEC = 4;
const BODY_SEC = 12;
/** Nobody walks into a story fight half dead: he gets back to this share of his health first. */
const SECOND_WIND = 0.6;
/** The report card and the winner's pose, before the story moves on. */
const SAVOUR_SEC = 3.2;

export class Run {
  constructor(
    readonly rt: Rt,
    readonly alive: () => boolean,
    private readonly npcs: Npcs,
    /** Story state changed under a running task: resync NPCs and markers. */
    readonly changed: () => void = () => {},
  ) {}

  /** `keepState`: stay in 'cutscene' afterwards (a fight or the credits follow). */
  scene(id: SceneId, keepState = false): Promise<boolean> {
    return playScene(this.rt, id, SCENES[id], { keepState, alive: this.alive });
  }

  /** A scene that isn't in the table (it hands something back to the caller). */
  perform(id: string, script: Script): Promise<boolean> {
    return playScene(this.rt, id, script, { alive: this.alive });
  }

  /** End tag ('' for none), or null when the dialogue could not start. */
  talk(id: DialogueId, npc: string | null, keep?: (end: string) => boolean): Promise<string | null> {
    return converse(this.rt, id, npc ? this.npcs.get(npc) : null, this.alive, keep);
  }

  /** A job in free roam (see runtime/Activities.ts): its outcome, or null when it was cut short. */
  job<T>(start: (npcs: Npcs) => Activity<T>): Promise<T | null> {
    return this.rt.acts.run(start(this.npcs), this.alive);
  }

  /** Autosave, fight, and report whether the player won (a loss hands over to the game-over flow). */
  async fight(id: StoryEncounter): Promise<boolean> {
    const { ctx, story } = this.rt;
    const p = ctx.entities.player;
    p.hp = Math.max(p.hp, Math.round(p.maxHp * SECOND_WIND));
    story.pendingFight = id;
    saveGame(this.rt, AUTOSAVE_TOAST);
    ctx.combat.startEncounter(id);
    const result = await ctx.combat.waitForEncounter(id);
    if (!result.victory || !this.alive()) return false;
    story.pendingFight = null;
    await this.rt.clock.wait(SAVOUR_SEC);
    return this.alive();
  }

  /** The pre-fight scene, or, when resuming a saved fight, just the enemies' taunt. Then the fight. */
  async sceneThenFight(scene: SceneId, id: StoryEncounter): Promise<boolean> {
    const ready = this.rt.story.pendingFight === id ? await this.leadIn(id) : await this.scene(scene, true);
    return ready && this.fight(id);
  }

  afterFight(id: StoryEncounter): void {
    const line = AFTER_FIGHT[id];
    if (line) this.rt.ctx.ui.showSubtitle(line.text, speaker(line.speaker).name, AFTER_FIGHT_SEC);
  }

  /** A beaten boss stays where he fell until the player has had time to walk off. */
  clearAway(id: string): void {
    const { ctx, clock } = this.rt;
    const body = ctx.entities.getCharacter(id);
    void clock.wait(BODY_SEC).then(() => {
      if (body && !body.isAlive() && ctx.entities.getCharacter(id) === body) ctx.entities.despawn(id);
    });
  }

  private async leadIn(id: StoryEncounter): Promise<boolean> {
    const { ctx, clock } = this.rt;
    ctx.combat.prepareEncounter(id);
    ctx.audio.playMusic('tension');
    const line = LEAD_INS[id];
    ctx.ui.showSubtitle(line.text, speaker(line.speaker).name, LEAD_IN_SEC);
    await clock.wait(LEAD_IN_SEC / 2);
    return this.alive() && this.rt.ctx.state.is('freeRoam');
  }
}
