import { describe, expect, it } from 'vitest';
import { comboCheer } from './combo';
import { formatFightTime } from './format';
import { edgePoint, type EdgePoint } from './waypoint';

const at = (nx: number, ny: number, behind = false): EdgePoint =>
  edgePoint(nx, ny, behind, 1000, 500, { x: 100, y: 50 }, { x: 0, y: 0, clamped: false, angle: 0 });

describe('edgePoint', () => {
  it('leaves a point in view where it is', () => {
    expect(at(0.5, 0.5)).toMatchObject({ x: 750, y: 125, clamped: false });
  });

  it('pulls a point off the side in to the edge, on the same line', () => {
    const p = at(2, 0);
    expect(p).toMatchObject({ x: 900, y: 250, clamped: true });
    expect(p.angle).toBeCloseTo(Math.PI / 2);
    expect(at(0, 4)).toMatchObject({ x: 500, y: 50, angle: 0 });
  });

  it('turns a mirrored point behind the camera the right way round', () => {
    expect(at(-0.3, 0, true)).toMatchObject({ x: 900, clamped: true });
    const dead = at(0, 0, true);
    expect(dead.clamped).toBe(true);
    expect(dead.y).toBe(450);
  });
});

describe('comboCheer', () => {
  it('gets louder with the count', () => {
    expect([2, 8, 18, 30, 50, 99].map((n) => comboCheer(n).tier)).toEqual([0, 1, 2, 3, 4, 4]);
    expect(comboCheer(7).zh).toBe('');
  });
});

describe('formatFightTime', () => {
  it('shows minutes, seconds and tenths', () => {
    expect([0, 9.96, 59.96, 83.4].map(formatFightTime)).toEqual(['0:00.0', '0:10.0', '1:00.0', '1:23.4']);
  });
});
