import { describe, expect, it } from 'vitest';
import { bossFor } from '../../combat/boss/profiles';
import { BANTER } from '../scripts/banter';
import { BARKS, PASSERBY } from '../scripts/barks';
import { AFTER_FIGHT, LEAD_INS, NAME_CARDS } from '../scripts/fights';
import { RAIN_SONG } from '../scripts/karaoke';
import { TAXI_ASK, TAXI_BROKE, TAXI_CHAT } from '../scripts/taxi';
import { PLAYABLE_CHAPTERS, beatInRange, type PlayableChapter } from '../story/beats';
import { DIALOGUES, MAIN_STORY_DIALOGUES, type DialogueId } from '../scripts/index';
import { CUTSCENE_ONLY_IDS, NPCS } from '../scripts/npcs';
import { QUESTS } from '../scripts/quests';
import { SPEAKERS } from '../scripts/speakers';
import { STORY_ITEMS } from '../story/chapters';
import { L } from './logic';
import type { DialogueGraph } from './types';
import { allEffects, bannedText, itemsGiven, validateGraph } from './validate';

const graphs = Object.entries(DIALOGUES) as Array<[DialogueId, DialogueGraph]>;
const npcIds = new Set(NPCS.map((n) => n.id));

/** Which chapter's STORY_ITEMS each main-story dialogue counts towards. */
const CHAPTER_OF: Record<string, PlayableChapter> = {
  intro: 1, ch1_chicken: 1, ch1_alley: 1, ch1_after: 1, ch1_stall: 1,
  ch2_card: 2, ch2_ambush: 2, ch2_shrimp: 2, ch2_lesson: 2, ch2_lesson_after: 2,
  ch3_page: 3, ch3_rescue: 3, ch3_rescue_after: 3, ch3_tiger: 3, ch3_fai: 3, ch3_truth: 3, ch3_truth_go: 3,
  ch4_crossing: 4, ch4_crow: 4, ending: 4, ending_brothers: 4, ending_boss: 4, ending_spared: 4, ending_handed: 4,
  ending_supper: 4, ending_rain: 4, stinger: 4,
};

describe('dialogue graphs', () => {
  it.each(graphs)('%s is registered under its own id and is sound', (key, g) => {
    expect(g.id).toBe(key);
    expect(validateGraph(g)).toEqual([]);
  });

  it('conversation partners exist', () => {
    for (const [, g] of graphs) {
      if (g.with) expect(npcIds.has(g.with), `${g.id} with ${g.with}`).toBe(true);
    }
  });

  it('speaker character ids exist', () => {
    const known = new Set([...npcIds, ...CUTSCENE_ONLY_IDS, 'player', 'boss_crow']);
    for (const s of Object.values(SPEAKERS) as Array<{ characterId?: string }>) {
      if (s.characterId) expect(known.has(s.characterId), s.characterId).toBe(true);
    }
  });

  it('main-story dialogues hand out exactly STORY_ITEMS per chapter', () => {
    for (const ch of PLAYABLE_CHAPTERS) {
      const given = new Map<string, number>();
      for (const id of MAIN_STORY_DIALOGUES.filter((d) => CHAPTER_OF[d] === ch)) {
        for (const [item, n] of itemsGiven(DIALOGUES[id])) given.set(item, (given.get(item) ?? 0) + n);
      }
      expect(given).toEqual(new Map(STORY_ITEMS[ch]));
    }
    expect(Object.keys(CHAPTER_OF).sort()).toEqual([...MAIN_STORY_DIALOGUES].sort());
  });

  it('main-story dialogues leave flags and quests to the beat table', () => {
    const owned = ['setFlag', 'startQuest', 'advanceQuest', 'completeQuest'];
    for (const id of MAIN_STORY_DIALOGUES) {
      expect(allEffects(DIALOGUES[id]).filter((e) => owned.includes(e.type)), id).toEqual([]);
    }
  });

  it('substory dialogues only touch their own quest', () => {
    const own: Record<string, string> = {
      debt: 'sub_debt', pager: 'sub_pager', film: 'sub_film', hunggar: 'sub_hunggar', karaoke: 'sub_karaoke',
      delivery: 'sub_delivery', cat: 'sub_cat', tail: 'sub_tail', dice: 'sub_dice', photo: 'sub_photo', ring: 'sub_ring',
    };
    for (const [key, g] of graphs) {
      const quest = own[key.split('_')[0] as string];
      if (!quest) continue;
      for (const e of allEffects(g)) {
        if ('quest' in e) expect(e.quest, key).toBe(quest);
      }
    }
  });
});

