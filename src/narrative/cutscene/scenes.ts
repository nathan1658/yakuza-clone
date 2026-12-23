/**
 * The story cutscenes, written against the Kit. Staging reads live
 * positions (the player arrives from wherever they walked in, prepared
 * fighters stand where combat put them), so cameras are built from where
 * people actually are, not from fixed marks.
 *
 * Prepared enemies and 烏鴉 are never use()d: combat owns them, and
 * release() would hand their brains back and walk them home.
 */
import { Vector3 } from 'three';
import type { EncounterId, ICharacter, KaraokeResult, LocationId } from '../../core/types';
import { canAct } from '../dialogue/DialogueManager';
import { anchor, approach, relative, yawTo } from '../runtime/place';
import { RAIN_SONG } from '../scripts/karaoke';
import { BROTHER, CHICKEN, DAI_LO_B, npcDef, spawnDefOf } from '../scripts/npcs';
import { speaker } from '../scripts/speakers';
import type { ChapterNo } from '../story/beats';
import { CHAPTERS } from '../story/chapters';
import type { Kit } from './Cutscene';
import { behind, closeUp, craneUp, establishing, lowAngle, shoulderSpot, track, twoShot, yawDir } from './shots';

export type Script = (k: Kit) => Promise<void>;

/** Turns the ending crane off the line 山雞 ran in on, so he doesn't block the player. */
const CRANE_OFFSET = 0.6;

/** The encounter's fighters, prepared (standing, brains off), nearest the player first. */
function fighters(k: Kit, id: EncounterId): ICharacter[] {
  const from = k.player.position;
  const cs = [...k.ctx.combat.prepareEncounter(id)];
  return cs.sort((a, b) => a.position.distanceToSquared(from) - b.position.distanceToSquared(from));
}

function centroid(cs: readonly ICharacter[], fallback: Vector3): Vector3 {
  if (cs.length === 0) return fallback.clone();
  const sum = new Vector3();
  for (const c of cs) sum.add(c.position);
  return sum.divideScalar(cs.length);
}

/** Everyone still on their feet looks at `at`. */
function faceAll(cs: readonly ICharacter[], at: Vector3): void {
  for (const c of cs) if (canAct(c)) c.faceTowards(at);
}

/** A camera spot just past `group` as seen from `from`, a little off-axis. */
function pastGroup(from: Vector3, group: Vector3): Vector3 {
  const f = yawDir(yawTo(from, group));
  return group.clone().addScaledVector(f, 3.5).addScaledVector(new Vector3(-f.z, 0, f.x), 1.2).setY(2);
}

/** The chapter title card (the UI plays the sting with it). */
async function chapterCard(k: Kit, n: ChapterNo): Promise<void> {
  const c = CHAPTERS[n];
  await k.ctx.ui.showChapterTitle(c.numberZh, c.titleZh, c.titleEn);
  k.check();
}

/** 山雞 (borrowed, or spawned for the scene) runs up to the player from `from`, seen over the player's shoulder. */
async function chickenRunsIn(k: Kit, from: Vector3): Promise<ICharacter> {
  const p = k.player;
  const chicken = k.spawn(spawnDefOf(CHICKEN, from, yawTo(from, p.position)));
  k.anim(chicken, 'idle');
  p.faceTowards(from);
  k.cut(track(shoulderSpot(p.position, from, 1), () => chicken.position, 3, 45));
  await k.walk(chicken, approach(from, p.position, 1.6), 4.5);
  return chicken;
}

/** 序幕: 浩南 walks up Percy Street in the rain; his pager goes off. */
async function intro(k: Kit): Promise<void> {
  const start = anchor(k.ctx, 'player_start');
  const ahead = relative(k.ctx, 'player_start', 7);
  await k.fade(true, 0);
  k.place(k.player, start.position, start.yaw);
  k.sfx('tram_bell');
  k.cut(establishing(ahead, start.yaw + Math.PI, 9, 4.5, 6));
  k.go(k.player, ahead);
  await k.fade(false, 1.5);
  await k.wait(3.5);
  await k.talk('intro');
  k.cut(establishing(ahead, start.yaw, 6, 3.2, 5));
  await chapterCard(k, 1);
}

