/**
 * Minimap / radar markers. The HUD pulls them every frame, so the list is
 * cached and only rebuilt after the story changes. NPC markers hold the
 * character's live position vector, so they follow without rebuilding.
 */
import type { QuestMarker } from '../../core/types';
import { questDef, type QuestId } from '../scripts/quests';
import { beatDef } from '../story/beats';
import type { Rt } from './Env';
import type { CatHunt } from './CatHunt';
import type { Npcs } from './Npcs';
import { photoMarkers } from './PhotoSpots';

const PAYPHONE_LABEL = '公眾電話';
const TAXI_LABEL = '的士站';

/** Substories and who to see about them; `away` is the stage that is played out somewhere else. */
const GIVERS: ReadonlyArray<readonly [quest: QuestId, npc: string, away?: string]> = [
  ['sub_debt', 'npc_debtor'], ['sub_film', 'npc_director'], ['sub_hunggar', 'npc_auntie'], ['sub_karaoke', 'npc_singer'],
  ['sub_delivery', 'npc_ctt_boss'], ['sub_tail', 'npc_laundry'], ['sub_dice', 'npc_dicer'], ['sub_ring', 'npc_promoter'],
  ['sub_pager', 'npc_pager_owner', 'find'], ['sub_cat', 'npc_newsstand', 'find'], ['sub_photo', 'npc_photographer', 'shoot'],
];

export class Markers {
  private cache: QuestMarker[] | null = null;
  /** The job's markers that went into the cache: a job hands out a new array whenever they change. */
  private tasks: readonly QuestMarker[] = [];

  constructor(
    private readonly rt: Rt,
    private readonly npcs: Npcs,
    private readonly cat: CatHunt,
  ) {}

  invalidate(): void {
    this.cache = null;
  }

  get(): QuestMarker[] {
    const { markers } = this.rt.acts;
    if (markers !== this.tasks) this.invalidate();
    this.tasks = markers;
    this.cache ??= this.build();
    return this.cache;
  }

  private build(): QuestMarker[] {
    const out: QuestMarker[] = [...this.tasks];
    this.main(out);
    this.substories(out);
    this.fixtures(out);
    return out;
  }

  private main(out: QuestMarker[]): void {
    const { ctx, story } = this.rt;
    const def = beatDef(story.beat);
    if (!def.quest) return;
    const label = questDef(def.quest.id).titleZh;
    const t = def.trigger;
    const position = t.kind === 'talk' ? this.npcs.get(t.npc)?.position : t.kind === 'zone' ? ctx.world.getLocation(t.at).position : undefined;
    if (position) out.push({ id: 'main', kind: 'main', position, label });
  }

  private substories(out: QuestMarker[]): void {
    const { quests } = this.rt.story;
    for (const [id, npc, away] of GIVERS) {
      const status = quests.status(id);
      const here = status === 'available' || (status === 'active' && quests.stage(id) !== away);
      if (here) this.npcMarker(out, npc, questDef(id).titleZh);
    }
    if (quests.isActive('sub_pager', 'find')) this.hotspotMarker(out, 'hs_lost_pager', questDef('sub_pager').titleZh);
    const cat = this.cat.marker();
    if (cat) out.push(cat);
    out.push(...photoMarkers(this.rt));
  }

  private npcMarker(out: QuestMarker[], npc: string, label: string): void {
    const c = this.npcs.get(npc);
    if (c) out.push({ id: `sub_${npc}`, kind: 'substory', position: c.position, label });
  }

  private hotspotMarker(out: QuestMarker[], id: string, label: string): void {
    const hs = this.rt.ctx.world.getHotspots().find((h) => h.id === id);
    if (hs && !this.rt.story.getFlag('pager_picked')) out.push({ id: `sub_${id}`, kind: 'substory', position: hs.position, label });
  }

  private fixtures(out: QuestMarker[]): void {
    const { ctx } = this.rt;
    for (const hs of ctx.world.getHotspots()) {
      if (hs.kind === 'vendor' && hs.shopId) out.push({ id: hs.id, kind: 'shop', position: hs.position, label: ctx.inventory.getShop(hs.shopId).nameZh });
      if (hs.kind === 'payphone') out.push({ id: hs.id, kind: 'save', position: hs.position, label: PAYPHONE_LABEL });
      if (hs.kind === 'taxi') out.push({ id: hs.id, kind: 'taxi', position: hs.position, label: TAXI_LABEL });
    }
  }
}
