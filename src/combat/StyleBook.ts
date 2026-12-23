/** Which style 陳浩南 is fighting in, and what switching does to him and the screen. */
import type { FightingStyleId, FightingStyleView, SkillId } from '../core/types';
import type { CombatHub } from './hub';
import { canAct, fighterOf } from './Fighter';
import { STYLES, STYLE_ORDER, cssColor, nextStyle } from './styles';

const LONG_STRING: Readonly<Record<FightingStyleId, SkillId>> = { brawler: 'br_combo', wingChun: 'wc_chain', hungGar: 'hg_reach' };
/** Seconds between flips, so a held key doesn't strobe. */
const REST = 0.25;

export class StyleBook {
  current: FightingStyleId = 'brawler';
  private rest = 0;

  constructor(private readonly hub: CombatHub) {}

  get longString(): boolean {
    return this.hub.skills.has(LONG_STRING[this.current]);
  }

  views(): FightingStyleView[] {
    return STYLE_ORDER.map((id) => {
      const s = STYLES[id];
      return {
        id, nameZh: s.nameZh, nameEn: s.nameEn, descZh: s.descZh, color: cssColor(s.color),
        unlocked: this.hub.skills.isStyleUnlocked(id),
      };
    });
  }

  update(realDt: number): void {
    if (this.rest > 0) this.rest -= realDt;
  }

  cycle(): boolean {
    const next = nextStyle(this.current, (id) => this.hub.skills.isStyleUnlocked(id));
    return next !== null && this.set(next);
  }

  set(id: FightingStyleId): boolean {
    const { ctx, skills } = this.hub;
    const p = ctx.entities.player;
    if (id === this.current || this.rest > 0 || !skills.isStyleUnlocked(id) || !p.isAlive()) return false;
    const f = fighterOf(p);
    // Mid-swing is fine (the string just starts over); mid-fall is not.
    if (!canAct(p) && p.combatState !== 'attacking' && p.combatState !== 'guarding') return false;
    this.rest = REST;
    f.chain = 0;
    this.apply(id);
    const s = STYLES[id];
    ctx.audio.playSfx('heat_ready', { volume: 0.45, pitch: id === 'wingChun' ? 1.35 : id === 'hungGar' ? 0.75 : 1 });
    ctx.audio.playSfx('whoosh_heavy', { position: p.position, volume: 0.6 });
    this.hub.vfx.burst(p.position, s.color);
    p.rig.flash(s.color, 0.18);
    ctx.events.emit('style:changed', { style: id });
    return true;
  }

  /** Back to the street (new game, load). */
  reset(): void {
    this.rest = 0;
    const changed = this.current !== 'brawler';
    this.apply('brawler');
    if (changed) this.hub.ctx.events.emit('style:changed', { style: 'brawler' });
  }

  private apply(id: FightingStyleId): void {
    this.current = id;
    const p = this.hub.ctx.entities.player;
    p.combatIdle = STYLES[id].idle;
    p.stats.speed = STYLES[id].speed;
  }
}
