/** Plays the walking conversations of scripts/banter.ts as subtitles, one line at a time. */
import { BANTER, type BanterDef } from '../scripts/banter';
import { speaker } from '../scripts/speakers';
import { beatInRange } from '../story/beats';
import type { Rt } from './Env';

const CHECK_EVERY_SEC = 0.4;

/** Long enough to read, never a drag. */
export function lineSec(text: string): number {
  return Math.min(5, 1.6 + text.length * 0.12);
}

export class Banter {
  private nextCheck = 0;
  private queue: BanterDef['lines'] = [];
  private at = 0;
  private nextLine = 0;

  constructor(private readonly rt: Rt) {}

  /** Street chatter keeps quiet meanwhile. */
  get talking(): boolean {
    return this.at < this.queue.length;
  }

  update(): void {
    const { ctx, clock, session } = this.rt;
    if (session.busy || !ctx.state.is('freeRoam')) {
      this.queue = [];
      this.at = 0;
      return;
    }
    if (this.talking) return this.speak();
    if (clock.now < this.nextCheck) return;
    this.nextCheck = clock.now + CHECK_EVERY_SEC;
    const def = BANTER.find((b) => this.ready(b));
    if (!def) return;
    this.rt.story.setFlag(`said_${def.id}`, true);
    this.queue = def.lines;
    this.at = 0;
    this.nextLine = clock.now;
  }

  private ready(b: BanterDef): boolean {
    const { ctx, story } = this.rt;
    if (!beatInRange(story.beat, b.from, b.until) || story.getFlag(`said_${b.id}`)) return false;
    const p = ctx.entities.player.position;
    const at = ctx.world.getLocation(b.at).position;
    return Math.hypot(p.x - at.x, p.z - at.z) <= b.radius;
  }

  private speak(): void {
    const { ctx, clock } = this.rt;
    if (clock.now < this.nextLine) return;
    const [who, text] = this.queue[this.at++];
    const sec = lineSec(text);
    ctx.ui.showSubtitle(text, speaker(who).name, sec);
    this.nextLine = clock.now + sec + 0.15;
  }
}
