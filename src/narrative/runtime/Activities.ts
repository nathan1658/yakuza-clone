/**
 * Jobs played out in free roam under a script's eye: carry this there, keep
 * him in sight. A script awaits run(); the job itself ticks with the game, so
 * it stands still behind the pause menu, and a load or a new game stops it.
 */
import type { QuestMarker } from '../../core/types';
import type { Rt } from './Env';

export interface Activity<T> {
  /** Where to go right now. A new array whenever it changes: the markers are cached by it. */
  readonly markers: readonly QuestMarker[];
  /** A step of game time; anything but null is the outcome and ends it. */
  update(dt: number): T | null;
  /** Put everything it brought away again. Runs exactly once, however it ended. */
  end(): void;
}

interface Slot {
  readonly act: Activity<unknown>;
  readonly alive: () => boolean;
  readonly done: (result: unknown) => void;
}

const NONE: readonly QuestMarker[] = [];

export class Activities {
  private slot: Slot | null = null;

  get markers(): readonly QuestMarker[] {
    return this.slot?.act.markers ?? NONE;
  }

  /** The outcome, or null when it was cut short. One at a time: a second one replaces the first. */
  run<T>(act: Activity<T>, alive: () => boolean): Promise<T | null> {
    this.finish(null);
    return new Promise((resolve) => {
      this.slot = { act, alive, done: (result) => resolve(result as T | null) };
    });
  }

  tick(ctx: Rt['ctx'], dt: number): void {
    const { slot } = this;
    if (!slot) return;
    if (!slot.alive()) return this.finish(null);
    if (!ctx.state.is('freeRoam')) return;
    const result = slot.act.update(dt);
    if (result !== null) this.finish(result);
  }

  private finish(result: unknown): void {
    const { slot } = this;
    this.slot = null;
    slot?.act.end();
    slot?.done(result);
  }
}
