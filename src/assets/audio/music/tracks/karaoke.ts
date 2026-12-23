import type { TrackDef } from '../types';

/**
 * 「銅鑼灣落雨」, the song in the karaoke machine: 100 bpm late-80s Cantopop.
 * Two bars of intro, an eight-bar verse, an eight-bar chorus and a two-bar
 * tag, so the chart in narrative/scripts/karaoke.ts can count beats. The lead
 * plays the vocal line as a guide melody, the way the laserdiscs did.
 */
export const karaoke: TrackDef = {
  id: 'karaoke',
  bpm: 100,
  gain: 0.8,
  loop: false,
  space: 2.4,
  patterns: {
    verseDrums: {
      kick: 'X.......X.x..... | X.......X.x.....',
      snare: '....X.......X... | ....X.......X...',
      hat: 'x.x.x.x.x.x.x.x. | x.x.x.x.x.x.x.xo',
      rim: '..........o..... | ..o.......o.....',
    },
    chorusDrums: {
      kick: 'X..x....X.x..... | X..x....X.x...x.',
      snare: '....X.......X... | ....X.......X.xx',
      ohat: '..x...x...x...x. | ..x...x...x...x.',
      hat: 'x...x...x...x... | x...x...x...x...',
      clap: '....x.......x... | ....x.......x...',
    },
    crash: { crash: 'X............... | ................ | ................ | ................' },
    fill: { snare: '........x.x.xxXX', tomHi: '........x.x.....', tomLo: '............x.x.' },
    bass: 'r:3! r r:2 r:2 r:3 r r:2 r:2',
    keys: '.:2 C:2 .:4 C:2 .:2 C:2? .:2',
    pad: 'C:16',
    bells: 'c3\':2 c2\':2 c1\':2 c2\':2 c3\':2 c2\':2 c1\':2 c2\':2',
    intro: 'E5:2 G5:2 A5:4 G5:2 E5:2 D5:4 | E5:2 D5:2 C5:4 D5:8',
    verse: 'E5:4 E5:2 D5:2 C5:4 .:4 | C5:2 D5:2 E5:4 G5:4 E5:4'
      + ' | A4:4 C5:2 C5:2 E5:4 .:4 | D5:2 E5:2 D5:4 C5:8'
      + ' | E5:4 E5:2 D5:2 C5:4 .:4 | C5:2 D5:2 E5:4 A5:4 G5:4'
      + ' | A5:4 G5:2 E5:2 D5:4 .:4 | C5:2 D5:2 E5:4 ~D5:8',
    chorus: 'A5:4! A5:4 G5:4 A5:4 | C6:2 B5:2 A5:4 ~G5:8'
      + ' | G5:4! G5:4 E5:4 G5:4 | A5:2 G5:2 E5:4 ~D5:8'
      + ' | A5:4! A5:4 G5:4 A5:4 | C6:2 D6:2 C6:4 ~B5:8'
      + ' | A5:4! G5:2 E5:2 D5:4 E5:4 | D5:2 E5:2 D5:4 ~C5:8',
    tag: 'C5:4 E5:4 G5:4 C6:4 | ~C6:16',
  },
  sections: {
    intro: {
      bars: 2,
      chords: ['Am F', 'C G'],
      layers: [
        { inst: 'pad', pat: 'pad', oct: 12, vol: 0.5 },
        { inst: 'bell', pat: 'bells', vol: 0.35, pan: -0.3 },
        { inst: 'sax', pat: 'intro', vol: 0.7, pan: 0.15 },
        { inst: 'bass', pat: 'bass', oct: -12, vol: 0.6 },
        { pat: 'verseDrums', vol: 0.6 },
      ],
    },
    verse: {
      bars: 8,
      chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G'],
      layers: [
        { pat: 'verseDrums', vol: 0.7 },
        { inst: 'bass', pat: 'bass', oct: -12, vol: 0.7 },
        { inst: 'ep', pat: 'keys', vol: 0.7, pan: -0.2 },
        { inst: 'pad', pat: 'pad', oct: 12, vol: 0.4 },
        { inst: 'lead', pat: 'verse', vol: 0.6, pan: 0.05 },
      ],
    },
    chorus: {
      bars: 8,
      chords: ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'],
      layers: [
        { pat: 'chorusDrums', vol: 0.8 },
        { pat: 'crash', vol: 0.5 },
        { inst: 'bass', pat: 'bass', oct: -12, vol: 0.75 },
        { inst: 'ep', pat: 'keys', vol: 0.7, pan: -0.2 },
        { inst: 'strings', pat: 'pad', oct: 12, vol: 0.45, pan: 0.2 },
        { inst: 'bell', pat: 'bells', vol: 0.22, pan: -0.35 },
        { inst: 'lead', pat: 'chorus', vol: 0.65, pan: 0.05 },
      ],
    },
    tag: {
      bars: 2,
      chords: ['F G', 'C'],
      layers: [
        { inst: 'pad', pat: 'pad', oct: 12, vol: 0.6 },
        { inst: 'bass', pat: 'bass', oct: -12, vol: 0.5 },
        { inst: 'sax', pat: 'tag', vol: 0.6 },
        { pat: 'verseDrums', vol: 0.5 },
      ],
    },
  },
  form: ['intro', 'verse', 'chorus', 'tag'],
};
