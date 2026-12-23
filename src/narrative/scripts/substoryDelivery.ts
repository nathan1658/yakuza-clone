/** 支線「冰室外賣」: three orders, one pair of legs, and nobody drinks cold milk tea. */
import { L, advanceQuest, completeQuest, giveItem, giveMoney, setFlag } from '../dialogue/logic';
import type { Choice, DialogueGraph, DialogueNode, Effect, Line } from '../dialogue/types';

const OFFER: Choice[] = [
  { text: '我幫你送。', next: 'go' },
  { text: '買嘢食先。', next: 'shop' },
  { text: '唔得閒。', next: 'no' },
];

const OUTCOMES: Record<string, DialogueNode> = {
  go: {
    lines: [
      L('cttBoss', '好嘢！三份邊份先送都得，記住，跑就跑，唔好撞親人，一撞就倒瀉！', 'You\'re a star! Any order you like. Run if you have to, but don\'t bump anyone or it spills!', 'cheer'),
    ],
    end: 'deliver',
  },
  shop: { lines: [L('cttBoss', '食啲咩呀？', 'What\'ll it be?', 'nod')], end: 'shop' },
  no: { lines: [L('cttBoss', '唉，唔通要我自己踩單車？我膝頭唔得㗎！', 'So I\'m meant to cycle over myself? With these knees?', 'shrug')] },
};

export const DELIVERY_INTRO: DialogueGraph = {
  id: 'delivery_intro',
  entry: 'start',
  with: 'npc_ctt_boss',
  nodes: {
    start: {
      lines: [
        L('cttBoss', '弊喇弊喇！外賣仔踩單車跌咗落坑渠！', 'Disaster! The delivery boy cycled into a drain!', 'talkAngry'),
        L('hoNam', '佢冇事吖嘛？', 'Is he all right?'),
        L('cttBoss', '佢冇事，部單車有事！仲有三份外賣等緊送呀！', 'He\'s fine. The bike isn\'t! And I\'ve got three orders waiting!'),
        L('cttBoss', '報紙檔伯伯、側巷開戲嘅陳導、街尾魚蛋佬。奶茶凍咗，神仙都唔飲㗎！', 'The newsstand uncle, Director Chan in the side lane, the fishball man down the street. Not even a god drinks it cold!', 'point'),
      ],
      effects: [advanceQuest('sub_delivery', 'run')],
      choices: OFFER,
    },
    ...OUTCOMES,
  },
};

export const DELIVERY_AGAIN: DialogueGraph = {
  id: 'delivery_again',
  entry: 'start',
  with: 'npc_ctt_boss',
  nodes: {
    start: {
      lines: [L('cttBoss', '三份外賣啱啱整好，熱辣辣！', 'Three orders, just made, piping hot!', 'point')],
      choices: OFFER,
    },
    ...OUTCOMES,
  },
};

/** He settles up over the pager: whoever got the last cup hands the money across. */
const paid = (id: string, lines: Line[], effects: Effect[]): DialogueGraph => ({
  id,
  entry: 'start',
  nodes: { start: { lines, effects: [...effects, completeQuest('sub_delivery'), setFlag('delivery_done')] } },
});

export const DELIVERY_HOT = paid('delivery_hot', [
  { speaker: 'narrator', text: 'BB機響：「三份都熱辣辣！客人讚到你上天！冰室老闆上。」', gloss: 'Pager: "All three piping hot! They\'re singing your praises! — the café."', sfx: 'pager_beep' },
  L('hoNam', '送外賣，原來攰過打交。', 'Delivering is harder work than fighting.', 'nod'),
], [giveMoney(500), giveItem('milk_tea', 2)]);

export const DELIVERY_WARM = paid('delivery_warm', [
  { speaker: 'narrator', text: 'BB機響：「暖暖哋，收貨。人工過咗畀你。冰室老闆上。」', gloss: 'Pager: "Warm enough. Your pay is on its way. — the café."', sfx: 'pager_beep' },
  L('hoNam', '下次跑快啲。', 'Faster next time.'),
], [giveMoney(300), giveItem('milk_tea')]);

export const DELIVERY_COOL = paid('delivery_cool', [
  { speaker: 'narrator', text: 'BB機響：「陳導話，佢嗌嘅係熱奶茶，唔係凍奶茶。冰室老闆上。」', gloss: 'Pager: "Director Chan says he ordered HOT milk tea. — the café."', sfx: 'pager_beep' },
  L('hoNam', '走冰都要加錢㗎喎。', 'Iced costs extra, you know.', 'shrug'),
], [giveMoney(150)]);

export const DELIVERY_FAILED: DialogueGraph = {
  id: 'delivery_failed',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        { speaker: 'narrator', text: '啲奶茶凍到結咗冰。', gloss: 'The milk tea is stone cold.' },
      ],
      choices: [
        { text: '返去整過三份。', next: 'retry' },
        { text: '遲啲先。', next: 'later' },
      ],
    },
    retry: { lines: [L('hoNam', '今次捉實條路先。', 'This time I know the way.', 'nod')], end: 'retry' },
    later: { lines: [L('hoNam', '遲啲返冰室搵老闆。', 'I\'ll go back to the café later.')] },
  },
};
