import type { Clock } from '../logic/Clock';
import { el, play, setText } from '../dom';

const DEFAULT_SEC = 2.8;
const CHAR_STAGGER_MS = 70;

/**
 * Freeze-frame introduction: the name comes down the right-hand side one
 * character at a time, the way a 90s poster would set it, with his title and
 * the English beside it.
 */
export class NameCard {
  private readonly root: HTMLDivElement;
  private readonly name: HTMLDivElement;
  private readonly title: HTMLDivElement;
  private readonly en: HTMLDivElement;
  private readonly slash: HTMLDivElement;

  constructor(parent: HTMLElement, private readonly clock: Clock) {
    this.root = el('div', 'yk-namecard', parent);
    this.slash = el('div', 'yk-namecard-slash', this.root);
    this.name = el('div', 'yk-namecard-name', this.root);
    const side = el('div', 'yk-namecard-side', this.root);
    this.title = el('div', 'yk-namecard-title', side);
    this.en = el('div', 'yk-namecard-en', side);
  }

  show(name: string, title: string, nameEn: string, sec = DEFAULT_SEC): Promise<void> {
    setText(this.title, title);
    setText(this.en, nameEn);
    this.name.replaceChildren(...Array.from(name, (ch) => el('span', '', undefined, ch)));
    const duration = sec * 1000;
    play(this.root, [
      { opacity: 0 }, { opacity: 1, offset: 0.04 }, { opacity: 1, offset: 0.9 }, { opacity: 0 },
    ], { duration });
    play(this.slash, [
      { transform: 'skewX(-14deg) scaleY(0)' }, { transform: 'skewX(-14deg) scaleY(1)' },
    ], { duration: 320, easing: 'cubic-bezier(.7,0,.2,1)' });
    Array.from(this.name.children).forEach((ch, i) => play(ch as HTMLElement, [
      { opacity: 0, transform: 'scale(2.8)' }, { opacity: 1, transform: 'scale(1)' },
    ], { duration: 240, delay: 180 + i * CHAR_STAGGER_MS, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    play(this.title.parentElement!, [
      { opacity: 0, transform: 'translateX(12%)' }, { opacity: 1, transform: 'translateX(0)' },
    ], { duration: 420, delay: 420, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    return this.clock.wait(sec);
  }
}
