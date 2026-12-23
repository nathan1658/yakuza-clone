/** The side quests with games of their own, played headlessly (see test/fakeGame.ts). */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { isWalkableXZ } from '../world/data/walkable';
import { CAT_HOME, CAT_SPOTS, catPath } from './scripts/cat';
import { HEAT_SEC, SPILL_SEC } from './scripts/delivery';
import { PHOTO_SPOTS, photoFee } from './scripts/photo';
import { TAIL_LOOKS, TAIL_ROUTE } from './runtime/Tail';
import { loc, makeGame, quest, talkTo, type Game } from './test/fakeGame';

const v = (x: number, z: number): Vector3 => new Vector3(x, 0, z);

/** The first spot between two points of the real street plan nobody could stand on. */
function blockedOn(a: Vector3, b: Vector3): string | null {
  const n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.25));
  for (let i = 0; i <= n; i++) {
    const p = a.clone().lerp(b, i / n);
    if (!isWalkableXZ(p.x, p.z)) return `${p.x.toFixed(1)},${p.z.toFixed(1)}`;
  }
  return null;
}

async function chapter(n: number): Promise<Game> {
  const g = makeGame({ chapter: n });
  await g.narrative.startNewGame();
  return g;
}

/** Use a stall's prompt and wait until whatever it led to is over (or `until` holds). */
async function counter(g: Game, id: string, until: () => boolean = () => g.state.is('freeRoam') && g.combat.randomEnabled): Promise<void> {
  g.interactable(id).interact();
  await g.until(until);
}

const taskMarkers = (g: Game) => g.narrative.getActiveMarkers().filter((m) => m.kind === 'task');
const saying = (g: Game, text: string) => g.lines.some((l) => l.text.includes(text));
const pick = (...texts: string[]) => (view: { choices?: Array<{ text: string }> }): number => {
  const i = view.choices?.findIndex((c) => texts.some((t) => c.text.includes(t))) ?? -1;
  return Math.max(0, i);
};

/** Walk the player towards `to` at `speed` until `stop`, in the game's own time steps. */
async function walk(g: Game, to: () => Vector3, speed: number, stop: () => boolean, dt = 0.25, maxSteps = 2000): Promise<void> {
  for (let i = 0; i < maxSteps && !stop(); i++) {
    const d = to().clone().sub(g.player.position).setY(0);
    g.player.position.add(d.length() > speed * dt ? d.setLength(speed * dt) : d);
    await g.step();
  }
}

