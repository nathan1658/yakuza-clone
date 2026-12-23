/** What the street has to say about a combo, from the best down. */
const CHEERS: readonly { at: number; zh: string; en: string }[] = [
  { at: 50, zh: '神', en: 'GODLIKE' },
  { at: 30, zh: '癲', en: 'INSANE' },
  { at: 18, zh: '勁', en: 'FIERCE' },
  { at: 8, zh: '好打', en: 'NICE' },
];

export interface Cheer {
  zh: string;
  en: string;
  /** 0 (none) to 4: how loud to draw it. */
  tier: number;
}

const NONE: Cheer = { zh: '', en: '', tier: 0 };

export function comboCheer(count: number): Cheer {
  const i = CHEERS.findIndex((c) => count >= c.at);
  return i < 0 ? NONE : { zh: CHEERS[i]!.zh, en: CHEERS[i]!.en, tier: CHEERS.length - i };
}
