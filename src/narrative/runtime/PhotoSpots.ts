/** The three places 阿樂 marked on the map: prompts and markers until each picture is in the camera. */
import type { QuestMarker } from '../../core/types';
import { PHOTO_LINES, PHOTO_SPOTS, type PhotoSpot } from '../scripts/photo';
import { questDef } from '../scripts/quests';
import type { Rt } from './Env';

const RADIUS = 1.8;

/** Asked for, and not taken well enough yet. */
export function photoWanted(rt: Rt, spot: PhotoSpot): boolean {
  return rt.story.quests.isActive('sub_photo', 'shoot') && !rt.story.getFlag(spot.flag);
}

export function photoMarkers(rt: Rt): QuestMarker[] {
  const label = questDef('sub_photo').titleZh;
  return PHOTO_SPOTS.filter((s) => photoWanted(rt, s))
    .map((s) => ({ id: `sub_${s.id}`, kind: 'substory', position: s.stand, label }));
}

export function registerPhotoSpots(rt: Rt, shoot: (spot: PhotoSpot) => void): void {
  for (const spot of PHOTO_SPOTS) {
    rt.ctx.interactions.register({
      id: spot.id,
      label: PHOTO_LINES.prompt,
      radius: RADIUS,
      priority: 1,
      getPosition: () => spot.stand,
      isEnabled: () => photoWanted(rt, spot) && !rt.session.busy,
      interact: () => shoot(spot),
    });
  }
}
