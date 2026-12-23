/** What a shop sells, read off the sign over it, so the room behind the glass matches the board. */

/** Order must match shopWall() in rendering/shopShader.ts. */
export const TRADES = ['store', 'gold', 'clothes', 'electrics', 'herbs', 'eatery', 'office', 'parlour'] as const;
export type Trade = (typeof TRADES)[number];

const WORDS: readonly (readonly [Trade, RegExp])[] = [
  ['gold', /押|當舖|金行|珠寶|找換|銀行|鐘錶/],
  ['parlour', /麻雀|桑拿|卡拉|夜總會|夜巴黎|桌球|酒店|按摩/],
  ['clothes', /洋服|洗衣/],
  ['electrics', /電器|影音|遊戲機/],
  ['herbs', /藥房|跌打|涼茶/],
  ['eatery', /燒臘|酒樓|酒家|冰室|粥麵|牛腩|奶茶/],
  ['office', /財務|髮型|眼鏡|地產|旅行社|貿易/],
];

export function tradeOf(sign: string): Trade {
  return WORDS.find(([, re]) => re.test(sign))?.[0] ?? 'store';
}