describe('冰室外賣', () => {
  it('is delivered hot by someone who runs, in any order', async () => {
    const g = await chapter(2);
    await counter(g, 'hs_cha_chaan_teng', () => g.task() !== null);
    expect(g.carrying()).toBe('takeaway');
    expect(taskMarkers(g)).toHaveLength(3);
    expect(g.interactable('hs_payphone_percy').isEnabled()).toBe(false);
    expect(g.interactable('talk_npc_director').isEnabled()).toBe(false);
    for (const npc of ['npc_director', 'npc_newsstand', 'npc_debtor']) {
      const left = taskMarkers(g).length;
      const at = g.entities.getCharacter(npc)!.position;
      await walk(g, () => at, 9, () => taskMarkers(g).length < left);
      expect(taskMarkers(g)).toHaveLength(left - 1);
    }
    await g.until(() => quest(g, 'sub_delivery') === 'completed' && g.state.is('freeRoam'));
    expect(g.carrying()).toBeNull();
    expect(g.task()).toBeNull();
    expect(saying(g, '三份都熱辣辣')).toBe(true);
    expect(g.items.get('milk_tea')).toBe(2);
    // Nothing more to say: the menu opens straight away from now on.
    g.interactable('hs_cha_chaan_teng').interact();
    await g.advance(1);
    expect(g.shops).toEqual(['shop_cha_chaan_teng']);
  });

  it('goes cold standing about, and can be tried again', async () => {
    const g = await chapter(2);
    let tries = 0;
    g.choose((view) => (view.choices?.some((c) => c.text.includes('整過')) ? (tries++ === 0 ? 0 : 1) : pick('我幫你送')(view)));
    await counter(g, 'hs_cha_chaan_teng', () => g.task() !== null);
    await g.advance(HEAT_SEC + 2);
    await g.until(() => g.task() !== null && g.carrying() === 'takeaway');
    expect(tries).toBe(1);
    await g.advance(HEAT_SEC + 2);
    await g.until(() => g.combat.randomEnabled);
    expect(quest(g, 'sub_delivery')).toBe('active');
    expect(g.carrying()).toBeNull();
  });

  it('spills when he runs into someone, not when he brushes past', async () => {
    const g = await chapter(2);
    await counter(g, 'hs_cha_chaan_teng', () => g.task() !== null);
    const lost = async (speed: number): Promise<number> => {
      const before = g.task()!.timeSec!;
      g.bystander(g.player.position.clone());
      g.player.position.x += speed * 0.25;
      await g.step();
      return before - g.task()!.timeSec!;
    };
    expect(await lost(4)).toBeCloseTo(0.25);
    expect(await lost(7.5)).toBeCloseTo(0.25 + SPILL_SEC);
  });

  it('stops at once when the game is loaded', async () => {
    const g = await chapter(2);
    g.goTo('percy_payphone');
    g.interactable('hs_payphone_percy').interact();
    await g.until(() => g.stored() !== null && g.state.is('freeRoam'));
    await counter(g, 'hs_cha_chaan_teng', () => g.task() !== null);
    g.ctx.save.load();
    void g.narrative.continueGame();
    await g.advance(1);
    expect(g.task()).toBeNull();
    expect(g.carrying()).toBeNull();
    expect(taskMarkers(g)).toHaveLength(0);
    expect(g.interactable('hs_payphone_percy').isEnabled()).toBe(true);
  });
});

describe('波子失蹤記', () => {
  /** Ask 伯伯, then scare 波子 off the tram street. */
  async function hunting(): Promise<{ g: Game; cat: () => Vector3 }> {
    const g = await chapter(2);
    g.goTo('hennessy_newsstand');
    await counter(g, 'hs_newsstand');
    expect(g.items.get('cat_treat')).toBe(1);
    await g.advance(1);
    const cat = () => g.cats.get('cat_bozi')!.position;
    expect(g.narrative.getActiveMarkers().some((m) => m.id === 'sub_cat' && m.position === cat())).toBe(true);
    await walk(g, cat, 4.5, () => saying(g, '電車叮叮'));
    await g.until(() => !g.cats.get('cat_bozi')!.moving);
    expect(cat().distanceTo(CAT_SPOTS[1].at)).toBeLessThan(0.1);
    return { g, cat };
  }

  it('bolts from anyone who runs, and comes home with anyone who does not', async () => {
    const { g, cat } = await hunting();
    g.dt(0.1);
    g.player.teleport(cat().clone().add(v(0, 14)));
    await g.step();
    await walk(g, cat, 7.5, () => saying(g, '嚇親走咗'), 0.1);
    await g.until(() => !g.cats.get('cat_bozi')!.moving);
    expect(cat().distanceTo(CAT_SPOTS[2].at)).toBeLessThan(0.1);
    expect(g.interactable('cat_feed').isEnabled()).toBe(true);

    // A few steps, a wait, a few steps.
    g.player.teleport(cat().clone().add(v(12, 0)));
    await g.step();
    while (cat().distanceTo(g.player.position) > 1.6) {
      const from = g.player.position.clone();
      await walk(g, cat, 4.5, () => from.distanceTo(g.player.position) > 1.8 || cat().distanceTo(g.player.position) < 1.6, 0.1);
      await g.advance(1.5);
    }
    expect(g.interactable('cat_feed').isEnabled()).toBe(true);
    g.interactable('cat_feed').interact();
    await g.step();
    expect(g.items.get('cat_treat')).toBe(0);
    expect(g.narrative.getActiveMarkers().some((m) => m.id === 'sub_npc_newsstand')).toBe(true);

    // At his heels all the way, and beside him after a taxi ride.
    await walk(g, () => v(-70, -59), 4.5, () => g.player.position.distanceTo(v(-70, -59)) < 0.2, 0.1);
    await g.advance(2);
    expect(cat().distanceTo(g.player.position)).toBeLessThan(3.2);
    g.goTo('hennessy_newsstand');
    await g.advance(1);
    expect(cat().distanceTo(g.player.position)).toBeLessThan(4);
    await counter(g, 'hs_newsstand');
    expect(quest(g, 'sub_cat')).toBe('completed');
    await g.advance(8);
    expect(cat().distanceTo(CAT_HOME)).toBeLessThan(0.2);
    expect(g.interactable('cat_pet').isEnabled()).toBe(true);
    g.interactable('cat_pet').interact();
    expect(saying(g, '咕嚕')).toBe(true);
  });

  it('is found where he was after a load', async () => {
    const { g, cat } = await hunting();
    g.goTo('percy_payphone');
    g.interactable('hs_payphone_percy').interact();
    await g.until(() => g.state.is('freeRoam') && g.stored() !== null);
    g.ctx.save.load();
    void g.narrative.continueGame();
    await g.advance(1);
    expect(cat().distanceTo(CAT_SPOTS[1].at)).toBeLessThan(0.1);
    expect(g.cats.size).toBe(1);
  });

  it('only ever runs over open ground', () => {
    const ways = [catPath(0, 1), catPath(1, 2), [CAT_SPOTS[2].at, ...catPath(2, 1)]];
    let from = CAT_SPOTS[0].at;
    for (const way of ways) for (const to of way) {
      expect(blockedOn(from, to), `${from.toArray()} → ${to.toArray()}`).toBeNull();
      from = to;
    }
    expect(blockedOn(CAT_HOME, CAT_HOME)).toBeNull();
  });
});

