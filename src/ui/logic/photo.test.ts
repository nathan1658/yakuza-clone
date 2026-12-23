import { describe, expect, it } from 'vitest';
import { PHOTO_PASS } from '../../core/types';
import { FAULT_ZH, judge, photoGrade } from './photo';

const shot = (x: number, y: number, fill: number, clear = true) => judge({ x, y, fill, clear });

describe('judging a photograph', () => {
  it('gives full marks to a subject that is whole and central, or on a third', () => {
    expect(shot(0, 0, 0.5)).toEqual({ score: 100, fault: 'none' });
    expect(shot(0.33, 0.1, 0.45).score).toBeGreaterThanOrEqual(95);
  });

  it('says what is wrong', () => {
    expect(shot(0, 0, 0.15).fault).toBe('small');
    expect(shot(0, 0, 1.5).fault).toBe('big');
    expect(shot(0.85, 0, 0.45).fault).toBe('side');
    expect(shot(0, 0, 0.5, false)).toEqual({ score: 0, fault: 'missing' });
    expect(shot(1.2, 0, 0.5).score).toBe(0);
    for (const zh of Object.values(FAULT_ZH)) expect(zh.length).toBeGreaterThan(1);
  });

  it('wants all of a wide sign, not a slice of it', () => {
    const sign = (wide: number, x = 0) => judge({ x, y: 0, fill: wide / 2, wide, clear: true });
    expect(sign(0.8)).toEqual({ score: 100, fault: 'none' });
    expect(sign(1.5).fault).toBe('big');
    expect(sign(0.45).score).toBeLessThan(95);
    expect(sign(0.9, 0.4).score).toBeLessThan(sign(0.9).score);
    expect(sign(0.2).fault).toBe('small');
  });

  it('gets steadily better as he zooms in to it and centres it', () => {
    const near = [0.12, 0.18, 0.26, 0.34, 0.42].map((f) => shot(0, 0, f).score);
    expect([...near].sort((a, b) => a - b)).toEqual(near);
    const across = [0.9, 0.7, 0.5, 0.3].map((x) => shot(x, 0, 0.5).score);
    expect([...across].sort((a, b) => a - b)).toEqual(across);
  });

  it('grades agree with what the editor accepts', () => {
    expect(photoGrade(PHOTO_PASS - 1).en).toBe('TRY AGAIN');
    expect(photoGrade(PHOTO_PASS).en).not.toBe('TRY AGAIN');
    expect(photoGrade(95).en).toBe('FRONT PAGE');
  });
});
