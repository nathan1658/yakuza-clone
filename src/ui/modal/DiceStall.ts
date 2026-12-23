import type { DiceFace, DiceResult, DiceTable, IInputManager, InputAction } from '../../core/types';
import type { Host } from '../Host';
import type { Modal } from '../Modal';
import { el, play, setText, take, toggle } from '../dom';
import { DiceGame, FACES, FACE_ZH, type Dice, type Roll } from '../logic/dice';
import { formatMoney, formatMoneyDelta } from '../logic/format';
import { DICE_ART, HAND_ART } from './diceArt';

/** Seconds: the shake, the hush before the bowl goes up (the hand, if there is one, moves in here), the dice in the open. */
const SHAKE = 1.15;
const HUSH = 0.95;
const OPEN = 2.1;
/** In the hush: when his sleeve starts to move, and how long it is there to be caught. */
const SLIP_AT = 0.16;
const SLIP_SEC = 0.66;
const COLS = 3;
/** Cursor stops after the six pictures. */
const ROLL = 6;
const LEAVE = 7;
type Phase = 'bet' | 'shake' | 'hush' | 'open' | 'caught' | 'wrong';

/**
 * 骰王明's cloth from above: put chips on pictures, shake, watch the bowl.
 * Watching is the game: when his sleeve moves before the bowl does, grab it.
 */
export class DiceStall implements Modal {
  private readonly root: HTMLDivElement;
  private readonly cash: HTMLDivElement;
  private readonly net: HTMLDivElement;
  private readonly cells: HTMLDivElement[] = [];
  private readonly stacks: HTMLDivElement[] = [];
  private readonly buttons: HTMLDivElement[] = [];
  private readonly bowl: HTMLDivElement;
  private readonly dice: HTMLDivElement[] = [];
  private readonly hand: HTMLDivElement;
  private readonly say: HTMLDivElement;
  private readonly hint: HTMLDivElement;
  private readonly delta: HTMLDivElement;
  private game: DiceGame | null = null;
  private roll: Roll | null = null;
  private phase: Phase = 'bet';
  private t = 0;
  private cursor = 0;
  /** A click or tap, read on the next update like a key. */
  private tapped = -1;
  private slipped = false;
  private missed = 0;
  private resolve: (r: DiceResult) => void = () => {};

  constructor(private readonly host: Host, parent: HTMLElement) {
    this.root = el('div', 'yk-dice', parent);
    const cloth = el('div', 'yk-dice-cloth', this.root);
    const top = el('div', 'yk-dice-top', cloth);
    const name = el('div', 'yk-dice-name', top);
    el('b', '', name, '魚蝦蟹');
    el('small', '', name, 'FISH · PRAWN · CRAB');
    const pit = el('div', 'yk-dice-pit', top);
    el('div', 'yk-dice-plate', pit);
    for (let i = 0; i < 3; i++) this.dice.push(el('div', `yk-die is-${i}`, pit));
    this.bowl = el('div', 'yk-dice-bowl', pit);
    this.hand = el('div', 'yk-dice-hand', pit);
    this.hand.innerHTML = HAND_ART;
    this.delta = el('div', 'yk-dice-delta', pit);
    const purse = el('div', 'yk-dice-purse', top);
    el('small', '', purse, '身家');
    this.cash = el('div', 'yk-dice-cash', purse);
    this.net = el('div', 'yk-dice-net', purse);
    const grid = el('div', 'yk-dice-grid', cloth);
    FACES.forEach((f, i) => {
      const cell = el('div', 'yk-dice-cell', grid);
      el('div', 'yk-dice-art', cell).innerHTML = DICE_ART[f];
      el('span', 'yk-dice-zh', cell, FACE_ZH[f]);
      this.stacks.push(el('div', 'yk-dice-stack', cell));
      this.clickable(cell, i);
      this.cells.push(cell);
    });
    const foot = el('div', 'yk-dice-foot', cloth);
    for (const [i, zh] of [[ROLL, '開骰'], [LEAVE, '走人']] as const) {
      const b = el('div', `yk-dice-btn is-${i === ROLL ? 'roll' : 'leave'}`, foot, zh);
      this.clickable(b, i);
      this.buttons.push(b);
    }
    // Anywhere will do to grab a hand.
    this.root.addEventListener('click', () => { if (this.phase !== 'bet') this.tapped = LEAVE + 1; });
    this.say = el('div', 'yk-dice-say', this.root);
    this.hint = el('div', 'yk-hint yk-dice-hint', this.root);
  }