/** Three 東星 goons counting the stolen takings in the back alley. */
async function ch1Alley(k: Kit): Promise<void> {
  const p = k.player;
  const goons = fighters(k, 'prologue_alley');
  const mid = centroid(goons, anchor(k.ctx, 'percy_alley').position);
  k.music('tension');
  faceAll(goons, mid);
  k.go(p, approach(p.position, mid, 5));
  await k.shot(track(pastGroup(p.position, mid), () => p.position, 3));
  await k.talk('ch1_alley', goons[0] ?? null);
  faceAll(goons, p.position);
  await k.shot(lowAngle(p.position, p.facing, 1.6));
}

/** In front of the curry-fishball cart, 山雞 a step behind; returns 魚蛋嬸 when she is there. */
function stageStall(k: Kit, chicken: ICharacter): ICharacter | null {
  const at = anchor(k.ctx, 'percy_curry_fishball');
  k.place(k.player, relative(k.ctx, 'percy_curry_fishball', 3), at.yaw + Math.PI);
  k.place(chicken, relative(k.ctx, 'percy_curry_fishball', 3.4, 1.3), at.yaw + Math.PI);
  const auntie = k.actor('npc_auntie');
  k.cut(twoShot(k.player.position, auntie?.position ?? at.position, 6));
  return auntie;
}

/** 山雞 turns up once the dust settles; then the money goes back to 魚蛋嬸. */
async function ch1After(k: Kit): Promise<void> {
  const chicken = await chickenRunsIn(k, relative(k.ctx, 'percy_alley', 9));
  await k.talk('ch1_after', chicken);
  await k.fade(true, 0.8);
  const auntie = stageStall(k, chicken);
  await k.wait(0.3);
  await k.fade(false, 0.8);
  await k.talk('ch1_stall', auntie);
}

/** 第二章 card at the edge of the shelter; 浩南 thinks of 蝦叔 over the wide shot. */
async function ch2Card(k: Kit): Promise<void> {
  const p = k.player;
  const yaw = anchor(k.ctx, 'typhoon_entry').yaw;
  k.place(p, p.position.clone(), yaw);
  const ahead = p.position.clone().addScaledVector(yawDir(yaw), 6);
  k.cut(establishing(ahead, yaw, 12, 3.5, 5));
  await chapterCard(k, 2);
  await k.talk('ch2_card', null, false);
}

/** 笑面虎 and his crew waiting on the promenade. */
async function ch2Ambush(k: Kit): Promise<void> {
  const p = k.player;
  const gang = fighters(k, 'typhoon_ambush');
  const tiger = gang.find((c) => c.displayName === speaker('tiger').name) ?? gang[0] ?? null;
  k.music('tension');
  faceAll(gang, p.position);
  if (tiger) {
    p.faceTowards(tiger.position);
    await k.shot(lowAngle(tiger.position, tiger.facing, 2.2));
  }
  await k.talk('ch2_ambush', tiger);
  await k.shot(behind(p.position, centroid(gang, p.position), 3.5, 1.4));
}

/** Black, everyone to their marks, then the lights come back up on `at`. */
async function moveTo(k: Kit, at: LocationId, stage: () => void): Promise<void> {
  await k.fade(true, 0.7);
  const a = anchor(k.ctx, at);
  k.place(k.player, a.position, a.yaw);
  stage();
  await k.wait(0.4);
}

/** Two people squaring up: a slow wide, the words, the name card. */
async function challenge(k: Kit, enc: EncounterId, open: () => Promise<void>): Promise<ICharacter | null> {
  const [rival] = fighters(k, enc);
  if (!rival) return null;
  rival.faceTowards(k.player.position);
  k.player.faceTowards(rival.position);
  k.cut(twoShot(k.player.position, rival.position, 6, 6));
  await open();
  return rival;
}

