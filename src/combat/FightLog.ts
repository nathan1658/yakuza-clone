/** Watches a fight on the player's behalf: the running combo and the report card. */
import type { EncounterId, FightReport, ICharacter } from '../core/types';
import type { CombatHub } from './hub';
import { ComboCounter, RANK_EXP, RANK_MONEY, fightScore, rankOf } from './fightStats';

export class FightLog {
  readonly combo = new ComboCounter();
  private time = 0;
  private taken = 0;
  private parries = 0;
  private dodges = 0;
  private heat = 0;

  constructor(private readonly hub: CombatHub) {
    hub.ctx.events.on('heat:action', () => this.heat++);
  }

  begin(): void {
    this.combo.reset();
    this.time = 0;
    this.taken = 0;
    this.parries = 0;
    this.dodges = 0;
    this.heat = 0;
  }

  update(dt: number, fighting: boolean): void {
    if (fighting) this.time += dt;
    if (this.combo.tick(dt)) this.emit();
  }

  hit(a: ICharacter, t: ICharacter, blocked: boolean, damage: number): void {
    const player = this.hub.ctx.entities.player;
    if (a === player && !blocked) {
      this.combo.hit();
      this.emit();
    } else if (t === player && damage > 0) {
      this.taken += damage;
      if (!blocked && this.combo.drop()) this.emit();
    }
  }

  parried(): void {
    this.parries++;
  }

  dodged(): void {
    this.dodges++;
  }

  /** The report for a won fight; `money` and `exp` before the rank's bonus. */
  report(id: EncounterId, parSec: number, money: number, exp: number): FightReport {
    const score = fightScore({
      timeSec: this.time, parSec, damageRatio: this.taken / Math.max(1, this.hub.ctx.entities.player.maxHp),
      bestCombo: this.combo.best, parries: this.parries, perfectDodges: this.dodges, heatActions: this.heat,
    });
    const rank = rankOf(score);
    return {
      encounterId: id, rank, score, timeSec: this.time, damageTaken: this.taken, bestCombo: this.combo.best,
      parries: this.parries, perfectDodges: this.dodges, heatActions: this.heat,
      money: Math.round((money * (1 + RANK_MONEY[rank])) / 10) * 10, exp: Math.round(exp * RANK_EXP[rank]),
    };
  }

  private emit(): void {
    this.hub.ctx.events.emit('combat:combo', { count: this.combo.count, best: this.combo.best });
  }
}
