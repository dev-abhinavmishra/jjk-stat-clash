// Cutscene frequency setting + first-time-full / later-short memory.
// Stored in localStorage so it works across Local, Bot and multiplayer drafts.

export type CutsceneSetting = 'full' | 'short' | 'off';
export type CutsceneMode = 'auto' | CutsceneSetting;
export type CutsceneVariant = 'full' | 'short' | 'off';

const MODE_KEY = 'jjk.cutscenes.mode';
const SEEN_KEY = 'jjk.cutscenes.seen';
export const CUTSCENE_MODE_EVENT = 'jjk-cutscene-mode';

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Explicit setting, or 'auto' (full the first time, short after). */
export function getCutsceneMode(): CutsceneMode {
  try {
    const raw = storage()?.getItem(MODE_KEY);
    if (raw === 'full' || raw === 'short' || raw === 'off') return raw;
  } catch {
    /* ignore */
  }
  return 'auto';
}

export function setCutsceneMode(mode: CutsceneMode): void {
  try {
    const store = storage();
    if (!store) return;
    if (mode === 'auto') store.removeItem(MODE_KEY);
    else store.setItem(MODE_KEY, mode);
  } catch {
    /* ignore */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CUTSCENE_MODE_EVENT));
  }
}

function readSeen(): Set<string> {
  try {
    const raw = storage()?.getItem(SEEN_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return new Set(
      Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
    );
  } catch {
    return new Set();
  }
}

function writeSeen(seen: Set<string>): void {
  try {
    storage()?.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-80)));
  } catch {
    /* ignore */
  }
}

export function hasSeenCutscene(id: string): boolean {
  return readSeen().has(id);
}

/** Remember that this cutscene has played once. */
export function markCutsceneSeen(id: string): void {
  const seen = readSeen();
  if (seen.has(id)) return;
  seen.add(id);
  writeSeen(seen);
}

/**
 * What should play right now for this cutscene id:
 * full the first time, short afterwards, unless the setting overrides it.
 * Does not mark it seen.
 */
export function peekCutsceneVariant(id: string): CutsceneVariant {
  const mode = getCutsceneMode();
  if (mode !== 'auto') return mode;
  return hasSeenCutscene(id) ? 'short' : 'full';
}

/** For the /cutscenes preview route and tests: reset seen history. */
export function resetSeenCutscenes(): void {
  try {
    storage()?.removeItem(SEEN_KEY);
  } catch {
    /* ignore */
  }
}
