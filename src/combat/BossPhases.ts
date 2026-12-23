/**
 * A boss fight in acts, as laid out in boss/profiles.ts. Each HP threshold is
 * a phase change (a roar, a line, 'boss:phase' for the HUD and the music), and
 * a boss with a finisher drops to one knee at the very end and waits for it.
 * This only reacts to damage; the AI reads the phase off the Fighter.
 */
import type { ICharacter } from '../core/types';
import type { CombatHub } from './hub';
import { fighterOf, setState, type Fighter } from './Fighter';
import { KNEEL } from './clips';
import type { BossProfile } from './boss/profiles';
import { bossPhaseFor, finisherFailHp, finisherReady } from './rules';

const LINE_SEC = 3.5;

export class BossPhases {
  constructor(private readonly hub: CombatHub) {}

  /** The fight starts: phase 1 and a full bar. */
  begin(c: ICharacter, boss: BossProfile): void {
    const f = fighterOf(c);
    f.kneeling = false;
    f.boss = boss;
    this.setPhase(f, boss, 1);
  }

  /** After damage lands on him: into the next phase, or down on one knee. */
  afterHit(f: Fighter): void {
    const boss = f.boss;
    if (!boss || f.phase === 0 || f.kneeling || !f.c.isAlive()) return;
    const next = bossPhaseFor(f.c.hp / f.c.maxHp, boss.ratios);
    if (next > f.phase) this.escalate(f, boss, next);
    if (boss.finisher && finisherReady(f.phase, f.c.hp, f.c.maxHp)) this.kneel(f, boss);
  }

  /** The finisher's prompt was missed: he gets back up with a second wind. */
  recover(f: Fighter): void {
    f.kneeling = false;
    f.c.hp = finisherFailHp(f.c.hp, f.c.maxHp);
    this.hub.ctx.events.emit('boss:hp', { bossId: f.c.id, hp: f.c.hp, maxHp: f.c.maxHp });
  }

  private setPhase(f: Fighter, boss: BossProfile, phase: number): void {
    f.phase = phase;
    f.armored = boss.phases[phase - 1].armor;
    const { events } = this.hub.ctx;
    events.emit('boss:phase', { bossId: f.c.id, phase });
    events.emit('boss:hp', { bossId: f.c.id, hp: f.c.hp, maxHp: f.c.maxHp });
  }

  private escalate(f: Fighter, boss: BossProfile, phase: number): void {
    const { ctx } = this.hub;
    this.setPhase(f, boss, phase);
    const line = boss.lines[phase - 2];
    if (line) ctx.ui.showSubtitle(line, boss.name, LINE_SEC);
    ctx.audio.playSfx('boss_roar', { position: f.c.position });
    ctx.cameraRig.shake(0.5, 0.6);
  }

  private kneel(f: Fighter, boss: BossProfile): void {
    const { ctx } = this.hub;
    this.hub.motor.interrupt(f);
    f.kneeling = true;
    f.slideDur = 0;
    // No timer: he stays down until the finisher lands or is missed. Blows pass through him meanwhile.
    setState(f, 'staggered');
    f.c.invulnerable = true;
    f.c.rig.play(KNEEL, { restart: true });
    ctx.ui.showSubtitle(boss.kneelLine, boss.name, LINE_SEC);
    ctx.ui.toast(`按 [${ctx.input.getLabel('heatAction')}] 了結佢！`, 'info');
  }
}