/** 蝦叔 on the waterfront, sleeves rolled up. */
async function ch2Lesson(k: Kit): Promise<void> {
  await moveTo(k, 'typhoon_lesson', () => {});
  k.music('tension');
  const shrimp = await challenge(k, 'train_wingchun', () => k.fade(false, 0.8));
  await k.talk('ch2_lesson', shrimp);
  if (shrimp) await k.nameCard('shrimp', shrimp);
}

/** The bout is over: whoever fought as `body` gets up as himself again, facing the player. */
async function backOnFeet(k: Kit, body: string, npc: string): Promise<ICharacter> {
  await k.fade(true, 0.6);
  const p = k.player;
  const fallen = k.ctx.entities.getCharacter(body);
  const spot = approach(fallen?.position ?? relative(k.ctx, 'typhoon_lesson', 2), p.position, 2.2);
  if (fallen) k.ctx.entities.despawn(body);
  k.place(p, p.position.clone(), yawTo(p.position, spot));
  const who = k.spawn(spawnDefOf(npcDef(npc), spot, yawTo(spot, p.position)));
  k.anim(who, 'idle');
  k.cut(twoShot(p.position, spot, 6, 4));
  await k.wait(0.3);
  await k.fade(false, 0.6);
  return who;
}

async function ch2LessonAfter(k: Kit): Promise<void> {
  const shrimp = await backOnFeet(k, 'boss_shrimp', 'npc_shrimp');
  await k.talk('ch2_lesson_after', shrimp);
  k.anim(shrimp, 'bow');
  k.anim(k.player, 'bow');
  await k.wait(1.2);
  await k.fade(true, 0.5);
}

/** 第三章 card over an empty street, then 鬼仔輝 comes running. */
async function ch3Page(k: Kit): Promise<void> {
  const p = k.player;
  const fai = k.actor('npc_fai');
  const yaw = fai ? yawTo(p.position, fai.position) : p.facing;
  p.faceTowards(p.position.clone().addScaledVector(yawDir(yaw), 3));
  k.cut(establishing(p.position.clone().addScaledVector(yawDir(yaw), 4), yaw, 12, 5.5, 5));
  k.music('tension');
  await chapterCard(k, 3);
  if (!fai) return;
  k.anim(fai, 'idle');
  k.cut(track(shoulderSpot(p.position, fai.position, 1), () => fai.position, 3, 45));
  await k.walk(fai, approach(fai.position, p.position, 1.6), 5);
  await k.talk('ch3_page', fai);
  const away = p.position.clone().addScaledVector(yawDir(yaw + Math.PI * 0.85), 14);
  k.go(fai, away, 5.5);
  await k.shot(track(p.position.clone().addScaledVector(yawDir(yaw), 1.8).setY(1.9), () => fai.position, 1.8, 48));
}

/** 山雞 on his knees at the back of the alley, three of them round him. */
async function ch3Rescue(k: Kit): Promise<void> {
  const p = k.player;
  const gang = fighters(k, 'mole_ambush');
  const chicken = k.actor('npc_chicken');
  k.music('tension');
  if (chicken) {
    k.anim(chicken, 'cower');
    faceAll(gang, chicken.position);
    if (gang[0]) chicken.faceTowards(gang[0].position);
    await k.shot(behind(p.position, chicken.position, 2.6, 2.4));
  }
  await k.talk('ch3_rescue', gang[0] ?? null);
  faceAll(gang, p.position);
  if (chicken) chicken.idleClip = 'idle';
  await k.shot(lowAngle(p.position, p.facing, 1.4));
}

async function ch3RescueAfter(k: Kit): Promise<void> {
  const p = k.player;
  const chicken = k.actor('npc_chicken');
  if (chicken) {
    chicken.idleClip = 'idle';
    k.cut(track(shoulderSpot(p.position, chicken.position, 1), () => chicken.position, 3, 45));
    await k.walk(chicken, approach(chicken.position, p.position, 1.7), 2.4);
  }
  await k.talk('ch3_rescue_after', chicken);
}

