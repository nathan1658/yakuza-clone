/** 的士: where the four stands go, what it costs and what the driver has to say about it. */
import { ZONE_NAMES, type HotspotId, type ZoneId } from '../../core/types';

export const TAXI_FARE = 30;

export const TAXI_STANDS: ReadonlyArray<{ id: HotspotId; zone: ZoneId }> = [
  { id: 'hs_taxi_percy', zone: 'percy' },
  { id: 'hs_taxi_hennessy', zone: 'hennessy' },
  { id: 'hs_taxi_sogo', zone: 'sogo' },
  { id: 'hs_taxi_typhoon', zone: 'typhoon' },
];

export const TAXI_ASK = { text: '去邊呀，老細？', gloss: 'Where to, boss?' };
export const TAXI_BROKE = { text: '冇錢？行路啦，健康啲。', gloss: 'No money? Walk, then. It\'s good for you.' };
/** Something to say on the way; picked in turn. */
export const TAXI_CHAT: ReadonlyArray<{ text: string; gloss: string }> = [
  { text: '今晚成個銅鑼灣都係古惑仔，生意好難做㗎。', gloss: 'Nothing but triad kids in Causeway Bay tonight. Hard way to make a living.' },
  { text: '落雨天塞車，我抄條小路。', gloss: 'Traffic\'s murder in the rain. I know a short cut.' },
  { text: '你個樣好面善喎，係咪做戲㗎？', gloss: 'You look familiar. Are you in the movies?' },
  { text: '九七之後，紅色的士仲喺唔喺度呢？', gloss: 'I wonder if they\'ll still have red taxis after \'97.' },
];

export const placeName = (zone: ZoneId): string => ZONE_NAMES[zone].zh;
