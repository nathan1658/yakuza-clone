import type { TaskView } from '../../core/types';
import { el, play, setText, toggle } from '../dom';
import { clockText } from '../logic/format';

/** The clock turns red, and beats, from here. */
const HURRY_SEC = 15;

/** Top right, over the main objective while a job is on: what to do now, the clock, one gauge, how many are left. */
export class TaskPanel {
  private readonly root: HTMLDivElement;
  private readonly title: HTMLDivElement;
  private readonly hint: HTMLDivElement;
  private readonly time: HTMLDivElement;
  private readonly meter: HTMLDivElement;
  private readonly meterLabel: HTMLSpanElement;
  private readonly fill: HTMLElement;
  private readonly count: HTMLDivElement;
  private pips: HTMLElement[] = [];
  private done = 0;
  private task: TaskView | null = null;
  private lastHint = '';
  private lastSec = -1;

  constructor(parent: HTMLElement) {
    this.root = el('div', 'yk-task', parent);
    const head = el('div', 'yk-objective-head', this.root);
    el('span', 'yk-objective-tag', head, '差事');
    el('span', 'yk-objective-tag-en', head, 'ON THE JOB');
    this.title = el('div', 'yk-objective-title', this.root);
    this.hint = el('div', 'yk-objective-text', this.root);
    this.time = el('div', 'yk-task-time', this.root);
    this.meter = el('div', 'yk-task-meter', this.root);
    this.meterLabel = el('span', '', this.meter);
    this.fill = el('i', '', el('div', 'yk-task-bar', this.meter));
    this.count = el('div', 'yk-task-count', this.root);
  }

  get active(): boolean {
    return this.task !== null;
  }

  set(task: TaskView | null): void {
    const fresh = task !== null && this.task === null;
    this.task = task;
    toggle(this.root, 'is-on', task !== null);
    if (!task) {
      this.lastHint = '';
      this.lastSec = -1;
      return;
    }
    setText(this.title, task.titleZh);
    if (task.hintZh !== this.lastHint) {
      this.lastHint = task.hintZh;
      setText(this.hint, task.hintZh);
      play(this.hint, [{ opacity: 0.2, transform: 'translateX(4%)' }, { opacity: 1, transform: 'translateX(0)' }], { duration: 260, easing: 'ease-out' });
    }
    this.showTime(task.timeSec);
    this.showMeter(task.meter);
    this.showCount(task.count, fresh);
    if (fresh) {
      play(this.root, [
        { opacity: 0, transform: 'translateX(14%) skewX(-12deg)' },
        { opacity: 1, transform: 'translateX(-2%) skewX(0deg)', offset: 0.6 },
        { opacity: 1, transform: 'translateX(0) skewX(0deg)' },
      ], { duration: 480, easing: 'cubic-bezier(.2,.9,.3,1)' });
    }
  }

  private showTime(sec: number | undefined): void {
    toggle(this.time, 'is-on', sec !== undefined);
    if (sec === undefined) return;
    const s = Math.ceil(Math.max(0, sec));
    if (s === this.lastSec) return;
    const lost = this.lastSec - s > 1;
    this.lastSec = s;
    setText(this.time, clockText(s));
    toggle(this.time, 'is-hurry', s <= HURRY_SEC);
    if (s <= HURRY_SEC || lost) {
      play(this.time, [{ transform: `scale(${lost ? 1.3 : 1.14})`, color: '#ff2a3d' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
    }
  }

  private showMeter(m: TaskView['meter']): void {
    toggle(this.meter, 'is-on', m !== undefined);
    if (!m) return;
    setText(this.meterLabel, m.labelZh);
    const v = Math.min(1, Math.max(0, m.value));
    this.fill.style.transform = `scaleX(${v.toFixed(3)})`;
    toggle(this.meter, 'is-bad', m.tone === 'bad');
    toggle(this.meter, 'is-low', m.tone === 'good' ? v < 0.3 : v > 0.65);
  }

  private showCount(c: TaskView['count'], fresh: boolean): void {
    toggle(this.count, 'is-on', c !== undefined);
    if (!c) return;
    if (this.pips.length !== c.total) {
      this.count.replaceChildren();
      this.pips = Array.from({ length: c.total }, () => el('i', '', this.count));
      this.done = 0;
    }
    if (fresh) this.done = c.done;
    this.pips.forEach((p, i) => toggle(p, 'is-done', i < c.done));
    if (c.done > this.done) {
      play(this.pips[c.done - 1]!, [{ transform: 'scale(2.4) rotate(45deg)' }, { transform: 'scale(1) rotate(45deg)' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
    this.done = c.done;
  }
}
