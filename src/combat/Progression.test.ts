import { describe, expect, it } from 'vitest';
import type { GameContext } from '../core/types';
import { LEVELS, levelFor, Progression, SKILLS, SKILL_IDS } from './Progression';

function make() {
  const log: string[] = [];
  const player = { hp: 200, maxHp: 200, stats: { power: 1 }, isAlive: () => true };
  const ctx = { entities: { player }, events: { emit: (t: string) => log.push(t) } } as unknown as GameContext;
  return { p: new Progression(ctx), player, log, ctx };
}

describe('Progression', () => {
  it('levels come from total experience, spending does not cost a title', () => {
    const { p } = make();
    p.addExp(1500);
    expect(p.level).toBe(levelFor(1500));
    expect(p.learn('body1')).toBe(true);
    expect(p.exp).toBe(1500 - SKILLS.body1.cost);
    expect(p.level).toBe(levelFor(1500));
    expect(p.levelProgress).toBeGreaterThanOrEqual(0);
    expect(p.levelProgress).toBeLessThan(1);
  });

  it('refuses what is too dear, already owned, or not open yet', () => {
    const { p } = make();
    expect(p.learn('body1')).toBe(false);
    p.addExp(5000);
    expect(p.learn('body2')).toBe(false);
    expect(p.learn('body1')).toBe(true);
    expect(p.learn('body1')).toBe(false);
    expect(p.learn('body2')).toBe(true);
    // 詠春's skills need the style itself.
    expect(p.learn('wc_chain')).toBe(false);
    p.unlockStyle('wingChun');
    expect(p.learn('wc_chain')).toBe(true);
  });

  it('body skills land on the player at once, and fill the HP they add', () => {
    const { p, player } = make();
    p.addExp(5000);
    const before = player.maxHp;
    p.learn('body1');
    p.learn('fist1');
    expect(player.maxHp).toBe(before + 40);
    expect(player.hp).toBe(player.maxHp);
    expect(player.stats.power).toBeCloseTo(1.1);
  });

  it('survives a save, shrugs off a broken one, and resets', () => {
    const a = make();
    a.p.addExp(3000);
    a.p.unlockStyle('hungGar');
    a.p.learn('hg_reach');
    a.p.learn('body1');
    const b = make();
    b.p.deserialize(JSON.parse(JSON.stringify(a.p.serialize())));
    expect([b.p.exp, b.p.totalExp, b.p.level]).toEqual([a.p.exp, a.p.totalExp, a.p.level]);
    expect(b.p.has('hg_reach') && b.p.isStyleUnlocked('hungGar')).toBe(true);
    expect(b.player.maxHp).toBe(a.player.maxHp);
    b.p.deserialize({ exp: 'x' });
    expect([b.p.exp, b.p.has('body1'), b.p.isStyleUnlocked('hungGar')]).toEqual([0, false, false]);
    a.p.reset();
    expect(a.player.maxHp).toBe(200);
  });

  it('every prerequisite exists and every branch can be started', () => {
    for (const id of SKILL_IDS) {
      const r = SKILLS[id].requires;
      if (r) expect(SKILLS[r].branch).toBe(SKILLS[id].branch);
    }
    for (let i = 1; i < LEVELS.length; i++) expect(LEVELS[i].at).toBeGreaterThan(LEVELS[i - 1].at);
  });
});
