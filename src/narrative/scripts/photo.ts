/** 阿樂's three missing pictures: where to stand, what to catch, and what the magazine pays for them. */
import { Vector3 } from 'three';
import type { GameContext, PhotoSubject } from '../../core/types';

export interface PhotoSpot {
  readonly id: string;
  /** Story flag holding the best score taken here. */
  readonly flag: string;
  readonly stand: Vector3;
  subject(ctx: GameContext): PhotoSubject;
  /** What he says about it himself. */
  readonly caption: string;
}

/** Middle of the big sign on the front of the store. */
const SOGO_SIGN = new Vector3(85, 24.5, 49.6);
/** The middle of her sails. */
const JUNK = new Vector3(-55, 6.5, -255);
/** Halfway up a tram, and how far along the street one still counts as here. */
const TRAM_MID = 2.15;
const TRAM_RANGE = 42;

/** The tram nearest to `x` along the street, at window height; null while none is close. */
function tramNear(ctx: GameContext, x: number, out: Vector3): Vector3 | null {
  let best: Vector3 | null = null;
  for (const t of ctx.world.getTrams()) {
    if (Math.abs(t.x - x) < TRAM_RANGE && (!best || Math.abs(t.x - x) < Math.abs(best.x - x))) best = t;
  }
  return best && out.copy(best).setY(TRAM_MID);
}

export const PHOTO_SPOTS: readonly PhotoSpot[] = [
  {
    id: 'photo_sogo',
    flag: 'photo_sogo',
    stand: new Vector3(62, 0, 3.2),
    subject: () => ({ titleZh: '崇光大招牌', noteZh: '全銅鑼灣最光嗰個。推近，影晒成個招牌。', at: () => SOGO_SIGN, size: 4.5, wide: 13.5 }),
    caption: '全香港最多人約喺呢個招牌下面等。',
  },
  {
    id: 'photo_tram',
    flag: 'photo_tram',
    stand: new Vector3(30, 0, 20.8),
    subject: (ctx) => {
      const at = new Vector3();
      return { titleZh: '行緊嘅電車', noteZh: '叮叮！跟住佢擰，等佢行到中間先撳。', at: () => tramNear(ctx, 30, at), size: TRAM_MID };
    },
    caption: '行咗九十年，都仲係咁慢。',
  },
  {
    id: 'photo_junk',
    flag: 'photo_junk',
    stand: new Vector3(-55, 0, -173.2),
    subject: () => ({ titleZh: '避風塘大帆船', noteZh: '好遠㗎。推到盡，等艘船企定喺中間。', at: () => JUNK, size: 7.5 }),
    caption: '蝦叔話，以前成個海都係呢啲船。',
  },
];

export const PHOTO_LINES = {
  prompt: '影相',
  poor: '未夠靚，阿樂實唔收。',
  kept: (score: number): string => `收貨！${score}分`,
} as const;

/** The magazine's fee for the three together. */
export function photoFee(total: number): number {
  if (total >= 270) return 1500;
  return total >= 225 ? 1000 : 600;
}
