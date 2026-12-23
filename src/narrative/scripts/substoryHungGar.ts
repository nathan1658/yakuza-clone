/** 支線「魚蛋嬸嘅手勢」: thirty years of stirring fishballs is a kind of training. */
import { L, advanceQuest, completeQuest, giveItem, learnStyle, setFlag } from '../dialogue/logic';
import type { Choice, DialogueGraph, DialogueNode } from '../dialogue/types';

const OFFER: Choice[] = [
  { text: '好，請嬸嬸指教。', next: 'spar' },
  { text: '我淨係想買魚蛋。', next: 'shop' },
];

const OUTCOMES: Record<string, DialogueNode> = {
  spar: {
    lines: [L('auntie', '乖！幫我睇住個爐先。嚟，入後巷，唔好嚇親啲街坊！', 'Good boy! Somebody watch my stove. Come on, into the alley. We don\'t want to scare the neighbours!', 'point')],
    end: 'fight',
  },
  shop: {
    lines: [L('auntie', '買魚蛋又得，學功夫又得，嬸嬸兩樣都係真材實料！', 'Fishballs or kung fu, Auntie only deals in the real thing!', 'nod')],
    end: 'shop',
  },
};

export const HUNGGAR_INTRO: DialogueGraph = {
  id: 'hunggar_intro',
  entry: 'start',
  with: 'npc_auntie',
  nodes: {
    start: {
      lines: [
        L('hoNam', '嬸嬸，蝦叔話你對手好硬。', 'Auntie, Uncle Shrimp says you\'ve got hard hands.'),
        L('auntie', '個死老鬼，又亂講嘢！', 'That old devil, talking nonsense again!', 'talkAngry'),
        L('auntie', '我後生嗰陣喺廣州跟師傅練過幾年洪拳啫。後嚟嫁咗人，對手淨係識攪魚蛋。', 'I trained in Hung Gar for a few years in Canton when I was young, that\'s all. Then I got married and these hands only stirred fishballs.'),
        L('auntie', '你幫我攞返啲血汗錢，我未好好多謝你。唔嫌棄嘅，嬸嬸教你幾下散手！', 'You got my money back and I never thanked you properly. If you don\'t mind an old woman, I\'ll show you a few moves!', 'taunt'),
      ],
      effects: [advanceQuest('sub_hunggar', 'spar')],
      choices: OFFER,
    },
    ...OUTCOMES,
  },
};

export const HUNGGAR_AGAIN: DialogueGraph = {
  id: 'hunggar_again',
  entry: 'start',
  with: 'npc_auntie',
  nodes: {
    start: {
      lines: [L('auntie', '點呀後生仔，今日學功夫定食魚蛋？', 'Well, young man? Kung fu or fishballs today?')],
      choices: OFFER,
    },
    ...OUTCOMES,
  },
};

/** Cutscene in the alley: the apron comes off. */
export const HUNGGAR_SPAR: DialogueGraph = {
  id: 'hunggar_spar',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('auntie', '洪拳呢家嘢，最緊要紮馬。你企得穩，天都推你唔郁。', 'With Hung Gar it\'s all in the stance. Stand firm and heaven itself can\'t push you over.'),
        L('auntie', '嚟！唔好當我係阿嬸咁打呀！', 'Come on! And don\'t you dare fight me like I\'m somebody\'s auntie!', 'taunt'),
      ],
    },
  },
};

export const HUNGGAR_AFTER: DialogueGraph = {
  id: 'hunggar_after',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('auntie', '好！夠力！成條街都未有人接得到我三爪！', 'Good! There\'s strength in you! Nobody on this street has ever taken three of my claws!', 'cheer'),
        L('hoNam', '嬸嬸，你點解唔自己打返走東星嗰班人？', 'Auntie, why didn\'t you just beat up those Tung Sing boys yourself?'),
        L('auntie', '我打走佢哋一次，佢哋聽日就嚟搞我啲街坊。有啲嘢，要你哋後生企出嚟先得。', 'If I chase them off once, tomorrow they take it out on my neighbours. Some things need you young ones to stand up for.'),
        L('auntie', '記住：寧可畀人打死，唔好畀人嚇死！嚟，食多串魚蛋！', 'Remember: better beaten to death than scared to death! Here, have more fishballs!', 'nod'),
      ],
      effects: [learnStyle('hungGar'), giveItem('curry_fishball', 3), completeQuest('sub_hunggar'), setFlag('hunggar_done')],
    },
  },
};