describe('老公去咗邊', () => {
  async function following(): Promise<{ g: Game; him: () => Vector3 }> {
    const g = await chapter(3);
    g.dt(0.1);
    g.choose(pick('跟吓佢'));
    g.interactable('talk_npc_laundry').interact();
    await g.until(() => g.task() !== null);
    return { g, him: () => g.entities.getCharacter('tail_target')!.position };
  }

  /** Follow at a distance; `freeze` stands still whenever he stops. */
  async function follow(g: Game, him: () => Vector3, freeze: boolean): Promise<void> {
    await walk(g, () => {
      const stopped = /停低|擰轉/.test(g.task()?.hintZh ?? '');
      const near = g.player.position.distanceTo(him()) < 11;
      return (stopped && freeze) || (near && freeze) ? g.player.position : him();
    }, freeze ? 4.5 : 2.6, () => g.task() === null, 0.1, 1500);
  }

  it('leads to the dance floor for someone who stands still when he looks', async () => {
    const { g, him } = await following();
    expect(taskMarkers(g)[0].position).toBe(him());
    await follow(g, him, true);
    await g.until(() => g.state.is('freeRoam') && g.combat.randomEnabled);
    expect(saying(g, 'cha-cha-cha')).toBe(true);
    expect(g.entities.getCharacter('tail_target')).toBeNull();
    expect(g.narrative.getQuests().find((q) => q.id === 'sub_tail')?.objectiveZh).toContain('玲姐');
    g.choose(pick('跳舞鞋'));
    await talkTo(g, 'npc_laundry');
    await g.until(() => g.combat.randomEnabled);
    expect(quest(g, 'sub_tail')).toBe('completed');
    // And that is where they are to be found from now on.
    expect(g.entities.getCharacter('npc_laundry')!.position.distanceTo(loc('typhoon_dance').position)).toBeLessThan(1);
    expect(g.entities.getCharacter('npc_bing')).not.toBeNull();
    expect(g.interactable('talk_npc_laundry').isEnabled()).toBe(true);
  });

  it('is over as soon as he has seen somebody walking behind him', async () => {
    const { g, him } = await following();
    g.choose(pick('今晚算數'));
    await follow(g, him, false);
    await g.until(() => g.combat.randomEnabled);
    expect(saying(g, '俾佢見到')).toBe(true);
    expect(quest(g, 'sub_tail')).toBe('active');
    expect(g.interactable('talk_npc_laundry').isEnabled()).toBe(true);
  });

  it('loses him when left behind, and starts again from the shop', async () => {
    const { g } = await following();
    let asked = 0;
    g.choose((view) => (view.choices?.some((c) => c.text.includes('跟過')) && asked++ > 0 ? 1 : 0));
    await g.advance(24);
    await g.until(() => asked === 1 && g.task() !== null);
    expect(saying(g, '跟甩咗')).toBe(true);
    expect(g.player.position.distanceTo(loc('percy_laundry').position)).toBeLessThan(2);
  });

  it('walks a route clear of walls, and looks round before he gets there', () => {
    const way = TAIL_ROUTE.map(([x, z]) => v(x, z));
    let length = 0;
    way.slice(1).forEach((to, i) => {
      expect(blockedOn(way[i], to), `${way[i].toArray()} → ${to.toArray()}`).toBeNull();
      length += way[i].distanceTo(to);
    });
    expect(TAIL_LOOKS.at(-1)).toBeLessThan(length - 5);
  });
});

