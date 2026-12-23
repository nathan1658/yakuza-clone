/** 第四章 崇光對決 + ending + post-game chatter. */
import { L, giveItem, giveMoney, setFlag } from '../dialogue/logic';
import type { DialogueGraph } from '../dialogue/types';

/** Beat ch4_crossing cutscene: 東星 blocks the Sogo crossing. */
export const CH4_CROSSING: DialogueGraph = {
  id: 'ch4_crossing',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('goon', '企喺度！烏鴉哥有令，洪興嘅人，一個都唔准過！', 'Stop right there! Brother Crow\'s orders: not one Hung Hing man gets through!', 'point'),
        { ...L('chicken', '嘩，咁多人！南哥，一人一半？', 'Whoa, that\'s a lot of them. Split it down the middle, Nam-gor?'), face: 'hoNam' },
        { ...L('hoNam', '你嗰半，大啲。', 'Your half\'s the bigger one.'), face: 'chicken' },
        { ...L('chicken', '嘻，多謝大佬！', 'Heh. Thanks, boss!', 'taunt'), face: 'goon' },
      ],
    },
  },
};

/** Beat ch4_boss cutscene: 烏鴉 at the Sogo plaza. */
export const CH4_CROW: DialogueGraph = {
  id: 'ch4_crow',
  entry: 'flip',
  nodes: {
    flip: {
      lines: [
        L('crow', '陳浩南！我等咗你成晚喇！', 'Chan Ho-nam! I\'ve been waiting for you all night!', 'taunt'),
        L('crow', '你知唔知，我最鍾意睇住啲自以為係英雄嘅人，跪喺我面前喊。', 'You know what I love most? Watching so-called heroes kneel in front of me and cry.'),
        L('hoNam', '你要嘅係我，唔使搵B哥做餌。', 'It\'s me you want. You didn\'t need Big B for bait.'),
        L('crow', '哈，鬼仔講咗畀你聽？八十萬買條咁嘅蛇，連把口都唔實！', 'Ha! The kid told you? Eight hundred grand for that snake and he can\'t even keep his mouth shut!', 'shrug'),
      ],
      next: 'face',
    },
    face: {
      lines: [
        L('hoNam', '烏鴉，你嘅嘢，今晚了斷。', 'Crow. Tonight, you and I settle this.'),
        L('crow', '好！好！夠癲！我鍾意！', 'Good! Good! That\'s crazy enough! I love it!', 'cheer'),
        L('crow', '嚟呀！打死你我就去洪興堂口開香檳！', 'Come on! Once you\'re dead I\'ll pop champagne at Hung Hing\'s hall!', 'taunt'),
      ],
    },
  },
};

/** Ending, part 1: 浩南 stands over the fallen 烏鴉. */
export const ENDING: DialogueGraph = {
  id: 'ending',
  entry: 'crow',
  nodes: {
    crow: {
      lines: [
        L('crow', '嘿，嘿嘿。你打得贏我，打唔贏東星。', 'Heh. Heh heh. You beat me. You can\'t beat Tung Sing.'),
        L('crow', '今晚係我，聽晚係邊個呢？', 'Tonight it was me. Who\'ll it be tomorrow night?'),
        L('hoNam', '邊個嚟，我都喺度。', 'Whoever comes, I\'ll be here.'),
      ],
    },
  },
};

/** Ending, part 2: 山雞 runs in. */
export const ENDING_BROTHERS: DialogueGraph = {
  id: 'ending_brothers',
  entry: 'brothers',
  nodes: {
    brothers: {
      lines: [
        L('chicken', '南哥！南哥！嗰邊搞掂晒喇！', 'Nam-gor! Nam-gor! We\'re all clear over there!', 'cheer'),
        L('chicken', '嘩，烏鴉都瞓低埋？我又遲咗一步！', 'Whoa, even Crow\'s down? I\'m late again!'),
      ],
    },
  },
};

/** Ending, part 2b: the man everyone has been fighting over all night. */
export const ENDING_BOSS: DialogueGraph = {
  id: 'ending_boss',
  entry: 'late',
  nodes: {
    late: {
      lines: [
        L('daiLoB', '唔遲。大佬都係啱啱到。', 'Not late at all. Your boss only just got here himself.', 'crossArms'),
        { ...L('hoNam', 'B哥。', 'B-gor.', 'bow'), face: 'daiLoB' },
      ],
      next: 'street',
    },
    street: {
      lines: [
        L('daiLoB', '我喺堂口坐咗成晚，等人打嚟話我知你死咗。', 'I sat in the hall all night waiting for someone to call and tell me you were dead.'),
        L('daiLoB', '等到落雨都停，冇人打嚟。咁我咪自己落嚟睇囉。', 'The rain stopped and nobody called. So I came down to see for myself.', 'shrug'),
        L('daiLoB', '銅鑼灣，以後你睇住。', 'Causeway Bay. From now on, it\'s yours to look after.', 'nod'),
        { ...L('hoNam', '呢條街睇住我大，輪到我睇住佢。', 'This street watched me grow up. It\'s my turn to watch over it.', 'nod'), face: 'daiLoB' },
      ],
    },
  },
};

