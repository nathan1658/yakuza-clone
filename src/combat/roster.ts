/** What a spawned enemy is, remembered on the character itself. */
import type { ICharacter } from '../core/types';
import { ARCHETYPES, type ArchetypeId } from './tables';

const KEY = 'archetype';

export function setArchetype(c: ICharacter, id: ArchetypeId): void {
  c.userData[KEY] = id;
}

export function archetypeOf(c: ICharacter): ArchetypeId | null {
  return (c.userData[KEY] as ArchetypeId | undefined) ?? null;
}

/** Too big to be grabbed unless he is reeling. */
export function isHeavy(c: ICharacter): boolean {
  const id = archetypeOf(c);
  return id !== null && ARCHETYPES[id].heavy === true;
}
