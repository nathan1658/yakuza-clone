import type { TrackDef } from '../types';

/**
 * 132 bpm for the one-on-one fights before 烏鴉: hand drums and blocks like a
 * lion-dance troupe, a slapped bass riff, dizi and erhu trading phrases.
 * Level 2 (the opponent's second phase) brings in guitar and brass and lifts
 * the key a tone.
 */
export const combatDuel: TrackDef = {
  id: 'combat_duel',
  bpm: 132,
  gain: 0.6,
  loop: true,
  space: 1.8,
  levelTranspose: [0, 0, 2, 2],
  patterns: {
    drums: {
      kick: 'X..x..X...x..x.. | X..x..X...x.x.x.',
      snare: '....X.......X..o | ....X..o....X.xx',
      hat: 'x.xxx.xxx.xxx.xx | x.xxx.xxx.xxx.xx',
      taiko: 'X.....x...X..... | X.....x...X.x.X.',
    },
    lion: {
      block: 'x..x..x.x..x..x. | x..x..x.x.x.x.x.',
      luo: '................ | ............X...',
    },
    crash: { crash: 'X............... | ................ | ................ | ................' },
    riff: 'r:2! r .:1 r\':1 .:1 r:1 r:1 .:1 r\':2 .:1 r:1 r:1 r:2',
    stabs: 'C:1! .:5 C:1 .:3 C:2 .:4',
    call: 'E5:2! G5:2 A5:4 .:2 A5:2 C6:2 A5:2 | ~G5:6 E5:2 D5:4 E5:4 | E5:2! G5:2 A5:4 .:2 C6:2 D6:2 C6:2 | ~A5:12 .:4',
    reply: 'D6:2! C6:2 A5:4 G5:2 A5:2 G5:2 E5:2 | ~D5:6 E5:2 G5:8 | F5:4 A5:2 C6:2 ~D6:4 C6:4 | B5:4 G#5:4 ~E5:8',
  },
  sections: {
    a: {
      bars: 4,
      chords: ['Am', 'G', 'Am', 'F G'],
      layers: [
        { pat: 'drums', vol: 0.85 },
        { pat: 'lion', vol: 0.55, pan: -0.2 },
        { pat: 'crash', vol: 0.4 },
        { inst: 'bass', pat: 'riff', oct: -12, vol: 0.85 },
        { inst: 'power', pat: 'riff', oct: -12, vol: 0.6, pan: -0.3, min: 2 },
        { inst: 'brass', pat: 'stabs', oct: 12, vol: 0.55, pan: 0.3, min: 2 },
        { inst: 'dizi', pat: 'call', vol: 0.9, pan: 0.15 },
      ],
    },
    b: {
      bars: 4,
      chords: ['Dm', 'G', 'F', 'E'],
      layers: [
        { pat: 'drums', vol: 0.85 },
        { pat: 'lion', vol: 0.55, pan: -0.2 },
        { inst: 'bass', pat: 'riff', oct: -12, vol: 0.85 },
        { inst: 'power', pat: 'riff', oct: -12, vol: 0.6, pan: -0.3, min: 2 },
        { inst: 'brass', pat: 'stabs', oct: 12, vol: 0.55, pan: 0.3, min: 2 },
        { inst: 'erhuHot', pat: 'reply', vol: 0.85, pan: -0.1 },
      ],
    },
  },
  form: ['a', 'b'],
};
