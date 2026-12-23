/**
 * 山雞 tagging along: he walks the player's trail rather than straight at
 * him, so corners, stalls and railings are never in the way, and catches up
 * off-screen when left too far behind. While he is along he is also lent to
 * combat, so every fight on the way is two against the rest.
 */
import { Vector3 } from 'three';
import type { GameContext, GameTime, ICharacter, ICharacterBrain } from '../../core/types';
import { beatInRange, type BeatId } from '../story/beats';
import type { Rt } from './Env';
import type { Npcs } from './Npcs';

/** Who walks with 浩南 right now, if anyone. */
export function companionOf(beat: BeatId, flag: (key: string) => unknown): string | null {
  if (beatInRange(beat, 'ch4_crossing', 'ch4_boss')) return 'npc_chicken';
  return beat === 'postgame' && flag('chicken_with') ? 'npc_chicken' : null;
}

const CRUMB_GAP = 0.9;
const MAX_CRUMBS = 48;
/** He sets off once this far away and stops this close. */
const SET_OFF = 3.4;
const CLOSE = 2.2;
const JOG_FROM = 4.5;
const RUN_FROM = 8;
const SPEED = { walk: 2, jog: 4.8, run: 7 } as const;
/** Further than this he has lost him: he turns up a few steps behind instead. */
const LOST = 26;
const BEHIND = 5;
const TURN_RATE = 9;
/** No progress for this long while walking: he is stuck on something. */
const STUCK_SEC = 1.6;

export class FollowBrain implements ICharacterBrain {
  private readonly crumbs: Vector3[] = [];
  private readonly vel = new Vector3();
  private readonly mark = new Vector3();
  private still = 0;
  private walking = false;

  constructor(private readonly ctx: GameContext, private readonly c: ICharacter) {}

  update(time: GameTime): void {
    const p = this.ctx.entities.player.position;
    this.drop(p);
    const d = flat(p, this.c.position);
    if (d > LOST) this.catchUp();
    this.walking = this.walking ? d > CLOSE : d > SET_OFF;
    if (!this.walking || !this.ctx.state.is('freeRoam')) return this.halt();
    const to = this.next(p);
    const speed = d > RUN_FROM ? SPEED.run : d > JOG_FROM ? SPEED.jog : SPEED.walk;
    this.vel.set(to.x - this.c.position.x, 0, to.z - this.c.position.z).normalize().multiplyScalar(speed);
    this.c.setDesiredVelocity(this.vel);
    this.c.faceTowards(to, TURN_RATE * time.dt);
    this.unstick(time.dt);
  }

  dispose(): void {
    this.halt();
  }

  private halt(): void {
    this.still = 0;
    this.c.setDesiredVelocity(this.vel.set(0, 0, 0));
  }

  private drop(p: Vector3): void {
    const last = this.crumbs.at(-1);
    if (last && flat(last, p) < CRUMB_GAP) return;
    const spare = this.crumbs.length >= MAX_CRUMBS ? this.crumbs.shift() : undefined;
    this.crumbs.push((spare ?? new Vector3()).copy(p));
  }

  /** The oldest crumb he hasn't reached; skips ahead to any he is already standing on. */
  private next(p: Vector3): Vector3 {
    for (let i = this.crumbs.length - 1; i >= 0; i--) {
      if (flat(this.crumbs[i], this.c.position) > 1) continue;
      this.crumbs.splice(0, i + 1);
      break;
    }
    return this.crumbs[0] ?? p;
  }

  /** A few steps back along the player's own trail (always ground somebody has stood on). */
  private catchUp(): void {
    const p = this.ctx.entities.player.position;
    let at = this.crumbs[0] ?? p;
    for (let i = this.crumbs.length - 1; i >= 0; i--) {
      if (flat(this.crumbs[i], p) < BEHIND) continue;
      at = this.crumbs[i];
      break;
    }
    this.c.teleport(flat(at, p) > LOST ? p : at);
    this.crumbs.length = 0;
  }

  private unstick(dt: number): void {
    if (flat(this.mark, this.c.position) > 0.4) {
      this.mark.copy(this.c.position);
      this.still = 0;
      return;
    }
    this.still += dt;
    if (this.still < STUCK_SEC) return;
    this.still = 0;
    this.catchUp();
  }
}

export class Companion {
  private who: ICharacter | null = null;
  private brain: ICharacterBrain | null = null;

  constructor(private readonly rt: Rt, private readonly npcs: Npcs) {}

  isFollowing(npc: string): boolean {
    return this.who?.id === npc;
  }

  /** Story state changed: pick him up or let him go. */
  sync(): void {
    const { ctx, story } = this.rt;
    const id = companionOf(story.beat, (k) => story.getFlag(k));
    const c = id ? this.npcs.get(id) : null;
    if (c === this.who) return;
    this.release();
    this.who = c;
    ctx.combat.setAlly(c);
    if (!c) return;
    this.brain = c.brain;
    c.brain = new FollowBrain(ctx, c);
    c.idleClip = 'idle';
  }

  /** Beside the player, now (after a load, a taxi ride, or for a scene). */
  bring(): void {
    const c = this.who;
    if (!c) return;
    const p = this.rt.ctx.entities.player;
    const right = new Vector3(-Math.cos(p.facing), 0, Math.sin(p.facing));
    for (const side of [1.3, -1.3, 0.8, -0.8]) {
      const at = p.position.clone().addScaledVector(right, side);
      if (!this.rt.ctx.world.isWalkable(at)) continue;
      c.teleport(at, p.facing);
      return;
    }
    c.teleport(p.position, p.facing);
  }

  private release(): void {
    const c = this.who;
    this.who = null;
    if (!c || this.rt.ctx.entities.getCharacter(c.id) !== c) return;
    c.brain?.dispose?.();
    c.brain = this.brain;
    this.brain = null;
  }
}

function flat(a: Vector3, b: Vector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

