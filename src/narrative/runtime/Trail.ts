/**
 * Where the player has just walked, as crumbs. Whoever follows him walks the
 * crumbs rather than straight at him, so corners, stalls and railings are
 * never in the way: every crumb is ground somebody has stood on.
 */
import { Vector3 } from 'three';
import { flat } from './place';

const GAP = 0.9;
const MAX = 48;
/** Standing this close to a crumb counts as having been there. */
const REACH = 1;

export class Trail {
  private readonly crumbs: Vector3[] = [];

  drop(p: Vector3): void {
    const last = this.crumbs.at(-1);
    if (last && flat(last, p) < GAP) return;
    const spare = this.crumbs.length >= MAX ? this.crumbs.shift() : undefined;
    this.crumbs.push((spare ?? new Vector3()).copy(p));
  }

  /** The crumbs `at` hasn't reached yet, oldest first; skips ahead to any it is already standing on. */
  ahead(at: Vector3): readonly Vector3[] {
    for (let i = this.crumbs.length - 1; i >= 0; i--) {
      if (flat(this.crumbs[i], at) > REACH) continue;
      this.crumbs.splice(0, i + 1);
      break;
    }
    return this.crumbs;
  }

  /** A few steps back along the trail: `gap` metres or more from `p`, or null when it is all closer. */
  behind(p: Vector3, gap: number): Vector3 | null {
    for (let i = this.crumbs.length - 1; i >= 0; i--) if (flat(this.crumbs[i], p) >= gap) return this.crumbs[i];
    return this.crumbs[0] ?? null;
  }

  clear(): void {
    this.crumbs.length = 0;
  }
}
