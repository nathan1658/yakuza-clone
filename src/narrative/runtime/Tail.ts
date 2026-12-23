/**
 * Following 阿炳 without him noticing: he walks a while, stops, and looks
 * back. Whoever is moving in front of his eyes then is what he remembers.
 */
import { Vector3 } from 'three';
import { turnTowards, wrapAngle } from '../../core/math';
import { CG, type ICharacter, type QuestMarker } from '../../core/types';
import { BING } from '../scripts/npcs';
import { questDef } from '../scripts/quests';
import type { Activity } from './Activities';
import type { Rt } from './Env';
import { flat, yawTo } from './place';

export const TAIL_ID = 'tail_target';

/** Out of the shop, up Percy Street, under the flyover and along the water to the bulbs. */
export const TAIL_ROUTE: ReadonlyArray<readonly [number, number]> = [
  [-59, -82], [-59, -96], [-59, -112], [-59, -127.5], [-63, -129.5], [-63, -150], [-67, -159], [-84, -161.5], [-108, -161.5], [-121, -158.5],
];

/** Metres along the way at which he gets a feeling. */
export const TAIL_LOOKS: readonly number[] = [11, 27, 44, 61, 78, 95, 112];

const WALK = 2.3;
/** He slows and stops first: that is the warning. */
const WARN_SEC = 0.95;
const LOOK_SEC = 1.9;
const TURN = 7;
const SIGHT = 25;
const HALF_CONE = 1.05;
/** Slower than this he takes you for somebody waiting for a tram. */
const STILL = 0.7;
/** Seconds of moving in plain sight, up close and at the far end. */
const NOTICE = { near: 0.55, far: 1.5 } as const;
const BREATHING = 5.5;
const BREATHING_SEC = 1.7;
const FORGETS_SEC = 9;
const FAR = 21;
const LOST = 28;
const LOST_SEC = 5;
const EYE = 1.55;
const STUCK_SEC = 1.5;


export type TailResult = 'arrived' | 'lost' | 'seen';
type Mood = 'walk' | 'warn' | 'look';

const HINT: Record<Mood | 'far' | 'near', string> = {
  walk: '跟住佢，唔好跟得太貼', warn: '佢停低喇！企定！', look: '佢擰轉頭！唔好郁！', far: '跟貼啲，就快唔見佢！', near: '太貼喇，退後啲！',
};

export class Tail implements Activity<TailResult> {
  readonly markers: readonly QuestMarker[];
  readonly target: ICharacter;
  mood: Mood = 'walk';
  private suspicion = 0;
  private moodSec = 0;
  private walked = 0;
  private looks = 0;
  private leg = 1;
  private missing = 0;
  private stuck = 0;
  private readonly vel = new Vector3();
  private readonly last: Vector3;
  private readonly lastHim: Vector3;
  private readonly eye = new Vector3();
  private readonly dir = new Vector3();

  constructor(private readonly rt: Rt) {
    const { entities } = rt.ctx;
    const start = point(0);
    this.target = entities.spawnCharacter({
      id: TAIL_ID, name: BING.name, role: 'npc', faction: 'civilian', appearance: BING.appearance, position: start, yaw: yawTo(start, point(1)),
    });
    this.target.brain = null;
    this.markers = [{ id: 'task_tail', kind: 'task', position: this.target.position, label: BING.name }];
    this.last = entities.player.position.clone();
    this.lastHim = start.clone();
    this.show(0);
  }

  update(dt: number): TailResult | null {
    const him = this.target.position;
    const p = this.rt.ctx.entities.player.position;
    const gap = flat(him, p);
    const speed = dt > 0 ? flat(p, this.last) / dt : 0;
    this.last.copy(p);
    this.moodSec += dt;
    if (this.mood === 'walk' && this.walk(dt)) return 'arrived';
    if (this.mood !== 'walk') this.lookRound(dt);
    this.notice(dt, gap, speed);
    this.missing = gap > LOST ? this.missing + dt : 0;
    this.show(gap);
    if (this.suspicion >= 1) return 'seen';
    return this.missing > LOST_SEC ? 'lost' : null;
  }

