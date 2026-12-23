import { Vector3 } from 'three';
import { CG, interactionGroups, PHOTO_PASS, type IInputManager, type PhotoAim, type PhotoResult, type PhotoSubject } from '../../core/types';
import type { Host } from '../Host';
import type { Modal } from '../Modal';
import { el, play, setText, take, toggle } from '../dom';
import { FAULT_ZH, judge, photoGrade, type Fault } from '../logic/photo';

/** The picture area on screen: 3:2, this much of the height. */
const FRAME_H = 0.76;
const ASPECT = 1.5;
/** Radians per pixel at a 50° lens; narrower lenses turn slower, as they should. */
const LOOK = 0.0021;
const PAN = 0.55;
const ZOOM = 26;
const FOV = { min: 14, max: 58, ref: 50 } as const;
const PITCH = 1.2;
/** Print size. */
const PRINT = { w: 720, h: 480 } as const;
const CARD_MIN_SEC = 0.7;

/**
 * Looking through an old SLR: a dark finder with a split-image ring, the
 * needle on the right that answers "is this any good yet", then the shutter
 * and the print, which he keeps or bins.
 */
export class PhotoFinder implements Modal {
  private readonly root: HTMLDivElement;
  private readonly frame: HTMLDivElement;
  private readonly title: HTMLDivElement;
  private readonly note: HTMLDivElement;
  private readonly needle: HTMLElement;
  private readonly fault: HTMLDivElement;
  private readonly lens: HTMLSpanElement;
  private readonly hint: HTMLDivElement;
  private readonly card: HTMLDivElement;
  private readonly v = new Vector3();
  private readonly to = new Vector3();
  private readonly drag = { on: false, x: 0, y: 0 };
  private readonly touchZoom = { v: 0 };
  private subject: PhotoSubject | null = null;
  private aim: PhotoAim | null = null;
  private shot: PhotoResult | null = null;
  private cardFor = -1;
  private fire = false;
  private resolve: (r: PhotoResult | null) => void = () => {};

  constructor(private readonly host: Host, parent: HTMLElement) {
    this.root = el('div', 'yk-photo', parent);
    this.frame = el('div', 'yk-photo-frame', this.root);
    for (const c of ['tl', 'tr', 'bl', 'br']) el('i', `yk-photo-corner is-${c}`, this.frame);
    el('div', 'yk-photo-ring', this.frame);
    for (const c of ['v1', 'v2', 'h1', 'h2']) el('i', `yk-photo-third is-${c}`, this.frame);
    const gauge = el('div', 'yk-photo-gauge', this.frame);
    for (const c of ['+', '○', '-']) el('span', '', gauge, c);
    this.needle = el('i', '', gauge);
    this.fault = el('div', 'yk-photo-fault', this.frame);
    const foot = el('div', 'yk-photo-foot', this.root);
    this.title = el('div', 'yk-photo-title', foot);
    this.note = el('div', 'yk-photo-note', foot);
    const side = el('div', 'yk-photo-side', this.root);
    this.lens = el('span', 'yk-photo-lens', side);
    this.hint = el('div', 'yk-hint', side);
    const pads = el('div', 'yk-photo-pads', this.root);
    this.pad(pads, '＋', 'is-in', () => (this.touchZoom.v = 1), () => (this.touchZoom.v = 0));
    this.pad(pads, '－', 'is-out', () => (this.touchZoom.v = -1), () => (this.touchZoom.v = 0));
    this.pad(pads, '●', 'is-shoot', () => (this.fire = true), () => {});
    this.card = el('div', 'yk-photo-card', this.root);
    this.card.addEventListener('click', () => { if (this.cardFor > CARD_MIN_SEC) this.closeCard(true); });
    this.root.addEventListener('pointerdown', (e) => Object.assign(this.drag, { on: true, x: e.clientX, y: e.clientY }));
    this.root.addEventListener('pointerup', () => (this.drag.on = false));
    this.root.addEventListener('pointermove', (e) => this.dragged(e));
  }

