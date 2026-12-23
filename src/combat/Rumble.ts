/** What a fight feels like in the hands: every blow given, taken or turned, on the gamepad's motors. */
import type { GameContext, HitEvent } from '../core/types';

export function wireRumble(ctx: GameContext): (() => void)[] {
  const { events, input } = ctx;
  const me = (id: string | undefined): boolean => id === ctx.entities.player.id;
  const onHit = (h: HitEvent): void => {
    const weight = Math.min(1, h.damage / 40);
    if (me(h.targetId)) input.rumble(h.blocked ? 0.2 : 0.45 + weight * 0.55, 0.4, h.blocked ? 70 : 160);
    else if (me(h.attackerId)) input.rumble(weight * 0.6, h.blocked ? 0.15 : 0.35 + weight * 0.4, 60 + weight * 60);
  };
  return [
    events.on('combat:hit', onHit),
    events.on('combat:parry', () => input.rumble(0.3, 1, 130)),
    events.on('combat:perfectDodge', () => input.rumble(0, 0.6, 90)),
    events.on('heat:action', () => input.rumble(0.9, 0.9, 260)),
    events.on('player:died', () => input.rumble(1, 0.6, 500)),
  ];
}
