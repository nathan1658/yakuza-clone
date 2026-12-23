import { describe, expect, it } from 'vitest';
import type { DiceFace } from '../../core/types';
import { mulberry32 } from '../../world/data/rng';
import { DiceGame, FACES, FACE_MAX } from './dice';

/** An rng that throws exactly these faces, then keeps to the first safe one. */
const throws = (...faces: DiceFace[]): (() => number) => {
  const q = faces.map((f) => (FACES.indexOf(f) + 0.5) / FACES.length);
  return () => q.shift() ?? 0;
};
const table = { purse: 500, chip: 50, cheatsFrom: null };

describe('魚蝦蟹', () => {
  it('pays once for every die that shows the picture', () => {
    const g = new DiceGame(table, throws('crab', 'crab', 'fish'));
    g.place('crab');
    g.place('crab');
    g.place('fish');
    g.place('coin');
    expect([g.staked, g.cash]).toEqual([200, 300]);
    g.shake();
    // Two on crab, twice; one on fish, once; coin loses.
    expect(g.settle()).toBe(200 + 50 - 50);
    expect([g.net, g.cash, g.staked]).toEqual([200, 700, 0]);
  });

  it('never takes more than he has, nor stacks a picture past the limit', () => {
    const g = new DiceGame({ ...table, purse: 120 });
    expect([g.place('fish'), g.place('fish'), g.place('fish')]).toEqual([true, true, false]);
    const rich = new DiceGame({ ...table, purse: 5000 });
    for (let i = 0; i < FACE_MAX; i++) expect(rich.place('coin')).toBe(true);
    expect(rich.place('coin')).toBe(false);
  });

  it('is broke only when there is nothing left to put down', () => {
    const g = new DiceGame({ ...table, purse: 60 }, throws('fish', 'fish', 'fish'));
    g.place('crab');
    expect(g.broke).toBe(false);
    g.shake();
    g.settle();
    expect([g.net, g.broke]).toEqual([-50, true]);
  });

  it('an honest table is close to fair: the house keeps its few percent', () => {
    const rng = mulberry32(11);
    const g = new DiceGame({ purse: 1e9, chip: 1, cheatsFrom: null }, rng);
    const rounds = 40_000;
    for (let i = 0; i < rounds; i++) {
      g.place('gourd');
      g.shake();
      g.settle();
    }
    expect(g.net / rounds).toBeGreaterThan(-0.12);
    expect(g.net / rounds).toBeLessThan(-0.04);
  });

  it('a crooked one starts when it says, and from then on nothing pays', () => {
    const rng = mulberry32(4);
    const g = new DiceGame({ purse: 1e6, chip: 50, cheatsFrom: 3 }, rng);
    for (let i = 1; i <= 30; i++) {
      g.place('fish');
      g.place('crab');
      const roll = g.shake();
      expect(roll.cheat).toBe(i >= 3);
      if (i < 3) expect(roll.dice).toEqual(roll.fair);
      else expect(roll.dice.some((d) => d === 'fish' || d === 'crab')).toBe(false);
      const won = g.settle();
      if (i >= 3) expect(won).toBe(-100);
    }
  });

  it('money on every picture is still beaten: the dice go where least is', () => {
    const g = new DiceGame({ purse: 5000, chip: 50, cheatsFrom: 1 }, mulberry32(9));
    for (const f of FACES) g.place(f);
    g.place('crab');
    expect(g.shake().dice).not.toContain('crab');
  });

  it('grabbing the hand ends it with the stake back; crying wolf costs the stake', () => {
    const bad = new DiceGame({ ...table, cheatsFrom: 1 }, mulberry32(1));
    bad.place('fish');
    bad.shake();
    expect(bad.accuse()).toBe(true);
    expect(bad.result()).toEqual({ net: 0, rounds: 1, caught: true });
    const good = new DiceGame(table, mulberry32(1));
    good.place('fish');
    good.shake();
    expect(good.accuse()).toBe(false);
    expect(good.result()).toEqual({ net: -50, rounds: 1, caught: false });
  });
});
