import type { IInputManager, InputAction, KaraokeKey, KaraokeLine, KaraokeResult, KaraokeSong } from '../../core/types';
import type { Host } from '../Host';
import type { Modal } from '../Modal';
import { el, play, setText, take, toggle } from '../dom';
import { KARAOKE_KEYS, KaraokeRun, SongClock, karaokeRank, type Grade, type KeyState, type NoteState } from '../logic/karaoke';

const ACTION: Readonly<Record<KaraokeKey, InputAction>> = {
  up: 'menuUp', down: 'menuDown', left: 'menuLeft', right: 'menuRight',
};
const ARROW: Readonly<Record<KaraokeKey, string>> = { up: '↑', down: '↓', left: '←', right: '→' };
const GRADE: Readonly<Record<Grade, string>> = { perfect: '完美', good: '唔錯', miss: '走音' };
/** The cursor starts this many beats before its line, so the first note can be seen coming. */
const LEAD_BEATS = 1;
/** The result card can be closed after this; it closes itself after the second. */
const RESULT_MIN_SEC = 0.8;
const RESULT_MAX_SEC = 9;

/**
 * The karaoke machine's screen: one lyric line at a time with its arrows laid
 * out along a track, and a cursor that sweeps across in time with the song.
 * Esc walks off with whatever score there is.
 */
export class KaraokeStage implements Modal {
  private readonly root: HTMLDivElement;
  private readonly title: HTMLDivElement;
  private readonly titleEn: HTMLDivElement;
  private readonly score: HTMLSpanElement;
  private readonly combo: HTMLDivElement;
  private readonly track: HTMLDivElement;
  private readonly cursor: HTMLDivElement;
  private readonly notes: HTMLDivElement;
  private readonly lyric: HTMLDivElement;
  private readonly sung: HTMLDivElement;
  private readonly gloss: HTMLDivElement;
  private readonly next: HTMLDivElement;
  private readonly verdict: HTMLDivElement;
  private readonly card: HTMLDivElement;
  private readonly nodes = new Map<number, HTMLElement>();
  private readonly touched = new Set<KaraokeKey>();
  private readonly pressed = new Set<KaraokeKey>();
  private readonly held = new Set<KaraokeKey>();
  private readonly keys: KeyState = { pressed: (k) => this.pressed.has(k), held: (k) => this.held.has(k) };
  private run: KaraokeRun | null = null;
  private clock = new SongClock();
  private line: KaraokeLine | null = null;
  private resultFor = -1;
  private resolve: (r: KaraokeResult) => void = () => {};

  constructor(private readonly host: Host, parent: HTMLElement) {
    this.root = el('div', 'yk-karaoke', parent);
    const head = el('div', 'yk-kara-head', this.root);
    this.title = el('div', 'yk-kara-title', head);
    this.titleEn = el('div', 'yk-kara-title-en', head);
    const meter = el('div', 'yk-kara-meter', this.root);
    el('small', '', meter, '分數');
    this.score = el('span', 'yk-kara-score', meter, '0');
    this.combo = el('div', 'yk-kara-combo', meter);
    const deck = el('div', 'yk-kara-deck', this.root);
    this.verdict = el('div', 'yk-kara-verdict', deck);
    this.track = el('div', 'yk-kara-track', deck);
    this.notes = el('div', 'yk-kara-notes', this.track);
    this.cursor = el('div', 'yk-kara-cursor', this.track);
    const words = el('div', 'yk-kara-words', deck);
    this.lyric = el('div', 'yk-kara-lyric', words);
    this.sung = el('div', 'yk-kara-lyric is-sung', words);
    this.gloss = el('div', 'yk-kara-gloss', deck);
    this.next = el('div', 'yk-kara-next', deck);
    const pads = el('div', 'yk-kara-pads', this.root);
    for (const k of KARAOKE_KEYS) this.pad(pads, k);
    this.card = el('div', 'yk-kara-card', this.root);
    this.card.addEventListener('click', () => { if (this.resultFor > RESULT_MIN_SEC) this.finish(); });
    el('div', 'yk-hint yk-kara-quit', this.root, '[ESC] 唔唱喇');
  }

