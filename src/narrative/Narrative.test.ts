/**
 * Plays the story headlessly through the public Narrative facade (see
 * test/fakeGame.ts). The side quests with games of their own are in
 * sideQuests.test.ts.
 */
import { describe, expect, it, vi } from 'vitest';
import type { CharacterSpawnDef } from '../core/types';
import { makeGame, quest, talkTo, type Game } from './test/fakeGame';

/** New game straight into free roam, 山雞 talked to, standing in the 後巷 fight. */
async function toAlleyFight(g: Game): Promise<void> {
  await g.narrative.startNewGame();
  await talkTo(g, 'npc_chicken');
  await g.until(() => g.beat() === 'ch1_alley');
  g.goTo('percy_alley');
  await g.until(() => g.combat.active === 'prologue_alley');
}

describe('Narrative (headless playthrough)', () => {
  it('starts a new game in free roam with 山雞 marked', async () => {
    const g = makeGame({ skipIntro: true });
    await g.narrative.startNewGame();
    expect(g.state.mode).toBe('freeRoam');
    expect(g.narrative.getTrackedObjective()?.objectiveZh).toBeTruthy();
    const main = g.narrative.getActiveMarkers().find((m) => m.kind === 'main');
    expect(main?.position).toBe(g.entities.getCharacter('npc_chicken')?.position);
    expect(g.narrative.getActiveMarkers()).toBe(g.narrative.getActiveMarkers());
  });

  it('plays the intro cutscene with the chapter card', async () => {
    const g = makeGame();
    void g.narrative.startNewGame();
    await g.until(() => g.bus.payloads('cutscene:end').length === 1);
    expect(g.titles).toContain('第一章');
    expect(g.state.mode).toBe('freeRoam');
  });

  it('plays chapter 1 end to end: talk, autosave, fight, tutorial, chapter 2', async () => {
    const g = makeGame({ skipIntro: true });
    await toAlleyFight(g);
    expect(g.pendingFight()).toBe('prologue_alley');
    expect(g.toasts).toContain('自動儲存');
    await g.advance(20);
    expect(g.toasts.some((t) => t.includes('輕擊'))).toBe(true);
    g.bus.emit('heat:changed', { heat: 40, maxHeat: 100 });
    expect(g.toasts.some((t) => t.includes('極道必殺技'))).toBe(true);
    g.combat.finish(true);
    await g.until(() => g.beat() === 'ch2_go_typhoon' && g.state.is('freeRoam') && g.combat.randomEnabled);
    expect(quest(g, 'main_ch1')).toBe('completed');
    expect(quest(g, 'main_ch2')).toBe('active');
    expect(quest(g, 'sub_debt')).toBe('available');
    expect(g.bus.payloads('chapter:start')).toEqual([{ chapter: 2, titleZh: expect.any(String) }]);
    expect(g.narrative.getFlag('ch1_done')).toBe(true);
    expect(g.pendingFight()).toBeNull();
    expect(g.state.illegal).toEqual([]);
  });

  it('retries a lost fight from its autosave without replaying the cutscene', async () => {
    const g = makeGame({ skipIntro: true });
    await toAlleyFight(g);
    g.combat.finish(false);
    await g.advance(1);
    expect(g.ctx.save.load()).toBe(true);
    void g.narrative.continueGame();
    await g.until(() => g.combat.active === 'prologue_alley');
    expect(g.combat.started).toEqual(['prologue_alley', 'prologue_alley']);
    const alleyScenes = g.bus.payloads('cutscene:start').filter((p) => p?.cutsceneId === 'ch1_alley');
    expect(alleyScenes).toHaveLength(1);
    g.combat.finish(true);
    await g.until(() => g.beat() === 'ch2_go_typhoon' && g.state.is('freeRoam'));
    expect(g.state.illegal).toEqual([]);
  });

  it('continues a title-screen load into the saved fight', async () => {
    const a = makeGame({ skipIntro: true });
    await toAlleyFight(a);
    const b = makeGame();
    b.restore(a.stored());
    b.state.transition('title');
    expect(b.ctx.save.load()).toBe(true);
    void b.narrative.continueGame();
    await b.until(() => b.combat.active === 'prologue_alley');
    expect(b.bus.payloads('cutscene:start')).toHaveLength(0);
  });

  it('saves at a payphone', async () => {
    const g = makeGame({ skipIntro: true });
    await g.narrative.startNewGame();
    g.interactable('hs_payphone_percy').interact();
    await g.until(() => g.toasts.includes('已儲存') && g.state.is('freeRoam'));
    expect(g.saves).toEqual(['第一章 波斯富街/波斯富街']);
    expect(g.sfx).toContain('save');
  });

  it('opens a stall menu and returns to free roam', async () => {
    const g = makeGame({ skipIntro: true });
    await g.narrative.startNewGame();
    g.interactable('hs_curry_fishball').interact();
    await g.until(() => g.bus.payloads('state:changed').some((p) => p?.to === 'shop') && g.state.is('freeRoam'));
    expect(g.state.illegal).toEqual([]);
  });

  it('skips to a chapter silently', async () => {
    const g = makeGame({ chapter: 3 });
    await g.narrative.startNewGame();
    expect(g.beat()).toBe('ch3_page');
    expect(g.styles.has('wingChun')).toBe(true);
    expect(quest(g, 'main_ch2')).toBe('completed');
    expect(quest(g, 'main_ch3')).toBe('active');
    expect(g.bus.payloads('quest:completed')).toHaveLength(0);
    expect(g.titles).toEqual(['第三章']);
    expect(g.state.mode).toBe('freeRoam');
    expect(g.combat.randomEnabled).toBe(true);
  });

  it('settles 魚蛋佬嘅債 by paying', async () => {
    const g = makeGame({ chapter: 2 });
    await g.narrative.startNewGame();
    expect(g.ctx.inventory.money).toBeGreaterThanOrEqual(2000);
    const before = g.ctx.inventory.money;
    await talkTo(g, 'npc_debtor');
    expect(quest(g, 'sub_debt')).toBe('completed');
    expect(g.ctx.inventory.money).toBe(before - 2000);
    expect(g.narrative.getFlag('debt_done')).toBe(true);
    expect(g.interactable('talk_npc_debtor').isEnabled()).toBe(false);
  });

  it('settles 魚蛋佬嘅債 by fighting the 收數佬', async () => {
    const g = makeGame({ chapter: 2 });
    await g.narrative.startNewGame();
    g.ctx.inventory.spendMoney(g.ctx.inventory.money);
    g.combat.autoWin = true;
    g.interactable('talk_npc_debtor').interact();
    await g.until(() => g.items.get('debt_iou') === 1 && g.state.is('freeRoam'));
    expect(g.combat.started).toEqual(['substory_debt']);
    expect(g.pendingFight()).toBeNull();
    expect(g.toasts).toContain('自動儲存');
    await talkTo(g, 'npc_debtor');
    expect(quest(g, 'sub_debt')).toBe('completed');
    expect(g.items.get('debt_iou')).toBe(0);
    expect(g.ctx.inventory.money).toBe(500);
    expect(g.state.illegal).toEqual([]);
  });

  it('returns 失落嘅BB機 to its owner', async () => {
    const g = makeGame({ chapter: 2 });
    await g.narrative.startNewGame();
    const pickup = g.interactable('hs_lost_pager');
    await talkTo(g, 'npc_pager_owner');
    expect(g.narrative.getActiveMarkers().some((m) => m.kind === 'substory')).toBe(true);
    expect(pickup.isEnabled()).toBe(true);
    pickup.interact();
    await g.until(() => g.items.get('pager_lost') === 1);
    await g.advance(0.5);
    expect(g.narrative.getFlag('pager_picked')).toBe(true);
    expect(pickup.isEnabled()).toBe(false);
    await talkTo(g, 'npc_pager_owner');
    expect(quest(g, 'sub_pager')).toBe('completed');
    expect(g.items.get('pager_lost')).toBe(0);
    expect(g.interactable('talk_npc_pager_owner').isEnabled()).toBe(false);
  });

  it('lets stall keepers and passers-by chatter, throttled', async () => {
    const g = makeGame({ skipIntro: true });
    await g.narrative.startNewGame();
    g.goTo('percy_curry_fishball');
    await g.advance(1);
    expect(g.lines.map((l) => l.text)).toEqual(['咖喱魚蛋，新鮮滾起！']);
    g.entities.spawnCharacter({
      id: 'ped_1', name: '路人', role: 'pedestrian', position: g.player.position.clone(),
    } as unknown as CharacterSpawnDef);
    await g.advance(4);
    expect(g.lines).toHaveLength(1);
    await g.advance(6);
    expect(g.lines.map((l) => l.text)).toEqual(['咖喱魚蛋，新鮮滾起！', '落咁大雨，的士都截唔到。']);
  });

  /** From the start of chapter 3 to standing over 鬼仔輝. */
  async function chapter3(g: Game): Promise<void> {
    for (const [at, next] of [
      ['percy_north', 'ch3_rescue'], ['percy_alley', 'ch3_tiger'], ['percy_north', 'ch3_fai'], ['typhoon_promenade', 'ch4_crossing'],
    ] as const) {
      g.goTo(at);
      await g.until(() => g.beat() === next && g.state.is('freeRoam'));
    }
  }

  async function chapter4(g: Game): Promise<void> {
    g.goTo('sogo_crossing');
    await g.until(() => g.beat() === 'ch4_boss' && g.state.is('freeRoam'));
    g.goTo('sogo_plaza_entry');
    await g.until(() => g.beat() === 'postgame' && g.state.is('freeRoam'));
  }

  it('plays the whole main story through the credits', async () => {
    const g = makeGame({ skipIntro: true });
    g.combat.autoWin = true;
    await toAlleyFight(g);
    await g.until(() => g.beat() === 'ch2_go_typhoon' && g.state.is('freeRoam'));
    g.goTo('typhoon_entry');
    await g.until(() => g.beat() === 'ch2_ambush' && g.state.is('freeRoam'));
    g.goTo('typhoon_promenade');
    await g.until(() => g.beat() === 'ch2_shrimp' && g.state.is('freeRoam'));
    await talkTo(g, 'npc_shrimp');
    await g.until(() => g.beat() === 'ch3_page' && g.state.is('freeRoam'));
    expect(g.styles.has('wingChun')).toBe(true);
    await chapter3(g);
    await chapter4(g);
    expect(g.combat.started).toEqual([
      'prologue_alley', 'typhoon_ambush', 'train_wingchun', 'mole_ambush', 'mole_tiger', 'mole_fai', 'sogo_goons', 'sogo_boss',
    ]);
    expect(g.combat.allies).toEqual(['mole_ambush:npc_chicken', 'sogo_goons:npc_chicken']);
    expect(g.titles).toEqual(['第二章', '第三章', '第四章']);
    expect(g.cards).toEqual(['蝦叔', '笑面虎', '鬼仔輝', '烏鴉', '大佬B']);
    expect(g.bus.payloads('state:changed').some((p) => p?.to === 'credits')).toBe(true);
    for (const body of ['boss_crow', 'boss_fai', 'boss_shrimp']) expect(g.entities.getCharacter(body), body).toBeNull();
    for (const q of ['main_ch1', 'main_ch2', 'main_ch3', 'main_ch4']) expect(quest(g, q), q).toBe('completed');
    expect(g.narrative.getFlag('game_cleared')).toBe(true);
    expect(g.state.illegal).toEqual([]);
  });

  it('remembers what became of 鬼仔輝', async () => {
    for (const [pick, spared] of [[0, true], [1, false]] as const) {
      const g = makeGame({ chapter: 3 });
      g.combat.autoWin = true;
      g.choose(() => pick);
      await g.narrative.startNewGame();
      await chapter3(g);
      expect(g.narrative.getFlag('fai_spared')).toBe(spared);
      const before = g.ctx.inventory.money;
      g.goTo('sogo_crossing');
      await g.until(() => g.beat() === 'ch4_boss' && g.state.is('freeRoam'));
      expect(g.entities.getCharacter('npc_fai') !== null).toBe(spared);
      if (spared) {
        await talkTo(g, 'npc_fai');
        expect(g.items.get('tiger_balm')).toBeGreaterThanOrEqual(2);
        expect(g.interactable('talk_npc_fai').isEnabled()).toBe(false);
      }
      g.goTo('sogo_plaza_entry');
      await g.until(() => g.beat() === 'postgame' && g.state.is('freeRoam'));
      expect(g.ctx.inventory.money - before).toBe(spared ? 0 : 2000);
    }
  });

  it('hands 山雞 to combat and walks him along in chapter 4', async () => {
    const g = makeGame({ chapter: 4 });
    await g.narrative.startNewGame();
    const chicken = g.entities.getCharacter('npc_chicken');
    expect(g.combat.ally).toBe(chicken);
    expect(chicken?.brain).not.toBeNull();
    expect(chicken?.position.distanceTo(g.player.position)).toBeLessThan(2);
    // He never takes the button from whoever you walked up to.
    expect(g.interactable('talk_npc_chicken').priority).toBeLessThan(g.interactable('talk_npc_singer').priority ?? 0);
    // Nor does he stand between two people who are talking.
    const singer = g.entities.getCharacter('npc_singer')!;
    g.player.position.copy(singer.position).setX(singer.position.x + 2);
    chicken!.position.copy(singer.position).setX(singer.position.x + 1);
    await talkTo(g, 'npc_singer');
    expect(chicken!.position.distanceTo(singer.position)).toBeGreaterThan(g.player.position.distanceTo(singer.position));
    g.combat.autoWin = true;
    g.goTo('sogo_crossing');
    await g.until(() => g.beat() === 'ch4_boss' && g.state.is('freeRoam'));
    expect(g.combat.ally).toBeNull();
    expect(g.entities.getCharacter('npc_chicken')?.brain).toBeNull();
  });

  it('skipping a cutscene drops its lines but keeps its choices and consequences', async () => {
    const g = makeGame({ chapter: 3 });
    g.combat.autoWin = true;
    await g.narrative.startNewGame();
    g.holdLines(true);
    const skipTo = async (at: string, next: string): Promise<void> => {
      g.goTo(at);
      await g.until(() => {
        g.skip();
        return g.beat() === next && g.state.is('freeRoam');
      });
    };
    await skipTo('percy_north', 'ch3_rescue');
    const shown = g.lines.length;
    expect(shown).toBeLessThanOrEqual(2);
    await skipTo('percy_alley', 'ch3_tiger');
    expect(g.items.get('tiger_balm')).toBe(1);
    await skipTo('percy_north', 'ch3_fai');
    await skipTo('typhoon_promenade', 'ch4_crossing');
    expect(g.lines.filter((l) => l.choices)).toHaveLength(1);
    expect(g.narrative.getFlag('fai_spared')).toBe(true);
    expect(g.state.illegal).toEqual([]);
  });

  it('shoots 陳導嘅 last scene', async () => {
    const g = makeGame({ chapter: 2 });
    g.combat.autoWin = true;
    await g.narrative.startNewGame();
    g.interactable('talk_npc_director').interact();
    await g.until(() => quest(g, 'sub_film') === 'completed' && g.state.is('freeRoam'));
    expect(g.combat.started).toEqual(['substory_film']);
    await talkTo(g, 'npc_director');
    expect(g.state.illegal).toEqual([]);
  });

  it('learns 洪拳 from 魚蛋嬸, who then goes back to selling fishballs', async () => {
    const g = makeGame({ chapter: 3 });
    g.combat.autoWin = true;
    await g.narrative.startNewGame();
    const stall = g.interactable('hs_curry_fishball');
    stall.interact();
    await g.until(() => g.combat.active === 'train_hunggar');
    expect(g.entities.getCharacter('npc_auntie')).toBeNull();
    await g.until(() => quest(g, 'sub_hunggar') === 'completed' && g.state.is('freeRoam'));
    expect(g.styles.has('hungGar')).toBe(true);
    expect(g.entities.getCharacter('npc_auntie')).not.toBeNull();
    stall.interact();
    await g.until(() => g.bus.payloads('state:changed').some((p) => p?.to === 'shop') && g.state.is('freeRoam'));
    expect(g.state.illegal).toEqual([]);
  });

  it('sings with 莉莉 until it is good enough, and again for fun', async () => {
    const g = makeGame({ chapter: 3 });
    await g.narrative.startNewGame();
    const sing = async (score: number): Promise<void> => {
      g.songScore(score);
      const n = g.saves.length;
      g.interactable('talk_npc_singer').interact();
      await g.until(() => g.saves.length > n && g.state.is('freeRoam'));
    };
    await sing(30);
    expect(quest(g, 'sub_karaoke')).toBe('active');
    const before = g.ctx.inventory.money;
    await sing(95);
    expect(quest(g, 'sub_karaoke')).toBe('completed');
    expect(g.ctx.inventory.money).toBe(before + 800);
    await sing(70);
    expect(g.ctx.inventory.money).toBe(before + 900);
    expect(g.narrative.getFlag('karaoke_best')).toBe(95);
  });

  it('山雞 dances behind the singers, not in front of the camera', async () => {
    const g = makeGame({ chapter: 4 });
    await g.narrative.startNewGame();
    const stage: number[] = [];
    vi.spyOn(g.ctx.ui, 'playKaraoke').mockImplementationOnce(async () => {
      const at = g.ctx.world.getLocation('percy_karaoke');
      for (const id of ['npc_chicken', 'npc_singer']) {
        const p = g.ctx.entities.getCharacter(id)!.position;
        stage.push((p.x - at.position.x) * Math.sin(at.yaw) + (p.z - at.position.z) * Math.cos(at.yaw));
      }
      return { score: 95, perfect: 1, good: 0, miss: 0, maxCombo: 1 };
    });
    g.interactable('talk_npc_singer').interact();
    await g.until(() => stage.length > 0);
    expect(stage[0]!).toBeLessThan(stage[1]! - 0.3);
  });

  it('takes a taxi across the district for a fare', async () => {
    const g = makeGame({ skipIntro: true });
    await g.narrative.startNewGame();
    const before = g.ctx.inventory.money;
    g.interactable('hs_taxi_percy').interact();
    await g.until(() => g.player.position.x === -20.5 && g.state.is('freeRoam'));
    expect(g.ctx.inventory.money).toBeLessThan(before);
    g.ctx.inventory.spendMoney(g.ctx.inventory.money);
    g.interactable('hs_taxi_percy').interact();
    await g.advance(3);
    expect(g.player.position.x).toBe(-20.5);
    expect(g.state.illegal).toEqual([]);
  });

  it('picks a three-chapter save up where it left off', async () => {
    const old = {
      narrative: {
        v: 1, beat: 'ch3_boss', pendingFight: 'sogo_boss', flags: { ch1_done: true, ch2_done: true, random_on: true, substories_unlocked: true },
        quests: {
          main_ch1: { status: 'completed', stage: 'clear' }, main_ch2: { status: 'completed', stage: 'pier' },
          main_ch3: { status: 'active', stage: 'plaza' }, sub_debt: { status: 'completed', stage: 'iou' },
        },
      },
    };
    const g = makeGame();
    g.restore(JSON.stringify(old));
    g.state.transition('title');
    expect(g.ctx.save.load()).toBe(true);
    void g.narrative.continueGame();
    await g.until(() => g.combat.active === 'sogo_boss');
    expect(quest(g, 'main_ch3')).toBe('completed');
    expect(quest(g, 'main_ch4')).toBe('active');
    expect(quest(g, 'sub_debt')).toBe('completed');
    expect(quest(g, 'sub_hunggar')).toBe('available');
    expect(g.styles.has('wingChun')).toBe(true);
  });
});
