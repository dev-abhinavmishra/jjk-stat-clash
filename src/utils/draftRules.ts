import { characters, statsList } from '../data/characters';

export type DraftLike = Record<string, any>;

const SUKUNA_VESSELS = ['yuji', 'modulo-yuji', 'sukuna', 'megumi'];

export function getDraftEntityIds(draft: DraftLike): string[] {
  return statsList
    .map((stat) => draft[stat])
    .filter((value): value is string => typeof value === 'string' && value.length > 0);
}

/** True when the draft contains one of the entity ids (never the player name). */
export function draftIncludes(draft: DraftLike, entityId: string): boolean {
  return getDraftEntityIds(draft).includes(entityId);
}

export function isVowEmpowered(draft: DraftLike): boolean {
  return draft.specialPower1 === 'binding-vow' || draft.specialPower2 === 'binding-vow';
}

export function hasSukunaVessel(draft: DraftLike): boolean {
  return getDraftEntityIds(draft).some(
    (id) => id !== 'sukunas-fingers' && SUKUNA_VESSELS.includes(id)
  );
}

/** Re-exported for callers that still validate entities directly. */
export function isKnownEntity(id: string): boolean {
  return characters.some((c) => c.id === id);
}