  start(subject: PhotoSubject, aim: PhotoAim): Promise<PhotoResult | null> {
    this.finish(null);
    this.subject = subject;
    this.aim = aim;
    this.shot = null;
    this.cardFor = -1;
    this.fire = false;
    setText(this.title, subject.titleZh);
    setText(this.note, subject.noteZh);
    const key = (a: Parameters<IInputManager['getLabel']>[0]): string => this.host.ctx.input.getLabel(a);
    setText(this.hint, `[${key('moveForward')}${key('moveBack')}] 伸縮鏡　[${key('confirm')}] 影　[${key('cancel')}] 收機`);
    toggle(this.root, 'has-card', false);
    toggle(this.root, 'is-on', true);
    this.host.modals.push(this);
    play(this.frame, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.12)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 260, easing: 'ease-out' });
    return new Promise((resolve) => { this.resolve = resolve; });
  }

  update(dt: number, input: IInputManager | null): void {
    const { subject, aim } = this;
    if (!subject || !aim) return;
    if (this.cardFor >= 0) return this.updateCard(dt, input);
    if (input) this.steer(aim, dt, input);
    const { score, fault } = this.look(subject);
    this.showGauge(score, fault);
    setText(this.lens, `${Math.round((24 * 50) / aim.fov)}mm`);
    const shoot = this.fire || (input !== null && (take(input, 'confirm') || take(input, 'lightAttack')));
    this.fire = false;
    if (shoot) return this.expose(score, fault);
    if (input && (take(input, 'cancel') || take(input, 'pause'))) this.finish(null);
  }

  // --- aiming -----------------------------------------------------------------

  private steer(aim: PhotoAim, dt: number, input: IInputManager): void {
    const { settings } = this.host.ctx;
    const slow = aim.fov / FOV.ref;
    const look = input.getLookDelta();
    const move = input.getMoveVector();
    const s = LOOK * settings.get('sensitivity') * slow;
    this.turn(aim, look.x * s + move.x * PAN * slow * dt, look.y * s * (settings.get('invertY') ? -1 : 1));
    const zoom = Math.max(-1, Math.min(1, move.y + this.touchZoom.v));
    aim.fov = Math.min(FOV.max, Math.max(FOV.min, aim.fov - zoom * ZOOM * slow * dt));
  }

  /** Right is a smaller yaw: camera right is (-cos, 0, sin). */
  private turn(aim: PhotoAim, right: number, down: number): void {
    aim.yaw -= right;
    aim.pitch = Math.min(PITCH, Math.max(-PITCH, aim.pitch - down));
  }

  /** A finger, or a mouse that is not captured, drags the picture round. */
  private dragged(e: PointerEvent): void {
    const { aim, drag } = this;
    if (!aim || !drag.on || this.cardFor >= 0 || (this.host.ctx.input.pointerLocked && !this.host.ctx.input.touch)) return;
    const s = LOOK * (aim.fov / FOV.ref) * 1.4;
    this.turn(aim, -(e.clientX - drag.x) * s, -(e.clientY - drag.y) * s);
    drag.x = e.clientX;
    drag.y = e.clientY;
  }

  private look(subject: PhotoSubject): ReturnType<typeof judge> {
    const { engine, physics } = this.host.ctx;
    const at = subject.at();
    if (!at) return judge({ x: 0, y: 0, fill: 0, clear: false });
    const cam = engine.camera;
    const dist = this.to.copy(at).sub(cam.position).length();
    this.to.divideScalar(Math.max(dist, 1e-3));
    const front = cam.getWorldDirection(this.v).dot(this.to) > 0.05;
    // Whatever stops the ray short of the subject itself is in the way.
    const hit = front ? physics.raycast(cam.position, this.to, dist, interactionGroups(CG.ALL, CG.STATIC)) : null;
    const clear = front && (!hit || dist - hit.distance < subject.size * 2.2);
    this.v.copy(at).project(cam);
    const { innerWidth: w, innerHeight: h } = window;
    const fh = this.frameHeight(w, h);
    const half = Math.tan((cam.fov * Math.PI) / 360) * dist;
    const share = h / (half * fh);
    return judge({
      x: (this.v.x * w) / (fh * ASPECT), y: (this.v.y * h) / fh, clear,
      fill: subject.size * share, wide: subject.wide && (subject.wide * share) / ASPECT,
    });
  }

  private frameHeight(w: number, h: number): number {
    return Math.min(h * FRAME_H, (w * 0.9) / ASPECT);
  }

  private showGauge(score: number, fault: Fault): void {
    this.needle.style.transform = `translateY(${(-(score - 50) * 0.96).toFixed(1)}%)`;
    toggle(this.frame, 'is-good', score >= PHOTO_PASS);
    toggle(this.frame, 'is-great', score >= 80);
    setText(this.fault, FAULT_ZH[fault]);
  }

  // --- the print --------------------------------------------------------------

  private expose(score: number, fault: Fault): void {
    const { audio, input } = this.host.ctx;
    audio.playSfx('camera_shutter');
    input.rumble(0.2, 0.5, 60);
    this.shot = { score, image: this.print() };
    const keep = score >= PHOTO_PASS;
    const grade = photoGrade(score);
    this.cardFor = 0;
    toggle(this.root, 'has-card', true);
    this.card.replaceChildren();
    const paper = el('div', 'yk-photo-print', this.card);
    if (this.shot.image) el('img', '', paper).src = this.shot.image;
    const line = el('div', 'yk-photo-verdict', this.card);
    el('b', keep ? '' : 'is-bad', line, grade.zh);
    el('small', '', line, grade.en);
    el('span', 'yk-photo-score', line, `${score}`);
    if (score < 80) el('div', 'yk-photo-why', this.card, FAULT_ZH[fault]);
    const [yes, no] = [input.getLabel('confirm'), input.getLabel('cancel')];
    el('div', 'yk-hint', this.card, keep ? `[${yes}] 收貨　[${no}] 再影過` : `[${yes}] 再影過`);
    play(this.card, [
      { opacity: 0, transform: 'translate(-50%,-30%) rotate(4deg)' },
      { opacity: 1, transform: 'translate(-50%,-50%) rotate(-2.5deg)' },
    ], { duration: 420, delay: 120, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    // The mirror slaps up: black, then the print develops.
    play(this.frame, [{ filter: 'brightness(0)' }, { filter: 'brightness(0)', offset: 0.35 }, { filter: 'brightness(1)' }], { duration: 260 });
    if (paper.firstElementChild instanceof HTMLElement) play(paper.firstElementChild, [{ filter: 'brightness(2.2) saturate(0.1) blur(3px)' }, { filter: 'none' }], { duration: 900, easing: 'ease-out' });
  }

  /** The canvas keeps nothing between frames: draw one now and copy it out before this task ends. */
  private print(): string | null {
    const { engine } = this.host.ctx;
    const src = engine.canvas;
    const out = document.createElement('canvas');
    out.width = PRINT.w;
    out.height = PRINT.h;
    const g = out.getContext('2d');
    if (!g || !src.width) return null;
    engine.renderPipeline?.render({ ...engine.time, dt: 0, realDt: 0 });
    const k = src.height / window.innerHeight;
    const fh = this.frameHeight(window.innerWidth, window.innerHeight) * k;
    const fw = fh * ASPECT;
    g.drawImage(src, (src.width - fw) / 2, (src.height - fh) / 2, fw, fh, 0, 0, PRINT.w, PRINT.h);
    return out.toDataURL('image/jpeg', 0.86);
  }

  private updateCard(dt: number, input: IInputManager | null): void {
    this.cardFor += dt;
    if (!input || this.cardFor < CARD_MIN_SEC) return;
    if (take(input, 'confirm') || take(input, 'lightAttack')) this.closeCard(true);
    else if (take(input, 'cancel') || take(input, 'pause')) this.closeCard(false);
  }

  private closeCard(keep: boolean): void {
    const { shot } = this;
    if (keep && shot && shot.score >= PHOTO_PASS) return this.finish(shot);
    this.shot = null;
    this.cardFor = -1;
    toggle(this.root, 'has-card', false);
  }

  private finish(result: PhotoResult | null): void {
    if (!this.subject) return;
    this.subject = null;
    this.aim = null;
    this.drag.on = false;
    this.touchZoom.v = 0;
    toggle(this.root, 'is-on', false);
    this.host.modals.remove(this);
    this.resolve(result);
  }

  private pad(parent: HTMLElement, face: string, cls: string, down: () => void, up: () => void): void {
    const node = el('div', `yk-photo-pad ${cls}`, parent, face);
    node.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      node.setPointerCapture(e.pointerId);
      down();
    });
    for (const end of ['pointerup', 'pointercancel'] as const) node.addEventListener(end, up);
  }
}