/** Ending, if 鬼仔輝 was let go. */
export const ENDING_SPARED: DialogueGraph = {
  id: 'ending_spared',
  entry: 'boat',
  nodes: {
    boat: {
      lines: [
        L('daiLoB', '聽講今晚避風塘有架船開咗出去。', 'I hear a boat left the typhoon shelter tonight.'),
        L('daiLoB', '我老喇，眼矇，乜都冇見到。', 'I\'m getting old. Bad eyes. I didn\'t see a thing.', 'shrug'),
      ],
    },
  },
};

/** Ending, if he went back to face the hall. */
export const ENDING_HANDED: DialogueGraph = {
  id: 'ending_handed',
  entry: 'hall',
  nodes: {
    hall: {
      lines: [
        L('daiLoB', '輝仔喺堂口跪緊，由頭到尾冇求過一句。', 'Fai\'s kneeling in the hall. He hasn\'t begged once.'),
        { ...L('hoNam', '我應承過，同佢一齊跪。', 'I promised him I\'d kneel next to him.'), face: 'daiLoB' },
        L('daiLoB', '佢身上得返二千蚊，話係還畀你嘅。快啲返去，等到我腳都軟埋。', 'He had two thousand left on him. Says it\'s yours. Hurry back, my own knees are going.', 'nod'),
      ],
      effects: [giveMoney(2000)],
    },
  },
};

/** Ending, part 3: who pays for supper. */
export const ENDING_SUPPER: DialogueGraph = {
  id: 'ending_supper',
  entry: 'supper',
  nodes: {
    supper: {
      lines: [
        L('chicken', '今晚宵夜我請！', 'Supper\'s on me tonight!', 'cheer'),
        L('hoNam', '你請？你上次請嗰餐都係我找數。', 'On you? Last time you treated, I paid the bill.'),
        L('chicken', '今次唔同，今次真係我請！大不了揀平啲嗰間囉。', 'This time\'s different, I\'m really paying! We\'ll just pick a cheaper place.', 'shrug'),
      ],
    },
  },
};

/** Ending, closing line over the wide shot. */
export const ENDING_RAIN: DialogueGraph = {
  id: 'ending_rain',
  entry: 'rain',
  nodes: {
    rain: {
      lines: [L('narrator', '銅鑼灣嘅雨，停咗。', 'The rain over Causeway Bay has stopped.')],
    },
  },
};

/** After the credits. */
export const STINGER: DialogueGraph = {
  id: 'stinger',
  entry: 'page',
  nodes: {
    page: {
      lines: [
        { ...L('narrator', 'BB機：「浩南，元朗有班人話想同你飲茶。帶多兩塊膠布。蝦叔」', 'Pager: "Ho-nam, some people from Yuen Long would like to have tea with you. Bring plasters. — Shrimp"'), sfx: 'pager_beep' },
        L('hoNam', '又搞乜鬼。', 'What now.', 'phone'),
      ],
    },
  },
};

/** 山雞 on the way to 崇光. */
export const CHICKEN_CH4: DialogueGraph = {
  id: 'chicken_ch4',
  entry: 'start',
  with: 'npc_chicken',
  nodes: {
    start: {
      lines: [
        L('chicken', '南哥，你行先，我跟住你。今次貼到實一實！', 'Lead the way, Nam-gor. I\'m sticking to you like glue this time!', 'nod'),
        L('chicken', '一陣開波，你攬住一個，我就喺後面加料。咁先叫兄弟！', 'When it kicks off, grab one and I\'ll pile in from behind. That\'s what brothers are for!', 'taunt'),
      ],
    },
  },
};

/** 山雞 holding the crossing while 浩南 goes in alone. */
export const CHICKEN_HOLD: DialogueGraph = {
  id: 'chicken_hold',
  entry: 'start',
  with: 'npc_chicken',
  nodes: {
    start: {
      lines: [
        L('chicken', '呢邊有我頂住，一隻烏蠅都飛唔入去。', 'I\'ve got this side. Not even a fly gets past me.', 'crossArms'),
        L('chicken', '南哥，記得留返個頭畀我打！', 'Save me a piece of him, Nam-gor!'),
      ],
    },
  },
};

