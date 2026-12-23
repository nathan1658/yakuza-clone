import type { FightReport } from '../../core/types';
import type { Clock } from '../logic/Clock';
import { el, play, toggle } from '../dom';
import { formatFightTime, formatMoney } from '../logic/format';

const SHOW_SEC = 4.2;
const ROW_GAP_MS = 70;
const WORDS: Readonly<Record<FightReport['rank'], string>> = { S: '神乎其技', A: '打得靚', B: '收得到貨', C: '執返條命' };

/** The report after a won fight: a grade stamped over the numbers that earned it. */
export class ResultsCard {
  private readonly root: HTMLDivElement;
  private cancel = (): void => {};

  constructor(parent: HTMLElement, private readonly clock: Clock) {
    this.root = el('div', 'yk-results', parent);
  }

  show(r: FightReport): void {
    this.root.replaceChildren();
    const head = el('div', 'yk-results-head', this.root);
    el('span', 'yk-results-title', head, '戰果');
    el('span', 'yk-results-en', head, 'RESULT');
    const rows: [string, string][] = [
      ['時間', formatFightTime(r.timeSec)],
      ['最高連擊', String(r.bestCombo)],
      ['捱咗傷害', String(Math.round(r.damageTaken))],
      ['格擋 ・ 完美閃避', `${r.parries} ・ ${r.perfectDodges}`],
      ['極技', String(r.heatActions)],
    ];
    rows.forEach(([name, value], i) => {
      const row = el('div', 'yk-results-row', this.root);
      el('span', '', row, name);
      el('b', '', row, value);
      play(row, [{ opacity: 0, transform: 'translateX(-14%)' }, { opacity: 1, transform: 'translateX(0)' }],
        { duration: 220, delay: 120 + i * ROW_GAP_MS, easing: 'ease-out', fill: 'backwards' });
    });
    const gain = el('div', 'yk-results-gain', this.root);
    if (r.exp > 0) el('span', 'is-exp', gain, `修為 +${r.exp}`);
    if (r.money > 0) el('span', 'is-money', gain, `+${formatMoney(r.money)}`);
    const stamp = el('div', `yk-results-rank is-${r.rank}`, this.root);
    el('span', '', stamp, r.rank);
    el('small', '', stamp, WORDS[r.rank]);
    play(stamp, [
      { opacity: 0, transform: 'scale(3.2) rotate(-24deg)' }, { opacity: 1, transform: 'scale(1) rotate(-9deg)' },
    ], { duration: 300, delay: 560, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'backwards' });
    play(this.root, [{ opacity: 0, transform: 'translateX(-10%)' }, { opacity: 1, transform: 'translateX(0)' }],
      { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' });
    toggle(this.root, 'is-on', true);
    this.cancel();
    this.cancel = this.clock.schedule(SHOW_SEC, () => this.hide());
  }

  hide(): void {
    this.cancel();
    if (!this.root.classList.contains('is-on')) return;
    toggle(this.root, 'is-on', false);
    play(this.root, [{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: 'translateX(-6%)' }],
      { duration: 260, easing: 'ease-in' });
  }
}
