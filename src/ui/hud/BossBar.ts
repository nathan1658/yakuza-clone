import { el, play, setText, toggle } from '../dom';
import { HpBar } from './HpBar';

/** Wide bottom bar for a boss: name, title, HP with chip, one pip per phase he has left. */
export class BossBar {
  private readonly root: HTMLDivElement;
  private readonly name: HTMLSpanElement;
  private readonly title: HTMLSpanElement;
  private readonly bar: HpBar;
  private readonly pipRow: HTMLElement;
  private pips: HTMLElement[] = [];
  private shown = false;

  constructor(parent: HTMLElement) {
    this.root = el('div', 'yk-boss', parent);
    const head = el('div', 'yk-boss-head', this.root);
    this.name = el('span', 'yk-boss-name', head);
    this.title = el('span', 'yk-boss-title', head);
    this.pipRow = el('span', 'yk-boss-pips', head);
    this.bar = new HpBar(this.root, 'yk-bar--boss');
  }

  show(name: string, title: string, phases = 1): void {
    this.shown = true;
    this.pipRow.replaceChildren();
    // One phase is nothing to count down.
    this.pips = Array.from({ length: phases > 1 ? phases : 0 }, () => el('i', 'yk-boss-pip', this.pipRow));
    setText(this.name, name);
    setText(this.title, title);
    this.bar.set(1, true);
    this.setPhase(1);
    toggle(this.root, 'is-on', true);
    play(this.root, [
      { opacity: 0, transform: 'translateY(60%) scaleX(1.3)' },
      { opacity: 1, transform: 'translateY(0) scaleX(1)' },
    ], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' });
  }

  get visible(): boolean {
    return this.root.classList.contains('is-on');
  }

  hide(): void {
    this.shown = false;
    toggle(this.root, 'is-on', false);
  }

  /** Hidden (but not forgotten) during cutscenes, dialogue and menus. */
  suppress(suppressed: boolean): void {
    toggle(this.root, 'is-on', this.shown && !suppressed);
  }

  setHp(hp: number, maxHp: number): void {
    this.bar.set(maxHp > 0 ? hp / maxHp : 0);
  }

  /** 1-based phase. */
  setPhase(phase: number): void {
    const n = this.pips.length;
    const p = Math.min(Math.max(1, n), Math.max(1, Math.round(phase)));
    this.pips.forEach((pip, i) => toggle(pip, 'is-spent', i < p - 1));
    toggle(this.root, 'is-enraged', n > 0 && p === n);
  }
}
