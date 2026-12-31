import { characters, statsList } from '../data/characters';

export type DraftLike = Record<string, any>;

export function getDraftEntityIds(draft: DraftLike): string[] {
  return statsList
    .map((stat) => draft[stat])
    .filter((value): value is string => typeof value === 'string' && value.length > 0);
}

export function isVowEmpowered(draft: DraftLike): boolean {
  return draft.specialPower1 === 'binding-vow' || draft.specialPower2 === 'binding-vow';
}

export function hasSukunaVessel(draft: DraftLike): boolean {
  return Object.values(draft).some((id) => {
    if (!id || typeof id !== 'string') return false;
    if (['yuji', 'modulo-yuji', 'sukuna', 'megumi'].includes(id)) return true;
    const char = characters.find((c) => c.id === id);
    return !!(
      char?.loreDescription &&
      (char.loreDescription.includes('Curse') || char.loreDescription.includes('curses'))
    );
  });
}
