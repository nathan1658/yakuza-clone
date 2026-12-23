/**
 * The side stories' scenes. Same rules as scenes.ts: cameras are built from
 * where people really stand, and prepared fighters belong to combat.
 */
import { Vector3 } from 'three';
import type { DiceResult, DiceTable, ICharacter, KaraokeResult, PhotoAim, PhotoResult, PhotoSubject } from '../../core/types';
import { friendOf } from '../runtime/Companion';
import { anchor, approach, relative, yawTo } from '../runtime/place';
import { CAT_HOME, CAT_LINES } from '../scripts/cat';
import { RAIN_SONG } from '../scripts/karaoke';
import { BING, spawnDefOf } from '../scripts/npcs';
import type { Kit, Script } from './Cutscene';
import { behind, closeUp, establishing, lowAngle, shoulderSpot, still, track, twoShot, yawDir } from './shots';
import { backOnFeet, centroid, challenge, faceAll, fighters, moveTo } from './staging';

/** 東星 collectors leaning on 魚蛋佬 at his stall. */
async function debtCollectors(k: Kit): Promise<void> {
  const p = k.player;
  const collectors = fighters(k, 'substory_debt');
  const debtor = k.actor('npc_debtor');
  k.music('tension');
  if (debtor) {
    k.anim(debtor, 'cower');
    faceAll(collectors, debtor.position);
  }
  await k.shot(behind(p.position, centroid(collectors, p.position), 2.8, 2.5));
  await k.talk('debt_collectors', collectors[0] ?? null);
  faceAll(collectors, p.position);
}

/** Where a take happens: up the lane from the camera, between the two lamps. */
const TAKE = { back: -10, side: 1.6 } as const;

/** 「Action！」: the lights are on and the extras have not been told to pull their punches. */
async function filmAction(k: Kit): Promise<void> {
  await k.fade(true, 0.5);
  const mark = relative(k.ctx, 'hennessy_film', TAKE.back, TAKE.side);
  k.place(k.player, mark, anchor(k.ctx, 'hennessy_film').yaw);
  const crew = fighters(k, 'substory_film');
  faceAll(crew, mark);
  const director = k.actor('npc_director');
  director?.faceTowards(mark);
  k.cut(director ? behind(director.position, mark, 2.4, 5) : behind(mark, centroid(crew, mark), 3, 5));
  await k.wait(0.3);
  await k.fade(false, 0.5);
  await k.talk('film_action', null, false);
  k.sfx('ui_confirm');
  await k.shot(lowAngle(k.player.position, k.player.facing, 1.2));
}

async function filmAfter(k: Kit): Promise<void> {
  const director = k.actor('npc_director');
  if (director) {
    const p = k.player;
    k.anim(director, 'idle');
    k.cut(track(shoulderSpot(p.position, director.position, 1), () => director.position, 3, 45));
    await k.walk(director, approach(director.position, p.position, 1.7), 4);
  }
  await k.talk('film_after', director);
  await k.fade(true, 0.5);
}

/** 魚蛋嬸 leads the way into the alley and rolls up her sleeves. */
async function hunggarSpar(k: Kit): Promise<void> {
  await moveTo(k, 'percy_alley', () => {});
  k.music('tension');
  const auntie = await challenge(k, 'train_hunggar', () => k.fade(false, 0.8));
  await k.talk('hunggar_spar', auntie);
  if (auntie) await k.nameCard('auntie', auntie);
}

async function hunggarAfter(k: Kit): Promise<void> {
  const auntie = await backOnFeet(k, 'boss_auntie', 'npc_auntie');
  await k.talk('hunggar_after', auntie);
  k.anim(k.player, 'bow');
  await k.wait(1);
  await k.fade(true, 0.5);
}

/** How long each angle of the duet is held (two bars). */
const DUET_SHOT_SEC = 4.8;

/** 浩南 and 莉莉 at the machine; the UI runs the song while the camera drifts round them. */
export async function duet(k: Kit): Promise<KaraokeResult> {
  const a = anchor(k.ctx, 'percy_karaoke');
  const singer = k.actor('npc_singer');
  await k.fade(true, 0.4);
  k.place(k.player, relative(k.ctx, 'percy_karaoke', 0.2, 1.1), a.yaw);
  if (singer) {
    k.place(singer, a.position, a.yaw);
    k.anim(singer, 'sing');
  }
  k.anim(k.player, 'sing');
  // Left where he stopped he fills the camera: he is the backing dancer instead.
  const friend = friendOf(k.rt);
  if (friend) {
    k.place(friend, relative(k.ctx, 'percy_karaoke', -0.75, 0.5), a.yaw);
    k.anim(friend, 'dance');
  }
  let singing = true;
  void drift(k, singer ?? k.player, () => singing);
  await k.fade(false, 0.4);
  try {
    return await k.ctx.ui.playKaraoke(RAIN_SONG);
  } finally {
    singing = false;
    k.check();
  }
}

