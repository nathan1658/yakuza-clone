/**
 * Karaoke rules, free of DOM and audio: feed it the song time and the keys,
 * it says what each note was worth. A press counts for the earliest open note
 * within reach; pressing the wrong arrow spends that note. Presses with no
 * note near them are free, so tapping along never costs anything.
 */
import type { KaraokeKey, KaraokeLine, KaraokeNote, KaraokeResult, KaraokeSong } from '../../core/types';

export const KARAOKE_KEYS: readonly KaraokeKey[] = ['up', 'down', 'left', 'right'];

/** Seconds either side of the beat. */
export const PERFECT_SEC = 0.07;
export const GOOD_SEC = 0.15;
/** A held note may be let go this early and still count in full. */
const RELEASE_SEC = 0.22;
/** What a good is worth next to a perfect. */
const GOOD_VALUE = 0.65;

export type Grade = 'perfect' | 'good' | 'miss';

export interface NoteState {
  readonly note: KaraokeNote;
  readonly index: number;
  /** Seconds. */
  readonly at: number;
  readonly end: number;
  /** Null until judged; a held note keeps its first grade until it is let go. */
  grade: Grade | null;
  holding: boolean;
}

export interface Judged {
  readonly index: number;
  readonly grade: Grade;
}

export interface KeyState {
  pressed(key: KaraokeKey): boolean;
  held(key: KaraokeKey): boolean;
}

export class KaraokeRun {
  readonly notes: readonly NoteState[];
  readonly duration: number;
  readonly secPerBeat: number;
  combo = 0;
  maxCombo = 0;
  private readonly out: Judged[] = [];

  constructor(readonly song: KaraokeSong) {
    const spb = (this.secPerBeat = 60 / song.bpm);
    this.duration = song.beats * spb;
    this.notes = [...song.notes].sort((a, b) => a.at - b.at).map((note, index) => ({
      note, index, at: note.at * spb, end: (note.at + note.hold) * spb, grade: null, holding: false,
    }));
  }

  /** Judge everything up to `t` seconds into the song. The returned list is reused. */
  step(t: number, keys: KeyState): readonly Judged[] {
    this.out.length = 0;
    for (const n of this.notes) {
      if (n.holding) this.hold(n, t, keys);
      else if (n.grade === null && t > n.at + GOOD_SEC) this.judge(n, 'miss');
    }
    for (const key of KARAOKE_KEYS) if (keys.pressed(key)) this.press(key, t);
    return this.out;
  }

  private press(key: KaraokeKey, t: number): void {
    const n = this.notes.find((x) => x.grade === null && Math.abs(t - x.at) <= GOOD_SEC);
    if (!n) return;
    if (n.note.key !== key) return this.judge(n, 'miss');
    const grade: Grade = Math.abs(t - n.at) <= PERFECT_SEC ? 'perfect' : 'good';
    if (n.note.hold > 0) {
      n.grade = grade;
      n.holding = true;
    } else this.judge(n, grade);
  }

  private hold(n: NoteState, t: number, keys: KeyState): void {
    const done = t >= n.end;
    if (!done && keys.held(n.note.key)) return;
    n.holding = false;
    // Letting go early costs the shine, not the note.
    this.judge(n, done || t >= n.end - RELEASE_SEC ? n.grade ?? 'good' : 'good');
  }

  private judge(n: NoteState, grade: Grade): void {
    n.grade = grade;
    this.combo = grade === 'miss' ? 0 : this.combo + 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.out.push({ index: n.index, grade });
  }

  /** 0..100 for the whole song as it stands (notes not reached yet count as nothing). */
  get score(): number {
    const { perfect, good } = this.tally();
    return this.notes.length === 0 ? 0 : Math.round(((perfect + good * GOOD_VALUE) / this.notes.length) * 100);
  }

  /** The line being sung at `t`, or the next one coming up; null after the last. */
  lineAt(t: number): KaraokeLine | null {
    return this.song.lines.find((l) => t < (l.at + l.length) * this.secPerBeat) ?? null;
  }

  result(): KaraokeResult {
    return { score: this.score, maxCombo: this.maxCombo, ...this.tally() };
  }

  private tally(): { perfect: number; good: number; miss: number } {
    const n = { perfect: 0, good: 0, miss: 0 };
    for (const s of this.notes) if (s.grade && !s.holding) n[s.grade]++;
    return n;
  }
}

/** 歌神 / 麥霸 / 合格 / 走音. */
export function karaokeRank(score: number): { zh: string; en: string } {
  if (score >= 95) return { zh: '歌神', en: 'GOD OF SONG' };
  if (score >= 80) return { zh: '麥霸', en: 'MIC HOG' };
  if (score >= 60) return { zh: '合格', en: 'NOT BAD' };
  return { zh: '走音', en: 'OFF KEY' };
}

/**
 * The UI's own idea of the song time: runs on frame time and leans on the
 * sound card's clock, which is right but only moves in steps. With no sound
 * (audio blocked, or a test) it simply runs free.
 */
export class SongClock {
  private t = 0;

  get now(): number {
    return this.t;
  }

  tick(dt: number, heard: number | null): number {
    this.t += dt;
    if (heard === null) return this.t;
    const off = heard - this.t;
    this.t += Math.abs(off) > 0.12 ? off : off * 0.15;
    return this.t;
  }
}