  start(song: KaraokeSong): Promise<KaraokeResult> {
    this.finish();
    const run = (this.run = new KaraokeRun(song));
    this.clock = new SongClock();
    this.line = null;
    this.resultFor = -1;
    this.touched.clear();
    setText(this.title, `「${song.titleZh}」`);
    setText(this.titleEn, song.titleEn.toUpperCase());
    this.drawScore(run);
    toggle(this.root, 'has-result', false);
    toggle(this.root, 'is-on', true);
    this.host.modals.push(this);
    this.host.ctx.audio.playMusic('none', 0.1);
    this.host.ctx.audio.playMusic(song.music, 0.05);
    return new Promise((resolve) => { this.resolve = resolve; });
  }

  update(dt: number, input: IInputManager | null): void {
    const run = this.run;
    if (!run) return;
    if (this.resultFor >= 0) return this.updateResult(dt, input);
    const t = this.clock.tick(dt, this.host.ctx.audio.musicTime);
    this.readKeys(input);
    for (const j of run.step(t, this.keys)) this.show(run.notes[j.index], j.grade);
    this.drawLine(run, t);
    if (t >= run.duration || (input && (take(input, 'pause') || take(input, 'cancel')))) this.showResult(run);
  }

  // --- input ------------------------------------------------------------------

  private readKeys(input: IInputManager | null): void {
    this.pressed.clear();
    this.held.clear();
    for (const k of KARAOKE_KEYS) {
      const a = ACTION[k];
      if (input && take(input, a)) this.pressed.add(k);
      if (input?.isDown(a) || this.touched.has(k)) this.held.add(k);
    }
  }

  /** Touch: four big pads under the thumbs. */
  private pad(parent: HTMLElement, k: KaraokeKey): void {
    const node = el('div', `yk-kara-pad is-${k}`, parent, ARROW[k]);
    const { input } = this.host.ctx;
    const up = () => {
      this.touched.delete(k);
      input.setTouchButton(ACTION[k], false);
    };
    node.addEventListener('pointerdown', (e) => {
      node.setPointerCapture(e.pointerId);
      this.touched.add(k);
      input.setTouchButton(ACTION[k], true);
    });
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
  }

  // --- the line ---------------------------------------------------------------

  private drawLine(run: KaraokeRun, t: number): void {
    const line = run.lineAt(t);
    if (line !== this.line) this.layOut(run, line);
    if (!line) return;
    const beat = t / run.secPerBeat;
    const span = line.length + LEAD_BEATS;
    const at = Math.min(1, Math.max(0, (beat - line.at + LEAD_BEATS) / span));
    this.cursor.style.transform = `translateX(${(at * this.track.clientWidth).toFixed(1)}px)`;
    toggle(this.cursor, 'is-on', beat >= line.at - LEAD_BEATS - 1);
    const sung = Math.min(1, Math.max(0, (beat - line.at) / (line.length * 0.86)));
    this.sung.style.clipPath = `inset(-10% ${(100 - sung * 100).toFixed(1)}% -10% 0)`;
  }