describe('other script text', () => {
  it('barks are non-empty, clean and belong to real NPCs', () => {
    for (const b of BARKS) {
      expect(npcIds.has(b.npc), b.npc).toBe(true);
      expect(b.lines.length).toBeGreaterThan(0);
      for (const t of b.lines) expect(bannedText(t), t).toBe(false);
    }
  });

  it('passer-by chatter is non-empty and clean', () => {
    for (const b of PASSERBY) {
      expect(b.npc).toBe('pedestrian');
      expect(b.lines.length).toBeGreaterThan(0);
      for (const t of b.lines) expect(bannedText(t), t).toBe(false);
    }
  });

  it('fight lines are clean', () => {
    for (const f of [...Object.values(LEAD_INS), ...Object.values(AFTER_FIGHT)]) {
      expect(bannedText(f.text), f.text).toBe(false);
    }
  });

  it('walking banter is clean, in range and said by people who exist', () => {
    expect(new Set(BANTER.map((b) => b.id)).size).toBe(BANTER.length);
    for (const b of BANTER) {
      expect(beatInRange(b.from, undefined, b.until), b.id).toBe(true);
      for (const [who, text] of b.lines) {
        expect(SPEAKERS[who].name, b.id).not.toBe('');
        expect(bannedText(text), text).toBe(false);
      }
    }
  });

  it('taxi chatter and lyrics are clean', () => {
    const all = [TAXI_ASK, TAXI_BROKE, ...TAXI_CHAT, ...RAIN_SONG.lines];
    for (const { text, gloss } of all) for (const t of [text, gloss]) expect(bannedText(t), t).toBe(false);
  });

  it('name cards say what the boss bar says', () => {
    const boss = { shrimp: 'shrimp', auntie: 'auntie', tiger: 'tiger', fai: 'fai', crow: 'boss', thai: 'thai' } as const;
    for (const [card, archetype] of Object.entries(boss) as Array<[keyof typeof boss, (typeof boss)[keyof typeof boss]]>) {
      const { name, title, nameEn } = bossFor(archetype) ?? {};
      expect(NAME_CARDS[card], card).toEqual({ name, title, nameEn });
    }
  });

  it('quest text is clean', () => {
    for (const q of QUESTS) {
      for (const t of [q.titleZh, q.titleEn, q.descriptionZh, ...q.stages.map((s) => s.objectiveZh)]) {
        expect(bannedText(t), t).toBe(false);
      }
    }
  });
});

describe('validateGraph', () => {
  it('reports broken graphs', () => {
    const bad: DialogueGraph = {
      id: 'bad',
      entry: 'a',
      nodes: {
        a: { lines: [L('hoNam', '……')], choices: [{ text: '', next: 'zzz', condition: { type: 'money', atLeast: 1 } }] },
        orphan: { lines: [], effects: [{ type: 'advanceQuest', quest: 'sub_debt', stage: 'nope' }] },
      },
    };
    const problems = validateGraph(bad).join('\n');
    expect(problems).toMatch(/bad text/);
    expect(problems).toMatch(/missing node zzz/);
    expect(problems).toMatch(/every choice is conditional/);
    expect(problems).toMatch(/bad choice text/);
    expect(problems).toMatch(/orphan: unreachable/);
    expect(problems).toMatch(/orphan: no lines/);
    expect(problems).toMatch(/unknown stage sub_debt\/nope/);
  });

  it('flags ellipses and placeholders', () => {
    for (const t of ['...', '…', '等等……', 'TODO', 'Lorem ipsum', '  ']) expect(bannedText(t), t).toBe(true);
    expect(bannedText('五二零，一三一四！')).toBe(false);
  });
});