  start(table: DiceTable): Promise<DiceResult> {
    this.finish();
    this.game = new DiceGame(table);
    this.roll = null;
    this.cursor = 0;
    this.missed = 0;
    this.tapped = -1;
    toggle(this.root, 'is-on', true);
    this.host.modals.push(this);
    this.show(['fish', 'prawn', 'crab']);
    this.enter('bet');
    this.speak('「買定離手！」');
    return new Promise((resolve) => { this.resolve = resolve; });
  }

  update(dt: number, input: IInputManager | null): void {
    const game = this.game;
    if (!game) return;
    this.t += dt;
    const tap = this.tapped;
    this.tapped = -1;
    if (this.phase === 'bet') return this.bet(game, input, tap);
    if (this.phase === 'shake') {
      if (this.t >= SHAKE) this.enter('hush');
    } else if (this.phase === 'hush') this.hush(game, input, tap);
    else if (this.phase === 'open') {
      const hurry = this.t > 0.7 && (tap >= 0 || (input !== null && this.pressed(input)));
      if (this.t >= OPEN || hurry) this.again(game);
    } else if (this.phase === 'caught') {
      if (this.t > 1.5) this.finish();
    } else if (this.t > 1.7) this.again(game);
  }

  // --- betting ----------------------------------------------------------------

  private bet(game: DiceGame, input: IInputManager | null, tap: number): void {
    if (tap >= 0) {
      this.move(tap);
      this.press(game);
      return;
    }
    if (!input) return;
    const step = (a: InputAction): boolean => take(input, a);
    if (step('menuLeft')) this.move(this.cursor === 0 ? LEAVE : this.cursor - 1);
    else if (step('menuRight')) this.move((this.cursor + 1) % (LEAVE + 1));
    else if (step('menuUp')) this.move(this.cursor >= ROLL ? this.cursor - 3 + (this.cursor === LEAVE ? 1 : 0) : Math.max(0, this.cursor - COLS));
    else if (step('menuDown')) this.move(this.cursor >= ROLL ? this.cursor : this.cursor + COLS >= ROLL ? (this.cursor === ROLL - 1 ? LEAVE : ROLL) : this.cursor + COLS);
    else if (this.pressed(input)) this.press(game);
    else if (step('cancel') || step('pause')) {
      if (game.clear()) this.draw(game);
      else this.finish();
    }
  }

  private press(game: DiceGame): void {
    const { audio } = this.host.ctx;
    if (this.cursor === LEAVE) return this.finish();
    if (this.cursor === ROLL) {
      if (game.staked === 0) {
        audio.playSfx('ui_cancel');
        return this.speak('「落咗注先啦。」');
      }
      this.roll = game.shake();
      return this.enter('shake');
    }
    if (game.place(FACES[this.cursor]!)) {
      audio.playSfx('ui_confirm');
      play(this.stacks[this.cursor]!, [{ transform: 'translateY(-60%) scale(1.3)' }, { transform: 'none' }], { duration: 160, easing: 'ease-in' });
    } else audio.playSfx('ui_cancel');
    this.draw(game);
  }

  private move(to: number): void {
    if (to === this.cursor) return;
    this.cursor = to;
    this.host.ctx.audio.playSfx('ui_move');
    if (this.game) this.draw(this.game);
  }

  // --- the throw --------------------------------------------------------------

  private hush(game: DiceGame, input: IInputManager | null, tap: number): void {
    const { roll } = this;
    if (!roll) return;
    if (roll.cheat && !this.slipped && this.t >= SLIP_AT) {
      this.slipped = true;
      this.host.ctx.audio.playSfx('whoosh');
      play(this.hand, [
        { transform: 'translate(70%,-10%) rotate(8deg)', opacity: 0 },
        { transform: 'translate(6%,0) rotate(0)', opacity: 1, offset: 0.34 },
        { transform: 'translate(0,2%) rotate(-3deg)', opacity: 1, offset: 0.62 },
        { transform: 'translate(70%,-10%) rotate(8deg)', opacity: 0 },
      ], { duration: SLIP_SEC * 1000, easing: 'ease-in-out' });
      play(this.bowl, [{ transform: 'none' }, { transform: 'translateX(-3%) rotate(-3deg)', offset: 0.5 }, { transform: 'none' }], { duration: SLIP_SEC * 1000 });
    }
    if (this.t > 0.08 && (tap >= 0 || (input !== null && this.pressed(input)))) return this.grab(game);
    if (this.t >= HUSH) this.lift(game, roll);
  }

