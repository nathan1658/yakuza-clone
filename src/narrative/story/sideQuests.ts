/**
 * What the side stories do beyond talking: fights, games, jobs. Each flow is
 * one story task, started by the end tag of a conversation, and leaves its
 * quest where a reload can pick it up again.
 */
import {
  PHOTO_PASS, type DiceResult, type EncounterId, type ICharacter, type KaraokeResult, type LocationId, type PhotoResult, type ShopId,
} from '../../core/types';
import { CHAMPION_ID, diceGame, duet, photoShot } from '../cutscene/sideScenes';
import { openShop, saveGame } from '../runtime/Converse';
import { Delivery } from '../runtime/Delivery';
import { giveItem, giveMoney } from '../runtime/Env';
import { anchor, yawTo } from '../runtime/place';
import { Tail } from '../runtime/Tail';
import { HOT_AT, WARM_AT } from '../scripts/delivery';
import type { DialogueId } from '../scripts/index';
import { KARAOKE_GREAT_AT, KARAOKE_PASS } from '../scripts/karaoke';
import { npcDef, spawnDefOf } from '../scripts/npcs';
import { PHOTO_LINES, PHOTO_SPOTS, photoFee, type PhotoSpot } from '../scripts/photo';
import { AUTOSAVE_TOAST, type Run } from './Run';

type Flow = (r: Run) => Promise<void>;

/** Someone leaves his place for as long as this takes (his placement has `unless: flag`). */
async function steppedOut(r: Run, flag: OutFlag, during: () => Promise<void>): Promise<void> {
  const { story } = r.rt;
  story.setFlag(flag, true);
  r.changed();
  try {
    await during();
  } finally {
    if (r.alive()) story.setFlag(flag, false);
  }
}

/** Set only while a flow runs, so a load clears them. */
export const OUT_FLAGS = ['auntie_out', 'ring_on'] as const;
type OutFlag = (typeof OUT_FLAGS)[number];

/** 收數佬 turn up after 魚蛋佬 refuses to pay; beating them wins the IOU. */
async function debtFight(r: Run): Promise<void> {
  if (!(await r.sceneThenFight('debt_collectors', 'substory_debt'))) return;
  r.afterFight('substory_debt');
  giveItem(r.rt.ctx, 'debt_iou');
  r.rt.story.quests.advance('sub_debt', 'iou');
  saveGame(r.rt, AUTOSAVE_TOAST);
}

/** 陳導's last fight scene. */
async function filmFight(r: Run): Promise<void> {
  if (!(await r.sceneThenFight('film_action', 'substory_film'))) return;
  if (await r.scene('film_after')) saveGame(r.rt, AUTOSAVE_TOAST);
}

/** 魚蛋嬸 leaves her stall for as long as the bout takes. */
async function auntieFight(r: Run): Promise<void> {
  await steppedOut(r, 'auntie_out', async () => {
    if (!(await r.sceneThenFight('hunggar_spar', 'train_hunggar'))) return;
    if (await r.scene('hunggar_after')) saveGame(r.rt, AUTOSAVE_TOAST);
  });
}

/** Which way 莉莉 takes it. */
export function karaokeVerdict(score: number, done: boolean): DialogueId {
  if (score < KARAOKE_PASS) return 'karaoke_bad';
  if (done) return 'karaoke_encore';
  return score >= KARAOKE_GREAT_AT ? 'karaoke_great' : 'karaoke_good';
}

async function sing(r: Run): Promise<void> {
  const { story } = r.rt;
  let result: KaraokeResult | null = null;
  await r.perform('karaoke', async (k) => {
    result = await duet(k);
  });
  const score = (result as KaraokeResult | null)?.score;
  if (score === undefined || !r.alive()) return;
  story.setFlag('karaoke_best', Math.max(score, Number(story.getFlag('karaoke_best') ?? 0)));
  await r.talk(karaokeVerdict(score, story.quests.status('sub_karaoke') === 'completed'), 'npc_singer');
  if (r.alive()) saveGame(r.rt, AUTOSAVE_TOAST);
}

/** Black, and he is back where the job starts. */
function backTo(r: Run, id: string, at: LocationId, ahead: number): Promise<boolean> {
  return r.perform(id, async (k) => {
    await k.fade(true, 0.45);
    const a = anchor(k.ctx, at);
    const f = { x: Math.sin(a.yaw) * ahead, z: Math.cos(a.yaw) * ahead };
    k.place(k.player, a.position.set(a.position.x + f.x, 0, a.position.z + f.z), at === 'percy_laundry' ? Math.PI : a.yaw);
    await k.wait(0.3);
  });
}

