/** 支線「老公去咗邊」: 玲姐's husband slips out every night in clean shoes. */
import { L, advanceQuest, completeQuest, giveMoney, setFlag } from '../dialogue/logic';
import type { Choice, DialogueGraph, DialogueNode } from '../dialogue/types';

const OFFER: Choice[] = [
  { text: '我幫你跟吓佢。', next: 'go' },
  { text: '信吓佢啦。', next: 'later' },
];

const OUTCOMES: Record<string, DialogueNode> = {
  go: {
    lines: [
      L('ling', '佢啱啱出門口！佢疑心好大，成日擰轉頭，你見佢停低，就唔好郁！', 'He\'s just leaving! He\'s jumpy, always looking back. When he stops, you freeze!', 'point'),
    ],
    end: 'tail',
  },
  later: { lines: [L('ling', '信？我信咗廿年，佢今個月先開始擦鞋！', 'Trust him? I have, for twenty years. He only started polishing his shoes this month!', 'crossArms')] },
};

export const TAIL_INTRO: DialogueGraph = {
  id: 'tail_intro',
  entry: 'start',
  with: 'npc_laundry',
  nodes: {
    start: {
      lines: [
        L('ling', '靚仔，你識唔識跟人？', 'Handsome, do you know how to follow someone?'),
        L('hoNam', '我平時都係俾人跟。', 'Usually I\'m the one being followed.'),
        L('ling', '我老公阿炳，晚晚八點話去買豉油，去足兩個鐘，返嚟一枝豉油都冇！', 'My husband Bing. Every night at eight he goes out for soy sauce. Two hours! And no soy sauce!', 'talkAngry'),
        L('ling', '佢仲擦晒鞋，搽晒古龍水。你話，係咪出面有人？', 'Shoes polished, cologne on. Tell me: is there somebody else?'),
      ],
      effects: [advanceQuest('sub_tail', 'follow')],
      choices: OFFER,
    },
    ...OUTCOMES,
  },
};

export const TAIL_AGAIN: DialogueGraph = {
  id: 'tail_again',
  entry: 'start',
  with: 'npc_laundry',
  nodes: {
    start: {
      lines: [L('ling', '佢又話去買豉油喇！今次跟唔跟？', 'He\'s off for soy sauce again! Will you follow him this time?', 'point')],
      choices: OFFER,
    },
    ...OUTCOMES,
  },
};

const retry = (id: string, text: string, gloss: string): DialogueGraph => ({
  id,
  entry: 'start',
  nodes: {
    start: {
      lines: [L('hoNam', text, gloss)],
      choices: [
        { text: '返去再跟過。', next: 'again' },
        { text: '今晚算數。', next: 'enough' },
      ],
    },
    again: { lines: [L('hoNam', '佢個豉油樽，仲係吉嘅。', 'That soy sauce bottle is still empty.')], end: 'retry' },
    enough: { lines: [L('hoNam', '遲啲返去搵玲姐。', 'I\'ll go back to Ling later.')] },
  },
});

export const TAIL_LOST = retry('tail_lost', '跟甩咗。佢行得慢，條路倒係好熟。', 'Lost him. He\'s slow, but he knows these streets.');
export const TAIL_SEEN = retry('tail_seen', '俾佢見到。佢即刻兜返屋企。', 'He saw me. Went straight back home.');

/** Cutscene: what he has been doing at the end of the promenade. */
export const TAIL_LESSON: DialogueGraph = {
  id: 'tail_lesson',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        { ...L('crabKeung', 'One, two, cha-cha-cha！屁股呀炳哥！郁個屁股！', 'One, two, cha-cha-cha! The hips, Bing! Move the hips!', 'dance'), face: 'bing' },
        { ...L('bing', '我郁緊㗎喇！佢自己唔肯郁！', 'I AM moving them! They won\'t go!', 'dance'), face: 'crabKeung' },
      ],
    },
  },
};

export const TAIL_REVEAL: DialogueGraph = {
  id: 'tail_reveal',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('hoNam', '呢度賣豉油㗎？', 'Is this where they sell the soy sauce?'),
        L('bing', '死火！你，你係阿玲叫嚟㗎？', 'Oh no. Did Ling send you?', 'cower'),
        L('hoNam', '佢以為你出面有人。', 'She thinks there\'s somebody else.'),
        L('bing', '我邊有膽呀！我哋結婚嗰晚，我淨係同佢跳過一支舞，仲踩斷咗佢隻鞋踭。', 'As if I\'d dare! We danced once, on our wedding night. I broke the heel off her shoe.', 'shrug'),
        L('bing', '後日就係廿週年。我想還返支舞畀佢。', 'The day after tomorrow is twenty years. I want to give her that dance back.', 'nod'),
        L('crabKeung', '學咗三個禮拜，行得仲橫過我啲蟹！', 'Three weeks of lessons and he still walks more sideways than my crabs!', 'crossArms'),
        L('bing', '求吓你，唔好話佢知！', 'I beg you, don\'t tell her!', 'bow'),
      ],
      effects: [advanceQuest('sub_tail', 'report')],
    },
  },
};

export const TAIL_REPORT: DialogueGraph = {
  id: 'tail_report',
  entry: 'start',
  with: 'npc_laundry',
  nodes: {
    start: {
      lines: [
        L('ling', '點呀？你即管講，我頂得住。', 'Well? Say it. I can take it.', 'crossArms'),
      ],
      choices: [
        { text: '佢冇對你唔住。著返對跳舞鞋，去海旁。', next: 'secret' },
        { text: '佢喺海旁學緊跳舞，想畀個驚喜你。', next: 'truth' },
      ],
    },
    secret: {
      lines: [
        L('ling', '跳舞鞋？我嗰對，斷咗踭廿年喇。', 'Dancing shoes? Mine lost a heel twenty years ago.'),
        L('hoNam', '佢記得。', 'He remembers.', 'nod'),
        L('ling', '佢，佢都會記得嘢㗎？', 'He remembers something? Him?'),
      ],
      next: 'thanks',
    },
    truth: {
      lines: [
        L('ling', '佢？跳舞？佢行直路都踩到自己隻腳！', 'Him? Dancing? He trips over his own feet walking straight!', 'cheer'),
        L('hoNam', '所以佢學咗三個禮拜。', 'That\'s why it\'s taken three weeks.'),
        L('ling', '傻佬。我會扮晒唔知。', 'Silly man. I\'ll act surprised.'),
      ],
      next: 'thanks',
    },
    thanks: {
      lines: [L('ling', '呢啲你攞住。以後你啲恤衫，我包洗包燙！', 'Take this. And your shirts are on the house from now on!', 'bow')],
      effects: [giveMoney(600), completeQuest('sub_tail'), setFlag('tail_done')],
      end: 'dance',
    },
  },
};

/** Under the bulbs, every night after. */
export const TAIL_POST: DialogueGraph = {
  id: 'tail_post',
  entry: 'start',
  with: 'npc_laundry',
  nodes: {
    start: {
      lines: [
        { ...L('ling', '右腳呀老公！右腳！', 'Right foot, dear! The RIGHT foot!', 'dance'), face: 'bing' },
        { ...L('bing', '呢隻咪就係右腳囉！', 'This IS the right foot!', 'dance'), face: 'ling' },
        L('hoNam', '跳得唔錯。', 'Not bad at all.', 'nod'),
      ],
    },
  },
};
