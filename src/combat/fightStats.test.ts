import { describe, expect, it } from 'vitest';
import { ComboCounter, COMBO_WINDOW, fightScore, rankOf, type FightTally } from './fightStats';

const tally = (over: Partial<FightTally> = {}): FightTally => ({
  timeSec: 30, parSec: 30, damageRatio: 0.2, bestCombo: 8, parries: 0, perfectDodges: 0, heatActions: 1, ...over,
});

describe('ComboCounter', () => {
  it('counts, times out once, and remembers the best', () => {
    const c = new ComboCounter();
    for (let i = 0; i < 5; i++) c.hit();
    expect(c.tick(COMBO_WINDOW - 0.1)).toBe(false);
    expect(c.hit()).toBe(6);
    expect(c.tick(COMBO_WINDOW + 0.1)).toBe(true);
    expect(c.tick(1)).toBe(false);
    expect([c.count, c.best]).toEqual([0, 6]);
    expect(c.drop()).toBe(false);
  });
});

describe('the report card', () => {
  it('faster, cleaner and flashier all score higher', () => {
    const base = fightScore(tally());
    expect(fightScore(tally({ timeSec: 15 }))).toBeGreaterThan(base);
    expect(fightScore(tally({ damageRatio: 0 }))).toBeGreaterThan(base);
    expect(fightScore(tally({ parries: 3 }))).toBeGreaterThan(base);
    expect(fightScore(tally({ timeSec: 120, damageRatio: 0.9 }))).toBeLessThan(base);
  });

  it('spans the whole range of ranks', () => {
    expect(rankOf(fightScore(tally({ timeSec: 12, damageRatio: 0, bestCombo: 20, heatActions: 2 })))).toBe('S');
    expect(rankOf(fightScore(tally()))).toBe('A');
    expect(rankOf(fightScore(tally({ timeSec: 90, damageRatio: 0.95, bestCombo: 3, heatActions: 0 })))).toBe('C');
  });
});