/** 笑面虎 alone in the middle of the road, both knives out. */
async function ch3Tiger(k: Kit): Promise<void> {
  k.music('tension');
  const tiger = await challenge(k, 'mole_tiger', async () => {
    k.sfx('knife_slash');
    await k.wait(1.4);
  });
  await k.talk('ch3_tiger', tiger);
  if (tiger) await k.nameCard('tiger', tiger);
}

/** 鬼仔輝 with his back to the street, watching the water for a boat. */
async function ch3Fai(k: Kit): Promise<void> {
  const p = k.player;
  const [fai] = fighters(k, 'mole_fai');
  if (!fai) return;
  p.faceTowards(fai.position);
  fai.faceTowards(anchor(k.ctx, 'typhoon_pier').position);
  k.go(p, approach(p.position, fai.position, 4), 1.6);
  k.cut(behind(p.position, fai.position, 3, 4));
  await k.wait(2.6);
  fai.faceTowards(p.position);
  await k.talk('ch3_fai', fai);
  await k.nameCard('fai', fai);
}

/** He is done fighting. 山雞 arrives, and 浩南 decides. */
async function ch3Truth(k: Kit): Promise<void> {
  const p = k.player;
  await k.fade(true, 0.6);
  const fallen = k.ctx.entities.getCharacter('boss_fai');
  const at = approach(fallen?.position ?? relative(k.ctx, 'typhoon_promenade', 2), p.position, 2);
  if (fallen) k.ctx.entities.despawn('boss_fai');
  const fai = k.spawn(spawnDefOf(npcDef('npc_fai'), at, yawTo(at, p.position)));
  k.anim(fai, 'sitGround');
  p.faceTowards(at);
  k.cut(twoShot(p.position, at, 6, 4.5));
  k.music('ending');
  await k.wait(0.3);
  await k.fade(false, 0.9);
  const away = yawDir(yawTo(at, p.position));
  const chicken = await chickenRunsIn(k, p.position.clone().addScaledVector(away, 7));
  p.faceTowards(at);
  const verdict = await k.talk('ch3_truth', fai);
  k.rt.story.setFlag('fai_spared', verdict === 'spare');
  k.anim(fai, 'idle');
  const water = anchor(k.ctx, verdict === 'spare' ? 'typhoon_pier' : 'typhoon_entry').position;
  k.go(fai, approach(fai.position, water, Math.max(1, fai.position.distanceTo(water) - 9)), 1.5);
  await k.shot(track(p.position.clone().addScaledVector(away, 1.7).add(new Vector3(0.7, 1.9, 0)), () => fai.position, 3.4, 42));
  await k.talk('ch3_truth_go', chicken);
  await k.fade(true, 0.6);
}

/** 第四章 card, then 東星 blocking the crossing to Sogo; 山雞 stands with him this time. */
async function ch4Crossing(k: Kit): Promise<void> {
  const p = k.player;
  const goons = fighters(k, 'sogo_goons');
  const mid = centroid(goons, anchor(k.ctx, 'sogo_crossing').position);
  k.music('tension');
  faceAll(goons, p.position);
  p.faceTowards(mid);
  const chicken = k.actor('npc_chicken');
  chicken?.faceTowards(mid);
  k.cut(behind(p.position, mid, 4, 5));
  await chapterCard(k, 4);
  await k.talk('ch4_crossing', goons[0] ?? null);
  if (chicken) await k.shot(twoShot(p.position, chicken.position, 1.6, 3.6));
}

/** 烏鴉 flips a dai pai dong table and calls 浩南 out. The table flip is sound only. */
async function ch4Crow(k: Kit): Promise<void> {
  const gang = fighters(k, 'sogo_boss');
  const crow = k.ctx.entities.getCharacter('boss_crow') ?? gang[0];
  if (!crow) return;
  k.music('tension');
  faceAll(gang, k.player.position);
  k.player.faceTowards(crow.position);
  k.cut(lowAngle(crow.position, crow.facing, 3));
  k.sfx('table_flip', crow.position);
  k.sfx('glass_break', crow.position);
  k.sfx('crowd_gasp');
  k.shake(0.4, 0.5);
  await k.wait(1.2);
  await k.talk('ch4_crow', crow);
  k.shake(0.6, 0.8);
  await k.nameCard('crow', crow);
}

