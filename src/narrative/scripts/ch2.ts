/** 第二章 避風塘. */
import { L, giveItem } from '../dialogue/logic';
import type { DialogueGraph } from '../dialogue/types';

/** Beat ch2_go_typhoon: chapter card, 浩南 heads for the typhoon shelter. */
export const CH2_CARD: DialogueGraph = {
  id: 'ch2_card',
  entry: 'mono',
  nodes: {
    mono: {
      lines: [
        L('hoNam', '蝦叔喺避風塘撐咗半世艇。', 'Uncle Shrimp has spent half his life on the harbour.'),
        L('hoNam', '海上嘅風，佢聞到；岸上嘅風，佢一樣聞到。', 'He can smell the wind at sea. He can smell it ashore just the same.'),
      ],
    },
  },
};

/** Beat ch2_ambush cutscene: 笑面虎 waits on the promenade. */
export const CH2_AMBUSH: DialogueGraph = {
  id: 'ch2_ambush',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('tiger', '嘿嘿，陳浩南，等你好耐啦。', 'Heh heh. Chan Ho-nam. Been waiting ages for you.'),
        L('tiger', '烏鴉哥叫我同你講聲：銅鑼灣，今晚轉名。', 'Brother Crow told me to pass on a message: tonight, Causeway Bay changes hands.', 'taunt'),
        L('hoNam', '佢自己唔嚟講？', 'He couldn\'t come say it himself?'),
        L('tiger', '佢冇時間同死人講嘢。', 'He doesn\'t waste time talking to dead men.', 'crossArms'),
        L('tiger', '兄弟們，招呼佢！', 'Boys, show him a good time!', 'point'),
      ],
    },
  },
};

/** Beat ch2_shrimp: 蝦叔 on the pier. The 'crab' ending opens 炒蟹強's menu. */
export const CH2_SHRIMP: DialogueGraph = {
  id: 'ch2_shrimp',
  entry: 'start',
  with: 'npc_shrimp',
  nodes: {
    start: {
      lines: [
        L('shrimp', '後生仔，行路要睇路，行古惑都要睇天。', 'Young man, watch the road when you walk. Walk the triad road, watch the sky too.'),
        L('shrimp', '頭先海傍咁嘈，係咪你？', 'That racket on the promenade just now. Was that you?'),
        L('hoNam', '笑面虎帶人喺度等我。', 'Smiling Tiger was waiting for me with his men.'),
        L('shrimp', '笑面虎都出埋嚟，即係烏鴉今次玩真嘅。', 'If Smiling Tiger\'s out, then Crow means business this time.', 'nod'),
      ],
      next: 'mole',
    },
    mole: {
      lines: [
        L('shrimp', '奇就奇在，佢點知你今晚會嚟避風塘？', 'Funny thing, though. How did he know you were coming here tonight?'),
        L('hoNam', '我淨係話過畀自己人知。', 'I only told our own people.'),
        L('shrimp', '咁咪就係自己人囉。', 'Then it was one of your own people.', 'smoke'),
      ],
      next: 'warning',
    },
    warning: {
      lines: [
        L('shrimp', '今晚十二點，大佬B約咗東星嘅人喺崇光門口講數。', 'Midnight tonight, Big B is meeting Tung Sing outside SOGO to settle things.'),
        L('shrimp', '講數係假，伏佢係真。烏鴉喺崇光附近埋咗成班人。', 'The talks are a sham. It\'s an ambush. Crow has a whole crew hidden around SOGO.', 'talkAngry'),
        L('hoNam', '佢BB機CALL唔通？', 'Can\'t anyone page him?'),
        L('shrimp', '佢一出門就唔覆機㗎啦，你又唔係唔知。', 'He never answers his pager once he\'s out. You know that.', 'shrug'),
        L('hoNam', '咁我親身去。', 'Then I\'ll go myself.', 'nod'),
      ],
      next: 'gift',
    },
    gift: {
      lines: [
        L('shrimp', '拎住，兩塊膠布。今晚唔流血就假嘅喇。', 'Take these. Two plasters. You won\'t get through tonight without bleeding.'),
        L('shrimp', '不過睇你頭先咁打法，兩塊點夠？上返岸，我有樣嘢教你。', 'Though the way you were fighting back there, two won\'t be enough. Come ashore. There\'s something I should teach you.', 'point'),
      ],
      effects: [giveItem('first_aid_plaster', 2)],
      choices: [
        { text: '多謝蝦叔。', next: 'thanks' },
        { text: '有冇炒蟹食先？', next: 'crab' },
      ],
    },
    thanks: {
      lines: [
        L('shrimp', '唔使多謝，平安返嚟飲茶就得。', 'No need to thank me. Just come back in one piece for yum cha.'),
        L('shrimp', '嚟，船上面打唔開手腳。', 'Come on. There\'s no room to swing on a boat.', 'nod'),
      ],
    },
    crab: {
      lines: [
        L('shrimp', '哈哈，死到臨頭都掛住食，你同你老豆一個樣！', 'Ha! Staring death in the face and still thinking of food. Just like your old man!', 'cheer'),
        L('shrimp', '阿強！炒碟蟹畀呢位後生仔！食飽咗，上岸打過！', 'Keung! Fry up a crab for this young man! Eat first, then we spar!', 'point'),
      ],
      end: 'crab',
    },
  },
};

