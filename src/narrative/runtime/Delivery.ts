/**
 * Three orders of milk tea on one arm. They cool by the second, slop when he
 * runs into somebody, and go to whoever he reaches first.
 */
import { Vector3 } from 'three';
import type { ICharacter, QuestMarker } from '../../core/types';
import { PASSERBY_NAME } from '../scripts/barks';
import { ALL_SENT, DROPS, HEAT_SEC, SPILLED, SPILL_SEC, type Drop } from '../scripts/delivery';
import { questDef } from '../scripts/quests';
import type { Activity } from './Activities';
import type { Rt } from './Env';
import type { Npcs } from './Npcs';
import { flat } from './place';

const REACH = 2.7;
/** Brushing past somebody at a walk spills nothing. */
const SPILL_SPEED = 5;
const SHOULDER = 0.75;
const SPILL_GAP_SEC = 1.4;
const SHOW_SEC = 3;
/** The last one gets to say thank you before the café pages. */
const THANKS_SEC = 2.6;

interface Stop {
  readonly drop: Drop;
  readonly marker: QuestMarker;
  readonly who: ICharacter | null;
}

/** How warm the last cup was (0..1], or 'cold' when they all went cold on the way. */
export type DeliveryResult = { readonly heat: number } | 'cold';

export class Delivery implements Activity<DeliveryResult> {
  markers: readonly QuestMarker[];
  private stops: readonly Stop[];
  private left = HEAT_SEC;
  private spillReady = 0;
  private spills = 0;
  /** Seconds since the last cup changed hands. */
  private after = 0;
  private readonly last: Vector3;

  constructor(private readonly rt: Rt, npcs: Npcs) {
    const { ctx } = rt;
    const label = questDef('sub_delivery').titleZh;
    this.stops = DROPS.map((drop) => {
      const who = npcs.get(drop.npc);
      const position = who?.position ?? ctx.world.getLocation(drop.at).position;
      return { drop, who, marker: { id: `task_${drop.npc}`, kind: 'task', position, label } };
    });
    this.markers = this.stops.map((s) => s.marker);
    this.last = ctx.entities.player.position.clone();
    ctx.entities.carry('takeaway');
    this.show();
  }

  update(dt: number): DeliveryResult | null {
    if (this.stops.length === 0) {
      this.after += dt;
      return this.after < THANKS_SEC ? null : { heat: Math.max(0.01, this.left / HEAT_SEC) };
    }
    this.left -= dt;
    this.spill(dt);
    const p = this.rt.ctx.entities.player.position;
    const here = this.stops.find((s) => flat(s.marker.position, p) < REACH);
    if (here) this.hand(here);
    if (this.left <= 0 && this.stops.length > 0) return 'cold';
    this.show();
    return null;
  }

  end(): void {
    this.rt.ctx.entities.carry(null);
    this.rt.ctx.ui.setTask(null);
  }

  /** Running into somebody costs more than walking round them. */
  private spill(dt: number): void {
    const { ctx } = this.rt;
    const p = ctx.entities.player.position;
    const speed = dt > 0 ? flat(p, this.last) / dt : 0;
    this.last.copy(p);
    this.spillReady -= dt;
    if (speed < SPILL_SPEED || this.spillReady > 0) return;
    const at = ctx.entities.bump(p, SHOULDER);
    if (!at) return;
    this.spillReady = SPILL_GAP_SEC;
    this.left -= SPILL_SEC;
    ctx.audio.playSfx('punch_light', { position: at });
    ctx.audio.playSfx('drop');
    ctx.cameraRig.shake(0.18, 0.25);
    ctx.ui.showSubtitle(SPILLED[this.spills++ % SPILLED.length], PASSERBY_NAME, SHOW_SEC);
  }

  private hand({ drop, who, marker }: Stop): void {
    const { ctx } = this.rt;
    this.stops = this.stops.filter((s) => s.drop !== drop);
    this.markers = this.markers.filter((m) => m !== marker);
    ctx.audio.playSfx('pickup');
    if (who) {
      who.faceTowards(ctx.entities.player.position);
      who.playAnim('nod', { restart: true });
    }
    ctx.ui.showSubtitle(drop.thanks, drop.name, SHOW_SEC);
    if (this.stops.length === 0) ctx.entities.carry(null);
  }

  private show(): void {
    this.rt.ctx.ui.setTask({
      titleZh: questDef('sub_delivery').titleZh,
      hintZh: this.stops.map((s) => s.drop.name).join('、') || ALL_SENT,
      timeSec: Math.max(0, this.left),
      meter: { labelZh: '熱度', value: Math.max(0, this.left / HEAT_SEC), tone: 'good' },
      count: { done: DROPS.length - this.stops.length, total: DROPS.length },
    });
  }
}