/** The player walks up to 烏鴉 lying on the ground. */
async function standOver(k: Kit, crow: ICharacter): Promise<void> {
  k.cut(behind(k.player.position, crow.position, 2.2, 4));
  await k.walk(k.player, approach(k.player.position, crow.position, 1.4));
}

/** The spot `side` metres to the right (negative: left) of someone at `at` who faces `towards`. */
function besideOf(at: Vector3, towards: Vector3, side: number): Vector3 {
  const yaw = yawTo(at, towards);
  return at.clone().add(new Vector3(-Math.cos(yaw) * side, 0, Math.sin(yaw) * side));
}

/** 山雞 first, out of breath; then 大佬B, who never hurries, with a brother holding back behind him. */
async function brothersArrive(k: Kit): Promise<{ chicken: ICharacter; boss: ICharacter }> {
  const p = k.player.position;
  const bossFrom = relative(k.ctx, 'sogo_plaza_entry', -6, 1.4);
  const backFrom = relative(k.ctx, 'sogo_plaza_entry', -7.5, 2.4);
  const chicken = await chickenRunsIn(k, relative(k.ctx, 'sogo_plaza_entry', -4));
  await k.talk('ending_brothers', chicken);
  const boss = k.spawn(spawnDefOf(DAI_LO_B, bossFrom, yawTo(bossFrom, p)));
  const brother = k.spawn(spawnDefOf(BROTHER, backFrom, yawTo(backFrom, p)));
  k.go(brother, approach(backFrom, p, 4.6), 1.5);
  k.player.faceTowards(bossFrom);
  // 山雞 falls in at 浩南's left: 大佬B gets the frame to himself.
  k.go(chicken, besideOf(p, bossFrom, -1.5), 2.4);
  k.cut(track(shoulderSpot(p, bossFrom, 1), () => boss.position, 5, 45));
  await k.walk(boss, approach(bossFrom, p, 2), 1.7);
  chicken.faceTowards(boss.position);
  await k.nameCard('daiLoB', boss);
  await k.talk('ending_boss', boss);
  await k.talk(k.rt.story.getFlag('fai_spared') ? 'ending_spared' : 'ending_handed', boss);
  return { chicken, boss };
}

/** 烏鴉 down, the brothers arrive, the rain stops. Ends on black; the credits follow. */
async function ending(k: Kit): Promise<void> {
  const crow = k.ctx.entities.getCharacter('boss_crow') ?? null;
  k.ctx.world.setWeather('clear', 25);
  if (crow) {
    await standOver(k, crow);
    await k.talk('ending', crow);
  }
  const { chicken } = await brothersArrive(k);
  await k.talk('ending_supper', chicken);
  const p = k.player.position;
  k.cut(craneUp(p, yawTo(chicken.position, p) + CRANE_OFFSET, 8));
  await k.wait(1.5);
  await k.talk('ending_rain');
  await k.wait(2);
  await k.fade(true, 2);
}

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

export const SCENES = {
  intro,
  ch1_alley: ch1Alley,
  ch1_after: ch1After,
  ch2_card: ch2Card,
  ch2_ambush: ch2Ambush,
  ch2_lesson: ch2Lesson,
  ch2_lesson_after: ch2LessonAfter,
  ch3_page: ch3Page,
  ch3_rescue: ch3Rescue,
  ch3_rescue_after: ch3RescueAfter,
  ch3_tiger: ch3Tiger,
  ch3_fai: ch3Fai,
  ch3_truth: ch3Truth,
  ch4_crossing: ch4Crossing,
  ch4_crow: ch4Crow,
  ending,
  debt_collectors: debtCollectors,
  film_action: filmAction,
  film_after: filmAfter,
  hunggar_spar: hunggarSpar,
  hunggar_after: hunggarAfter,
} satisfies Record<string, Script>;

export type SceneId = keyof typeof SCENES;

export function isSceneId(id: string): id is SceneId {
  return Object.hasOwn(SCENES, id);
}
