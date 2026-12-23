/** The delivery round: who ordered, what they say, and how fast milk tea cools. */
import type { LocationId } from '../../core/types';

export interface Drop {
  readonly npc: string;
  /** Where he usually is, should he be out. */
  readonly at: LocationId;
  readonly name: string;
  readonly thanks: string;
}

export const DROPS: readonly Drop[] = [
  { npc: 'npc_newsstand', at: 'hennessy_newsstand', name: '報紙檔伯伯', thanks: '嘩，仲出緊煙！多謝你呀後生仔！' },
  { npc: 'npc_director', at: 'hennessy_film', name: '陳導', thanks: '奶茶到！收工，唔係，休息五分鐘！' },
  { npc: 'npc_debtor', at: 'substory_debt', name: '魚蛋佬', thanks: '餓到我想食自己啲魚蛋呀，多謝！' },
];

/** From the counter to stone cold. */
export const HEAT_SEC = 85;
/** What one collision slops out of it. */
export const SPILL_SEC = 6;
/** Share of the heat left at the last door: still steaming, then still drinkable. */
export const HOT_AT = 0.45;
export const WARM_AT = 0.2;

/** Under the job's title once the bag is empty. */
export const ALL_SENT = '三份送晒！';

export const SPILLED: readonly string[] = ['喂！行路唔帶眼呀！', '嘩，倒瀉晒喇！', '趕住去投胎呀？'];
