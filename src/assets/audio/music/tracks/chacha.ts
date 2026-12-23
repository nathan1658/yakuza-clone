import type { TrackDef } from '../types';

/**
 * The cassette on the promenade: a 122 bpm minor-key cha-cha, the kind every
 * dance teacher in Hong Kong owned. Block on the four, congas on "cha-cha-cha",
 * a piano montuno, and a saxophone that thinks it is in a ballroom.
 */
export const chacha: TrackDef = {
  id: 'chacha',
  bpm: 122,
  gain: 0.75,
  loop: true,
  space: 1.6,
  patterns: {
    congas: {
      block: 'X...x...X...x...',
      hat: 'x.xxx.xxx.xxx.xx',
      tomHi: '..x.....x.......',
      tomLo: '............X.X.',
      rim: '..........x...x.',
      kick: 'X..............x',
    },
    crash: { crash: 'X............... | ................ | ................ | ................' },
    bass: 'r:4! .:2 r:2 c3:4 r\':2 c3:2',
    montuno: 'c1\':1! .:1 C:2 c3:1 C:1? .:2 c1\':2 C:2 c2:1 C:1? .:2',
    stabs: '.:8 C:1! .:1 C:1! .:5',
    tune: 'A4:4! C5:2 E5:4 D5:2 C5:2 B4:2 | A4:6 .:2 E4:1 .:1 E4:1 .:1 E4:4'
      + ' | D5:4! F5:2 A5:4 G5:2 F5:2 E5:2 | ~D5:6 .:2 F5:1 .:1 F5:1 .:1 F5:4'
      + ' | E5:4! G#5:2 B5:4 A5:2 G#5:2 F5:2 | E5:6 .:2 E5:1 .:1 E5:1 .:1 E5:4'
      + ' | C5:2 B4:2 A4:2 C5:2 B4:4 G#4:4 | ~A4:12 .:4',
    answer: 'E5:2 F5:2 E5:2 D5:2 C5:4 A4:4 | .:8 A5:1 .:1 A5:1 .:1 A5:4'
      + ' | D5:2 E5:2 F5:2 A5:2 ~G5:4 F5:4 | .:8 F5:1 .:1 F5:1 .:1 F5:4'
      + ' | B5:4! A5:2 G#5:2 ~F5:4 E5:4 | .:8 G#5:1 .:1 G#5:1 .:1 G#5:4'
      + ' | A5:2 G5:2 F5:2 E5:2 D5:2 C5:2 B4:2 G#4:2 | ~A4:12 .:4',
  },
  sections: {
    a: {
      bars: 8,
      chords: ['Am', 'Am', 'Dm', 'Dm', 'E7', 'E7', 'Am E7', 'Am'],
      layers: [
        { pat: 'congas', vol: 0.75 },
        { inst: 'bass', pat: 'bass', oct: -12, vol: 0.75 },
        { inst: 'piano', pat: 'montuno', vol: 0.5, pan: -0.25 },
        { inst: 'brass', pat: 'stabs', vol: 0.3, pan: 0.3 },
        { inst: 'sax', pat: 'tune', vol: 0.7, pan: 0.1 },
      ],
    },
    b: {
      bars: 8,
      chords: ['Am', 'Am', 'Dm', 'Dm', 'E7', 'E7', 'Dm E7', 'Am'],
      layers: [
        { pat: 'congas', vol: 0.75 },
        { pat: 'crash', vol: 0.35 },
        { inst: 'bass', pat: 'bass', oct: -12, vol: 0.75 },
        { inst: 'piano', pat: 'montuno', oct: 12, vol: 0.4, pan: -0.25 },
        { inst: 'strings', pat: 'stabs', oct: 12, vol: 0.4, pan: 0.3 },
        { inst: 'bell', pat: 'answer', vol: 0.4, pan: 0.15 },
        { inst: 'sax', pat: 'answer', vol: 0.45, pan: 0.05 },
      ],
    },
  },
  form: ['a', 'b'],
};
