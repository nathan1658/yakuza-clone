/**
 * What gets said on the way: short exchanges that start when the player walks
 * past a place during a given stretch of the story. Each plays once.
 */
import type { LocationId } from '../../core/types';
import type { BeatId } from '../story/beats';
import type { SpeakerKey } from './speakers';

export interface BanterDef {
  /** Also the flag that remembers it was heard ('said_<id>'). */
  id: string;
  /** Beat range [from, until). */
  from: BeatId;
  until: BeatId;
  at: LocationId;
  radius: number;
  lines: ReadonlyArray<readonly [SpeakerKey, string]>;
}

export const BANTER: readonly BanterDef[] = [
  {
    id: 'north_end', from: 'ch2_go_typhoon', until: 'ch2_ambush', at: 'percy_north', radius: 14,
    lines: [['hoNam', '連街燈都打爛埋。東星，真係當呢度係自己屋企。'], ['hoNam', '過埋條天橋，就係避風塘。']],
  },
  {
    id: 'pager_off', from: 'ch3_page', until: 'ch3_rescue', at: 'typhoon_entry', radius: 16,
    lines: [['hoNam', 'CALL咗山雞三次，都冇覆。'], ['hoNam', '佢平時搵我借錢，十秒就覆。']],
  },
  {
    id: 'three_of_us', from: 'ch4_crossing', until: 'ch4_boss', at: 'typhoon_entry', radius: 16,
    lines: [
      ['chicken', '南哥，你話輝仔點解唔出聲呢？爭錢啫，兄弟湊吓咪有囉。'],
      ['hoNam', '佢驚嘅唔係冇錢，係冇面。'],
      ['chicken', '我成日都冇面啦，又唔見我反骨？'],
    ],
  },
  {
    id: 'fishball_tab', from: 'ch4_crossing', until: 'ch4_boss', at: 'percy_curry_fishball', radius: 13,
    lines: [
      ['auntie', '浩南！山雞！小心啲呀！打完返嚟食魚蛋！'],
      ['chicken', '嬸嬸，今晚之後，我條數一次過找清！'],
      ['auntie', '呢句你講咗三年喇！'],
    ],
  },
  {
    id: 'own_goal', from: 'ch4_crossing', until: 'ch4_boss', at: 'hennessy_center', radius: 22,
    lines: [
      ['chicken', '南哥，記唔記得十四歲嗰年，喺維園輸咗畀慈雲山嗰班友？'],
      ['hoNam', '你踢烏龍嗰場。'],
      ['chicken', '嗰日落雨吖嘛！'],
      ['hoNam', '今晚都落雨。'],
      ['chicken', '今次，我唔會踢烏龍。'],
    ],
  },
];
