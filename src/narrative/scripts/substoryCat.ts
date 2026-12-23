/** 支線「波子失蹤記」: the newsstand's cat bolted in the thunder, and only comes to people who don't run at him. */
import { L, advanceQuest, completeQuest, giveItem, giveMoney, setFlag } from '../dialogue/logic';
import type { DialogueGraph } from '../dialogue/types';

export const CAT_INTRO: DialogueGraph = {
  id: 'cat_intro',
  entry: 'start',
  with: 'npc_newsstand',
  nodes: {
    start: {
      lines: [
        L('newsUncle', '波子！波子！後生仔，你有冇見過隻橙色貓？肥肥哋㗎！', 'Bo-zi! Bo-zi! Young man, have you seen an orange cat? A plump one!', 'talkAngry'),
        L('newsUncle', '佢瞓咗喺我啲報紙上面十年，尋晚行雷，嚇到走咗去！', 'Ten years he\'s slept on my papers. Last night\'s thunder scared him off!'),
        L('newsUncle', '冇咗佢，啲蘋果日報都冇人暖。', 'Without him there\'s nobody to keep the Apple Daily warm.', 'shrug'),
      ],
      choices: [
        { text: '我幫你搵。', next: 'help' },
        { text: '買份報紙先。', next: 'shop' },
        { text: '我趕時間。', next: 'no' },
      ],
    },
    help: {
      lines: [
        L('newsUncle', '呢條魚乾你攞住！佢怕人跑埋去，你慢慢行近，蹲低餵佢，佢就會跟你返嚟。', 'Take this dried fish! He hates being run at. Walk up slowly, feed him, and he\'ll follow you home.', 'point'),
        L('hoNam', '即係同佢講數咁啫。', 'Like any negotiation.', 'nod'),
        L('newsUncle', '頭先有人見佢喺電車路嗰邊，聽住喵喵聲去啦！', 'Someone saw him down by the tram stop. Follow the meowing!'),
      ],
      effects: [giveItem('cat_treat'), advanceQuest('sub_cat', 'find')],
    },
    shop: { lines: [L('newsUncle', '自己揀，自己揀。唉，波子。', 'Help yourself. Oh, Bo-zi.')], end: 'shop' },
    no: { lines: [L('newsUncle', '見到佢就叫聲波子，佢識應㗎！', 'If you see him, call his name. He answers!')] },
  },
};

export const CAT_AGAIN: DialogueGraph = {
  id: 'cat_again',
  entry: 'start',
  with: 'npc_newsstand',
  nodes: {
    start: {
      lines: [L('newsUncle', '搵到未呀？記住，唔好跑埋去，慢慢行！', 'Any luck? Remember, don\'t run at him. Slowly!', 'point')],
      choices: [
        { text: '繼續搵。', next: 'go' },
        { text: '買啲嘢。', next: 'shop' },
      ],
    },
    go: { lines: [L('newsUncle', '佢好為食㗎，聞到魚乾實停低！', 'He\'s a glutton. One sniff of that fish and he\'ll stop!', 'nod')] },
    shop: { lines: [L('newsUncle', '隨便睇。', 'Have a look.')], end: 'shop' },
  },
};

export const CAT_RETURN: DialogueGraph = {
  id: 'cat_return',
  entry: 'start',
  with: 'npc_newsstand',
  nodes: {
    start: {
      lines: [
        L('newsUncle', '波子！你個衰仔！去咗邊呀！', 'Bo-zi! You rascal! Where have you been!', 'cheer'),
        { speaker: 'narrator', text: '波子打咗個喊露，跳返上報紙堆，瞓低。', gloss: 'Bo-zi yawns, hops up on the papers, and lies down.', sfx: 'cat_meow' },
        L('hoNam', '佢好似淨係出咗去買餸咁。', 'As if he\'d only popped out for groceries.'),
        L('newsUncle', '佢淨係肯跟好人行㗎。呢度少少心意，你唔好推！', 'He only ever follows good people. A little something, and don\'t you refuse it!', 'bow'),
      ],
      effects: [giveMoney(400), giveItem('vitasoy', 2), completeQuest('sub_cat'), setFlag('cat_done')],
    },
  },
};
