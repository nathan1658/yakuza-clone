/**
 * How well a fight went: the running combo and the report card at the end.
 * Pure; the director feeds it and the UI shows it.
 */
import type { FightRank } from '../core/types';

/** Seconds without landing a hit before the combo is over. */
export const COMBO_WINDOW = 2.2;

export class ComboCounter {
  count = 0;
  best = 0;
  private left = 0;

  hit(): number {
    this.count++;
    this.best = Math.max(this.best, this.count);
    this.left = COMBO_WINDOW;
    return this.count;
  }

  /** Returns true on the frame the combo runs out. */
  tick(dt: number): boolean {
    if (this.count === 0) return false;
    this.left -= dt;
    if (this.left > 0) return false;
    this.count = 0;
    return true;
  }

  /** Being hit costs the combo. Returns true if one was running. */
  drop(): boolean {
    const had = this.count > 0;
    this.count = 0;
    return had;
  }

  reset(): void {
    this.count = 0;
    this.best = 0;
    this.left = 0;
  }
}

export interface FightTally {
  timeSec: number;
  /** Seconds a decent player needs for this fight. */
  parSec: number;
  /** Share of the player's max HP lost. */
  damageRatio: number;
  bestCombo: number;
  parries: number;
  perfectDodges: number;
  heatActions: number;
}

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/** 0..100: a third for speed, a third for staying clean, a third for showing off. */
export function fightScore(t: FightTally): number {
  const speed = clamp01(1.6 - (0.8 * t.timeSec) / Math.max(1, t.parSec));
  const clean = clamp01(1 - t.damageRatio / 0.8);
  const flair = clamp01(t.bestCombo / 25 + t.parries * 0.12 + t.perfectDodges * 0.1 + t.heatActions * 0.22);
  return Math.round(100 * (0.32 * speed + 0.36 * clean + 0.32 * flair));
}

export function rankOf(score: number): FightRank {
  return score >= 80 ? 'S' : score >= 62 ? 'A' : score >= 40 ? 'B' : 'C';
}

export const RANK_EXP: Readonly<Record<FightRank, number>> = { S: 1.5, A: 1.25, B: 1, C: 0.8 };
/** Bonus cash on top of the fight's reward. */
export const RANK_MONEY: Readonly<Record<FightRank, number>> = { S: 0.5, A: 0.25, B: 0, C: 0 };
