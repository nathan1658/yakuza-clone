/**
 * 波子, the newsstand's cat, from the night he bolts until he is back on the
 * papers: heard before he is seen, gone if anyone runs at him, and at your
 * heels once he has been fed. Unlike the jobs in Activities he shares the
 * street with everything else: the story goes on around him.
 */
import { Vector3 } from 'three';
import type { ICat, IInteractable, QuestMarker } from '../../core/types';
import { CAT_HOME, CAT_HOME_YAW, CAT_LINES, CAT_SPOTS, catPath } from '../scripts/cat';
import { questDef } from '../scripts/quests';
import type { Rt } from './Env';
import { flat, yawTo } from './place';
import { Trail } from './Trail';

const ID = 'cat_bozi';
const GINGER = 0;
const TREAT = 'cat_treat';
/** The flag that remembers where he got to. */
const SPOT_FLAG = 'cat_spot';

const FEED_RADIUS = 1.9;
const PET_RADIUS = 1.7;
/** Close enough for him to have an opinion. */
const WARY_FROM = 7.5;
/** Seconds of being walked at before he bolts, at a jog. Running is over at once. */
const NERVE_SEC = 1.05;
const JOG = 4.5;
const CALM_PER_SEC = 0.42;
/** Beyond this the task panel leaves the player alone. */
const NOTE_RANGE = 26;
const SCARE_RANGE = 5.5;
const MEOW_SEC = 5.5;
const MEOW_RANGE = 40;
const BOLT = 6.2;
/** At his feet, and setting off after him. */
const HEEL = 1.7;
const SET_OFF = 3;
const LOST = 24;
const REPATH_SEC = 0.45;
const SHOW_SEC = 3.5;
/** The last steps home. */
const HOMEWARD = CAT_HOME.clone().add(new Vector3(-1.5, 0, 0.7));

type Part = 'away' | 'hiding' | 'following' | 'home';

export class CatHunt {
  private cat: ICat | null = null;
  private part: Part = 'away';
  private wary = 0;
  private meowIn = 1.5;
  private repathIn = 0;
  private poseIn = 0;
  private noted = false;
  private petted = 0;
  private readonly trail = new Trail();
  private readonly last = new Vector3();

  constructor(private readonly rt: Rt, private readonly changed: () => void) {
    for (const i of [this.feeding(), this.petting()]) rt.ctx.interactions.register(i);
  }

  /** After a load or a new game he is put where the story says. */
  reset(): void {
    this.leave();
    this.part = 'away';
  }

  marker(): QuestMarker | null {
    if (this.part !== 'hiding' || !this.cat) return null;
    return { id: 'sub_cat', kind: 'substory', position: this.cat.position, label: questDef('sub_cat').titleZh };
  }

  update(dt: number): void {
    const { ctx, session } = this.rt;
    const part = this.partNow();
    if (part !== this.part) this.enter(part);
    const { cat } = this;
    if (!cat) return;
    const p = ctx.entities.player.position;
    const speed = dt > 0 ? flat(p, this.last) / dt : 0;
    this.last.copy(p);
    const free = ctx.state.is('freeRoam') && !session.busy;
    if (this.part === 'hiding' && free) this.hide(cat, dt, speed);
    else this.note(null);
    if (this.part === 'following') this.follow(cat, dt);
    if (this.part === 'home') this.lounge(cat, dt);
    if (this.part === 'hiding' || this.part === 'following') this.meow(cat, dt);
  }

  private partNow(): Part {
    const { quests } = this.rt.story;
    if (quests.status('sub_cat') === 'completed') return 'home';
    if (quests.isActive('sub_cat', 'home')) return 'following';
    return quests.isActive('sub_cat', 'find') ? 'hiding' : 'away';
  }

  private enter(part: Part): void {
    const { ctx } = this.rt;
    const from = this.part;
    this.part = part;
    this.wary = 0;
    this.trail.clear();
    this.note(null);
    if (part === 'away') return this.leave();
    if (!this.cat) {
      const at = part === 'hiding' ? spot(this.spot).at : part === 'home' ? CAT_HOME : ctx.entities.player.position;
      this.cat = ctx.entities.spawnCat(ID, GINGER, at, part === 'home' ? CAT_HOME_YAW : spot(this.spot).yaw);
    } else if (part === 'home' && from === 'following') {
      // The scene cuts to his patch of pavement: he strolls into it, however far behind he was.
      this.cat.teleport(HOMEWARD, yawTo(HOMEWARD, CAT_HOME));
      this.cat.go([CAT_HOME], 1.1);
    }
    this.cat.pose = part === 'following' ? 'stand' : 'sit';
    this.changed();
  }

  private leave(): void {
    if (this.cat) this.rt.ctx.entities.removeCat(ID);
    this.cat = null;
    this.note(null);
  }

  private get spot(): number {
    return Math.min(CAT_SPOTS.length - 1, Math.max(0, Number(this.rt.story.getFlag(SPOT_FLAG) ?? 0)));
  }

  /** The first place he is only ever seen leaving; at the others it is down to how he is approached. */
  private hide(cat: ICat, dt: number, speed: number): void {
    const { ctx } = this.rt;
    const d = flat(cat.position, ctx.entities.player.position);
    if (cat.moving) return this.note(null);
    cat.watch(d < WARY_FROM * 1.6 ? ctx.entities.player.position : null);
    if (spot(this.spot).startles) {
      if (d < SCARE_RANGE) this.startle(cat);
      return;
    }
    if (d < WARY_FROM && speed > 0.4) this.wary += (dt / NERVE_SEC) * (speed / JOG) ** 3;
    else this.wary = Math.max(0, this.wary - CALM_PER_SEC * dt);
    cat.pose = this.wary > 0.35 ? 'crouch' : 'sit';
    if (this.wary >= 1) return this.bolt(cat, CAT_LINES.bolted);
    this.note(d < NOTE_RANGE ? d : null);
  }

