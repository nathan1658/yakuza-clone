/** 支線「海旁擂台」: three bouts inside the ropes, the last against a man who has never lost. */
import { L, advanceQuest, completeQuest, giveItem, giveMoney, setFlag } from '../dialogue/logic';
import type { Choice, DialogueGraph, DialogueNode } from '../dialogue/types';

const OFFER: Choice[] = [
  { text: '落場。', next: 'in' },
  { text: '嗰個擂主係咩人？', next: 'who' },
  { text: '再睇吓。', next: 'later' },
];

const OUTCOMES: Record<string, DialogueNode> = {
  who: {
    lines: [
      L('fatBo', '鐵膝阿泰！喺曼谷打到冇人肯同佢打，先嚟香港。七屆擂主，一場都未輸過！', 'Iron-Knee Tai! Nobody left in Bangkok would fight him, so he came here. Seven titles, never lost once!'),
      L('fatBo', '佢掃你隻腳，你唔好理。佢縮低個身，你就要閃，嗰下係飛膝！', 'Never mind when he kicks your legs. When he sinks down, dodge. That\'s the flying knee!', 'point'),
    ],
    choices: [
      { text: '落場。', next: 'in' },
      { text: '再睇吓。', next: 'later' },
    ],
  },
  in: { lines: [L('fatBo', '有種！打三場，中間冇得抖㗎！', 'That\'s the spirit! Three bouts, no rest in between!', 'cheer')], end: 'fight' },
  later: { lines: [L('fatBo', '唔急！條繩晚晚都喺度！', 'No rush! The ropes are here every night!', 'nod')] },
};

export const RING_INTRO: DialogueGraph = {
  id: 'ring_intro',
  entry: 'start',
  with: 'npc_promoter',
  nodes: {
    start: {
      lines: [
        L('fatBo', '落注落注！海旁擂台，冇拳套，冇裁判，淨係得四條繩！', 'Place your bets! The promenade ring! No gloves, no referee, just four ropes!', 'cheer'),
        L('hoNam', '邊個話事㗎？', 'Who runs this?'),
        L('fatBo', '我囉，肥波！以前喺修頓做拳證，嫌啲例多，咪自己搞！', 'Me! Fat Bo! I used to referee at Southorn. Too many rules, so I started my own!', 'point'),
        L('fatBo', '你對手，打過唔少嘢喎。連贏三場，三千蚊！', 'Those hands have been busy. Win three in a row and it\'s three thousand dollars!'),
      ],
      effects: [advanceQuest('sub_ring', 'fight')],
      choices: OFFER,
    },
    ...OUTCOMES,
  },
};

export const RING_AGAIN: DialogueGraph = {
  id: 'ring_again',
  entry: 'start',
  with: 'npc_promoter',
  nodes: {
    start: {
      lines: [L('fatBo', '點呀？班觀眾等到頸都長！', 'Well? The crowd is getting restless!', 'cheer')],
      choices: OFFER,
    },
    ...OUTCOMES,
  },
};

/** Cutscene: the crowd, the corners, the bell. */
export const RING_ENTER: DialogueGraph = {
  id: 'ring_enter',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('fatBo', '各位觀眾！紅角，波斯富街，陳！浩！南！', 'Ladies and gentlemen! In the red corner, from Percy Street, Chan! Ho! Nam!', 'cheer'),
        L('fatBo', '藍角，拳館孖寶，虎仔同細威！', 'In the blue corner, the twins from the gym, Tiger Boy and Little Wai!', 'point'),
        L('fatBo', '打到有人唔起身為止！敲鐘！', 'Until somebody stays down! Ring the bell!', 'cheer'),
      ],
    },
  },
};

export const RING_AFTER: DialogueGraph = {
  id: 'ring_after',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('tai', '你隻腳，好重。', 'Your kick. Heavy.', 'nod'),
        L('hoNam', '你個膝頭，重啲。', 'Your knee. Heavier.'),
        L('tai', '師傅話，要輸一次，先知自己仲想唔想打。', 'My teacher said: lose once, then you find out if you still want to fight.'),
        L('hoNam', '咁你仲想唔想？', 'And do you?'),
        L('tai', '想。聽晚。', 'I do. Tomorrow night.', 'bow'),
        L('fatBo', '新擂主出世！三千蚊！下次我幫你印海報，貼滿成條海旁！', 'We have a new champion! Three thousand! Next time I\'m printing posters, all along the promenade!', 'cheer'),
      ],
      effects: [giveMoney(3000), giveItem('tiger_balm', 2), completeQuest('sub_ring'), setFlag('ring_done')],
    },
  },
};

/** Champion now: anyone may try to take it off him. */
export const RING_TITLE: DialogueGraph = {
  id: 'ring_title',
  entry: 'start',
  with: 'npc_promoter',
  nodes: {
    start: {
      lines: [L('fatBo', '擂主！阿泰話要報仇！出場費八百，打唔打？', 'Champ! Tai wants his revenge! Eight hundred for the bout. You in?', 'cheer')],
      choices: [
        { text: '打。', next: 'in' },
        { text: '今晚唔打。', next: 'no' },
      ],
    },
    in: { lines: [L('fatBo', '衛冕戰！落注落注！', 'The title defence! Place your bets!', 'cheer')], end: 'fight' },
    no: { lines: [L('fatBo', '咁你坐低睇，前排留咗位畀你！', 'Then sit and watch. I kept you a ringside seat!', 'bow')] },
  },
};

export const RING_DEFENDED: DialogueGraph = {
  id: 'ring_defended',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('tai', '好。聽晚再嚟。', 'Good. Tomorrow night again.', 'bow'),
        L('fatBo', '衛冕成功！八百蚊，擂主！', 'The title stays! Eight hundred, champ!', 'cheer'),
      ],
      effects: [giveMoney(800)],
    },
  },
};
