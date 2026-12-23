/**
 * A fake game for playing the story headlessly through the public Narrative
 * facade: the real transition table, instant UI answers (first enabled
 * choice), characters that move as they are told, and a combat stub the test
 * wins or loses on demand.
 */
import { Object3D, Vector3 } from 'three';
import { expect } from 'vitest';
import type {
  CharacterSpawnDef, DialogueLineView, DiceResult, DiceTable, EncounterId, GameContext, GameTime, HotspotDef, ICat, ICharacter,
  IInteractable, ISaveable, TaskView,
} from '../../core/types';
import { Narrative } from '../Narrative';

type Payload = Record<string, unknown> | undefined;

/** Node's macrotask hook (tests run in the node environment; the project has no node typings). */
declare const setImmediate: (callback: () => void) => void;

class Bus {
  readonly log: Array<[string, Payload]> = [];
  private readonly handlers = new Map<string, Set<(p: Payload) => void>>();

  on(type: string, h: (p: Payload) => void): () => void {
    const set = this.handlers.get(type) ?? new Set();
    this.handlers.set(type, set.add(h));
    return () => void set.delete(h);
  }

  once(type: string, h: (p: Payload) => void): () => void {
    const off = this.on(type, (p) => {
      off();
      h(p);
    });
    return off;
  }

  emit(type: string, p?: Payload): void {
    this.log.push([type, p]);
    for (const h of [...(this.handlers.get(type) ?? [])]) h(p);
  }

  payloads(type: string): Payload[] {
    return this.log.filter(([t]) => t === type).map(([, p]) => p);
  }
}

const ALLOWED: Record<string, string[]> = {
  boot: ['title', 'freeRoam', 'cutscene'],
  title: ['cutscene', 'freeRoam', 'dialogue'],
  freeRoam: ['dialogue', 'combat', 'cutscene', 'menu', 'shop'],
  dialogue: ['freeRoam', 'combat', 'cutscene', 'shop', 'dialogue'],
  cutscene: ['freeRoam', 'combat', 'dialogue', 'credits', 'cutscene'],
  combat: ['heatAction', 'freeRoam', 'gameOver', 'cutscene', 'dialogue', 'menu'],
  heatAction: ['combat', 'freeRoam', 'cutscene', 'gameOver'],
  menu: ['freeRoam', 'combat', 'title'],
  shop: ['freeRoam', 'dialogue'],
  gameOver: ['title', 'freeRoam', 'cutscene'],
  credits: ['title', 'freeRoam'],
};

class Fsm {
  mode = 'boot';
  previous = 'boot';
  readonly illegal: string[] = [];

  constructor(private readonly bus: Bus) {}

  is(...modes: string[]): boolean {
    return modes.includes(this.mode);
  }

  can(to: string): boolean {
    return ALLOWED[this.mode].includes(to);
  }

  transition(to: string, payload?: Payload): boolean {
    if (!this.can(to)) {
      this.illegal.push(`${this.mode}->${to}`);
      return false;
    }
    const from = this.mode;
    this.previous = from;
    this.mode = to;
    this.bus.emit('state:changed', { from, to, payload });
    return true;
  }

  back(): boolean {
    return this.transition(this.previous);
  }
}

const LOCS: Record<string, [number, number, number]> = {
  player_start: [-63, -6, Math.PI], percy_curry_fishball: [-57.2, -24, -Math.PI / 2],
  percy_cha_chaan_teng: [-71.1, -37, Math.PI / 2], percy_payphone: [-58, -46, Math.PI / 2],
  percy_informant: [-58.5, -18, -0.4], percy_alley: [-83, -58, Math.PI / 2], percy_north: [-64, -108, Math.PI],
  hennessy_center: [-10, 2.4, Math.PI / 2], hennessy_newsstand: [-27.8, 1.4, 0], hennessy_payphone: [20, 21.9, 0],
  sogo_crossing: [82, 12, 0], sogo_plaza: [85, 33, Math.PI], sogo_plaza_entry: [85, 22.5, 0],
  sogo_payphone: [56, 21.9, 0], sogo_dai_pai_dong: [68, 42, Math.PI / 2], typhoon_entry: [-63, -152, Math.PI],
  typhoon_promenade: [-45, -163, Math.PI], typhoon_pier: [-31, -188, -Math.PI / 2],
  typhoon_payphone: [-80, -152.1, 0], typhoon_crab_boat: [20, -191.3, 0], substory_pager: [-40, 22.6, 0],
  substory_debt: [-118, 20.4, 0], typhoon_lesson: [-30, -166, -Math.PI / 2],
  percy_karaoke: [-70.6, -68.5, Math.PI / 2], hennessy_film: [10.4, 31, Math.PI],
  percy_laundry: [-57.6, -73.4, -Math.PI / 2], typhoon_dance: [-130, -156.5, Math.PI], typhoon_dice: [-116.5, -151.2, Math.PI],
  typhoon_ring: [38, -160, -Math.PI / 2], hennessy_photo: [43.8, 20.6, Math.PI],
};