  private grab(game: DiceGame): void {
    const { audio, input } = this.host.ctx;
    const caught = game.accuse();
    this.roll = null;
    this.enter(caught ? 'caught' : 'wrong');
    if (caught) {
      audio.playSfx('punch_heavy');
      input.rumble(0.8, 0.8, 180);
      this.hand.getAnimations().forEach((a) => a.cancel());
      this.speak('捉住你喇！隻手做咩？');
    } else {
      audio.playSfx('crowd_gasp');
      this.speak('「捉乜啫？我隻手喺度喎。罰你注碼充公！」');
    }
    this.draw(game);
  }

  private lift(game: DiceGame, roll: Roll): void {
    const won = game.settle();
    this.show(roll.dice);
    this.enter('open');
    this.host.ctx.audio.playSfx(won > 0 ? 'money' : 'ui_cancel');
    if (roll.cheat && won < 0) this.missed++;
    setText(this.delta, won === 0 ? '打和' : formatMoneyDelta(won));
    toggle(this.delta, 'is-loss', won < 0);
    play(this.delta, [{ opacity: 0, transform: 'translate(-50%,30%) scale(1.5)' }, { opacity: 1, transform: 'translate(-50%,0)', offset: 0.18 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: OPEN * 1000 });
    this.cells.forEach((c, i) => toggle(c, 'is-hit', roll.dice.includes(FACES[i]!)));
    this.speak(won > 0 ? '「手風順喎，老細。」' : won === 0 ? '「打和！再嚟過。」' : this.missed > 1 ? '「又輸？唔關我事喎。」佢隻手好似郁過' : '「殺！」');
    this.draw(game);
  }

  private again(game: DiceGame): void {
    this.cells.forEach((c) => toggle(c, 'is-hit', false));
    if (game.broke) return this.finish();
    this.enter('bet');
    this.speak('「買定離手！」');
  }

  private enter(phase: Phase): void {
    const { audio, input } = this.host.ctx;
    this.phase = phase;
    this.t = 0;
    this.root.dataset.phase = phase;
    if (phase === 'shake') {
      this.slipped = false;
      audio.playSfx('dice_shake');
      this.speak('「開嚟喇，開嚟喇！」');
      play(this.bowl, Array.from({ length: 12 }, (_, i) => ({ transform: i === 11 ? 'none' : `translate(${(i % 2 ? 7 : -7) * (1 - i / 16)}%,${i % 3 ? -9 : 3}%) rotate(${i % 2 ? 7 : -7}deg)` })), { duration: SHAKE * 1000 });
    } else if (phase === 'hush') {
      audio.playSfx('dice_land');
      this.speak('');
    }
    const key = input.getLabel('interact');
    setText(this.hint, phase === 'bet'
      ? `[${input.getLabel('confirm')}] 落注　[${input.getLabel('cancel')}] 收返注`
      : phase === 'shake' || phase === 'hush' ? `[${key}] 捉住佢隻手` : '');
    if (this.game) this.draw(this.game);
  }

  // --- drawing ----------------------------------------------------------------

  private draw(game: DiceGame): void {
    setText(this.cash, formatMoney(game.cash));
    setText(this.net, game.net === 0 ? '' : formatMoneyDelta(game.net));
    toggle(this.net, 'is-loss', game.net < 0);
    const betting = this.phase === 'bet';
    this.cells.forEach((c, i) => {
      toggle(c, 'is-sel', betting && this.cursor === i);
      const n = game.bets.get(FACES[i]!) ?? 0;
      const stack = this.stacks[i]!;
      if (stack.childElementCount !== n) stack.replaceChildren(...Array.from({ length: n }, () => el('i')));
    });
    this.buttons.forEach((b, i) => toggle(b, 'is-sel', betting && this.cursor === ROLL + i));
    toggle(this.buttons[0]!, 'is-off', game.staked === 0);
  }

  private show(dice: Dice | readonly DiceFace[]): void {
    this.dice.forEach((d, i) => { d.innerHTML = DICE_ART[dice[i]!]; });
  }

  private speak(text: string): void {
    setText(this.say, text);
    if (text) play(this.say, [{ opacity: 0, transform: 'translate(-50%,20%)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 180, easing: 'ease-out' });
  }

  private clickable(node: HTMLElement, i: number): void {
    node.addEventListener('click', (e) => {
      e.stopPropagation();
      this.tapped = i;
    });
  }

  private pressed(input: IInputManager): boolean {
    const a = take(input, 'confirm');
    const b = take(input, 'interact');
    return a || b;
  }

  private finish(): void {
    const { game } = this;
    if (!game) return;
    game.clear();
    this.game = null;
    toggle(this.root, 'is-on', false);
    this.host.modals.remove(this);
    this.resolve(game.result());
  }
}
