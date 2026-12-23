/**
 * 「銅鑼灣落雨」: words and chart for the song in audio/music/tracks/karaoke.ts.
 * One line every two bars. A chart row counts 16ths from the start of its
 * line: `step + arrow + (16ths held)`, so '24D6' is ↓ on step 24, held a beat and a half.
 */
import type { KaraokeKey, KaraokeLine, KaraokeNote, KaraokeSong } from '../../core/types';

const LINE_BEATS = 8;
const FIRST_LINE = 8;
const STEPS_PER_BEAT = 4;
const KEY: Readonly<Record<string, KaraokeKey>> = { U: 'up', D: 'down', L: 'left', R: 'right' };

const SHEET: ReadonlyArray<readonly [text: string, gloss: string, chart: string]> = [
  ['落雨嗰晚　霓虹照住你', 'That rainy night, neon on your face', '0U 4U 8L 16R 20U 24D'],
  ['電車叮叮　駛過舊日子', 'A tram rings by, through the old days', '0L 4R 8U 16L 20R 24D6'],
  ['兄弟講過　有福一齊享', 'Brothers swore to share the good times', '0U 4U 8L 16R 20U 24D 28D'],
  ['有難嗰陣　邊個企我旁', 'When trouble came, who stood by me?', '0R 4L 8D 16U 20R 24L6'],
  ['銅鑼灣呀　燈火未曾熄', 'Causeway Bay, your lights never went out', '0U 4U 8D 12U 16R 20L 24D6'],
  ['跌低咗我　會再企得直', 'Knock me down, I\'ll stand up straight again', '0L 4L 8R 12L 16U 20D 24R6'],
  ['就算成身　濕晒都唔走', 'Soaked to the bone, I\'m still not leaving', '0U 4U 8D 12U 16R 18L 20R 24U6'],
  ['呢條街呀　係我嘅所有', 'This street here is all I\'ve ever had', '0L 4R 6L 8D 12U 16R 18U 20L 24D6'],
];

export function parseChart(row: string, at: number): KaraokeNote[] {
  return row.split(/\s+/).filter(Boolean).map((token) => {
    const m = /^(\d+)([UDLR])(\d*)$/.exec(token);
    if (!m) throw new Error(`bad chart token '${token}'`);
    return { at: at + Number(m[1]) / STEPS_PER_BEAT, key: KEY[m[2]], hold: m[3] ? Number(m[3]) / STEPS_PER_BEAT : 0 };
  });
}

const lines: KaraokeLine[] = SHEET.map(([text, gloss], i) => ({ at: FIRST_LINE + i * LINE_BEATS, length: LINE_BEATS, text, gloss }));

export const RAIN_SONG: KaraokeSong = {
  titleZh: '銅鑼灣落雨',
  titleEn: 'Rain on Causeway Bay',
  music: 'karaoke',
  bpm: 100,
  beats: 80,
  lines,
  notes: SHEET.flatMap(([, , chart], i) => parseChart(chart, FIRST_LINE + i * LINE_BEATS)),
};

/** What 莉莉 needs before the boss is happy, and what stops the whole street. */
export const KARAOKE_PASS = 60;
export const KARAOKE_GREAT_AT = 90;