export function loc(id: string): { position: Vector3; yaw: number } {
  const l = LOCS[id];
  if (!l) throw new Error(`unknown location ${id}`);
  return { position: new Vector3(l[0], 0, l[1]), yaw: l[2] };
}

function hotspot(id: string, kind: HotspotDef['kind'], x: number, z: number, shopId?: string): HotspotDef {
  return { id, kind, position: new Vector3(x, 0, z), radius: 1.6, label: '', shopId } as HotspotDef;
}

const HOTSPOTS = [
  hotspot('hs_curry_fishball', 'vendor', -60, -24, 'shop_curry_fishball'),
  hotspot('hs_cha_chaan_teng', 'vendor', -70.4, -39.2, 'shop_cha_chaan_teng'),
  hotspot('hs_newsstand', 'vendor', -30, 2.8, 'shop_newsstand'),
  hotspot('hs_crab_boat', 'vendor', 20, -187.8, 'shop_crab_boat'),
  hotspot('hs_payphone_percy', 'payphone', -57.7, -46),
  hotspot('hs_lost_pager', 'pickup', -40, 22.6),
  hotspot('hs_taxi_percy', 'taxi', -59.4, -67.4),
  hotspot('hs_taxi_hennessy', 'taxi', -20.5, 3.8),
];

const ENEMIES: Record<EncounterId, Array<[string, string]>> = {
  prologue_alley: [['goon_a', '東星打仔'], ['goon_b', '東星打仔'], ['goon_c', '東星打仔']],
  typhoon_ambush: [['tiger', '笑面虎'], ['goon_d', '東星打仔']],
  train_wingchun: [['boss_shrimp', '蝦叔']],
  train_hunggar: [['boss_auntie', '魚蛋嬸']],
  mole_ambush: [['goon_g', '東星打仔'], ['goon_h', '東星刀手']],
  mole_tiger: [['boss_tiger', '笑面虎']],
  mole_fai: [['boss_fai', '鬼仔輝']],
  substory_film: [['goon_i', '武師'], ['goon_j', '武師']],
  sogo_goons: [['goon_e', '東星打仔'], ['goon_f', '東星打仔']],
  sogo_boss: [['boss_crow', '烏鴉']],
  substory_debt: [['collector_a', '收數佬'], ['collector_b', '收數佬']],
  substory_dice: [['minder_a', '睇場'], ['minder_b', '睇場']],
  substory_ring: [['boxer_a', '拳館虎仔'], ['boxer_b', '拳館細威']],
  random_street: [],
};

/** Who turns up once the first wave is down. */
const LATER: Partial<Record<EncounterId, [string, string]>> = { substory_ring: ['boss_tai', '鐵膝阿泰'] };

type FakeChar = ICharacter & { ko(): void };
type FakeCat = ICat & { walk(dt: number): void };

/** Goes where it is sent, in straight lines. */
function fakeCat(id: string, at: Vector3, yaw: number): FakeCat {
  const position = at.clone();
  let path: Vector3[] = [];
  let speed = 0;
  return {
    id, position, facing: yaw, pose: 'stand',
    get moving() {
      return path.length > 0;
    },
    go: (to, v) => {
      path = to.map((p) => p.clone());
      speed = v;
    },
    stop: () => void (path = []),
    teleport: (p) => {
      path = [];
      position.copy(p);
    },
    watch: () => undefined,
    walk: (dt) => {
      let left = speed * dt;
      while (path[0] && left > 0) {
        const d = path[0].distanceTo(position);
        if (d > left) return void position.add(path[0].clone().sub(position).setLength(left));
        left -= d;
        position.copy(path[0]);
        path.shift();
      }
    },
  };
}

