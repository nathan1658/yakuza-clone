/**
 * 山雞 at the player's side: goes for whoever is nearest to him (rather than
 * whoever the player is already busy with), throws a string, backs off, and
 * keeps out of the way of the camera. He never needs saving.
 */
import { Vector3 } from 'three';
import type { GameTime, ICharacter, ICharacterBrain } from '../../core/types';
import type { CombatHub } from '../hub';
import { fighterOf, type Fighter } from '../Fighter';
import { isHittable } from '../hitTest';
import { MOVES, PATTERNS } from '../moves';
import { COMBAT_MOVE_SPEED } from '../tables';

const COOLDOWN: readonly [number, number] = [0.8, 1.9];
const TURN_RATE = 10;
const RUN_FROM = 4;
const RUN_SPEED = 5;
/** Someone the player is fighting looks this much further away. */
const LEAVE_HIM = 3;
const STAND_OFF = 2.4;
const FOLLOW = 3.5;

const vel = new Vector3();
const between = (r: readonly [number, number]): number => r[0] + (r[1] - r[0]) * Math.random();

export class AllyBrain implements ICharacterBrain {
  private readonly f: Fighter;
  private cooldown = between(COOLDOWN);

  constructor(private readonly hub: CombatHub, private readonly c: ICharacter) {
    this.f = fighterOf(c);
  }

  update(time: GameTime): void {
    const dt = time.dt;
    if (dt <= 0) return;
    this.cooldown -= dt;
    const live = this.hub.director.fighting && this.hub.ctx.state.is('combat');
    const foe = live ? this.pick() : null;
    if (!foe) return this.stay(dt);
    const dx = foe.position.x - this.c.position.x;
    const dz = foe.position.z - this.c.position.z;
    const dist = Math.hypot(dx, dz);
    this.c.faceTowards(foe.position, TURN_RATE * dt);
    if (this.cooldown > 0 || !isHittable(foe.combatState, false)) return this.hover(dx, dz, dist);
    const pattern = PATTERNS.ally[Math.floor(Math.random() * PATTERNS.ally.length)];
    if (dist - foe.radius <= MOVES[pattern[0]].reach + 0.3) {
      this.cooldown = between(COOLDOWN);
      this.hub.motor.enemyAttack(this.f, pattern, foe);
      return;
    }
    this.go(dx, dz, dist > RUN_FROM ? RUN_SPEED : COMBAT_MOVE_SPEED);
  }

  private pick(): ICharacter | null {
    const player = this.hub.ctx.entities.player;
    const busy = fighterOf(player).focus;
    let best: ICharacter | null = null;
    let bestD = Infinity;
    for (const e of this.hub.director.activeEnemies) {
      const d = Math.hypot(e.position.x - this.c.position.x, e.position.z - this.c.position.z) + (e === busy ? LEAVE_HIM : 0);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  /** Between strings: a couple of steps out, sidestepping. */
  private hover(dx: number, dz: number, dist: number): void {
    const inv = 1 / Math.max(dist, 1e-3);
    const radial = Math.max(-0.5, Math.min(1, (dist - STAND_OFF) * 0.8));
    this.go(dx * inv * radial + dz * inv * 0.5, dz * inv * radial - dx * inv * 0.5, COMBAT_MOVE_SPEED * 0.6);
  }

  /** Nobody to hit: drift back to the player. */
  private stay(dt: number): void {
    const p = this.hub.ctx.entities.player;
    const dx = p.position.x - this.c.position.x;
    const dz = p.position.z - this.c.position.z;
    const dist = Math.hypot(dx, dz);
    this.c.faceTowards(p.position, TURN_RATE * dt);
    this.go(dx, dz, dist > FOLLOW ? COMBAT_MOVE_SPEED : 0);
  }

  private go(dx: number, dz: number, speed: number): void {
    const len = Math.hypot(dx, dz);
    this.c.setDesiredVelocity(len < 1e-4 || speed === 0 ? vel.set(0, 0, 0) : vel.set((dx / len) * speed, 0, (dz / len) * speed));
  }
}
