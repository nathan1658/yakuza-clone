/** Every dialogue graph, keyed by id (keys must equal graph.id; a test checks). */
import type { DialogueGraph } from '../dialogue/types';
import { CH1_AFTER, CH1_ALLEY, CH1_CHICKEN, CH1_STALL, INTRO } from './ch1';
import {
  CH2_AMBUSH, CH2_CARD, CH2_LESSON, CH2_LESSON_AFTER, CH2_SHRIMP, CHICKEN_CH2, FAI_CH1, FAI_CH2, SHRIMP_LATER,
} from './ch2';
import { CH3_FAI, CH3_PAGE, CH3_RESCUE, CH3_RESCUE_AFTER, CH3_TIGER, CH3_TRUTH, CH3_TRUTH_GO } from './ch3';
import {
  CH4_CROSSING, CH4_CROW, CHICKEN_CH4, CHICKEN_HOLD, CHICKEN_POST, CHICKEN_WITH, ENDING, ENDING_BOSS, ENDING_BROTHERS,
  ENDING_HANDED, ENDING_RAIN, ENDING_SPARED, ENDING_SUPPER, FAI_POST, FAI_SOGO, SHRIMP_POST, STINGER,
} from './ch4';
import { CAT_AGAIN, CAT_INTRO, CAT_RETURN } from './substoryCat';
import { DEBT_AFTER_FIGHT, DEBT_AGAIN, DEBT_COLLECTORS, DEBT_INTRO } from './substoryDebt';
import { DELIVERY_AGAIN, DELIVERY_COOL, DELIVERY_FAILED, DELIVERY_HOT, DELIVERY_INTRO, DELIVERY_WARM } from './substoryDelivery';
import { DICE_AFTER, DICE_AGAIN, DICE_BROKE, DICE_CAUGHT, DICE_HONEST, DICE_INTRO, DICE_LEFT } from './substoryDice';
import { FILM_ACTION, FILM_AFTER, FILM_AGAIN, FILM_INTRO, FILM_POST } from './substoryFilm';
import { HUNGGAR_AFTER, HUNGGAR_AGAIN, HUNGGAR_INTRO, HUNGGAR_SPAR } from './substoryHungGar';
import { KARAOKE_AGAIN, KARAOKE_BAD, KARAOKE_ENCORE, KARAOKE_GOOD, KARAOKE_GREAT, KARAOKE_INTRO } from './substoryKaraoke';
import { PAGER_INTRO, PAGER_RETURN, PAGER_RETURN_SURPRISE, PAGER_WAITING } from './substoryPager';
import { PHOTO_AGAIN, PHOTO_INTRO, PHOTO_POST, PHOTO_RETURN } from './substoryPhoto';
import { RING_AFTER, RING_AGAIN, RING_DEFENDED, RING_ENTER, RING_INTRO, RING_TITLE } from './substoryRing';
import { TAIL_AGAIN, TAIL_INTRO, TAIL_LESSON, TAIL_LOST, TAIL_POST, TAIL_REPORT, TAIL_REVEAL, TAIL_SEEN } from './substoryTail';