  private startle(cat: ICat): void {
    this.rt.ctx.audio.playSfx('tram_bell');
    this.bolt(cat, CAT_LINES.startled);
  }

  /** Off to the next place; from the last one he doubles back, so he can always be found. */
  private bolt(cat: ICat, line: string): void {
    const { ctx, story } = this.rt;
    const from = this.spot;
    const to = from + 1 < CAT_SPOTS.length ? from + 1 : from - 1;
    story.setFlag(SPOT_FLAG, to);
    this.wary = 0;
    cat.watch(null);
    cat.go(catPath(from, to), BOLT);
    cat.pose = 'sit';
    ctx.audio.playSfx('cat_meow', { position: cat.position, pitch: 1.25 });
    ctx.ui.showSubtitle(line, '', SHOW_SEC);
    this.note(null);
  }

  private note(d: number | null): void {
    const { ui } = this.rt.ctx;
    if (d === null) {
      if (this.noted) ui.setTask(null);
      this.noted = false;
      return;
    }
    this.noted = true;
    const hintZh = d < FEED_RADIUS ? CAT_LINES.feedHint : this.wary > 0.35 ? CAT_LINES.waitHint : CAT_LINES.creepHint;
    ui.setTask({ titleZh: '波子', hintZh, meter: { labelZh: '警覺', value: Math.min(1, this.wary), tone: 'bad' } });
  }

  private follow(cat: ICat, dt: number): void {
    const p = this.rt.ctx.entities.player.position;
    this.trail.drop(p);
    const d = flat(cat.position, p);
    cat.watch(p);
    if (d > LOST) {
      cat.teleport(this.trail.behind(p, 3) ?? p, yawTo(cat.position, p));
      this.trail.clear();
      return;
    }
    if (d < HEEL) return cat.stop();
    this.repathIn -= dt;
    if (this.repathIn > 0 || (!cat.moving && d < SET_OFF)) return;
    this.repathIn = REPATH_SEC;
    const ahead = this.trail.ahead(cat.position);
    cat.go(ahead.length > 0 ? ahead : [p], d > 6 ? 7.6 : d > 3.5 ? 4.6 : 1.7);
    cat.pose = 'stand';
  }

  /** On his patch of pavement: washing, dozing, keeping an eye on the headlines. */
  private lounge(cat: ICat, dt: number): void {
    if (cat.moving) return;
    this.poseIn -= dt;
    const p = this.rt.ctx.entities.player.position;
    cat.watch(cat.pose !== 'sleep' && flat(cat.position, p) < 4 ? p : null);
    if (this.poseIn > 0) return;
    const next = { sit: 'groom', groom: 'sleep', sleep: 'sit', stand: 'sit', crouch: 'sit' } as const;
    cat.pose = next[cat.pose];
    this.poseIn = cat.pose === 'sleep' ? 22 : 7;
  }

  private meow(cat: ICat, dt: number): void {
    this.meowIn -= dt;
    if (this.meowIn > 0 || !this.rt.ctx.state.is('freeRoam')) return;
    this.meowIn = MEOW_SEC;
    if (flat(cat.position, this.rt.ctx.entities.player.position) < MEOW_RANGE) this.rt.ctx.audio.playSfx('cat_meow', { position: cat.position });
  }

  private at(): Vector3 {
    return this.cat?.position ?? CAT_HOME;
  }

  private feeding(): IInteractable {
    return {
      id: 'cat_feed',
      label: CAT_LINES.feed,
      radius: FEED_RADIUS,
      getPosition: () => this.at(),
      isEnabled: () => this.part === 'hiding' && this.cat?.moving === false && !spot(this.spot).startles && !this.rt.session.busy,
      interact: () => this.feed(),
    };
  }

  private feed(): void {
    const { ctx, story } = this.rt;
    const { cat } = this;
    if (!cat) return;
    ctx.entities.player.faceTowards(cat.position);
    ctx.entities.player.playAnim('pickup', { restart: true });
    ctx.inventory.removeItem(TREAT, 1);
    ctx.audio.playSfx('eat', { position: cat.position });
    ctx.audio.playSfx('cat_meow', { position: cat.position, pitch: 0.92 });
    ctx.ui.showSubtitle(CAT_LINES.fed, '', SHOW_SEC);
    story.quests.advance('sub_cat', 'home');
    this.changed();
  }

  private petting(): IInteractable {
    return {
      id: 'cat_pet',
      label: CAT_LINES.pet,
      radius: PET_RADIUS,
      // Buying a paper comes first when both are in reach.
      priority: -1,
      getPosition: () => this.at(),
      isEnabled: () => this.part === 'home' && this.cat?.moving === false && !this.rt.session.busy,
      interact: () => this.pet(),
    };
  }

  private pet(): void {
    const { ctx } = this.rt;
    const { cat } = this;
    if (!cat) return;
    ctx.entities.player.faceTowards(cat.position);
    ctx.entities.player.playAnim('pickup', { restart: true });
    ctx.audio.playSfx('cat_meow', { position: cat.position, pitch: 0.9 });
    ctx.ui.showSubtitle(CAT_LINES.petted[this.petted++ % CAT_LINES.petted.length], '', SHOW_SEC);
    cat.pose = 'sit';
    this.poseIn = 5;
  }
}

const spot = (i: number) => CAT_SPOTS[i];