/** Three orders against the clock, as often as it takes. */
async function deliver(r: Run): Promise<void> {
  for (;;) {
    const result = await r.job((npcs) => new Delivery(r.rt, npcs));
    if (result === null) return;
    if (result !== 'cold') {
      const id = result.heat >= HOT_AT ? 'delivery_hot' : result.heat >= WARM_AT ? 'delivery_warm' : 'delivery_cool';
      await r.talk(id, null);
      if (r.alive()) saveGame(r.rt, AUTOSAVE_TOAST);
      return;
    }
    if ((await r.talk('delivery_failed', null)) !== 'retry' || !r.alive()) return;
    if (!(await backTo(r, 'delivery_retry', 'percy_cha_chaan_teng', 2))) return;
  }
}

/** 阿炳 is out of the door before the lights are back up. */
async function follow(r: Run): Promise<void> {
  for (;;) {
    if (!(await backTo(r, 'tail_start', 'percy_laundry', 1.4))) return;
    const result = await r.job(() => new Tail(r.rt));
    if (result === null) return;
    if (result === 'arrived') {
      if (await r.scene('tail_reveal')) saveGame(r.rt, AUTOSAVE_TOAST);
      return;
    }
    if ((await r.talk(result === 'lost' ? 'tail_lost' : 'tail_seen', null)) !== 'retry' || !r.alive()) return;
  }
}

/** Last look at who all the fuss was about. */
async function catHome(r: Run): Promise<void> {
  if (await r.scene('cat_home')) saveGame(r.rt, AUTOSAVE_TOAST);
}

/** 玲姐 shuts the shop early, for once. */
async function offToDance(r: Run): Promise<void> {
  const done = await r.perform('tail_dance', async (k) => {
    await k.fade(true, 0.7);
    r.rt.story.setFlag('tail_dance', true);
    await k.wait(0.6);
  });
  if (!done) return;
  r.rt.ctx.ui.showSubtitle('玲姐拉低咗閘，著住對舊跳舞鞋，行咗去海旁。', '', 5);
  saveGame(r.rt, AUTOSAVE_TOAST);
}

const DICE_CHIP = 50;
/** Two honest rounds to warm him up; then the hand goes to the sleeve. */
const CHEATS_FROM = 3;

async function dice(r: Run): Promise<void> {
  const { ctx, story } = r.rt;
  const honest = Boolean(story.getFlag('dice_done'));
  const purse = ctx.inventory.money;
  if (purse < DICE_CHIP) {
    await r.talk('dice_broke', 'npc_dicer');
    return;
  }
  let result: DiceResult | null = null;
  await r.perform('dice', async (k) => {
    result = await diceGame(k, { purse, chip: DICE_CHIP, cheatsFrom: honest ? null : CHEATS_FROM });
  });
  const played = result as DiceResult | null;
  if (!played || !r.alive()) return;
  if (played.net > 0) giveMoney(ctx, played.net);
  if (played.net < 0) ctx.inventory.spendMoney(-played.net);
  if (played.caught) return minders(r);
  if (!honest && played.rounds > 0) await r.talk('dice_left', null);
  if (r.alive() && played.rounds > 0) saveGame(r.rt, AUTOSAVE_TOAST);
}

/** Caught with the die in his hand: his two friends would like a word. */
async function minders(r: Run): Promise<void> {
  if (!(await r.sceneThenFight('dice_caught', 'substory_dice'))) return;
  if (await r.scene('dice_after')) saveGame(r.rt, AUTOSAVE_TOAST);
}

/** One picture. Good enough for the magazine and it stays in the camera; the third sends him back to 阿樂. */
export async function takePhoto(r: Run, spot: PhotoSpot): Promise<void> {
  const { ctx, story } = r.rt;
  let shot: PhotoResult | null = null;
  await r.perform(spot.id, async (k) => {
    shot = await photoShot(k, spot.stand, spot.subject(ctx));
  });
  const taken = shot as PhotoResult | null;
  if (!taken || !r.alive()) return;
  if (taken.score < PHOTO_PASS) {
    ctx.ui.showSubtitle(PHOTO_LINES.poor, '浩南', 3);
    return;
  }
  story.setFlag(spot.flag, taken.score);
  ctx.ui.toast(PHOTO_LINES.kept(taken.score), 'quest');
  ctx.ui.showSubtitle(spot.caption, '浩南', 4);
  if (PHOTO_SPOTS.every((s) => story.getFlag(s.flag))) story.quests.advance('sub_photo', 'return');
  saveGame(r.rt, AUTOSAVE_TOAST);
}