/** 山雞 after the credits: he can come along, or stay and keep watch. */
export const CHICKEN_POST: DialogueGraph = {
  id: 'chicken_post',
  entry: 'start',
  with: 'npc_chicken',
  nodes: {
    start: {
      lines: [
        L('chicken', '南哥，魚蛋嬸話以後我哋食魚蛋全部免費呀！', 'Nam-gor, Auntie said fishballs are free for us from now on!', 'cheer'),
        L('hoNam', '真㗎？', 'Really?'),
        L('chicken', '我講笑咋，佢照收我錢。喂，去邊呀？帶埋我啦！', 'I was joking. She still charged me. Hey, where are you off to? Take me with you!', 'shrug'),
      ],
      choices: [
        { text: '行，陪我巡街。', next: 'come' },
        { text: '你喺度睇水。', next: 'stay' },
      ],
    },
    come: {
      lines: [L('chicken', '好！邊個夠膽搞事，我打第一個！', 'Yes! Anyone starts anything, I\'m throwing the first punch!', 'cheer')],
      effects: [setFlag('chicken_with')],
    },
    stay: {
      lines: [L('chicken', '又係睇水？好啦好啦，睇水都係好重要嘅崗位嚟㗎。', 'Keeping watch again? Fine, fine. It\'s an important job.', 'shrug')],
    },
  },
};

/** The same, while he is already tagging along. */
export const CHICKEN_WITH: DialogueGraph = {
  id: 'chicken_with',
  entry: 'start',
  with: 'npc_chicken',
  nodes: {
    start: {
      lines: [L('chicken', '仲巡唔巡呀南哥？我雙腳仲有力㗎！', 'Still walking the beat, Nam-gor? My legs are good for miles!')],
      choices: [
        { text: '繼續行。', next: 'on' },
        { text: '返去抖吓啦。', next: 'off' },
      ],
    },
    on: { lines: [L('chicken', '收到！', 'You got it!', 'nod')] },
    off: {
      lines: [L('chicken', '咁我返去波斯富街。有事CALL我，十分鐘到！', 'I\'ll be on Percy Street, then. Page me. Ten minutes!', 'nod')],
      effects: [setFlag('chicken_with', false)],
    },
  },
};

/** 鬼仔輝, spared, has come to Sogo to pay a little of it back. */
export const FAI_SOGO: DialogueGraph = {
  id: 'fai_sogo',
  entry: 'start',
  with: 'npc_fai',
  nodes: {
    start: {
      lines: [
        L('fai', '船遲咗。我諗，走之前總要還返少少。', 'The boat\'s late. I thought I should pay a little back before I go.'),
        L('fai', '烏鴉掀枱嗰陣，中門大開。你避開張枱，衝埋去打，佢冇得擋。', 'When Crow flips a table he\'s wide open. Dodge it, rush in, and he can\'t stop you.', 'point'),
        L('hoNam', '我記住。', 'I\'ll remember.'),
        L('fai', '呢兩樽藥油，用乾淨錢買嘅。', 'Two bottles of balm. Bought with clean money.', 'bow'),
      ],
      effects: [giveItem('tiger_balm', 2), setFlag('fai_gift')],
    },
  },
};

/** 鬼仔輝 at the pier after it all. */
export const FAI_POST: DialogueGraph = {
  id: 'fai_post',
  entry: 'start',
  with: 'npc_fai',
  nodes: {
    start: {
      lines: [
        L('fai', '最後一班船，去長洲。同我阿媽開間糖水舖。', 'Last boat to Cheung Chau. Mum and I are opening a dessert shop.'),
        L('hoNam', '叫咩名？', 'What\'s it called?'),
        L('fai', '「阿輝糖水」。個字，寫得好大。', '"Fai\'s Desserts". In very big letters.', 'nod'),
      ],
    },
  },
};

/** 蝦叔 after the credits. */
export const SHRIMP_POST: DialogueGraph = {
  id: 'shrimp_post',
  entry: 'start',
  with: 'npc_shrimp',
  nodes: {
    start: {
      lines: [
        L('shrimp', '烏鴉倒咗，東星唔會就咁算。', 'Crow\'s down, but Tung Sing won\'t let it go.'),
        L('shrimp', '浪大唔緊要，最緊要識得幾時收帆。', 'Big waves don\'t matter. What matters is knowing when to lower the sail.', 'nod'),
        L('hoNam', '明白。', 'Understood.'),
      ],
    },
  },
};