export function makeGame(debug: { chapter?: number; skipIntro?: boolean } = {}) {
  const bus = new Bus();
  const state = new Fsm(bus);
  const scene = new Object3D();
  const chars = new Map<string, FakeChar>();
  const interactables = new Map<string, IInteractable>();
  const saveables = new Map<string, ISaveable>();
  const toasts: string[] = [];
  const lines: DialogueLineView[] = [];
  const sfx: string[] = [];
  const titles: string[] = [];
  const saves: string[] = [];
  const items = new Map<string, number>();
  const cards: string[] = [];
  const styles = new Set<string>();
  let skip: (() => void) | null = null;
  let songScore = 70;
  let diceNight: DiceResult = { net: 0, rounds: 3, caught: false };
  let photoScore: number | null = 80;
  const cats = new Map<string, ICat>();
  const shops: string[] = [];
  const tables: DiceTable[] = [];
  let task: TaskView | null = null;
  let carrying: string | null = null;
  /** Someone in the way: the next bump() finds him. */
  let bystander: Vector3 | null = null;
  const walking = new Map<string, Vector3>();
  let choose: ((view: DialogueLineView) => number) | null = null;
  /** Lines wait for the test to move on instead of being answered at once. */
  let holdLines = false;
  let money = 500;
  let stored: string | null = null;

  function makeChar(id: string, name: string, role: string): FakeChar {
    const object3d = new Object3D();
    scene.add(object3d);
    let alive = true;
    const c = {
      id, kind: 'character', role, faction: 'neutral', displayName: name, object3d, position: object3d.position,
      facing: 0, brain: null, idleClip: 'idle', combatState: 'idle', hp: 100, maxHp: 100,
      rig: { getClipDef: (clip: string) => ({ loop: clip === 'idle' }), speak: () => undefined, lookAt: () => undefined },
      isAlive: () => alive,
      ko: () => void (alive = false),
      getForward: (out = new Vector3()) => out.set(Math.sin(c.facing), 0, Math.cos(c.facing)),
      faceTowards: (p: Vector3) => void (c.facing = Math.atan2(p.x - c.position.x, p.z - c.position.z)),
      teleport: (p: Vector3, yaw?: number) => {
        c.position.copy(p);
        if (yaw !== undefined) c.facing = yaw;
      },
      moveTo: async (p: Vector3) => void c.position.copy(p),
      playAnim: () => undefined,
      setDesiredVelocity: (v: Vector3) => void walking.set(id, v.clone()),
      setVisible: () => undefined,
    };
    const fake = c as unknown as FakeChar;
    chars.set(id, fake);
    return fake;
  }

  const player = makeChar('player', '浩南', 'player');
  const entities = {
    player, playerInputEnabled: true, density: 1,
    spawnCharacter: (def: CharacterSpawnDef) => {
      const c = makeChar(def.id ?? `char_${chars.size}`, def.name, def.role);
      c.teleport(def.position, def.yaw);
      return c;
    },
    despawn: (id: string) => {
      const c = chars.get(id);
      if (c) scene.remove(c.object3d);
      chars.delete(id);
      walking.delete(id);
    },
    getCharacter: (id: string) => chars.get(id) ?? null,
    queryRadius: (at: Vector3, r: number) => [...chars.values()].filter((c) => c.position.distanceTo(at) <= r),
    getCharacters: (f: { role?: string; alive?: boolean } = {}) =>
      [...chars.values()].filter((c) => (!f.role || c.role === f.role) && (f.alive === undefined || c.isAlive() === f.alive)),
    setPedestrianDensity: (d: number) => void (entities.density = d),
    bump: () => {
      const at = bystander;
      bystander = null;
      return at;
    },
    carry: (kind: string | null) => void (carrying = kind),
    spawnCat: (id: string, _coat: number, at: Vector3, yaw = 0) => {
      const cat = fakeCat(id, at, yaw);
      cats.set(id, cat);
      return cat;
    },
    removeCat: (id: string) => void cats.delete(id),
  };

  const combat = {
    started: [] as string[],
    randomEnabled: false,
    autoWin: false,
    active: null as EncounterId | null,
    ally: null as ICharacter | null,
    allies: [] as string[],
    progress: { exp: 0, addExp: (n: number) => void (combat.progress.exp += n), unlockStyle: (s: string) => void styles.add(s) },
    setAlly: (c: ICharacter | null) => void (combat.ally = c),
    resolve: null as ((r: { encounterId: EncounterId; victory: boolean; moneyEarned: number }) => void) | null,
    prepareEncounter: (id: EncounterId) =>
      ENEMIES[id].map(([cid, name], i) =>
        chars.get(cid) ?? entities.spawnCharacter({
          id: cid, name, role: 'enemy', faction: 'tungStar', appearance: 'goon',
          position: player.position.clone().add(new Vector3(i * 1.5, 0, 6)),
        } as unknown as CharacterSpawnDef)),
    startEncounter: (id: EncounterId) => {
      combat.prepareEncounter(id);
      combat.active = id;
      combat.started.push(id);
      if (combat.ally) combat.allies.push(`${id}:${combat.ally.id}`);
      state.transition('combat');
      bus.emit('combat:start', { encounterId: id, enemyIds: [], isBoss: id === 'sogo_boss' });
    },
    waitForEncounter: (id: EncounterId) =>
      new Promise((resolve: (r: { encounterId: EncounterId; victory: boolean; moneyEarned: number }) => void) => {
        expect(combat.active).toBe(id);
        combat.resolve = resolve;
        if (combat.autoWin) setImmediate(() => combat.finish(true));
      }),
    finish: (victory: boolean) => {
      const id = combat.active;
      if (!id || !combat.resolve) throw new Error('no fight to finish');
      const late = LATER[id];
      if (late) makeChar(...late, 'enemy').ko();
      for (const [cid] of ENEMIES[id]) {
        if (cid.startsWith('boss_')) chars.get(cid)?.ko();
        else if (victory) entities.despawn(cid);
      }
      state.transition(victory ? 'freeRoam' : 'gameOver');
      const result = { encounterId: id, victory, moneyEarned: 0 };
      bus.emit('combat:end', result);
      combat.active = null;
      combat.resolve(result);
    },
    setRandomEncountersEnabled: (on: boolean) => void (combat.randomEnabled = on),
  };

  const save = {
    register: (s: ISaveable) => void saveables.set(s.saveKey, s),
    save: (meta: { chapterZh: string; locationZh: string }) => {
      const data: Record<string, unknown> = {};
      for (const [k, s] of saveables) data[k] = s.serialize();
      stored = JSON.stringify(data);
      saves.push(`${meta.chapterZh}/${meta.locationZh}`);
      bus.emit('save:done', { meta });
    },
    load: () => {
      if (!stored) return false;
      const data = JSON.parse(stored) as Record<string, unknown>;
      for (const [k, s] of saveables) s.deserialize(data[k]);
      return true;
    },
    resetAll: () => saveables.forEach((s) => s.reset()),
  };

  const done = Promise.resolve();
  const ctx = {
    debug: { enabled: true, chapter: debug.chapter ?? null, skipIntro: debug.skipIntro ?? false, god: false },
    engine: { scene },
    events: bus,
    input: { getLabel: (a: string) => a.toUpperCase() },
    state,
    cameraRig: {
      setDialogueFraming: () => undefined, playSequence: () => done, stopSequence: () => undefined,
      snapBehindTarget: () => undefined, shake: () => undefined,
    },
    interactions: { register: (i: IInteractable) => void interactables.set(i.id, i) },
    audio: { playSfx: (id: string) => void sfx.push(id), playMusic: () => undefined },
    world: {
      currentZone: 'percy', weather: 'rain',
      getLocation: loc, getHotspots: () => HOTSPOTS, isWalkable: () => true, getZoneAt: () => 'percy',
      setWeather: (k: string) => void (ctx.world.weather = k),
      getTrams: () => [new Vector3(28, 0, 14)],
    },
    physics: { raycast: () => null },
    entities,
    combat,
    inventory: {
      get money() {
        return money;
      },
      count: (id: string) => items.get(id) ?? 0,
      addItem: (id: string, n = 1) => void items.set(id, (items.get(id) ?? 0) + n),
      removeItem: (id: string, n = 1) => {
        if ((items.get(id) ?? 0) < n) return false;
        items.set(id, (items.get(id) ?? 0) - n);
        return true;
      },
      addMoney: (n: number) => void (money += n),
      spendMoney: (n: number) => {
        if (money < n) return false;
        money -= n;
        return true;
      },
      getShop: (id: string) => ({ id, nameZh: id }),
      getItemDef: (id: string) => ({ id, nameZh: id }),
    },
    ui: {
      presentLine: (view: DialogueLineView) => {
        lines.push(view);
        if (!view.choices) return holdLines ? new Promise<number>(() => undefined) : Promise.resolve(-1);
        return Promise.resolve(choose?.(view) ?? view.choices.findIndex((c) => !c.disabled));
      },
      hideDialogue: () => undefined,
      showSubtitle: (text: string) => void lines.push({ speaker: '', text }),
      toast: (text: string) => void toasts.push(text),
      showChapterTitle: (chapter: string) => {
        titles.push(chapter);
        return done;
      },
      showNameCard: (name: string) => {
        cards.push(name);
        return done;
      },
      setSkip: (fn: (() => void) | null) => void (skip = fn),
      playKaraoke: () => Promise.resolve({ score: songScore, maxCombo: 10, perfect: 10, good: 4, miss: 2 }),
      showLocationBanner: () => undefined,
      showCredits: () => done,
      openShop: (id: string) => {
        shops.push(id);
        return done;
      },
      setTask: (t: TaskView | null) => void (task = t),
      playDice: (table: DiceTable) => {
        tables.push(table);
        return Promise.resolve(diceNight);
      },
      playPhoto: () => Promise.resolve(photoScore === null ? null : { score: photoScore, image: null }),
      setLetterbox: () => undefined,
      setHudVisible: () => undefined,
      fade: () => done,
    },
    save,
  };

  const narrative = new Narrative(ctx as unknown as GameContext);
  Object.assign(ctx, { narrative });
  narrative.init();

  const time: GameTime = { dt: 0.25, realDt: 0.25, elapsed: 0, realElapsed: 0, frame: 0 };
  const step = async (): Promise<void> => {
    time.frame += 1;
    time.realElapsed += time.realDt;
    for (const [id, v] of walking) chars.get(id)?.position.addScaledVector(v, time.dt);
    for (const c of cats.values()) (c as FakeCat).walk(time.dt);
    narrative.update(time);
    await new Promise<void>((r) => setImmediate(r));
  };

  return {
    ctx, bus, state, narrative, player, combat, toasts, lines, sfx, titles, saves, items, entities, cards, styles,
    skip: () => skip?.(),
    holdLines: (on: boolean) => void (holdLines = on),
    songScore: (n: number) => void (songScore = n),
    diceNight: (r: DiceResult) => void (diceNight = r),
    photoScore: (n: number | null) => void (photoScore = n),
    cats, shops, tables,
    task: () => task,
    carrying: () => carrying,
    bystander: (at: Vector3) => void (bystander = at),
    /** Finer steps, for games of reaction. */
    dt: (sec: number) => void (time.dt = time.realDt = sec),
    step,
    choose: (fn: (view: DialogueLineView) => number) => void (choose = fn),
    beat: () => (saveables.get('narrative')?.serialize() as { beat: string }).beat,
    pendingFight: () => (saveables.get('narrative')?.serialize() as { pendingFight: string | null }).pendingFight,
    interactable: (id: string) => {
      const i = interactables.get(id);
      if (!i) throw new Error(`no interactable ${id}`);
      return i;
    },
    goTo: (at: string) => player.teleport(loc(at).position),
    stored: () => stored,
    restore: (data: string | null) => void (stored = data),
    async until(pred: () => boolean, maxSteps = 4000): Promise<void> {
      for (let i = 0; i < maxSteps; i++) {
        if (pred()) return;
        await step();
      }
      const recent = bus.log.slice(-8).map(([t, p]) => `${t} ${JSON.stringify(p ?? {})}`).join('\n');
      throw new Error(`timed out in state ${state.mode}, beat ${this.beat()}; last events:\n${recent}`);
    },
    async advance(sec: number): Promise<void> {
      for (let t = 0; t < sec; t += time.realDt) await step();
    },
  };
}

export type Game = ReturnType<typeof makeGame>;

export const quest = (g: Game, id: string) => g.narrative.getQuests().find((q) => q.id === id)?.status;

export async function talkTo(g: Game, npc: string): Promise<void> {
  const talk = g.interactable(`talk_${npc}`);
  expect(talk.isEnabled()).toBe(true);
  const ended = g.bus.payloads('dialogue:end').length;
  talk.interact();
  await g.until(() => g.state.is('freeRoam') && g.bus.payloads('dialogue:end').length > ended);
}