async function photoPaid(r: Run): Promise<void> {
  const { ctx, story } = r.rt;
  const total = PHOTO_SPOTS.reduce((n, s) => n + Number(story.getFlag(s.flag) ?? 0), 0);
  giveMoney(ctx, photoFee(total));
  saveGame(r.rt, AUTOSAVE_TOAST);
}

/** Three bouts inside the ropes. 阿泰 leaves off his shadow-boxing and waits outside them for his turn. */
async function ringFight(r: Run): Promise<void> {
  await steppedOut(r, 'ring_on', async () => {
    const goHome = crowd(r);
    try {
      if (!(await r.sceneThenFight('ring_enter', 'substory_ring'))) return;
      if (await r.scene('ring_after')) saveGame(r.rt, AUTOSAVE_TOAST);
    } finally {
      goHome();
    }
  });
}

/** Offsets from the middle of the ring: three sides of it, the west one left open to walk in by. */
const RINGSIDE: ReadonlyArray<readonly [number, number]> = [
  [-5.2, -9.3], [-1.6, -9.5], [2.2, -9.2], [6, -9.4], [9.4, -5.2], [9.3, 4.4], [5, 9.1], [1.2, 9.2], [-3, 9.1],
];
const CORNER: readonly [number, number] = [9.6, 0];

/** The regulars round the ropes, and the champion in his corner until the last bout. Returns how to send them home. */
function crowd(r: Run): () => void {
  const { ctx, clock } = r.rt;
  const { entities } = ctx;
  const ring = anchor(ctx, 'typhoon_ring').position;
  const spots = RINGSIDE.map(([x, z]) => ring.clone().setX(ring.x + x).setZ(ring.z + z)).filter((p) => ctx.world.isWalkable(p));
  const here: ICharacter[] = spots.map((p, i) => entities.spawnCharacter({
    id: `ring_fan_${i}`, name: '觀眾', role: 'npc', faction: 'civilian', appearance: 'pedestrian', position: p, yaw: yawTo(p, ring),
    idleClip: i % 3 === 1 ? 'crossArms' : 'cheer',
  }));
  const corner = ring.clone().setX(ring.x + CORNER[0]);
  const champion = entities.spawnCharacter({ ...spawnDefOf(npcDef('npc_tai'), corner, yawTo(corner, ring), 'crossArms'), id: CHAMPION_ID });
  here.push(champion);
  for (const c of here) c.brain = null;
  const leave = (c: ICharacter): void => {
    if (entities.getCharacter(c.id) === c) entities.despawn(c.id);
  };
  let on = true;
  void (async () => {
    while (on && r.alive() && !entities.getCharacter('boss_tai')) await clock.wait(0.1);
    leave(champion);
  })();
  return () => {
    on = false;
    here.forEach(leave);
  };
}

const FIGHTS: Readonly<Record<string, Flow>> = {
  npc_debtor: debtFight, npc_director: filmFight, npc_auntie: auntieFight, npc_promoter: ringFight,
};

const COUNTERS: Readonly<Record<string, ShopId>> = {
  npc_auntie: 'shop_curry_fishball', npc_ctt_boss: 'shop_cha_chaan_teng', npc_newsstand: 'shop_newsstand',
};

/** What a conversation's end tag leads to, whoever it was with. */
const LEADS_TO: Readonly<Record<string, Flow>> = {
  sing, deliver, cathome: catHome, tail: follow, dance: offToDance, dice, published: photoPaid,
};

/** End tags whose next step takes over from the conversation without a moment of free roam between. */
export const FROM_TALK: ReadonlySet<string> = new Set(['fight', 'sing', 'dice', 'tail', 'dance', 'cathome']);

/** A side conversation ended with `end`: whatever it leads straight into. */
export async function afterTalk(r: Run, end: string, npc: string): Promise<void> {
  if (end === 'shop') return openShop(r.rt, COUNTERS[npc] ?? 'shop_curry_fishball', r.alive);
  await (end === 'fight' ? FIGHTS[npc] : LEADS_TO[end])?.(r);
}

const PENDING: Partial<Record<EncounterId, Flow>> = {
  substory_debt: debtFight, substory_film: filmFight, train_hunggar: auntieFight, substory_dice: minders, substory_ring: ringFight,
};

/** The flow a saved side-story fight belongs to. */
export function sideFight(id: EncounterId | null): Flow | null {
  return (id && PENDING[id]) ?? null;
}
