import type { Clock } from '../logic/Clock';
import { el, play, setText, toggle } from '../dom';

const DURATION_MS = 3400;
/** What gets stamped, and in which colour. */
const STAMPS = {
  main: { zh: '任務完成', en: 'MISSION COMPLETE' },
  substory: { zh: '支線完成', en: 'SUBSTORY COMPLETE' },
  level: { zh: '紮職', en: 'RANK UP' },
  style: { zh: '習得功夫', en: 'NEW STYLE' },
} as const;
export type Stamp = keyof typeof STAMPS;

/** Centre-top stamp for the big moments: one at a time, and only while the HUD is up (never over somebody's lines). */
export class QuestBanner {
  private readonly root: HTMLDivElement;
  private readonly tag: HTMLSpanElement;
  private readonly en: HTMLSpanElement;
  private readonly title: HTMLSpanElement;
  private readonly queue: [Stamp, string][] = [];
  private busy = false;
  private open = false;

  constructor(parent: HTMLElement, private readonly clock: Clock) {
    this.root = el('div', 'yk-questdone', parent);
    this.tag = el('span', 'yk-questdone-tag', this.root);
    this.en = el('span', 'yk-questdone-en', this.root);
    this.title = el('span', 'yk-questdone-title', this.root);
  }

  show(kind: Stamp, title: string): void {
    // Two ranks at once is one promotion, to the higher.
    const old = this.queue.findIndex(([k, t]) => k === kind && (k === 'level' || t === title));
    if (old >= 0) this.queue.splice(old, 1);
    this.queue.push([kind, title]);
    this.next();
  }

  update(hudOn: boolean): void {
    if (hudOn === this.open) return;
    this.open = hudOn;
    if (hudOn) this.next();
  }

  private next(): void {
    const item = this.busy || !this.open ? undefined : this.queue.shift();
    if (!item) return;
    this.busy = true;
    const [kind, title] = item;
    void this.clock.wait(DURATION_MS / 1000).then(() => {
      this.busy = false;
      this.next();
    });
    setText(this.tag, STAMPS[kind].zh);
    setText(this.en, STAMPS[kind].en);
    setText(this.title, title);
    toggle(this.root, 'is-substory', kind === 'substory');
    toggle(this.root, 'is-growth', kind === 'level' || kind === 'style');
    play(this.root, [
      { opacity: 0, transform: 'translateX(-50%) scale(1.8) rotate(-4deg)' },
      { opacity: 1, transform: 'translateX(-50%) scale(1) rotate(-4deg)', offset: 0.07 },
      { opacity: 1, transform: 'translateX(-50%) scale(1) rotate(-4deg)', offset: 0.85 },
      { opacity: 0, transform: 'translateX(-50%) scale(0.96) rotate(-4deg)' },
    ], { duration: DURATION_MS, easing: 'ease-out' });
  }
}
