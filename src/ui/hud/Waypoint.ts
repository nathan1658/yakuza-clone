import { Vector3 } from 'three';
import type { QuestMarker } from '../../core/types';
import type { Host } from '../Host';
import { el, setText, toggle } from '../dom';
import { edgePoint, type EdgePoint } from '../logic/waypoint';

/** Closer than this the marker is in plain sight. */
const NEAR_M = 9;
const LIFT_M = 2.5;
/** Keeps clear of the status, objective and minimap corners. */
const INSET = { x: 0.07, y: 0.24 };

interface Pip {
  readonly root: HTMLDivElement;
  readonly arrow: HTMLElement;
  readonly dist: HTMLSpanElement;
}

/**
 * The way to go, in the world itself: a diamond over the main objective (and
 * over the place picked on the map), held at the screen edge with an arrow
 * while it is out of view, with the distance under it.
 */
export class Waypoint {
  private readonly main: Pip;
  private readonly pin: Pip;
  private readonly v = new Vector3();
  private readonly at: EdgePoint = { x: 0, y: 0, clamped: false, angle: 0 };

  constructor(parent: HTMLElement, private readonly host: Host) {
    this.main = pip(parent, 'is-main');
    this.pin = pip(parent, 'is-pin');
  }

  update(on: boolean, pinned: string | null): void {
    const live = on && this.host.ctx.state.is('freeRoam');
    let main: QuestMarker | null = null;
    let pin: QuestMarker | null = null;
    if (live) {
      for (const m of this.host.ctx.narrative.getActiveMarkers()) {
        if (m.kind === 'main') main ??= m;
        else if (m.id === pinned) pin = m;
      }
    }
    this.place(this.main, main);
    this.place(this.pin, pin);
  }

  private place(p: Pip, m: QuestMarker | null): void {
    const player = this.host.ctx.entities.player.position;
    const dist = m ? Math.hypot(m.position.x - player.x, m.position.z - player.z) : 0;
    const show = m !== null && dist > NEAR_M;
    toggle(p.root, 'is-on', show);
    if (!show) return;
    const cam = this.host.ctx.engine.camera;
    const v = this.v.set(m.position.x, m.position.y + LIFT_M, m.position.z).applyMatrix4(cam.matrixWorldInverse);
    const behind = v.z > 0;
    v.applyMatrix4(cam.projectionMatrix);
    const { innerWidth: w, innerHeight: h } = window;
    const at = edgePoint(v.x, v.y, behind, w, h, { x: w * INSET.x, y: h * INSET.y }, this.at);
    p.root.style.transform = `translate3d(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px,0) translate(-50%,-50%)`;
    toggle(p.root, 'is-edge', at.clamped);
    if (at.clamped) p.arrow.style.transform = `rotate(${at.angle.toFixed(3)}rad)`;
    setText(p.dist, `${Math.round(dist)}米`);
  }
}

function pip(parent: HTMLElement, cls: string): Pip {
  const root = el('div', `yk-way ${cls}`, parent);
  const arrow = el('i', 'yk-way-arrow', root);
  el('i', 'yk-way-diamond', root);
  return { root, arrow, dist: el('span', 'yk-way-dist', root) };
}
