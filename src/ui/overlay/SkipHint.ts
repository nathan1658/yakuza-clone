import type { IInputManager } from '../../core/types';
import { el, setText, toggle } from '../dom';

const HOLD_SEC = 0.7;

/** 「長按跳過」 in the corner of a cutscene; fills up while cancel is held. */
export class SkipHint {
  private readonly root: HTMLDivElement;
  private readonly label: HTMLSpanElement;
  private readonly fill: HTMLElement;
  private onSkip: (() => void) | null = null;
  private held = 0;
  /** A finger on the hint counts as the key. */
  private touched = false;

  constructor(parent: HTMLElement) {
    this.root = el('div', 'yk-skip', parent);
    this.label = el('span', 'yk-skip-label', this.root);
    this.fill = el('i', 'yk-skip-fill', el('span', 'yk-skip-bar', this.root));
    const press = (on: boolean) => () => { this.touched = on; };
    this.root.addEventListener('pointerdown', press(true));
    this.root.addEventListener('pointerup', press(false));
    this.root.addEventListener('pointercancel', press(false));
    this.root.addEventListener('pointerleave', press(false));
  }

  set(onSkip: (() => void) | null): void {
    this.onSkip = onSkip;
    this.held = 0;
    this.touched = false;
  }

  /** `quiet`: something else is using the key right now (a menu, the karaoke machine). */
  update(dt: number, input: IInputManager, quiet: boolean): void {
    const on = this.onSkip !== null && !quiet;
    toggle(this.root, 'is-on', on);
    if (!on) {
      this.held = 0;
      return;
    }
    setText(this.label, `長按 [${input.getLabel('cancel')}] 跳過`);
    const down = input.isDown('cancel') || this.touched;
    this.held = down ? this.held + dt : Math.max(0, this.held - dt * 3);
    this.fill.style.transform = `scaleX(${Math.min(1, this.held / HOLD_SEC).toFixed(3)})`;
    if (this.held < HOLD_SEC) return;
    const skip = this.onSkip;
    this.set(null);
    skip?.();
  }
}