/** Slow angles on the two singers for as long as the song lasts. */
async function drift(k: Kit, singer: ICharacter, on: () => boolean): Promise<void> {
  const p = k.player;
  const mid = p.position.clone().add(singer.position).multiplyScalar(0.5);
  const yaw = singer.facing;
  const angles = [
    () => establishing(mid, yaw + Math.PI, 6.5, 2.2, DUET_SHOT_SEC),
    () => closeUp(singer.position, yaw + 0.5, DUET_SHOT_SEC, 2, 'linear'),
    () => twoShot(p.position, singer.position, DUET_SHOT_SEC, 3.4),
    () => closeUp(p.position, yaw - 0.45, DUET_SHOT_SEC, 2, 'linear'),
    () => establishing(mid, yaw + Math.PI + 0.7, 4.6, 1.2, DUET_SHOT_SEC),
  ];
  for (let i = 0; on() && k.alive(); i++) {
    k.cut(angles[i % angles.length]());
    await k.rt.clock.wait(DUET_SHOT_SEC);
  }
}

/** The dancers' corner: 阿炳 and 炒蟹強 side by side, facing the water. */
const LESSON = { apart: 0.75, watch: [3.6, -2.1] } as const;

/** 炒蟹強 has left his wok for this: one, two, cha-cha-cha. */
async function tailReveal(k: Kit): Promise<void> {
  await k.fade(true, 0.5);
  k.music('chacha');
  const a = anchor(k.ctx, 'typhoon_dance');
  const side = (x: number, z = 0): Vector3 => a.position.clone().add(new Vector3(x, 0, z));
  const bing = k.spawn(spawnDefOf(BING, side(LESSON.apart), a.yaw));
  const keung = k.actor('npc_crab');
  if (keung) {
    k.place(keung, side(-LESSON.apart), a.yaw);
    k.anim(keung, 'dance');
  }
  k.place(k.player, side(...LESSON.watch), yawTo(side(...LESSON.watch), a.position));
  k.cut(establishing(a.position, a.yaw + Math.PI, 6.4, 1.9, 5));
  await k.fade(false, 0.7);
  await k.wait(2.6);
  // The feet: his follow the beat about a beat later.
  k.cut(still(side(0.3, -3.1).setY(0.45), side(0).setY(0.25), 48));
  await k.wait(2);
  await k.talk('tail_lesson', bing);
  k.anim(k.player, 'crossArms');
  await k.shot(track(shoulderSpot(k.player.position, bing.position, -1), () => bing.position, 1.6, 44));
  k.anim(bing, 'idle');
  if (keung) k.anim(keung, 'idle');
  k.anim(k.player, 'idle');
  await k.talk('tail_reveal', bing);
  await k.fade(true, 0.5);
}

/** 波子 back on his square metre of pavement, as if nothing had happened. */
async function catHome(k: Kit): Promise<void> {
  const lens = CAT_HOME.clone().add(new Vector3(1.5, 0.42, 2));
  k.cut({ position: lens, toPosition: lens.clone().lerp(CAT_HOME, 0.2).setY(0.34), lookAt: CAT_HOME.clone().setY(0.2), fov: 32, duration: 5, ease: 'inOutQuad' });
  await k.wait(1.4);
  k.sfx('cat_meow', CAT_HOME);
  k.ctx.ui.showSubtitle(CAT_LINES.home, '', 3);
  await k.wait(3.2);
}

/** Where the punter stands, and the lens over his shoulder. */
const TABLE = { reach: 2.75, top: 0.86 } as const;

/** A seat at 骰王明's table; the UI plays the rounds over it. */
export async function diceGame(k: Kit, table: DiceTable): Promise<DiceResult> {
  const a = anchor(k.ctx, 'typhoon_dice');
  await k.fade(true, 0.35);
  k.place(k.player, relative(k.ctx, 'typhoon_dice', TABLE.reach), a.yaw + Math.PI);
  const dealer = k.actor('npc_dicer');
  if (dealer) k.place(dealer, a.position, a.yaw);
  const eye = k.player.position.clone().addScaledVector(yawDir(a.yaw), 1.5).add(new Vector3(1.1, 0, 0)).setY(2.05);
  k.cut(still(eye, a.position.clone().addScaledVector(yawDir(a.yaw), 0.6).setY(TABLE.top + 0.25), 46));
  await k.fade(false, 0.35);
  const result = await k.ctx.ui.playDice(table);
  k.check();
  return result;
}

/** A hand with a die too many in it, and the two men who were only standing there. */
async function diceCaught(k: Kit): Promise<void> {
  const p = k.player;
  const dealer = k.actor('npc_dicer');
  const minders = fighters(k, 'substory_dice');
  k.music('tension');
  if (dealer) {
    faceAll(minders, dealer.position);
    p.faceTowards(dealer.position);
    k.anim(p, 'point');
    await k.shot(closeUp(dealer.position, dealer.facing, 1.4, 1.7));
  }
  await k.talk('dice_caught', dealer);
  faceAll(minders, p.position);
  p.faceTowards(centroid(minders, p.position));
  await k.shot(behind(p.position, centroid(minders, p.position), 2.4, 1.6));
}

