/**
 * 魚蝦蟹 as rules only: chips on six pictures, three dice under a bowl. Every
 * die that shows a picture with money on it pays that money once over; if none
 * does, the bet is gone. A crooked dealer palms a die after the shake, always
 * against the player, and never while the bowl is still moving, so the slip
 * can be seen.
 */
import type { DiceFace, DiceResult, DiceTable } from '../../core/types';

export const FACES: readonly DiceFace[] = ['fish', 'prawn', 'crab', 'rooster', 'gourd', 'coin'];
export const FACE_ZH: Readonly<Record<DiceFace, string>> = {
  fish: '魚', prawn: '蝦', crab: '蟹', rooster: '雞', gourd: '葫蘆', coin: '金錢',
};
/** Chips that fit on one picture. */
export const FACE_MAX = 5;

export type Dice = readonly [DiceFace, DiceFace, DiceFace];

export interface Roll {
  /** What the shake left under the bowl. */
  readonly fair: Dice;
  /** What is there when it is lifted. */
  readonly dice: Dice;
  /** The dealer's hand moves before he lifts it. */
  readonly cheat: boolean;
}

export class DiceGame {
  readonly bets = new Map<DiceFace, number>();
  net = 0;
  rounds = 0;
  caught = false;
  private roll: Roll | null = null;

  constructor(readonly table: DiceTable, private readonly rng: () => number = Math.random) {}

  /** Left in his pocket, bets on the cloth taken off. */
  get cash(): number {
    return this.table.purse + this.net - this.staked;
  }

  get staked(): number {
    let n = 0;
    for (const chips of this.bets.values()) n += chips;
    return n * this.table.chip;
  }

  get broke(): boolean {
    return this.cash < this.table.chip && this.staked === 0;
  }

  place(face: DiceFace): boolean {
    const have = this.bets.get(face) ?? 0;
    if (have >= FACE_MAX || this.cash < this.table.chip) return false;
    this.bets.set(face, have + 1);
    return true;
  }

  /** Everything back off the cloth. */
  clear(): boolean {
    const had = this.bets.size > 0;
    this.bets.clear();
    return had;
  }

  shake(): Roll {
    this.rounds++;
    const pick = (): DiceFace => FACES[Math.floor(this.rng() * FACES.length) % FACES.length]!;
    const fair: Dice = [pick(), pick(), pick()];
    const { cheatsFrom } = this.table;
    const cheat = cheatsFrom !== null && this.rounds >= cheatsFrom;
    this.roll = { fair, dice: cheat ? this.palm(fair) : fair, cheat };
    return this.roll;
  }

  /** What a throw is worth to him, per picture. */
  payout(dice: Dice): number {
    let won = 0;
    for (const [face, chips] of this.bets) {
      const hits = dice.filter((d) => d === face).length;
      won += (hits || -1) * chips * this.table.chip;
    }
    return won;
  }

  /** The bowl is lifted: pays or takes, and clears the cloth. */
  settle(): number {
    const won = this.roll ? this.payout(this.roll.dice) : 0;
    this.net = Math.max(-this.table.purse, this.net + won);
    this.bets.clear();
    this.roll = null;
    return won;
  }

  /**
   * "Hands off the bowl!" True when the hand really was in it. Crying wolf at
   * an honest throw costs him whatever he had on the cloth.
   */
  accuse(): boolean {
    if (this.roll?.cheat) {
      this.caught = true;
      this.bets.clear();
      this.roll = null;
      return true;
    }
    this.net -= this.staked;
    this.bets.clear();
    this.roll = null;
    return false;
  }

  result(): DiceResult {
    return { net: this.net, rounds: this.rounds, caught: this.caught };
  }

  /** Every die that would pay is turned to a picture with nothing (or least) on it. */
  private palm(dice: Dice): Dice {
    const load = (f: DiceFace): number => this.bets.get(f) ?? 0;
    const least = Math.min(...FACES.map(load));
    const safe = FACES.filter((f) => load(f) === least);
    const out = dice.map((d) => (load(d) > least ? safe[Math.floor(this.rng() * safe.length) % safe.length]! : d));
    return [out[0]!, out[1]!, out[2]!];
  }
}
