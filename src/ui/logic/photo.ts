/** How good a picture is: the subject whole, big, and where an eye wants it. */

import { PHOTO_PASS } from '../../core/types';

export interface Framing {
  /** Centre of the subject in the frame, -1..1 across and up. */
  readonly x: number;
  readonly y: number;
  /** Its half height as a share of half the frame. */
  readonly fill: number;
  /** Its half width as a share of half the frame, when that matters. */
  readonly wide?: number;
  /** In front of the lens, with nothing in the way. */
  readonly clear: boolean;
}

export type Fault = 'none' | 'missing' | 'small' | 'big' | 'side' | 'cut';

/** Fill this much of the frame and it is a portrait of the thing, not of the street. */
const FILL_GOOD = 0.42;
const FILL_MIN = 0.1;
const FILL_MAX = 0.95;
/** Something wide has more frame to fill before it is big. */
const WIDE = 0.68;

const ramp = (lo: number, hi: number, v: number): number => Math.min(1, Math.max(0, (v - lo) / (hi - lo)));

export function judge(f: Framing): { score: number; fault: Fault } {
  const ax = Math.abs(f.x);
  const ay = Math.abs(f.y);
  if (!f.clear || ax > 1 || ay > 1) return { score: 0, fault: 'missing' };
  // Dead centre and the thirds both work; the edge does not.
  const place = 1 - ramp(0.36, 0.95, Math.hypot(ax, ay * 0.9)) ** 0.8;
  const { fill: tall, wide = 0 } = f;
  const fill = Math.max(tall, wide * WIDE);
  const size = fill < FILL_GOOD ? ramp(FILL_MIN, FILL_GOOD, fill) ** 0.7 : 1 - ramp(FILL_MAX, FILL_MAX * 1.7, fill);
  // Running off an edge of the frame.
  const cut = ramp(1, 1.5, Math.max(ay + tall, wide && ax + wide));
  const score = Math.round(100 * place * size * (1 - cut * 0.6));
  const fault: Fault = score >= 80 ? 'none'
    : size < place ? (fill < FILL_GOOD ? 'small' : 'big')
      : cut > 0.25 ? 'cut' : 'side';
  return { score, fault };
}

export const FAULT_ZH: Readonly<Record<Fault, string>> = {
  none: '構圖正正好', missing: '唔見主角', small: '再近啲', big: '太近喇', side: '擺返正啲', cut: '頂住框喇',
};

export function photoGrade(score: number): { zh: string; en: string } {
  if (score >= 90) return { zh: '頭版靚相', en: 'FRONT PAGE' };
  if (score >= 75) return { zh: '見報冇問題', en: 'PRINT IT' };
  if (score >= PHOTO_PASS) return { zh: '勉強收貨', en: 'IT WILL DO' };
  return { zh: '執相都執唔返', en: 'TRY AGAIN' };
}
