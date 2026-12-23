/**
 * The cars of TrafficSim in the world: a shared model per livery, a kinematic
 * body each, and the horn. The fight ring and the people in the road come
 * from the tram line, which already gathers both.
 */
import { Group, Vector3 } from 'three';
import type { Material, Object3D } from 'three';
import type { RigidBody } from '@dimforge/rapier3d-compat';
import { CG, interactionGroups } from '../core/types';
import type { GameContext, GameTime } from '../core/types';
import type { Furniture } from './data/furniture';
import { FLEET, LANE, TrafficSim, VEHICLE, type Vehicle, type VehicleKind } from './data/traffic';
import { LOOP, type Person, type Ring } from './data/trams';
import { Kit } from './build/kit';
import { minibus, taxi } from './build/vehicles';
import { Batcher } from './rendering/Batcher';
import { BATCH_STYLES, type MatKey } from './rendering/materials';

const GROUPS = interactionGroups(CG.STATIC, CG.ALL);
const DEPTH: Readonly<Record<VehicleKind, number>> = { taxi: 4.5, minibus: 7 };

interface Car {
  readonly sim: Vehicle;
  readonly model: Object3D;
  readonly body: RigidBody;
  lastX: number;
}

export class TrafficLine {
  private readonly sim = new TrafficSim((c) => this.honk(c));
  private readonly cars: Car[] = [];
  private readonly target = { x: 0, y: 0, z: LANE.z };
  private readonly at = new Vector3();

  constructor(private readonly ctx: GameContext) {}

  build(parent: Object3D, mats: Readonly<Record<MatKey, Material>>): void {
    const models = new Map<string, Object3D>();
    const { rapier, world } = this.ctx.physics;
    this.sim.cars.forEach((c, i) => {
      const { kind, variant } = FLEET[i]!;
      const key = `${kind}${variant}`;
      let proto = models.get(key);
      if (!proto) models.set(key, (proto = build(kind, variant, mats)));
      const model = proto.clone();
      model.position.set(c.x, 0, LANE.z);
      model.rotation.y = (LANE.dir * Math.PI) / 2;
      model.name = `world:${key}`;
      parent.add(model);
      const size = VEHICLE[kind];
      const rb = world.createRigidBody(rapier.RigidBodyDesc.kinematicPositionBased().setTranslation(c.x, size.height / 2, LANE.z));
      world.createCollider(rapier.ColliderDesc.cuboid(size.halfLength, size.height / 2, size.halfWidth).setCollisionGroups(GROUPS), rb);
      this.cars.push({ sim: c, model, body: rb, lastX: c.x });
    });
  }

  update(time: GameTime, people: readonly Person[], ring: Ring | null): void {
    this.sim.update(time.dt, people, ring);
    for (const car of this.cars) {
      const x = car.sim.x;
      this.target.x = x;
      this.target.y = VEHICLE[car.sim.kind].height / 2;
      if (Math.abs(x - car.lastX) > LOOP / 2) car.body.setTranslation(this.target, true);
      else car.body.setNextKinematicTranslation(this.target);
      car.lastX = x;
      car.model.position.x = x;
    }
  }

  private honk(c: Vehicle): void {
    this.at.set(c.x, 1, LANE.z);
    this.ctx.audio.playSfx('car_horn', { position: this.at, volume: 0.7 });
  }
}

/** One livery at the origin, nose along +Z like every piece of street furniture. */
function build(kind: VehicleKind, variant: number, mats: Readonly<Record<MatKey, Material>>): Object3D {
  const batch = new Batcher<MatKey>(BATCH_STYLES);
  const kit = new Kit(batch, []);
  const f: Furniture = { kind, x: 0, z: 0, yaw: 0, w: VEHICLE[kind].halfWidth * 2, d: DEPTH[kind], variant };
  kit.begin(f);
  (kind === 'taxi' ? taxi : minibus)(kit, f);
  const group = new Group();
  batch.flush(group, mats);
  return group;
}
