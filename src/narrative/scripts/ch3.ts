/** 第三章 內鬼. */
import { L, giveItem } from '../dialogue/logic';
import type { DialogueGraph } from '../dialogue/types';

/** Beat ch3_page: 鬼仔輝 runs up, dry as a bone, with bad news. */
export const CH3_PAGE: DialogueGraph = {
  id: 'ch3_page',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('fai', '南哥！唔好喇！山雞出咗事！', 'Nam-gor! It\'s bad! They\'ve got Chicken!', 'talkAngry'),
        L('fai', '東星成班人衝埋嚟，將佢拖咗入金曲卡拉OK後面條巷！', 'A whole Tung Sing crew came out of nowhere and dragged him into the alley behind the karaoke!', 'point'),
        L('hoNam', '你呢？', 'And you?'),
        L('fai', '我走得快。南哥，快啲啦，遲咗佢冇命㗎！我返堂口搵人！', 'I ran. Hurry, Nam-gor, or he\'s dead! I\'ll go get the brothers!'),
      ],
      next: 'shoes',
    },
    shoes: {
      lines: [
        { ...L('hoNam', '走得快。', 'You ran.'), face: 'hoNam' },
        { ...L('hoNam', '落咁大雨，佢對皮鞋連一滴水都冇。', 'In this rain. And not one drop of water on those shoes.', 'crossArms'), face: 'hoNam' },
      ],
    },
  },
};

/** Beat ch3_rescue, before the fight: 山雞 is not giving them anything. */
export const CH3_RESCUE: DialogueGraph = {
  id: 'ch3_rescue',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        { ...L('goon', '醒未呀，染毛仔？講！洪興今晚去幾多人？', 'Awake yet, blondie? Talk! How many is Hung Hing sending tonight?', 'talkAngry'), face: 'chicken' },
        { ...L('chicken', '你埋嚟啲，我細細聲講你知。', 'Come closer. I\'ll whisper it.', 'cower'), face: 'goon' },
        { ...L('chicken', '你個口好臭呀！', 'Your breath stinks!', 'cower'), face: 'goon' },
        L('hoNam', '放開佢。', 'Let him go.'),
      ],
      next: 'tip',
    },
    tip: {
      lines: [
        L('goon', '哈！鬼仔講得冇錯，你真係自己一個人嚟！', 'Ha! The kid was right. You really did come alone!', 'taunt'),
        { ...L('chicken', '邊個話佢一個人呀！', 'Who says he\'s alone!', 'taunt'), face: 'goon' },
      ],
    },
  },
};

/** Beat ch3_rescue, after it: the two of them put it together. */
export const CH3_RESCUE_AFTER: DialogueGraph = {
  id: 'ch3_rescue_after',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('chicken', '南哥，講明先，今次唔係我遲到，係我畀人綁住咗遲到。', 'For the record, Nam-gor: I wasn\'t late this time. I was tied up.', 'shrug'),
        L('hoNam', '邊個叫你喺呢度等？', 'Who told you to wait here?'),
        L('chicken', '輝仔囉，佢話約咗班兄弟喺後巷集合。', 'Fai did. Said the brothers were meeting up in the alley.'),
        L('hoNam', '去避風塘，我都係話過畀你同佢知。', 'And you and he were the only ones who knew I was going to the shelter.'),
      ],
      next: 'no',
    },
    no: {
      lines: [
        L('chicken', '唔會啩？我哋三個喺維園踢波踢到大㗎喎！', 'No way. The three of us grew up kicking a ball round Victoria Park!', 'talkAngry'),
        L('chicken', '頭先佢哋話，笑面虎喺街尾等緊收風。', 'I heard them say Smiling Tiger\'s waiting at the top of the street for word.', 'point'),
        L('chicken', '我隻腳麻晒，你去先，我搵電話CALL齊班兄弟。呢樽藥油係喺佢哋袋度摸返嚟嘅，你拎住！', 'My legs are dead. You go. I\'ll find a phone and page everyone. Take this balm, I lifted it off one of them!'),
        L('hoNam', '山雞。冇事就好。', 'Chicken. I\'m glad you\'re all right.', 'nod'),
      ],
      effects: [giveItem('tiger_balm')],
    },
  },
};

/** Beat ch3_tiger: 笑面虎 with both knives out this time. */
export const CH3_TIGER: DialogueGraph = {
  id: 'ch3_tiger',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('tiger', '嘿嘿，染毛仔冇死到？真係可惜。', 'Heh heh. Blondie\'s not dead? What a shame.'),
        L('hoNam', '邊個通水？', 'Who\'s been talking to you?'),
        L('tiger', '佢爭澳門八十萬，烏鴉哥幫佢埋咗單。八十萬買成個銅鑼灣，抵呀！', 'He owed eight hundred thousand in Macau. Brother Crow picked up the bill. Eight hundred grand for the whole of Causeway Bay. What a bargain!', 'taunt'),
        L('tiger', '佢著套靚西裝，日日跟喺你後面叫你南哥。仲要我講個名？', 'Nice suit. Walks behind you every day calling you Nam-gor. Do I need to spell it out?', 'crossArms'),
      ],
      next: 'knives',
    },
    knives: {
      lines: [
        L('hoNam', '鬼仔輝。', 'Fai.'),
        L('tiger', '上次喺海傍，我冇帶刀。今次，帶咗兩把！', 'Last time, on the promenade, I left my knives at home. This time I brought two!', 'taunt'),
      ],
    },
  },
};