export const DIALOGUES = {
  intro: INTRO,
  ch1_chicken: CH1_CHICKEN,
  ch1_alley: CH1_ALLEY,
  ch1_after: CH1_AFTER,
  ch1_stall: CH1_STALL,
  ch2_card: CH2_CARD,
  ch2_ambush: CH2_AMBUSH,
  ch2_shrimp: CH2_SHRIMP,
  ch2_lesson: CH2_LESSON,
  ch2_lesson_after: CH2_LESSON_AFTER,
  ch3_page: CH3_PAGE,
  ch3_rescue: CH3_RESCUE,
  ch3_rescue_after: CH3_RESCUE_AFTER,
  ch3_tiger: CH3_TIGER,
  ch3_fai: CH3_FAI,
  ch3_truth: CH3_TRUTH,
  ch3_truth_go: CH3_TRUTH_GO,
  ch4_crossing: CH4_CROSSING,
  ch4_crow: CH4_CROW,
  ending: ENDING,
  ending_brothers: ENDING_BROTHERS,
  ending_boss: ENDING_BOSS,
  ending_spared: ENDING_SPARED,
  ending_handed: ENDING_HANDED,
  ending_supper: ENDING_SUPPER,
  ending_rain: ENDING_RAIN,
  stinger: STINGER,
  chicken_ch2: CHICKEN_CH2,
  chicken_ch4: CHICKEN_CH4,
  chicken_hold: CHICKEN_HOLD,
  chicken_post: CHICKEN_POST,
  chicken_with: CHICKEN_WITH,
  fai_ch1: FAI_CH1,
  fai_ch2: FAI_CH2,
  fai_sogo: FAI_SOGO,
  fai_post: FAI_POST,
  shrimp_later: SHRIMP_LATER,
  shrimp_post: SHRIMP_POST,
  debt_intro: DEBT_INTRO,
  debt_again: DEBT_AGAIN,
  debt_after_fight: DEBT_AFTER_FIGHT,
  debt_collectors: DEBT_COLLECTORS,
  pager_intro: PAGER_INTRO,
  pager_waiting: PAGER_WAITING,
  pager_return_surprise: PAGER_RETURN_SURPRISE,
  pager_return: PAGER_RETURN,
  film_intro: FILM_INTRO,
  film_again: FILM_AGAIN,
  film_action: FILM_ACTION,
  film_after: FILM_AFTER,
  film_post: FILM_POST,
  hunggar_intro: HUNGGAR_INTRO,
  hunggar_again: HUNGGAR_AGAIN,
  hunggar_spar: HUNGGAR_SPAR,
  hunggar_after: HUNGGAR_AFTER,
  karaoke_intro: KARAOKE_INTRO,
  karaoke_again: KARAOKE_AGAIN,
  karaoke_great: KARAOKE_GREAT,
  karaoke_good: KARAOKE_GOOD,
  karaoke_bad: KARAOKE_BAD,
  karaoke_encore: KARAOKE_ENCORE,
  delivery_intro: DELIVERY_INTRO,
  delivery_again: DELIVERY_AGAIN,
  delivery_hot: DELIVERY_HOT,
  delivery_warm: DELIVERY_WARM,
  delivery_cool: DELIVERY_COOL,
  delivery_failed: DELIVERY_FAILED,
  cat_intro: CAT_INTRO,
  cat_again: CAT_AGAIN,
  cat_return: CAT_RETURN,
  tail_intro: TAIL_INTRO,
  tail_again: TAIL_AGAIN,
  tail_lost: TAIL_LOST,
  tail_seen: TAIL_SEEN,
  tail_lesson: TAIL_LESSON,
  tail_reveal: TAIL_REVEAL,
  tail_report: TAIL_REPORT,
  tail_post: TAIL_POST,
  dice_intro: DICE_INTRO,
  dice_again: DICE_AGAIN,
  dice_broke: DICE_BROKE,
  dice_left: DICE_LEFT,
  dice_caught: DICE_CAUGHT,
  dice_after: DICE_AFTER,
  dice_honest: DICE_HONEST,
  photo_intro: PHOTO_INTRO,
  photo_again: PHOTO_AGAIN,
  photo_return: PHOTO_RETURN,
  photo_post: PHOTO_POST,
  ring_intro: RING_INTRO,
  ring_again: RING_AGAIN,
  ring_enter: RING_ENTER,
  ring_after: RING_AFTER,
  ring_title: RING_TITLE,
  ring_defended: RING_DEFENDED,
} as const satisfies Record<string, DialogueGraph>;

export type DialogueId = keyof typeof DIALOGUES;

/** Dialogues that belong to the main story (items must match STORY_ITEMS; no flags). */
export const MAIN_STORY_DIALOGUES: readonly DialogueId[] = [
  'intro', 'ch1_chicken', 'ch1_alley', 'ch1_after', 'ch1_stall',
  'ch2_card', 'ch2_ambush', 'ch2_shrimp', 'ch2_lesson', 'ch2_lesson_after',
  'ch3_page', 'ch3_rescue', 'ch3_rescue_after', 'ch3_tiger', 'ch3_fai', 'ch3_truth', 'ch3_truth_go',
  'ch4_crossing', 'ch4_crow', 'ending', 'ending_brothers', 'ending_boss', 'ending_spared', 'ending_handed', 'ending_supper', 'ending_rain', 'stinger',
];
