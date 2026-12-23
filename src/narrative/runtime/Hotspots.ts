/**
 * The world owns the stalls, payphones and the lost pager; this decides what
 * using them does: vendors open their shop, payphones save, taxis take you
 * across the district, the pager is picked up for 「失落嘅BB機」.
 */
import type { DialogueLineView, HotspotDef, HotspotKind, ZoneId } from '../../core/types';
import { speaker } from '../scripts/speakers';
import { placeName, TAXI_ASK, TAXI_BROKE, TAXI_CHAT, TAXI_FARE, TAXI_STANDS } from '../scripts/taxi';
import type { Run } from '../story/Run';
import { inDialogue, openShop, saveGame } from './Converse';
import { giveItem, type Rt } from './Env';

const LABELS: Record<HotspotKind, string> = { vendor: '購買', payphone: '打電話', pickup: '拾起', taxi: '搭的士' };

const PAYPHONE_PROMPT: DialogueLineView = {
  speaker: '',
  text: '要唔要打個電話返去報平安？（記錄進度）',
  gloss: 'Call home to say you are safe? (Save progress)',
  choices: [{ text: '記錄' }, { text: '唔使住' }],
};
const SAVED_TOAST = '已儲存';

async function payphone(r: Run): Promise<void> {
  const { rt, alive } = r;
  rt.ctx.audio.playSfx('payphone_pickup');
  await inDialogue(rt, 'payphone', null, alive, async () => {
    const pick = await rt.ctx.ui.presentLine(PAYPHONE_PROMPT);
    if (pick !== 0 || !alive()) return;
    rt.ctx.audio.playSfx('save');
    saveGame(rt, SAVED_TOAST);
  });
}

const RIDE_FADE_SEC = 0.6;
let rides = 0;

const driver = (line: { text: string; gloss: string }, choices?: DialogueLineView['choices']): DialogueLineView => {
  const { name, color } = speaker('taxi');
  return { speaker: name, speakerColor: color, ...line, ...(choices ? { choices } : {}) };
};

/** Pick a stand, pay, and step out there. `arrived` brings along whoever is walking with him. */
async function taxi(r: Run, from: HotspotDef, arrived: () => void): Promise<void> {
  const { rt: { ctx }, alive } = r;
  const stops = TAXI_STANDS.filter((s) => s.id !== from.id);
  await inDialogue(r.rt, 'taxi', null, alive, async () => {
    if (ctx.inventory.money < TAXI_FARE) {
      await ctx.ui.presentLine(driver(TAXI_BROKE));
      return;
    }
    const pick = await ctx.ui.presentLine(driver(TAXI_ASK, [
      ...stops.map((s) => ({ text: `${placeName(s.zone)}　HK$${TAXI_FARE}` })), { text: '唔搭住' },
    ]));
    const stop = stops[pick];
    if (!stop || !alive() || !ctx.inventory.spendMoney(TAXI_FARE)) return;
    await ctx.ui.presentLine(driver(TAXI_CHAT[rides++ % TAXI_CHAT.length]));
    if (alive()) await ride(r, stop.id, stop.zone, arrived);
  });
}

async function ride(r: Run, to: HotspotDef['id'], zone: ZoneId, arrived: () => void): Promise<void> {
  const { ctx, clock } = r.rt;
  const at = ctx.world.getHotspots().find((h) => h.id === to);
  if (!at) return;
  ctx.ui.hideDialogue();
  await ctx.ui.fade(true, RIDE_FADE_SEC);
  if (!r.alive()) return;
  ctx.audio.playSfx('car_horn', { volume: 0.6 });
  ctx.entities.player.teleport(at.position);
  arrived();
  ctx.cameraRig.snapBehindTarget();
  await clock.wait(0.9);
  await ctx.ui.fade(false, RIDE_FADE_SEC);
  if (r.alive()) ctx.ui.showLocationBanner(zone);
}

/** Whether the lost pager can be picked up right now. */
export function pagerAvailable(rt: Rt): boolean {
  const { story } = rt;
  return Boolean(story.getFlag('substories_unlocked')) && !story.getFlag('pager_picked') && story.quests.status('sub_pager') !== 'completed';
}

function pickUpPager(rt: Rt): void {
  const { ctx, story } = rt;
  story.setFlag('pager_picked', true);
  ctx.audio.playSfx('pickup');
  giveItem(ctx, 'pager_lost');
  story.quests.advance('sub_pager', story.quests.isActive('sub_pager', 'find') ? 'return' : 'owner');
}

async function use(r: Run, hs: HotspotDef, hooks: HotspotHooks): Promise<void> {
  if (hs.kind === 'vendor' && hs.shopId) {
    if (await hooks.vendor(r, hs.id)) return;
    return openShop(r.rt, hs.shopId, r.alive);
  }
  if (hs.kind === 'taxi') return taxi(r, hs, hooks.arrived);
  if (hs.kind === 'payphone') return payphone(r);
  if (hs.kind === 'pickup' && pagerAvailable(r.rt)) pickUpPager(r.rt);
}

export interface HotspotHooks {
  /** A stall keeper with something to say first: true when that took the place of shopping. */
  vendor(r: Run, id: HotspotDef['id']): Promise<boolean>;
  /** The player has just been put down somewhere else. */
  arrived(): void;
}

/** `run` executes a story task (one at a time, with resync afterwards). */
export function registerHotspots(rt: Rt, run: (task: (r: Run) => Promise<void>) => void, hooks: HotspotHooks): void {
  for (const hs of rt.ctx.world.getHotspots()) {
    rt.ctx.interactions.register({
      id: hs.id,
      label: hs.label || LABELS[hs.kind],
      radius: hs.radius,
      getPosition: () => hs.position,
      // While a job is on (see Activities) nothing else can be started.
      isEnabled: () => !rt.session.busy && (hs.kind !== 'pickup' || pagerAvailable(rt)),
      interact: () => run((r) => use(r, hs, hooks)),
    });
  }
}
