/** 支線「陳導唔夠人」: a night shoot off Hennessy Road is short of anyone who can take a punch. */
import { L, advanceQuest, completeQuest, giveItem, setFlag } from '../dialogue/logic';
import type { Choice, DialogueGraph, DialogueNode } from '../dialogue/types';

const OFFER: Choice[] = [
  { text: '得，開機。', next: 'roll' },
  { text: '真打定假打？', next: 'real' },
  { text: '冇興趣。', next: 'later' },
];

const OUTCOMES: Record<string, DialogueNode> = {
  real: {
    lines: [L('director', '鏡頭前面，冇分㗎！', 'In front of a camera there\'s no difference!', 'point')],
    choices: [
      { text: '得，開機。', next: 'roll' },
      { text: '等我諗諗。', next: 'later' },
    ],
  },
  roll: {
    lines: [
      L('director', '好！你做男主角，由頭打到尾，唔使對白！', 'Good! You\'re the lead. You fight from start to finish. No lines!', 'cheer'),
      L('director', '嗰班係我喺麻雀館執返嚟嘅，唔識收手㗎，你自己執生！', 'I picked these guys up at a mahjong parlour. They don\'t know how to pull a punch. Improvise!'),
    ],
    end: 'fight',
  },
  later: {
    lines: [L('director', '天光就要還機㗎喇！你諗快啲啦！', 'The camera goes back at sunrise! Think fast!', 'talkAngry')],
  },
};

export const FILM_INTRO: DialogueGraph = {
  id: 'film_intro',
  entry: 'start',
  with: 'npc_director',
  nodes: {
    start: {
      lines: [
        L('director', 'Cut！Cut！邊個入咗鏡呀？', 'Cut! Cut! Who walked into my shot?', 'talkAngry'),
        L('hoNam', '行過啫。', 'Just passing.'),
        L('director', '等陣，你唔好郁。呢個側面，呢個眼神！你係咪做過戲？', 'Wait. Don\'t move. That profile, those eyes! Have you acted before?', 'point'),
        L('director', '我六個武師食咗隔夜燒鵝，全部入晒廁所！仲差最後一場打戲！', 'My six stuntmen ate last night\'s roast goose and they\'re all in the toilet! I\'ve still got one fight to shoot!'),
        L('director', '你幫我頂一場，八百蚊，現金！', 'Do this one scene for me. Eight hundred, cash!'),
      ],
      effects: [advanceQuest('sub_film', 'shoot')],
      choices: OFFER,
    },
    ...OUTCOMES,
  },
};

export const FILM_AGAIN: DialogueGraph = {
  id: 'film_again',
  entry: 'start',
  with: 'npc_director',
  nodes: {
    start: {
      lines: [L('director', '諗好未呀大佬？燈都就嚟燒喇！', 'Made up your mind? My lamps are about to blow!', 'talkAngry')],
      choices: OFFER,
    },
    ...OUTCOMES,
  },
};

/** Cutscene before the fight. */
export const FILM_ACTION: DialogueGraph = {
  id: 'film_action',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('director', '第三場，第八take！全場靜！', 'Scene three, take eight! Quiet on set!', 'crossArms'),
        L('director', 'Roll機！Action！', 'Roll camera! Action!', 'point'),
      ],
    },
  },
};

export const FILM_AFTER: DialogueGraph = {
  id: 'film_after',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('director', 'Cut！OK！靚到爆呀！', 'Cut! Print it! Gorgeous!', 'cheer'),
        L('director', '你最後嗰下，我要用慢鏡，播三次！', 'That last hit, I\'m running it in slow motion. Three times!'),
        L('hoNam', '嗰個真係暈咗。', 'That one\'s actually unconscious.'),
        L('director', '得！夠真實！片酬頭先畀咗你，呢樽藥油當係殺青利是！', 'Perfect! So real! You\'ve got your fee, and take this balm as a wrap gift!', 'nod'),
      ],
      effects: [giveItem('tiger_balm'), completeQuest('sub_film'), setFlag('film_done')],
    },
  },
};

export const FILM_POST: DialogueGraph = {
  id: 'film_post',
  entry: 'start',
  with: 'npc_director',
  nodes: {
    start: {
      lines: [
        L('director', '套戲改咗名喇，叫《銅鑼灣怒漢》！', 'I\'ve renamed it. "Angry Man of Causeway Bay"!', 'cheer'),
        L('director', '演員表你排第八，寫住「路過嘅人」。', 'You\'re eighth in the credits. "Man passing by".'),
        L('hoNam', '寫得啱。', 'Sounds right.', 'nod'),
      ],
    },
  },
};