/** 山雞 while 浩南 is on his way to the typhoon shelter. */
export const CHICKEN_CH2: DialogueGraph = {
  id: 'chicken_ch2',
  entry: 'start',
  with: 'npc_chicken',
  nodes: {
    start: {
      lines: [
        L('chicken', '南哥，蝦叔通常喺避風塘碼頭嗰邊食煙。', 'Nam-gor, Uncle Shrimp usually smokes over by the typhoon shelter pier.', 'point'),
        L('chicken', '我喺度召集緊班兄弟，有咩事即刻CALL我，我十分鐘就到！', 'I\'m rounding up the brothers here. Page me if anything happens, I\'ll be there in ten!'),
        L('hoNam', '十分鐘？上次你話十分鐘，我等咗成個鐘。', 'Ten minutes? Last time you said ten, I waited an hour.'),
        L('chicken', '嗰次塞車嘛！', 'There was traffic that time!', 'shrug'),
      ],
    },
  },
};

/** Beat ch2_lesson, before the bout: 蝦叔 puts his cigarette out. */
export const CH2_LESSON: DialogueGraph = {
  id: 'ch2_lesson',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('shrimp', '你啲拳好硬。不過硬嘢，易斷。', 'You hit hard. But hard things snap.'),
        L('hoNam', '蝦叔，你識功夫？', 'You know kung fu, Uncle Shrimp?'),
        L('shrimp', '詠春。細細粒嘅人先要學，因為大隻佬永遠唔會讓你。', 'Wing Chun. It\'s for small people. Big ones never go easy on you.', 'nod'),
        L('shrimp', '嚟，打我。守住中線，睇準我出手嗰下先擋。', 'Come. Hit me. Hold your centre, and guard at the moment I strike, not before.', 'point'),
      ],
    },
  },
};

/** Beat ch2_lesson, after it: the maxim, a warning, and where to find the next teacher. */
export const CH2_LESSON_AFTER: DialogueGraph = {
  id: 'ch2_lesson_after',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('shrimp', '得喇得喇，老骨頭畀你打散晒。', 'All right, all right. You\'ve shaken these old bones to bits.', 'shrug'),
        L('shrimp', '記住八個字：嚟留去送，甩手直衝。', 'Eight words to remember: keep what comes, see off what goes; when the hands part, go straight in.'),
        L('hoNam', '嚟留去送，甩手直衝。', 'Keep what comes, see off what goes. When the hands part, go straight in.', 'nod'),
        L('shrimp', '波斯富街仲有個人，對手比我硬。日日喺度攪魚蛋嗰個，得閒去問吓佢。', 'There\'s someone on Percy Street with harder hands than mine. She stirs fishballs all day. Ask her sometime.'),
      ],
      next: 'back',
    },
    back: {
      lines: [
        L('shrimp', '返去嗰陣，唔好淨係睇前面。', 'And on your way back, don\'t only watch what\'s in front of you.'),
        L('hoNam', '我知。', 'I know.'),
      ],
    },
  },
};

/** 鬼仔輝 in chapter 1: a new phone, and more money than he should have. */
export const FAI_CH1: DialogueGraph = {
  id: 'fai_ch1',
  entry: 'start',
  with: 'npc_fai',
  nodes: {
    start: {
      lines: [
        L('fai', '南哥，睇吓我部新大哥大。萬幾蚊，打去澳門都聽得清清楚楚。', 'Check out my new mobile, Nam-gor. Over ten grand. Clear as a bell, all the way to Macau.', 'phone'),
        L('hoNam', '你邊度嚟咁多錢？', 'Where did you get that kind of money?'),
        L('fai', '賭馬囉，行運啫。', 'Horses. I got lucky.', 'shrug'),
        L('hoNam', '好運嘅人，唔會成日望住個錶。', 'Lucky people don\'t keep checking their watch.'),
      ],
    },
  },
};

/** 鬼仔輝 in chapter 2, making very sure where 浩南 is going. */
export const FAI_CH2: DialogueGraph = {
  id: 'fai_ch2',
  entry: 'start',
  with: 'npc_fai',
  nodes: {
    start: {
      lines: [
        L('fai', '去避風塘？一個人？', 'The typhoon shelter? By yourself?'),
        L('hoNam', '搵蝦叔傾兩句。', 'Just a word with Uncle Shrimp.'),
        L('fai', '好，我打個電話話畀兄弟聽你去緊。萬一有事都有個照應。', 'Good. I\'ll make a call, let the brothers know where you\'ll be. Just in case.', 'phone'),
      ],
    },
  },
};

/** 蝦叔 once the lesson is over, all the way to the showdown. */
export const SHRIMP_LATER: DialogueGraph = {
  id: 'shrimp_later',
  entry: 'start',
  with: 'npc_shrimp',
  nodes: {
    start: {
      lines: [
        L('shrimp', '仲喺度做乜？你啲兄弟等緊你。', 'What are you still doing here? Your brothers are waiting.', 'point'),
        L('shrimp', '記住：擋嘅時候唔好急。佢出手嗰下，先係你嘅機會。', 'Remember: don\'t rush the guard. The moment he strikes is your opening.'),
      ],
    },
  },
};
