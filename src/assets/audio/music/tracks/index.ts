import type { TrackDef, TrackId } from '../types';
import { chacha } from './chacha';
import { combatBoss } from './combatBoss';
import { combatDuel } from './combatDuel';
import { combatStreet } from './combatStreet';
import { ending } from './ending';
import { exploreHarbour } from './exploreHarbour';
import { exploreNight } from './exploreNight';
import { karaoke } from './karaoke';
import { tension } from './tension';
import { title } from './title';
import { victory } from './victory';

export const TRACKS: Readonly<Record<TrackId, TrackDef>> = {
  title,
  explore_night: exploreNight,
  explore_harbour: exploreHarbour,
  tension,
  combat_street: combatStreet,
  combat_duel: combatDuel,
  combat_boss: combatBoss,
  victory,
  ending,
  karaoke,
  chacha,
};