  private layOut(run: KaraokeRun, line: KaraokeLine | null): void {
    this.line = line;
    this.nodes.clear();
    this.notes.replaceChildren();
    setText(this.lyric, line?.text ?? '');
    setText(this.sung, line?.text ?? '');
    setText(this.gloss, line?.gloss ?? '');
    const lines = run.song.lines;
    setText(this.next, line ? lines[lines.indexOf(line) + 1]?.text ?? '' : '');
    this.sung.style.clipPath = 'inset(0 100% 0 0)';
    if (!line) return;
    const span = line.length + LEAD_BEATS;
    const pct = (beats: number) => `${((beats / span) * 100).toFixed(2)}%`;
    for (const n of run.notes) {
      const rel = n.note.at - line.at;
      if (rel < 0 || rel >= line.length) continue;
      const node = el('div', `yk-kara-note is-${n.note.key}`, this.notes);
      node.style.left = pct(rel + LEAD_BEATS);
      if (n.note.hold > 0) {
        const tail = el('i', 'yk-kara-tail', node);
        // Relative to the track, not the note: the tail is as long as the note is held.
        tail.style.width = `calc(${(n.note.hold / span).toFixed(4)} * var(--track))`;
      }
      el('b', '', node, ARROW[n.note.key]);
      this.nodes.set(n.index, node);
    }
    this.root.style.setProperty('--track', `${this.track.clientWidth}px`);
    play(this.lyric.parentElement!, [
      { opacity: 0, transform: 'translateY(18%)' }, { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 240, easing: 'ease-out' });
  }

  private show(n: NoteState, grade: Grade): void {
    const node = this.nodes.get(n.index);
    if (node) {
      node.classList.add(`is-${grade}`);
      play(node.lastElementChild as HTMLElement, [
        { transform: grade === 'miss' ? 'translateY(0)' : 'scale(1.7)' },
        { transform: grade === 'miss' ? 'translateY(30%)' : 'scale(1)' },
      ], { duration: 220, easing: 'ease-out' });
    }
    setText(this.verdict, GRADE[grade]);
    this.verdict.dataset.grade = grade;
    play(this.verdict, [
      { opacity: 1, transform: 'scale(1.5)' }, { opacity: 1, transform: 'scale(1)', offset: 0.25 },
      { opacity: 1, offset: 0.7 }, { opacity: 0, transform: 'scale(1) translateY(-20%)' },
    ], { duration: 620, easing: 'ease-out' });
    if (this.run) this.drawScore(this.run);
  }

  private drawScore(run: KaraokeRun): void {
    setText(this.score, String(run.score));
    setText(this.combo, run.combo > 1 ? `${run.combo} 連` : '');
  }

  // --- the end ----------------------------------------------------------------

  private showResult(run: KaraokeRun): void {
    const { audio } = this.host.ctx;
    const r = run.result();
    const rank = karaokeRank(r.score);
    this.resultFor = 0;
    toggle(this.root, 'has-result', true);
    this.card.replaceChildren();
    el('div', 'yk-kara-rank', this.card, rank.zh);
    el('div', 'yk-kara-rank-en', this.card, rank.en);
    el('div', 'yk-kara-total', this.card, `${r.score}`);
    const rows: Array<[string, number]> = [['完美', r.perfect], ['唔錯', r.good], ['走音', r.miss], ['最長連唱', r.maxCombo]];
    const list = el('div', 'yk-kara-rows', this.card);
    for (const [zh, n] of rows) {
      const row = el('div', 'yk-kara-row', list);
      el('span', '', row, zh);
      el('b', '', row, String(n));
    }
    el('div', 'yk-hint', this.card, `[${this.host.ctx.input.getLabel('confirm')}] 收咪`);
    play(this.card, [
      { opacity: 0, transform: 'translate(-50%,-50%) scale(1.25) rotate(-3deg)' },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-3deg)' },
    ], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
    audio.playMusic('none', 1.2);
    audio.playSfx(r.score >= 60 ? 'crowd_cheer' : 'crowd_gasp');
  }

  private updateResult(dt: number, input: IInputManager | null): void {
    this.resultFor += dt;
    if (this.resultFor < RESULT_MIN_SEC) return;
    const closed = input !== null && (['confirm', 'interact', 'cancel'] as const).filter((a) => take(input, a)).length > 0;
    if (closed || this.resultFor >= RESULT_MAX_SEC) this.finish();
  }

  private finish(): void {
    const run = this.run;
    if (!run) return;
    this.run = null;
    for (const k of this.touched) this.host.ctx.input.setTouchButton(ACTION[k], false);
    toggle(this.root, 'is-on', false);
    this.host.modals.remove(this);
    this.resolve(run.result());
  }
}