/** Beat ch3_fai: at the water's edge, waiting for a boat. */
export const CH3_FAI: DialogueGraph = {
  id: 'ch3_fai',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('hoNam', '輝仔。', 'Fai.'),
        L('fai', '南哥。你嚟做乜？', 'Nam-gor. What are you doing here?'),
        L('hoNam', '嚟送船。', 'Seeing you off.'),
        L('fai', '你知唔知畀人逼到埋牆係點㗎？八十萬呀！佢哋話聽日就上我阿媽度！', 'Do you know what it\'s like with your back to the wall? Eight hundred thousand! They said they\'d visit my mother in the morning!', 'talkAngry'),
      ],
      next: 'behind',
    },
    behind: {
      lines: [
        L('hoNam', '你可以出聲。', 'You could have said something.'),
        L('fai', '出聲？然後又係你幫我擺平，又係我企喺後面講多謝？', 'Said something? So you could fix it again, and I could stand behind you and say thanks again?', 'talkAngry'),
        L('fai', '十幾年喇，個個都係叫「南哥同佢班兄弟」。我個名呢？', 'All these years it\'s been "Nam-gor and his boys". What about my name?'),
        L('fai', '南哥，我唔會返轉頭㗎喇。你唔好逼我。', 'I\'m not turning back. Don\'t make me do this.', 'crossArms'),
      ],
    },
  },
};

/** Beat ch3_truth: what 烏鴉 is really after, and what to do with a brother who sold you. */
export const CH3_TRUTH: DialogueGraph = {
  id: 'ch3_truth',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('fai', '又係你贏。由細到大，都係你贏。', 'You win again. Ever since we were kids, you always win.'),
        L('hoNam', '烏鴉今晚點部署？', 'What\'s Crow planning tonight?'),
        L('fai', '佢唔係等B哥，佢係等你。B哥係餌，佢算死咗你一定會去。', 'He\'s not after Big B. He\'s after you. Big B is the bait. He knew you\'d come.'),
        L('fai', '十字路口兩班人，廣場得佢自己。佢話，要喺成個銅鑼灣面前踩低你。', 'Two crews at the crossing. In the plaza, just him. He says he\'ll put you down with all of Causeway Bay watching.'),
      ],
      next: 'tree',
    },
    tree: {
      lines: [
        { ...L('chicken', '輝仔！維園棵樹，我哋三個刻咗名㗎！你記唔記得呀！', 'Fai! That tree in Victoria Park, we carved our names in it, the three of us! Do you even remember!', 'talkAngry'), face: 'fai' },
        { ...L('fai', '記得。我個名，刻得最細。', 'I remember. Mine\'s the smallest.'), face: 'chicken' },
      ],
      next: 'choice',
    },
    choice: {
      lines: [
        L('fai', '南哥，要點就點啦。', 'Do what you have to, Nam-gor.'),
      ],
      choices: [
        { text: '船嚟緊。走，唔好再返香港。', next: 'spare' },
        { text: '跟我返堂口，自己同B哥講。', next: 'hand' },
      ],
    },
    spare: {
      lines: [
        L('hoNam', '船嚟緊。走，唔好再返香港。', 'Your boat\'s coming. Go. Don\'t come back to Hong Kong.'),
        L('fai', '南哥，我欠你㗎。', 'I owe you, Nam-gor.'),
        { ...L('chicken', '你就咁放佢走？', 'You\'re just letting him go?', 'talkAngry'), face: 'hoNam' },
        { ...L('hoNam', '佢由今日起冇咗兄弟。夠重喇。', 'From today he has no brothers. That\'s heavy enough.'), face: 'chicken' },
      ],
      end: 'spare',
    },
    hand: {
      lines: [
        L('hoNam', '跟兄弟返堂口，自己同B哥講。', 'Go back with the brothers. Tell Big B yourself.'),
        L('fai', '好。我自己行，唔使人扶。', 'All right. I\'ll walk. Nobody has to carry me.'),
        L('hoNam', '講完之後，我同你一齊跪。', 'When you\'re done talking, I\'ll kneel next to you.'),
      ],
      end: 'hand',
    },
  },
};

/** Beat ch3_truth, once 鬼仔輝 has gone: just the two of them now. */
export const CH3_TRUTH_GO: DialogueGraph = {
  id: 'ch3_truth_go',
  entry: 'go',
  nodes: {
    go: {
      lines: [
        { ...L('chicken', '南哥，去崇光啦。今次我唔睇水，我同你一齊打。', 'SOGO, Nam-gor. No keeping watch this time. This time I\'m fighting next to you.', 'nod'), face: 'hoNam' },
        { ...L('hoNam', '你隻腳？', 'Your legs?'), face: 'chicken' },
        { ...L('chicken', '麻完喇！', 'Good as new!', 'cheer'), face: 'hoNam' },
      ],
    },
  },
};
