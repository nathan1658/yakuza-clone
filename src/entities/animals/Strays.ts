/**
 * The cats that live here: behind the cook stalls, on the promenade, under
 * the film lights. They mind their own business until somebody runs at them
 * or a fight breaks out, then they are somewhere else.
 */
import { Vector3 } from 'three';
import type { CatPose, GameContext, GameTime, ICharacter } from '../../core/types';
import type { Cat } from './Cat';

interface Haunt {
  readonly coat: number;
  /** Two spots with open ground between them. */
  readonly spots: readonly [readonly [number, number], readonly [number, number]];
}

export const HAUNTS: readonly Haunt[] = [
  { coat: 1, spots: [[-73.4, -65], [-90, -65.2]] },
  { coat: 2, spots: [[-101.6, -158.6], [-108, -172.6]] },
  { coat: 3, spots: [[9.2, 43], [9.2, 58]] },
  { coat: 2, spots: [[-29.2, -178], [-29.2, -192]] },
];

const POSES: readonly CatPose[] = ['sit', 'groom', 'sleep', 'crouch', 'sit'];
const NOTICE = 6;
const SPOOK = { running: 3.6, walking: 1.3, fight: 11 } as const;
const RUNNING = 4;
const DASH = 6.5;
const MOVE_ON = [14, 34] as const;

interface Stray {
  readonly cat: Cat;
  readonly spots: readonly Vector3[];
  at: number;
  next: number;
}

export class Strays {
  private readonly all: Stray[] = [];
  private t = 0;

  constructor(private readonly ctx: GameContext, private readonly player: ICharacter, spawn: (id: string, coat: number, at: Vector3, yaw: number) => Cat) {
    HAUNTS.forEach((h, i) => {
      const spots = h.spots.map(([x, z]) => new Vector3(x, 0, z));
      const cat = spawn(`stray_${i}`, h.coat, spots[0], Math.random() * Math.PI * 2);
      cat.pose = POSES[i % POSES.length];
      this.all.push({ cat, spots, at: 0, next: MOVE_ON[0] + i * 5 });
    });
  }

  update(time: GameTime): void {
    this.t += time.dt;
    const p = this.player.position;
    const speed = Math.hypot(this.player.desiredVelocity.x, this.player.desiredVelocity.z);
    const fear = this.ctx.state.is('combat', 'heatAction') ? SPOOK.fight : speed > RUNNING ? SPOOK.running : SPOOK.walking;
    for (const s of this.all) {
      const d = Math.hypot(p.x - s.cat.position.x, p.z - s.cat.position.z);
      s.cat.watch(d < NOTICE ? p : null);
      if (s.cat.moving) continue;
      const away = s.spots[1 - s.at];
      // Never past whoever scared it.
      if (d < fear && Math.hypot(p.x - away.x, p.z - away.z) > d) this.dash(s, away);
      else if (this.t > s.next) this.settle(s);
    }
  }

  private dash(s: Stray, to: Vector3): void {
    s.at = 1 - s.at;
    s.cat.pose = 'crouch';
    s.cat.go([to], DASH);
    s.next = this.t + MOVE_ON[0];
  }

  private settle(s: Stray): void {
    s.cat.pose = POSES[Math.floor(Math.random() * POSES.length)];
    s.next = this.t + MOVE_ON[0] + Math.random() * (MOVE_ON[1] - MOVE_ON[0]);
  }
}
