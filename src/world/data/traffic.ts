/**
 * Taxis and minibuses in the westbound kerb lane of Hennessy Road, as a pure
 * simulation: they keep a headway, stop at red for the crossings, brake for
 * anyone in the road and never drive into an active fight ring. The trams'
 * lane maths (a loop off one end and back on at the other) is shared.
 */
import { CROSSINGS, JUNCTION } from './layout';
import { ahead, LOOP, offset, wrapX, type Person, type Ring } from './trams';

export type VehicleKind = 'taxi' | 'minibus';

export const LANE = {
  z: 17.9,
  dir: -1,
  cruise: 9,
  accel: 2.2,
  brake: 6,
  lookahead: 11,
  /** Stops this far short of a person, a stop line and the car ahead. */
  margin: 1.4,
  lineMargin: 0.6,
  headway: 2.6,
  sidePad: 0.2,
  /** Seconds between horn taps at someone standing in the way. */
  hornEvery: 3.2,
  green: 16,
  red: 9,
} as const;

export const VEHICLE: Readonly<Record<VehicleKind, { halfLength: number; halfWidth: number; height: number }>> = {
  taxi: { halfLength: 2.25, halfWidth: 0.9, height: 1.5 },
  minibus: { halfLength: 3.5, halfWidth: 1.1, height: 2.6 },
};

/** Who is on the road, in order round the loop, with their livery. */
export const FLEET: ReadonlyArray<{ kind: VehicleKind; variant: number }> = [
  { kind: 'taxi', variant: 0 }, { kind: 'minibus', variant: 0 }, { kind: 'taxi', variant: 1 },
  { kind: 'taxi', variant: 2 }, { kind: 'minibus', variant: 1 }, { kind: 'taxi', variant: 0 },
];

/** Westbound cars meet each crossing at its east edge. */
export const STOP_LINES: readonly number[] = [...CROSSINGS.map((c) => c.x1), JUNCTION.x1];

export interface Vehicle {
  readonly kind: VehicleKind;
  readonly variant: number;
  x: number;
  speed: number;
  horn: number;
  /** Someone stands in its path. */
  held: boolean;
}

export class TrafficSim {
  readonly cars: Vehicle[];
  private clock = 0;

  /** `beep` sounds the horn of the car it is given. */
  constructor(private readonly beep: (car: Vehicle) => void) {
    this.cars = FLEET.map((f, i) => ({ ...f, x: wrapX(-60 + (i * LOOP) / FLEET.length), speed: LANE.cruise, horn: 0, held: false }));
  }

  get red(): boolean {
    return this.clock % (LANE.green + LANE.red) >= LANE.green;
  }

  update(dt: number, people: readonly Person[], ring: Ring | null): void {
    if (dt <= 0) return;
    this.clock += dt;
    for (const c of this.cars) this.step(c, dt, people, ring);
  }

  private step(c: Vehicle, dt: number, people: readonly Person[], ring: Ring | null): void {
    const { halfLength, halfWidth } = VEHICLE[c.kind];
    const nose = c.x + LANE.dir * halfLength;
    c.horn = Math.max(0, c.horn - dt);
    let person = Infinity;
    for (const p of people) {
      if (Math.abs(p.position.z - LANE.z) > halfWidth + p.radius + LANE.sidePad) continue;
      const s = offset(nose, p.position.x, LANE.dir) - p.radius;
      if (s < -2 * p.radius || s > LANE.lookahead) continue;
      person = Math.min(person, Math.max(0, s - LANE.margin));
    }
    c.held = person < Infinity;
    if (c.held && c.speed < 0.5 && c.horn === 0) {
      c.horn = LANE.hornEvery;
      this.beep(c);
    }
    let gap = Math.min(person, this.carGap(c, nose), this.ringGap(nose, halfWidth, ring));
    if (this.red) {
      for (const line of STOP_LINES) {
        const d = offset(nose, line, LANE.dir);
        // Too late to stop for this one: carry on through.
        if (d > 0 && d > (c.speed * c.speed) / (2 * LANE.brake) - 0.05) gap = Math.min(gap, Math.max(0, d - LANE.lineMargin));
      }
    }
    c.speed = Math.min(c.speed + LANE.accel * dt, LANE.cruise, Math.sqrt(2 * LANE.brake * gap));
    c.x = wrapX(c.x + LANE.dir * Math.min(c.speed * dt, gap));
  }

  private carGap(c: Vehicle, nose: number): number {
    let gap = Infinity;
    for (const o of this.cars) if (o !== c) gap = Math.min(gap, ahead(nose, o.x - LANE.dir * VEHICLE[o.kind].halfLength, LANE.dir));
    return Math.max(0, gap - LANE.headway);
  }

  private ringGap(nose: number, halfWidth: number, ring: Ring | null): number {
    if (!ring) return Infinity;
    const reach = ring.r + halfWidth;
    const dz = ring.z - LANE.z;
    if (Math.abs(dz) >= reach) return Infinity;
    const entry = offset(nose, ring.x, LANE.dir) - Math.sqrt(reach * reach - dz * dz);
    return entry < 0 ? Infinity : Math.max(0, entry - 0.5);
  }
}
