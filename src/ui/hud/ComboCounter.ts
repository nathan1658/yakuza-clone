import { el, play, setText, toggle } from '../dom';
import { comboCheer } from '../logic/combo';

const DROP_MS = 520;

/** Right of the fight: hits in the running combo, and what the street thinks of it. */
export class ComboCounter {
  private readonly root: HTMLDivElement;
  private readonly count: HTMLSpanElement;
  private readonly cheer: HTMLSpanElement;
  private readonly cheerEn: HTMLSpanElement;
  private tier = 0;
  private shown = false;

  constructor(parent: HTMLElement) {
    this.root = el('div', 'yk-combo', parent);
    const line = el('div', 'yk-combo-line', this.root);
    this.count = el('span', 'yk-combo-count', line);
    const unit = el('span', 'yk-combo-unit', line);
    el('b', '', unit, '連擊');
    el('small', '', unit, 'HITS');
    const cheer = el('div', 'yk-combo-cheer', this.root);
    this.cheer = el('span', 'yk-combo-cheer-zh', cheer);
    this.cheerEn = el('span', 'yk-combo-cheer-en', cheer);
  }

  /** One hit is no combo: it shows from two. */
  set(count: number): void {
    if (count < 2) {
      if (this.shown) this.drop();
      return;
    }
    if (!this.shown) {
      this.shown = true;
      for (const a of this.root.getAnimations()) a.cancel();
      toggle(this.root, 'is-on', true);
    }
    setText(this.count, String(count));
    play(this.count, [
      { transform: 'scale(1.55) rotate(-4deg)' }, { transform: 'scale(1) rotate(0deg)' },
    ], { duration: 150, easing: 'cubic-bezier(.2,.9,.3,1)' });
    const c = comboCheer(count);
    this.root.dataset.tier = String(c.tier);
    if (c.tier === this.tier) return;
    this.tier = c.tier;
    setText(this.cheer, c.zh);
    setText(this.cheerEn, c.en);
    if (c.tier > 0) {
      play(this.cheer, [
        { opacity: 0, transform: 'scale(2.6) rotate(-14deg)' }, { opacity: 1, transform: 'scale(1) rotate(-4deg)' },
      ], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
  }

  private drop(): void {
    this.shown = false;
    this.tier = 0;
    toggle(this.root, 'is-on', false);
    play(this.root, [
      { opacity: 1, transform: 'translateY(0)' }, { opacity: 1, transform: 'translateY(0)', offset: 0.5 },
      { opacity: 0, transform: 'translateY(30%)' },
    ], { duration: DROP_MS, easing: 'ease-in' });
  }
}
