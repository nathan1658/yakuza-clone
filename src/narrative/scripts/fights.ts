/**
 * Lines around story fights: the lead-in when a fight is resumed after a
 * retry (the cutscene is not replayed), and the line after the win.
 */
import type { EncounterId } from '../../core/types';
import type { SpeakerKey } from './speakers';

export interface FightLine {
  speaker: SpeakerKey;
  text: string;
}

/** Who gets a freeze-frame introduction, and what it says. */
export const NAME_CARDS = {
  shrimp: { name: '蝦叔', title: '避風塘 ・ 詠春過江龍', nameEn: 'UNCLE HAR — Wing Chun of the Shelter' },
  auntie: { name: '魚蛋嬸', title: '波斯富街 ・ 鐵砂掌', nameEn: 'FISHBALL AUNTIE — Iron Palm of Percy Street' },
  tiger: { name: '笑面虎', title: '東星 ・ 笑住斬人', nameEn: 'SMILING TIGER — Tung Shing Enforcer' },
  fai: { name: '鬼仔輝', title: '洪興 ・ 內鬼', nameEn: 'GWAI-ZAI FAI — The Mole' },
  crow: { name: '烏鴉', title: '東星 ・ 瘋狗烏鴉', nameEn: 'CROW — The Mad Dog of Tung Shing' },
  thai: { name: '鐵膝阿泰', title: '海旁擂台 ・ 七屆擂主', nameEn: 'IRON-KNEE TAI — Seven-Time Champion of the Ring' },
  daiLoB: { name: '大佬B', title: '洪興 ・ 銅鑼灣揸fit人', nameEn: 'BIG B — Boss of Causeway Bay' },
} as const;

export type CardId = keyof typeof NAME_CARDS;

export type StoryEncounter = Exclude<EncounterId, 'random_street'>;

export const LEAD_INS: Record<StoryEncounter, FightLine> = {
  prologue_alley: { speaker: 'goon', text: '又係你？今次唔會咁好彩！' },
  typhoon_ambush: { speaker: 'tiger', text: '嘿嘿，返嚟送死呀？' },
  train_wingchun: { speaker: 'shrimp', text: '再嚟！守中線，唔好急！' },
  train_hunggar: { speaker: 'auntie', text: '紮穩個馬！再嚟過！' },
  mole_ambush: { speaker: 'goon', text: '仲敢返嚟救山雞？斬佢！' },
  mole_tiger: { speaker: 'tiger', text: '嘿嘿，今次我有刀。' },
  mole_fai: { speaker: 'fai', text: '南哥，你唔好逼我。' },
  substory_film: { speaker: 'director', text: '好！第二take！Action！' },
  sogo_goons: { speaker: 'goon', text: '烏鴉哥有令，洪興嘅人一個都唔准過！' },
  sogo_boss: { speaker: 'crow', text: '陳浩南！第二round！' },
  substory_debt: { speaker: 'collector', text: '魚蛋佬嘅數，今日一定要找！' },
  substory_dice: { speaker: 'diceMing', text: '佢搞我檔！唔好畀佢走！' },
  substory_ring: { speaker: 'fatBo', text: '重頭嚟過！敲鐘！' },
};

export const AFTER_FIGHT: Partial<Record<StoryEncounter, FightLine>> = {
  sogo_goons: { speaker: 'chicken', text: '南哥，仲有人嚟！呢度我頂住，你入去搵烏鴉！' },
  typhoon_ambush: { speaker: 'tiger', text: '嘿，打得又點？烏鴉哥今晚要成個銅鑼灣。' },
  substory_debt: { speaker: 'collector', text: '借據喺度，唔好再打喇！' },
  mole_tiger: { speaker: 'tiger', text: '海傍有架快艇等緊佢。你，趕唔切㗎喇。' },
};
