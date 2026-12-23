import { describe, expect, it } from 'vitest';
import { chainAfter, MOVES, selectPlayerMove, type PlayerMoveContext } from './moves';
import { cssColor, nextStyle, STYLES, STYLE_ORDER } from './styles';

const ctx = (over: Partial<PlayerMoveContext> = {}): PlayerMoveContext => ({
  grabbing: false, grabPunches: 0, weapon: false, weaponSwings: 0, targetDowned: false, sprinting: false, chain: 0,
  style: 'brawler', longString: false, ...over,
});

/** Mash light n times from a standing start. */
function string(over: Partial<PlayerMoveContext>, n: number): string[] {
  const out: string[] = [];
  let chain = 0;
  for (let i = 0; i < n; i++) {
    const s = ctx({ ...over, chain });
    const id = selectPlayerMove('light', s);
    out.push(id);
    chain = chainAfter(id, s);
  }
  return out;
}

describe('fighting styles', () => {
  it('mashing light walks the whole string, then starts again', () => {
    for (const style of STYLE_ORDER) {
      for (const longString of [false, true]) {
        const want = longString ? STYLES[style].lightPlus : STYLES[style].light;
        expect(string({ style, longString }, want.length + 1)).toEqual([...want, want[0]]);
      }
    }
  });

  it('the learnt string is longer, and every string ends on its hardest light', () => {
    for (const s of Object.values(STYLES)) {
      expect(s.lightPlus.length).toBeGreaterThan(s.light.length);
      const last = MOVES[s.lightPlus[s.lightPlus.length - 1]].damage;
      expect(last).toBe(Math.max(...s.lightPlus.map((id) => MOVES[id].damage)));
    }
  });

  it('heavy grows with the string', () => {
    for (const style of STYLE_ORDER) {
      const at = (chain: number): number => MOVES[selectPlayerMove('heavy', ctx({ style, chain }))].damage;
      expect(at(3)).toBeGreaterThan(at(0));
      expect(at(9)).toBe(at(STYLES[style].heavy.length - 1));
    }
    expect(selectPlayerMove('heavy', ctx({ style: 'hungGar', sprinting: true }))).toBe('hgTiger');
  });

  it('洪拳 smashes a man on the floor; the others stomp', () => {
    expect(selectPlayerMove('heavy', ctx({ style: 'hungGar', targetDowned: true }))).toBe('hgHammer');
    expect(selectPlayerMove('heavy', ctx({ style: 'wingChun', targetDowned: true }))).toBe('stomp');
  });

  it('cycling skips what has not been taught', () => {
    expect(nextStyle('brawler', () => false)).toBeNull();
    expect(nextStyle('brawler', (id) => id !== 'wingChun')).toBe('hungGar');
    expect(nextStyle('hungGar', () => true)).toBe('brawler');
  });

  it('colours are usable in CSS', () => {
    expect(cssColor(0x0000ff)).toBe('#0000ff');
  });
});