describe('十賭九騙', () => {
  it('ends in a fight once the hand is caught, and an honest table afterwards', async () => {
    const g = await chapter(3);
    const before = g.ctx.inventory.money;
    g.diceNight({ net: -100, rounds: 2, caught: false });
    await talkTo(g, 'npc_dicer');
    await g.until(() => g.combat.randomEnabled);
    expect(g.tables[0]).toEqual({ purse: before, chip: 50, cheatsFrom: 3 });
    expect(g.ctx.inventory.money).toBe(before - 100);
    expect(quest(g, 'sub_dice')).toBe('active');

    g.diceNight({ net: 0, rounds: 4, caught: true });
    g.interactable('talk_npc_dicer').interact();
    await g.until(() => g.combat.active === 'substory_dice');
    expect(g.pendingFight()).toBe('substory_dice');
    g.combat.finish(true);
    await g.until(() => quest(g, 'sub_dice') === 'completed' && g.combat.randomEnabled);
    expect(g.ctx.inventory.money).toBe(before - 100 + 800);

    g.diceNight({ net: 150, rounds: 5, caught: false });
    await talkTo(g, 'npc_dicer');
    await g.until(() => g.combat.randomEnabled);
    expect(g.tables.at(-1)?.cheatsFrom).toBeNull();
    expect(g.ctx.inventory.money).toBe(before - 100 + 800 + 150);
  });

  it('turns away an empty pocket', async () => {
    const g = await chapter(3);
    g.ctx.inventory.spendMoney(g.ctx.inventory.money);
    await talkTo(g, 'npc_dicer');
    await g.until(() => g.combat.randomEnabled);
    expect(g.tables).toHaveLength(0);
    expect(saying(g, '五十蚊都冇')).toBe(true);
  });

  it('a lost fight picks up at the fight', async () => {
    const g = await chapter(3);
    g.diceNight({ net: 0, rounds: 3, caught: true });
    g.interactable('talk_npc_dicer').interact();
    await g.until(() => g.combat.active === 'substory_dice');
    g.combat.finish(false);
    await g.advance(1);
    g.ctx.save.load();
    void g.narrative.continueGame();
    await g.until(() => g.combat.active === 'substory_dice');
    g.combat.finish(true);
    await g.until(() => quest(g, 'sub_dice') === 'completed');
    expect(g.tables).toHaveLength(1);
  });
});

