/** 支線「莉莉嘅咪」: nobody stops to listen, so she needs a duet partner who draws a crowd. */
import { L, advanceQuest, completeQuest, giveItem, giveMoney, setFlag } from '../dialogue/logic';
import type { DialogueGraph } from '../dialogue/types';

export const KARAOKE_INTRO: DialogueGraph = {
  id: 'karaoke_intro',
  entry: 'start',
  with: 'npc_singer',
  nodes: {
    start: {
      lines: [
        L('singer', '多謝，多謝大家！唉，大家喺邊呀？', 'Thank you, thank you all! Sigh. All of who?', 'bow'),
        L('hoNam', '唱得唔錯。', 'You sing well.'),
        L('singer', '真㗎？你係今晚第一個停低聽嘅人！', 'Really? You\'re the first person to stop and listen all night!', 'cheer'),
        L('singer', '老闆話，今晚再拉唔到人客，聽日就唔使返工喇。', 'The boss says if I can\'t pull anyone in tonight, don\'t bother coming tomorrow.'),
        L('singer', '不如你同我合唱？男女對唱，實有人停低！', 'Why don\'t you sing with me? A duet always stops people!', 'point'),
      ],
      effects: [advanceQuest('sub_karaoke', 'sing')],
      choices: [
        { text: '唱一首。', next: 'sing' },
        { text: '我唔識唱歌。', next: 'cannot' },
      ],
    },
    cannot: {
      lines: [
        L('singer', '唔識先好呀！識唱嗰啲，冇感情！', 'Even better! The ones who can sing have no feeling!'),
        L('hoNam', '好啦，一首。', 'Fine. One song.'),
      ],
      next: 'sing',
    },
    sing: {
      lines: [L('singer', '「銅鑼灣落雨」，跟住啲箭咀撳就得！One, two, three!', '"Rain on Causeway Bay". Just follow the arrows! One, two, three!', 'cheer')],
      end: 'sing',
    },
  },
};

/** Back for another go, before or after the quest is done. */
export const KARAOKE_AGAIN: DialogueGraph = {
  id: 'karaoke_again',
  entry: 'start',
  with: 'npc_singer',
  nodes: {
    start: {
      lines: [L('singer', '再嚟一首「銅鑼灣落雨」？', 'One more round of "Rain on Causeway Bay"?', 'cheer')],
      choices: [
        { text: '唱！', next: 'sing' },
        { text: '今日聲沙。', next: 'no' },
      ],
    },
    sing: { lines: [L('singer', 'Music！', 'Music!', 'cheer')], end: 'sing' },
    no: { lines: [L('singer', '咁飲多啲蜜糖水啦！', 'Drink some honey water, then!', 'nod')] },
  },
};

/** 90 and over. */
export const KARAOKE_GREAT: DialogueGraph = {
  id: 'karaoke_great',
  entry: 'start',
  with: 'npc_singer',
  nodes: {
    start: {
      lines: [
        L('singer', '嘩！成條街都停低咗呀！', 'Wow! The whole street stopped!', 'cheer'),
        L('hoNam', '我以為我喺度嗌交。', 'I thought I was just shouting.', 'shrug'),
        L('singer', '有個唱片公司嘅人留低咗張咭片！仲有，呢啲係頭先啲人掟落個帽度嘅，一人一半！', 'A man from a record company left his card! And this is what people threw in the hat. Half and half!', 'bow'),
      ],
      effects: [giveMoney(800), giveItem('milk_tea', 2), completeQuest('sub_karaoke'), setFlag('singer_done')],
    },
  },
};

/** 60 to 89. */
export const KARAOKE_GOOD: DialogueGraph = {
  id: 'karaoke_good',
  entry: 'start',
  with: 'npc_singer',
  nodes: {
    start: {
      lines: [
        L('singer', '得喎！有十幾個人入咗去開房呀！', 'It worked! A dozen people went in and got a room!', 'cheer'),
        L('singer', '老闆話聽日照返工！呢四百蚊，你嗰份！', 'The boss says I still have a job tomorrow! Four hundred, your share!', 'bow'),
        L('hoNam', '你唱多啲，我聽多啲。', 'You keep singing. I\'ll keep listening.', 'nod'),
      ],
      effects: [giveMoney(400), giveItem('milk_tea'), completeQuest('sub_karaoke'), setFlag('singer_done')],
    },
  },
};

export const KARAOKE_BAD: DialogueGraph = {
  id: 'karaoke_bad',
  entry: 'start',
  with: 'npc_singer',
  nodes: {
    start: {
      lines: [
        L('singer', '你頭先，係咪唱緊第二首歌？', 'Were you singing a different song just now?'),
        L('hoNam', '可能係。', 'Possibly.', 'shrug'),
        L('singer', '唔緊要！個老闆仲未收工，我哋再嚟過！', 'Never mind! The boss is still here. Let\'s go again!', 'cheer'),
      ],
    },
  },
};

/** Once she no longer needs the crowd. */
export const KARAOKE_ENCORE: DialogueGraph = {
  id: 'karaoke_encore',
  entry: 'start',
  with: 'npc_singer',
  nodes: {
    start: {
      lines: [L('singer', '浩南哥，出碟嗰陣，我會搵你唱和音！', 'When I cut my record, I want you on backing vocals!', 'cheer')],
      effects: [giveMoney(100)],
    },
  },
};
