/** 支線「十賭九騙」: a folding table, three dice, and a sleeve with something up it. */
import { L, advanceQuest, completeQuest, giveMoney, setFlag } from '../dialogue/logic';
import type { DialogueGraph } from '../dialogue/types';

export const DICE_INTRO: DialogueGraph = {
  id: 'dice_intro',
  entry: 'start',
  with: 'npc_dicer',
  nodes: {
    start: {
      lines: [
        L('diceMing', '魚、蝦、蟹！開邊隻，賠邊隻！嚟嚟嚟！', 'Fish, prawn, crab! Whatever shows, I pay! Come on, come on!', 'cheer'),
        L('hoNam', '頭先行開嗰個阿伯，喊緊喎。', 'The old man who just walked off was crying.'),
        L('diceMing', '佢手風差啫！靚仔，你個樣，一睇就旺！', 'Bad luck, that\'s all! But you, handsome, you\'ve got a lucky face!', 'point'),
        { speaker: 'narrator', text: '佢笑嗰陣，右手攝咗入衫袖。', gloss: 'As he smiles, his right hand slides into his sleeve.' },
      ],
      effects: [advanceQuest('sub_dice', 'catch')],
      choices: [
        { text: '玩兩手。', next: 'play' },
        { text: '點玩㗎？', next: 'rules' },
        { text: '唔賭。', next: 'no' },
      ],
    },
    rules: {
      lines: [
        L('diceMing', '六隻公仔，三粒骰！你買嗰隻開一粒賠一倍，開三粒賠三倍！公道過法庭！', 'Six pictures, three dice! One of yours shows, I pay once. All three, I pay three times! Fairer than a courtroom!'),
        L('hoNam', '蝦叔講過，睇骰唔好睇碗，要睇隻手。', 'Uncle Har told me once: never watch the bowl. Watch the hand.'),
      ],
      choices: [
        { text: '玩兩手。', next: 'play' },
        { text: '遲啲先。', next: 'no' },
      ],
    },
    play: { lines: [L('diceMing', '買定離手！', 'Place your bets!', 'cheer')], end: 'dice' },
    no: { lines: [L('diceMing', '運氣唔等人㗎！', 'Luck won\'t wait!', 'shrug')] },
  },
};

/** While the hand is still in the sleeve. */
export const DICE_AGAIN: DialogueGraph = {
  id: 'dice_again',
  entry: 'start',
  with: 'npc_dicer',
  nodes: {
    start: {
      lines: [L('diceMing', '返嚟翻本呀？買定離手！', 'Back to win it all back? Place your bets!', 'cheer')],
      choices: [
        { text: '再玩。', next: 'play' },
        { text: '睇吓先。', next: 'no' },
      ],
    },
    play: { lines: [L('hoNam', '今次我睇實你隻手。', 'This time I\'m watching your hands.')], end: 'dice' },
    no: { lines: [L('diceMing', '睇就唔使錢，贏就要落場！', 'Looking\'s free. Winning means playing!')] },
  },
};

export const DICE_BROKE: DialogueGraph = {
  id: 'dice_broke',
  entry: 'start',
  with: 'npc_dicer',
  nodes: {
    start: { lines: [L('diceMing', '五十蚊都冇？搵夠錢先嚟啦大佬！', 'You haven\'t even got fifty? Come back when you do!', 'shrug')] },
  },
};

/** He got up without seeing it. */
export const DICE_LEFT: DialogueGraph = {
  id: 'dice_left',
  entry: 'start',
  nodes: {
    start: { lines: [L('hoNam', '個碗冇問題。係隻手有問題。', 'Nothing wrong with the bowl. It\'s the hand.')] },
  },
};

/** Cutscene before the fight. */
export const DICE_CAUGHT: DialogueGraph = {
  id: 'dice_caught',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('hoNam', '隻手伸得幾長喎。', 'That\'s a long reach you\'ve got.'),
        L('diceMing', '誤會！我幫粒骰抹吓塵咋！', 'A misunderstanding! I was dusting the dice!', 'cower'),
        L('hoNam', '抹塵使唔使抹到衫袖入面？', 'All the way up your sleeve?'),
        L('diceMing', '有人搞場呀！出嚟呀！', 'Trouble at the table! Get out here!', 'talkAngry'),
      ],
    },
  },
};

export const DICE_AFTER: DialogueGraph = {
  id: 'dice_after',
  entry: 'start',
  nodes: {
    start: {
      lines: [
        L('diceMing', '唔好打！我還！我全部還！', 'Don\'t hit me! I\'ll give it back! All of it!', 'cower'),
        L('hoNam', '阿伯份糧，隔籬阿姐啲餸錢。一蚊都唔好少。', 'The old man\'s wages. The lady\'s grocery money. Not a dollar short.', 'point'),
        L('diceMing', '係係係！呢份係你嘅！我以後正正經經開檔，邊個出千，邊個食骰！', 'Yes, yes! And this is yours! From now on it\'s an honest table. Whoever cheats, eats the dice!', 'bow'),
        L('hoNam', '我得閒會嚟睇你食。', 'I\'ll drop by to watch.', 'nod'),
      ],
      effects: [giveMoney(800), completeQuest('sub_dice'), setFlag('dice_done')],
    },
  },
};

/** An honest table now, open every night. */
export const DICE_HONEST: DialogueGraph = {
  id: 'dice_honest',
  entry: 'start',
  with: 'npc_dicer',
  nodes: {
    start: {
      lines: [L('diceMing', '南哥！睇，短袖！你話，幾清白！', 'Brother Nam! Look, short sleeves! How\'s that for honest!', 'bow')],
      choices: [
        { text: '玩兩手。', next: 'play' },
        { text: '行過啫。', next: 'no' },
      ],
    },
    play: { lines: [L('diceMing', '買定離手！今次真係靠運氣！', 'Place your bets! Pure luck this time!', 'cheer')], end: 'dice' },
    no: { lines: [L('diceMing', '慢行慢行！', 'Mind how you go!', 'bow')] },
  },
};
