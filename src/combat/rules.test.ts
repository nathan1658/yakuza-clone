import { describe, expect, it } from 'vitest';
import { mercyFor } from './rules';

describe('mercyFor', () => {
  it('eases off with every loss, down to a floor', () => {
    expect([0, 1, 2, 3, 9].map((n) => Number(mercyFor(n, 'normal').toFixed(2)))).toEqual([1, 0.85, 0.7, 0.55, 0.55]);
  });

  it('never on hard', () => {
    expect(mercyFor(5, 'hard')).toBe(1);
  });
});
