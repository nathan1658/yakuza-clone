/** 支線「影低霓虹」: they are taking the signs down, and one man wants them on film first. */
import { L, advanceQuest, completeQuest, giveItem, setFlag } from '../dialogue/logic';
import type { DialogueGraph } from '../dialogue/types';

export const PHOTO_INTRO: DialogueGraph = {
  id: 'photo_intro',
  entry: 'start',
  with: 'npc_photographer',
  nodes: {
    start: {
      lines: [
        L('lok', '唔好郁！你企正個招牌下面！', 'Don\'t move! You\'re standing right under the sign!', 'point'),
        L('hoNam', '邊個招牌？', 'What sign?'),
        L('lok', '係囉，前日仲喺度。佢哋話危險，一個月拆三十幾個。', 'Exactly. It was here the day before yesterday. They say they\'re dangerous. Thirty-odd come down every month.'),
        L('lok', '我想喺啲燈熄晒之前，影低佢哋。但係琴日爬上去影，跌親隻腳。', 'I want them all on film before the lights go out. But I fell off a ladder yesterday.', 'shrug'),
        L('lok', '仲爭三張：崇光個大招牌、行緊嘅電車、避風塘嘅大帆船。你幫唔幫我？', 'Three to go: the big Sogo sign, a tram on the move, a junk in the shelter. Will you help?'),
      ],
      choices: [
        { text: '部相機畀我。', next: 'yes' },
        { text: '我唔識影相。', next: 'how' },
        { text: '遲啲先。', next: 'later' },
      ],
    },
    how: {
      lines: [L('lok', '識睇就識影！推近啲，將佢擺喺中間，個圈轉綠就撳。', 'If you can look, you can shoot! Zoom in, put it in the middle, press when the ring turns green.')],
      next: 'yes',
    },
    yes: {
      lines: [
        L('lok', '部機跟咗我廿年，比我仲老實。三個位我幫你標咗喺地圖。', 'I\'ve had this camera twenty years. It\'s more honest than I am. The three spots are on your map.', 'nod'),
      ],
      effects: [giveItem('old_camera'), advanceQuest('sub_photo', 'shoot')],
    },
    later: { lines: [L('lok', '唔好太遲。啲燈唔等人。', 'Don\'t leave it too long. The lights won\'t wait.')] },
  },
};

export const PHOTO_AGAIN: DialogueGraph = {
  id: 'photo_again',
  entry: 'start',
  with: 'npc_photographer',
  nodes: {
    start: {
      lines: [
        L('lok', '影齊未？崇光、電車、帆船。推近啲，擺正中間，等個圈轉綠！', 'Got them all? Sogo, the tram, the junk. Zoom in, centre it, wait for green!', 'point'),
      ],
    },
  },
};

export const PHOTO_RETURN: DialogueGraph = {
  id: 'photo_return',
  entry: 'start',
  with: 'npc_photographer',
  nodes: {
    start: {
      lines: [
        L('lok', '等我睇吓。', 'Let me see.'),
        L('lok', '呢張個光，好似返咗去七幾年咁。', 'The light in this one. It\'s like being back in the seventies.', 'nod'),
        L('hoNam', '我淨係撳咗個掣。', 'I only pressed the button.'),
        L('lok', '有日啲燈熄晒，人哋問香港以前係點，我就攞呢三張出嚟。', 'One day the lights will all be out. When someone asks what Hong Kong looked like, I\'ll show them these three.'),
        L('lok', '雜誌社實收！稿費一人一半。部機，你留返啦，我買咗部新嘅。', 'The magazine will take them! We split the fee. And keep the camera. I\'ve bought a new one.', 'bow'),
      ],
      effects: [completeQuest('sub_photo'), setFlag('photo_done')],
      end: 'published',
    },
  },
};

export const PHOTO_POST: DialogueGraph = {
  id: 'photo_post',
  entry: 'start',
  with: 'npc_photographer',
  nodes: {
    start: {
      lines: [
        L('lok', '今期出咗街喇！封面係你嗰張電車！', 'It\'s out! The cover is your tram!', 'cheer'),
        L('hoNam', '寫咩名？', 'What does the credit say?'),
        L('lok', '「一個行過嘅人」。', '"A passer-by."', 'nod'),
      ],
    },
  },
};
