import type { GameContext } from '../../core/types';
import { el, play, setText, toggle } from '../dom';
import { formatMoney, formatMoneyDelta } from '../logic/format';
import { HpBar } from './HpBar';

const HEAT_BARS = 3;

/** Top-left: name plate with his rank, HP with chip, 3-bar heat gauge, style, wallet; a brother's HP when one is fighting along. */
export class StatusPanel {
  private readonly hp: HpBar;
  private readonly hpText: HTMLSpanElement;
  private readonly rank: HTMLSpanElement;
  private readonly rankFill: HTMLDivElement;
  private readonly heat: HTMLDivElement;
  private readonly segs: HTMLDivElement[] = [];
  private readonly style: HTMLDivElement;
  private readonly styleName: HTMLSpanElement;
  private readonly styleKey: HTMLSpanElement;
  private readonly money: HTMLSpanElement;
  private readonly moneyDelta: HTMLSpanElement;
  private readonly ally: HTMLDivElement;
  private readonly allyName: HTMLSpanElement;
  private readonly allyHp: HpBar;
  private lastHp = '';
  private lastHeat = -1;
  private lastMoney = Number.NaN;
  private lastRank = '';
  private lastStyle = '';

  constructor(parent: HTMLElement, private readonly ctx: GameContext) {
    const root = el('div', 'yk-status', parent);
    const plate = el('div', 'yk-status-plate', root);
    el('span', 'yk-status-crest', plate, '龍');
    const who = el('div', 'yk-status-who', plate);
    el('span', 'yk-status-name', who, '陳浩南');
    const rank = el('div', 'yk-status-rank', who);
    this.rank = el('span', 'yk-status-rank-text', rank);
    this.rankFill = el('div', 'yk-status-rank-fill', el('div', 'yk-status-rank-bar', rank));
    this.hpText = el('span', 'yk-status-hp', plate);
    this.hp = new HpBar(root, 'yk-bar--player');
    const row = el('div', 'yk-status-row', root);
    this.heat = el('div', 'yk-heat', row);
    for (let i = 0; i < HEAT_BARS; i++) {
      this.segs.push(el('div', 'yk-heat-fill', el('div', 'yk-heat-seg', this.heat)));
    }
    el('div', 'yk-heat-flame', this.heat);
    this.style = el('div', 'yk-style', row);
    this.styleName = el('span', 'yk-style-name', this.style);
    this.styleKey = el('span', 'yk-style-key', this.style);
    const wallet = el('div', 'yk-money', root);
    this.money = el('span', 'yk-money-value', wallet);
    this.moneyDelta = el('span', 'yk-money-delta', wallet);
    this.ally = el('div', 'yk-ally', root);
    this.allyName = el('span', 'yk-ally-name', this.ally);
    this.allyHp = new HpBar(this.ally, 'yk-bar--ally');
  }

  update(): void {
    const { entities, combat, inventory } = this.ctx;
    const p = entities.player;
    this.hp.set(p.maxHp > 0 ? p.hp / p.maxHp : 0);
    const hpText = `${Math.max(0, Math.ceil(p.hp))} / ${p.maxHp}`;
    if (hpText !== this.lastHp) setText(this.hpText, (this.lastHp = hpText));
    this.setHeat(combat.heat, combat.maxHeat);
    this.setMoney(inventory.money);
    this.setRank();
    this.setStyle();
    const mate = combat.inCombat ? combat.ally : null;
    toggle(this.ally, 'is-on', mate !== null);
    if (mate) {
      setText(this.allyName, mate.displayName);
      this.allyHp.set(mate.maxHp > 0 ? mate.hp / mate.maxHp : 0);
    }
  }

  private setRank(): void {
    const { level, title, levelProgress } = this.ctx.combat.progress;
    const key = `${level}|${levelProgress.toFixed(3)}`;
    if (key === this.lastRank) return;
    this.lastRank = key;
    setText(this.rank, `Lv.${level} ${title.zh}`);
    this.rankFill.style.transform = `scaleX(${levelProgress.toFixed(3)})`;
  }

  /** One style is nothing to choose from: the badge arrives with the second. */
  private setStyle(): void {
    const { combat, input } = this.ctx;
    const { progress } = combat;
    const known = Number(progress.isStyleUnlocked('wingChun')) + Number(progress.isStyleUnlocked('hungGar'));
    const key = `${combat.style}|${input.getLabel('styleNext')}|${known}`;
    if (key === this.lastStyle) return;
    const swapped = this.lastStyle !== '' && !this.lastStyle.startsWith(`${combat.style}|`);
    this.lastStyle = key;
    const now = combat.getStyles().find((s) => s.id === combat.style);
    toggle(this.style, 'is-on', known > 0);
    if (!now) return;
    this.style.style.setProperty('--style', now.color);
    setText(this.styleName, now.nameZh);
    setText(this.styleKey, input.getLabel('styleNext'));
    if (!swapped) return;
    play(this.style, [
      { transform: 'skewX(-12deg) scale(1.5)', filter: 'brightness(2.4)' },
      { transform: 'skewX(-12deg) scale(1)', filter: 'brightness(1)' },
    ], { duration: 340, easing: 'cubic-bezier(.16,1,.3,1)' });
  }

  private setHeat(heat: number, maxHeat: number): void {
    const q = Math.round(heat);
    if (q === this.lastHeat) return;
    this.lastHeat = q;
    const per = maxHeat / HEAT_BARS;
    this.segs.forEach((fill, i) => {
      const f = Math.min(1, Math.max(0, (heat - per * i) / per));
      fill.style.transform = `scaleX(${f.toFixed(3)})`;
      toggle(fill.parentElement!, 'is-full', f >= 1);
    });
    toggle(this.heat, 'is-max', heat >= maxHeat - 0.5);
  }

  private setMoney(money: number): void {
    if (money === this.lastMoney) return;
    const delta = money - this.lastMoney;
    this.lastMoney = money;
    setText(this.money, formatMoney(money));
    if (!Number.isFinite(delta)) return;
    setText(this.moneyDelta, formatMoneyDelta(delta));
    toggle(this.moneyDelta, 'is-loss', delta < 0);
    play(this.moneyDelta, [
      { opacity: 0, transform: 'translateY(40%)' },
      { opacity: 1, transform: 'translateY(0)', offset: 0.12 },
      { opacity: 1, transform: 'translateY(0)', offset: 0.75 },
      { opacity: 0, transform: 'translateY(-60%)' },
    ], { duration: 1600, easing: 'ease-out' });
  }
}
