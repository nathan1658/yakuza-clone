/**
 * Staging every scene shares: who is there, where they stand, and how two
 * people end up facing each other. Prepared enemies are never use()d: combat
 * owns them, and release() would hand their brains back and walk them home.
 */
import { Vector3 } from 'three';
import type { EncounterId, ICharacter, LocationId } from '../../core/types';
import { canAct } from '../dialogue/DialogueManager';
import { besidePlayer, friendOf } from '../runtime/Companion';
import { anchor, approach, yawTo } from '../runtime/place';
import { npcDef, spawnDefOf } from '../scripts/npcs';
import type { Kit } from './Cutscene';
import { twoShot, yawDir } from './shots';

/** The encounter's fighters, prepared (standing, brains off), nearest the player first. */
export function fighters(k: Kit, id: EncounterId): ICharacter[] {
  const from = k.player.position;
  const cs = [...k.ctx.combat.prepareEncounter(id)];
  return cs.sort((a, b) => a.position.distanceToSquared(from) - b.position.distanceToSquared(from));
}

export function centroid(cs: readonly ICharacter[], fallback: Vector3): Vector3 {
  if (cs.length === 0) return fallback.clone();
  const sum = new Vector3();
  for (const c of cs) sum.add(c.position);
  return sum.divideScalar(cs.length);
}

/** Everyone still on their feet looks at `at`. */
export function faceAll(cs: readonly ICharacter[], at: Vector3): void {
  for (const c of cs) if (canAct(c)) c.faceTowards(at);
}

/** Black, everyone to their marks, then the lights come back up on `at`. */
export async function moveTo(k: Kit, at: LocationId, stage: () => void): Promise<void> {
  await k.fade(true, 0.7);
  const a = anchor(k.ctx, at);
  k.place(k.player, a.position, a.yaw);
  stage();
  friendBeside(k);
  await k.wait(0.4);
}

/** Whoever tags along stands with 浩南, not wherever the fight left him. */
export function friendBeside(k: Kit): void {
  const friend = friendOf(k.rt);
  if (friend) k.place(friend, besidePlayer(k.ctx), k.player.facing);
}

/** Two people squaring up: a slow wide, the words, the name card. */
export async function challenge(k: Kit, enc: EncounterId, open: () => Promise<void>): Promise<ICharacter | null> {
  const [rival] = fighters(k, enc);
  if (!rival) return null;
  rival.faceTowards(k.player.position);
  k.player.faceTowards(rival.position);
  k.cut(twoShot(k.player.position, rival.position, 6, 6));
  await open();
  return rival;
}

/** The bout is over: whoever fought as `body` gets up as himself again, facing the player. */
export async function backOnFeet(k: Kit, body: string, npc: string): Promise<ICharacter> {
  await k.fade(true, 0.6);
  const p = k.player;
  const fallen = k.ctx.entities.getCharacter(body);
  const spot = approach(fallen?.position ?? p.position.clone().addScaledVector(yawDir(p.facing), 2.2), p.position, 2.2);
  if (fallen) k.ctx.entities.despawn(body);
  k.place(p, p.position.clone(), yawTo(p.position, spot));
  const who = k.spawn(spawnDefOf(npcDef(npc), spot, yawTo(spot, p.position)));
  k.anim(who, 'idle');
  friendBeside(k);
  k.cut(twoShot(p.position, spot, 6, 4));
  await k.wait(0.3);
  await k.fade(false, 0.6);
  return who;
}

/** The spot `side` metres to the right (negative: left) of someone at `at` who faces `towards`. */
export function besideOf(at: Vector3, towards: Vector3, side: number): Vector3 {
  const yaw = yawTo(at, towards);
  return at.clone().add(new Vector3(-Math.cos(yaw) * side, 0, Math.sin(yaw) * side));
}