describe('影低霓虹', () => {
  it('keeps the good pictures, wants the bad ones again, and pays by the total', async () => {
    const g = await chapter(4);
    const before = g.ctx.inventory.money;
    await talkTo(g, 'npc_photographer');
    expect(g.items.get('old_camera')).toBe(1);
    await g.advance(1);
    const spots = () => g.narrative.getActiveMarkers().filter((m) => m.id.startsWith('sub_photo_'));
    expect(spots()).toHaveLength(3);
    const shoot = async (id: string, score: number | null): Promise<void> => {
      g.photoScore(score);
      expect(g.interactable(id).isEnabled()).toBe(true);
      g.interactable(id).interact();
      await g.until(() => g.state.is('freeRoam') && g.combat.randomEnabled);
    };
    await shoot('photo_sogo', 30);
    await shoot('photo_sogo', null);
    expect(spots()).toHaveLength(3);
    await shoot('photo_sogo', 90);
    expect(spots()).toHaveLength(2);
    expect(g.interactable('photo_sogo').isEnabled()).toBe(false);
    await shoot('photo_tram', 70);
    await shoot('photo_junk', 80);
    expect(spots()).toHaveLength(0);
    await talkTo(g, 'npc_photographer');
    await g.until(() => g.combat.randomEnabled);
    expect(quest(g, 'sub_photo')).toBe('completed');
    expect(g.ctx.inventory.money).toBe(before + photoFee(240));
    expect(g.items.get('old_camera')).toBe(1);
  });

  it('is taken from open ground, of something that is there', async () => {
    const g = makeGame();
    for (const s of PHOTO_SPOTS) {
      expect(blockedOn(s.stand, s.stand), s.id).toBeNull();
      const subject = s.subject(g.ctx as never);
      expect(subject.at(), s.id).not.toBeNull();
    }
  });

  it('pays more for better pictures', () => {
    expect([165, 230, 285].map(photoFee)).toEqual([600, 1000, 1500]);
  });
});

describe('海旁擂台', () => {
  it('fills the ringside, crowns a new champion, and lets him defend the title', async () => {
    const g = await chapter(4);
    const before = g.ctx.inventory.money;
    const fans = () => g.entities.getCharacters({}).filter((c) => c.displayName === '觀眾').length;
    expect(g.entities.getCharacter('npc_tai')).not.toBeNull();
    g.interactable('talk_npc_promoter').interact();
    await g.until(() => g.combat.active === 'substory_ring');
    expect(fans()).toBeGreaterThan(6);
    expect(g.entities.getCharacter('npc_tai')).toBeNull();
    expect(g.cards).toContain('鐵膝阿泰');
    g.combat.finish(true);
    await g.until(() => quest(g, 'sub_ring') === 'completed' && g.combat.randomEnabled);
    expect(g.ctx.inventory.money).toBe(before + 3000);
    expect(fans()).toBe(0);
    expect(g.entities.getCharacter('ring_tai')).toBeNull();
    expect(g.entities.getCharacter('boss_tai')).toBeNull();
    expect(g.entities.getCharacter('npc_tai')).not.toBeNull();

    g.interactable('talk_npc_promoter').interact();
    await g.until(() => g.combat.active === 'substory_ring');
    g.combat.finish(true);
    await g.until(() => g.state.is('freeRoam') && g.combat.randomEnabled);
    expect(g.ctx.inventory.money).toBe(before + 3000 + 800);
    expect(g.cards.filter((c) => c === '鐵膝阿泰')).toHaveLength(1);
    expect(g.state.illegal).toEqual([]);
  });

  it('comes back to an empty ringside filled again after a lost bout', async () => {
    const g = await chapter(4);
    g.interactable('talk_npc_promoter').interact();
    await g.until(() => g.combat.active === 'substory_ring');
    g.combat.finish(false);
    await g.advance(1);
    g.ctx.save.load();
    void g.narrative.continueGame();
    await g.until(() => g.combat.active === 'substory_ring');
    await g.advance(1);
    expect(g.entities.getCharacters({}).filter((c) => c.displayName === '觀眾').length).toBeGreaterThan(6);
    g.combat.finish(true);
    await g.until(() => quest(g, 'sub_ring') === 'completed' && g.combat.randomEnabled);
    expect(g.entities.getCharacter('npc_tai')).not.toBeNull();
  });
});