  end(): void {
    const { entities, ui } = this.rt.ctx;
    if (entities.getCharacter(TAIL_ID) === this.target) entities.despawn(TAIL_ID);
    ui.setTask(null);
  }

  /** True once he is where he was going. */
  private walk(dt: number): boolean {
    const him = this.target.position;
    const step = flat(him, this.lastHim);
    this.walked += step;
    this.lastHim.copy(him);
    this.stuck = step < 0.2 * WALK * dt ? this.stuck + dt : 0;
    const to = point(this.leg);
    if (flat(him, to) < 0.6 || this.stuck > STUCK_SEC) {
      // Somebody in the way he can't get round: he is past them by the time you look again.
      if (this.stuck > STUCK_SEC) this.target.teleport(to);
      this.stuck = 0;
      if (++this.leg >= TAIL_ROUTE.length) return true;
    }
    const next = point(this.leg);
    this.target.faceTowards(next, TURN * dt);
    this.target.setDesiredVelocity(this.vel.copy(next).sub(him).setY(0).setLength(WALK));
    if (this.looks < TAIL_LOOKS.length && this.walked >= TAIL_LOOKS[this.looks]) {
      this.looks++;
      this.enter('warn');
    }
    return false;
  }

  private enter(mood: Mood): void {
    this.mood = mood;
    this.moodSec = 0;
    if (mood !== 'walk') this.target.setDesiredVelocity(this.vel.set(0, 0, 0));
    if (mood === 'warn') this.rt.ctx.audio.playSfx('enemy_alert', { position: this.target.position, volume: 0.5 });
  }

  /** A stop, a look back the way he came, and on. */
  private lookRound(dt: number): void {
    if (this.mood === 'warn') {
      if (this.moodSec >= WARN_SEC) this.enter('look');
      return;
    }
    const back = yawTo(this.target.position, point(this.leg - 1));
    this.target.facing = turnTowards(this.target.facing, back, TURN * dt);
    if (this.moodSec >= LOOK_SEC) this.enter('walk');
  }

  private notice(dt: number, gap: number, speed: number): void {
    let rate = -1 / FORGETS_SEC;
    if (this.mood === 'look' && speed > STILL && this.sees(gap)) {
      rate = 1 / (NOTICE.near + (NOTICE.far - NOTICE.near) * Math.min(1, gap / SIGHT));
    } else if (gap < BREATHING) rate = 1 / BREATHING_SEC;
    this.suspicion = Math.min(1, Math.max(0, this.suspicion + rate * dt));
  }

  /** In front of him, close enough, with nothing solid in between. */
  private sees(gap: number): boolean {
    const p = this.rt.ctx.entities.player.position;
    const him = this.target.position;
    if (gap > SIGHT || Math.abs(wrapAngle(yawTo(him, p) - this.target.facing)) > HALF_CONE) return false;
    this.eye.copy(him).setY(him.y + EYE);
    this.dir.copy(p).setY(p.y + 1.2).sub(this.eye);
    const dist = this.dir.length();
    return dist < 0.1 || this.rt.ctx.physics.raycast(this.eye, this.dir.divideScalar(dist), dist, CG.STATIC) === null;
  }

  private show(gap: number): void {
    const hint = this.mood !== 'walk' ? this.mood : gap < BREATHING ? 'near' : gap > FAR ? 'far' : 'walk';
    this.rt.ctx.ui.setTask({
      titleZh: questDef('sub_tail').titleZh, hintZh: HINT[hint], meter: { labelZh: '疑心', value: this.suspicion, tone: 'bad' },
    });
  }
}

function point(i: number): Vector3 {
  const [x, z] = TAIL_ROUTE[Math.min(TAIL_ROUTE.length - 1, Math.max(0, i))];
  return new Vector3(x, 0, z);
}
