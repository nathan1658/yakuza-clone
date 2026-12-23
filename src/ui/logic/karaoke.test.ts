import { describe, expect, it } from 'vitest';
import type { KaraokeKey, KaraokeSong } from '../../core/types';
import { RAIN_SONG, parseChart } from '../../narrative/scripts/karaoke';
import { GOOD_SEC, KaraokeRun, SongClock, karaokeRank, type KeyState } from './karaoke';

const SONG: KaraokeSong = {
  titleZh: '測試', titleEn: 'Test', music: 'karaoke', bpm: 60, beats: 12,
  lines: [{ at: 0, length: 6, text: '一', gloss: '' }, { at: 6, length: 6, text: '二', gloss: '' }],
  notes: [{ at: 1, key: 'up', hold: 0 }, { at: 2, key: 'left', hold: 0 }, { at: 4, key: 'down', hold: 2 }],
};

const keys = (pressed: KaraokeKey[] = [], held: KaraokeKey[] = pressed): KeyState => ({
  pressed: (k) => pressed.includes(k), held: (k) => held.includes(k),
});

describe('KaraokeRun', () => {
  it('grades by how close the press was', () => {
    const run = new KaraokeRun(SONG);
    expect(run.step(1.03, keys(['up']))).toEqual([{ index: 0, grade: 'perfect' }]);
    expect(run.step(2 + GOOD_SEC - 0.01, keys(['left']))).toEqual([{ index: 1, grade: 'good' }]);
    expect(run.combo).toBe(2);
  });

  it('a note nobody pressed is missed and breaks the combo', () => {
    const run = new KaraokeRun(SONG);
    run.step(1, keys(['up']));
    expect(run.step(2.2, keys())).toEqual([{ index: 1, grade: 'miss' }]);
    expect(run.combo).toBe(0);
    expect(run.maxCombo).toBe(1);
  });

  it('the wrong arrow spends the note; pressing between notes is free', () => {
    const run = new KaraokeRun(SONG);
    expect(run.step(0.5, keys(['up']))).toEqual([]);
    expect(run.step(1, keys(['down']))).toEqual([{ index: 0, grade: 'miss' }]);
    expect(run.step(1.05, keys(['up']))).toEqual([]);
  });

  it('a held note is worth its grade when held out, less when dropped', () => {
    const held = new KaraokeRun(SONG);
    held.step(4, keys(['down']));
    expect(held.step(5, keys([], ['down']))).toEqual([]);
    expect(held.step(6, keys([], ['down']))).toEqual([{ index: 2, grade: 'perfect' }]);
    const dropped = new KaraokeRun(SONG);
    dropped.step(4, keys(['down']));
    expect(dropped.step(4.6, keys())).toEqual([{ index: 2, grade: 'good' }]);
  });

  it('a perfect run of the real song scores 100, silence scores 0', () => {
    const play = (hit: boolean) => {
      const run = new KaraokeRun(RAIN_SONG);
      for (let t = 0; t < run.duration + 1; t += 1 / 60) {
        const due = hit ? run.notes.filter((n) => n.grade === null && Math.abs(t - n.at) <= 1 / 100).map((n) => n.note.key) : [];
        const holding = run.notes.filter((n) => n.holding).map((n) => n.note.key);
        run.step(t, keys(due, [...due, ...holding]));
      }
      return run.result();
    };
    expect(play(true)).toMatchObject({ score: 100, miss: 0, maxCombo: RAIN_SONG.notes.length });
    expect(play(false)).toMatchObject({ score: 0, perfect: 0, miss: RAIN_SONG.notes.length });
  });

  it('knows which line is being sung', () => {
    const run = new KaraokeRun(SONG);
    expect(run.lineAt(3)?.text).toBe('一');
    expect(run.lineAt(7)?.text).toBe('二');
    expect(run.lineAt(12.5)).toBeNull();
  });
});

describe('the song', () => {
  it('never asks for two arrows at once, or for a new one while another is held', () => {
    const notes = [...RAIN_SONG.notes].sort((a, b) => a.at - b.at);
    for (const [i, n] of notes.entries()) {
      const next = notes[i + 1];
      if (next) expect(next.at - (n.at + n.hold), `note ${i}`).toBeGreaterThanOrEqual(0.5);
    }
  });

  it('keeps every note inside its line', () => {
    for (const n of RAIN_SONG.notes) {
      expect(RAIN_SONG.lines.some((l) => n.at >= l.at && n.at + n.hold <= l.at + l.length), String(n.at)).toBe(true);
    }
  });

  it('rejects a chart typo', () => {
    expect(() => parseChart('0U 4X', 0)).toThrow(/4X/);
  });
});

describe('SongClock', () => {
  it('runs free without sound and follows it once there is some', () => {
    const c = new SongClock();
    for (let i = 0; i < 60; i++) c.tick(1 / 60, null);
    expect(c.now).toBeCloseTo(1, 5);
    c.tick(1 / 60, 3);
    expect(c.now).toBeCloseTo(3, 5);
    c.tick(1 / 60, 3.05);
    expect(c.now).toBeGreaterThan(3);
    expect(c.now).toBeLessThan(3.05);
  });
});

describe('karaokeRank', () => {
  it('goes from 走音 to 歌神', () => {
    expect([20, 60, 80, 99].map((s) => karaokeRank(s).zh)).toEqual(['走音', '合格', '麥霸', '歌神']);
  });
});
