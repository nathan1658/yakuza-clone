import { describe, expect, it } from 'vitest';
import { FURNITURE } from './furniture';
import { LOOP } from './trams';
import { LANE, STOP_LINES, TrafficSim, VEHICLE, type Vehicle } from './traffic';

const DT = 1 / 60;

function run(sim: TrafficSim, sec: number, people: Parameters<TrafficSim['update']>[1] = [], each?: () => void): void {
  for (let i = 0; i < sec / DT; i++) {
    sim.update(DT, people, null);
    each?.();
  }
}

const nose = (c: Vehicle): number => c.x + LANE.dir * VEHICLE[c.kind].halfLength;

describe('traffic', () => {
  it('never lets one car drive into another', () => {
    const sim = new TrafficSim(() => {});
    let tightest = Infinity;
    run(sim, 120, [], () => {
      for (const a of sim.cars) for (const b of sim.cars) {
        if (a === b) continue;
        const d = ((((b.x - a.x) * LANE.dir) % LOOP) + LOOP) % LOOP;
        tightest = Math.min(tightest, d - VEHICLE[a.kind].halfLength - VEHICLE[b.kind].halfLength);
      }
    });
    expect(tightest).toBeGreaterThan(LANE.headway - 0.01);
  });

  it('stops short of someone in the road, sounds the horn, and drives on after', () => {
    const beeps: Vehicle[] = [];
    const sim = new TrafficSim((c) => beeps.push(c));
    const car = sim.cars[1]!;
    const p = { position: { x: car.x - 30, z: LANE.z }, radius: 0.35 };
    let closest = Infinity;
    run(sim, 12, [p], () => (closest = Math.min(closest, nose(car) - (p.position.x + p.radius))));
    expect(closest).toBeGreaterThanOrEqual(LANE.margin - 1e-6);
    expect(car.held).toBe(true);
    expect(beeps).toContain(car);
    const at = car.x;
    run(sim, 6);
    expect(Math.abs(car.x - at)).toBeGreaterThan(5);
  });

  it('waits at the line while the light is red', () => {
    const sim = new TrafficSim(() => {});
    let ran = false;
    const was = sim.cars.map(nose);
    run(sim, 200, [], () => {
      sim.cars.forEach((c, i) => {
        const n = nose(c);
        for (const line of STOP_LINES) if (sim.red && c.speed < 0.1 && was[i]! > line && n <= line) ran = true;
        was[i] = n;
      });
    });
    expect(ran).toBe(false);
  });

  it('has the lane to itself', () => {
    for (const f of FURNITURE) {
      const half = Math.max(f.w, f.d) / 2;
      if (Math.abs(f.z - LANE.z) < half + VEHICLE.minibus.halfWidth) expect(Math.abs(f.z - LANE.z), `${f.kind} at ${f.x}`).toBeGreaterThan(VEHICLE.minibus.halfWidth);
    }
  });
});