async function diceAfter(k: Kit): Promise<void> {
  await moveTo(k, 'typhoon_dice', () => {
    const a = anchor(k.ctx, 'typhoon_dice');
    k.place(k.player, relative(k.ctx, 'typhoon_dice', TABLE.reach), a.yaw + Math.PI);
  });
  const dealer = k.actor('npc_dicer');
  if (dealer) k.anim(dealer, 'cower');
  k.cut(twoShot(k.player.position, dealer?.position ?? k.player.position, 6, 4));
  await k.fade(false, 0.6);
  await k.wait(1.2);
  // On his feet to pay up: nobody films a conversation from under a table.
  if (dealer) k.anim(dealer, 'idle');
  await k.talk('dice_after', dealer);
  await k.fade(true, 0.5);
}

const EYE = 1.62;

/** Through 阿樂's viewfinder: the UI turns and zooms `aim`, the lens follows it. */
export async function photoShot(k: Kit, at: Vector3, subject: PhotoSubject): Promise<PhotoResult | null> {
  const p = k.player;
  const eye = at.clone().setY(at.y + EYE);
  const towards = subject.at() ?? eye;
  k.place(p, at, yawTo(at, towards));
  const flat = Math.hypot(towards.x - eye.x, towards.z - eye.z);
  // Roughly the right way: finding it in the frame is the player's job.
  const aim: PhotoAim = { eye, yaw: p.facing + 0.1, pitch: Math.atan2(towards.y - eye.y, Math.max(1, flat)) * 0.6, fov: 50 };
  const look = new Vector3();
  k.cut({
    position: () => eye,
    lookAt: () => look.set(Math.sin(aim.yaw) * Math.cos(aim.pitch), Math.sin(aim.pitch), Math.cos(aim.yaw) * Math.cos(aim.pitch)).add(eye),
    fov: () => aim.fov,
    duration: 1,
  });
  p.setVisible(false);
  k.ctx.ui.setLetterbox(false);
  try {
    const result = await k.ctx.ui.playPhoto(subject, aim);
    k.check();
    return result;
  } finally {
    p.setVisible(true);
  }
}

/** Into the ropes: 肥波 works the crowd, the champion watches from his corner. */
async function ringEnter(k: Kit): Promise<void> {
  const ring = anchor(k.ctx, 'typhoon_ring');
  const at = (x: number, z: number): Vector3 => ring.position.clone().add(new Vector3(x, 0, z));
  await k.fade(true, 0.6);
  k.place(k.player, at(-4.6, 0), Math.PI / 2);
  const twins = fighters(k, 'substory_ring');
  faceAll(twins, k.player.position);
  const bo = k.actor('npc_promoter');
  if (bo) k.place(bo, at(0, 4.2), Math.PI);
  k.cut(establishing(ring.position, 0.55, 15, 5.2, 5));
  await k.wait(0.3);
  await k.fade(false, 0.7);
  k.sfx('crowd_cheer', ring.position);
  await k.wait(2.2);
  await k.talk('ring_enter', bo);
  const champion = k.ctx.entities.getCharacter(CHAMPION_ID);
  if (champion && !k.rt.story.getFlag('ring_done')) await k.nameCard('thai', champion);
  k.sfx('ring_bell', ring.position);
  await k.shot(lowAngle(k.player.position, k.player.facing, 1.4));
}

/** 阿泰 outside the ropes, waiting for whoever gets that far. */
export const CHAMPION_ID = 'ring_tai';

async function ringAfter(k: Kit): Promise<void> {
  const again = Boolean(k.rt.story.getFlag('ring_done'));
  k.sfx('ring_bell');
  const tai = await backOnFeet(k, 'boss_tai', 'npc_tai');
  const bo = k.actor('npc_promoter');
  if (bo) k.place(bo, besideFight(k.player.position, tai.position), 0);
  bo?.faceTowards(k.player.position);
  k.sfx('crowd_cheer', tai.position);
  await k.talk(again ? 'ring_defended' : 'ring_after', tai);
  k.anim(k.player, 'victory');
  await k.shot(lowAngle(k.player.position, k.player.facing, 2));
  await k.fade(true, 0.5);
}

/** A step off the line between two people, where a third can talk to both. */
function besideFight(a: Vector3, b: Vector3): Vector3 {
  const f = yawDir(yawTo(a, b));
  return a.clone().add(b).multiplyScalar(0.5).addScaledVector(new Vector3(-f.z, 0, f.x), 1.7);
}

export const SIDE_SCENES = {
  debt_collectors: debtCollectors,
  film_action: filmAction,
  film_after: filmAfter,
  hunggar_spar: hunggarSpar,
  hunggar_after: hunggarAfter,
  tail_reveal: tailReveal,
  dice_caught: diceCaught,
  cat_home: catHome,
  dice_after: diceAfter,
  ring_enter: ringEnter,
  ring_after: ringAfter,
} satisfies Record<string, Script>;
