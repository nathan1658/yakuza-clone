import { describe, expect, it } from 'vitest';
import { StoryState } from './StoryState';

describe('StoryState (narrative saveable)', () => {
  it('round-trips through JSON', () => {
    const a = new StoryState();
    a.beat = 'ch2_ambush';
    a.pendingFight = 'typhoon_ambush';
    a.setFlag('pager_picked', true);
    a.setFlag('debt_route', 'fought');
    a.setFlag('count', 3);
    a.quests.complete('main_ch1');
    a.quests.start('main_ch2', 'promenade');
    for (const q of ['sub_debt', 'sub_pager', 'sub_film', 'sub_delivery', 'sub_cat'] as const) a.quests.unlock(q);

    const b = new StoryState();
    b.deserialize(JSON.parse(JSON.stringify(a.serialize())));
    expect(b.serialize()).toEqual(a.serialize());
  });

  it('unlocks side stories written after the save was, and leaves the rest alone', () => {
    const old = new StoryState();
    old.beat = 'ch4_crossing';
    old.quests.complete('sub_debt');
    old.quests.start('sub_film');
    const s = new StoryState();
    s.deserialize(JSON.parse(JSON.stringify(old.serialize())));
    expect(s.quests.status('sub_debt')).toBe('completed');
    expect(s.quests.status('sub_film')).toBe('active');
    for (const q of ['sub_delivery', 'sub_cat', 'sub_tail', 'sub_dice', 'sub_photo', 'sub_ring'] as const) expect(s.quests.status(q)).toBe('available');
    old.beat = 'ch1_alley';
    s.deserialize(JSON.parse(JSON.stringify(old.serialize())));
    expect(s.quests.status('sub_cat')).toBe('locked');
  });

  it('falls back to new-game values for invalid data', () => {
    const s = new StoryState();
    s.deserialize({ v: 1, beat: 'ch9_nowhere', pendingFight: 'random_street', flags: { ok: true, bad: { x: 1 }, nan: NaN } });
    expect(s.beat).toBe('ch1_meet_chicken');
    expect(s.pendingFight).toBeNull();
    expect(s.getFlag('ok')).toBe(true);
    expect(s.getFlag('bad')).toBeUndefined();
    expect(s.getFlag('nan')).toBeUndefined();
    expect(s.quests.status('main_ch1')).toBe('active');

    s.setFlag('x', true);
    s.deserialize({ v: 9, beat: 'postgame' });
    expect(s.beat).toBe('ch1_meet_chicken');
    expect(s.getFlag('x')).toBeUndefined();
    s.deserialize(null);
    expect(s.serialize().flags).toEqual({});
  });

  it('carries a version 1 save over to the matching beat', () => {
    const s = new StoryState();
    s.deserialize({
      v: 1, beat: 'ch3_crossing', pendingFight: 'sogo_goons', flags: { ch1_done: true },
      quests: { main_ch1: { status: 'completed', stage: 'clear' }, main_ch3: { status: 'active', stage: 'to_sogo' } },
    });
    expect(s.beat).toBe('ch3_page');
    expect(s.pendingFight).toBeNull();
    expect(s.getFlag('ch2_done')).toBe(true);
    expect(s.quests.status('main_ch2')).toBe('completed');
    expect(s.quests.isActive('main_ch3', 'chicken_page')).toBe(true);
    expect(s.quests.status('main_ch4')).toBe('locked');
    expect(s.quests.status('sub_karaoke')).toBe('available');
  });

  it('a version 1 save from the post-game stays there with every chapter done', () => {
    const s = new StoryState();
    s.deserialize({ v: 1, beat: 'postgame', pendingFight: null, flags: { game_cleared: true }, quests: {} });
    expect(s.beat).toBe('postgame');
    for (const q of ['main_ch1', 'main_ch2', 'main_ch3', 'main_ch4'] as const) expect(s.quests.status(q), q).toBe('completed');
  });

  it('reset() clears everything', () => {
    const s = new StoryState();
    s.beat = 'postgame';
    s.setFlag('game_cleared', true);
    s.quests.complete('main_ch1');
    s.reset();
    expect(s.beat).toBe('ch1_meet_chicken');
    expect(s.getFlag('game_cleared')).toBeUndefined();
    expect(s.quests.status('main_ch1')).toBe('active');
  });
});
