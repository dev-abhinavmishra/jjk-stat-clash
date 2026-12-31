// Loads the Japanese display fonts used by the duel's kanji typography and
// canvas textures. Resolves even when the network fonts fail (system fallback).

const FAMILIES = ['Dela Gothic One', 'Yuji Syuku', 'Shippori Mincho B1', 'Noto Sans JP'];
const SAMPLE = '領域展開虚式茈渋谷事変五条悟両面宿儺蒼赫解撃反撃防';

let cached: Promise<void> | null = null;

export function loadDuelFonts(timeoutMs = 2200): Promise<void> {
  if (cached) return cached;
  cached = (async () => {
    if (typeof document === 'undefined' || !('fonts' in document)) return;
    const loads: Promise<unknown>[] = [];
    for (const fam of FAMILIES) {
      try {
        loads.push(document.fonts.load(`800 64px "${fam}"`, SAMPLE));
        loads.push(document.fonts.load(`700 64px "${fam}"`, SAMPLE));
      } catch {
        /* ignore */
      }
    }
    await Promise.race([
      Promise.allSettled(loads),
      new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  })();
  return cached;
}

export function duelFont(kind: 'display' | 'brush' | 'mincho' | 'sans'): string {
  switch (kind) {
    case 'display':
      return '"Dela Gothic One", "Noto Sans JP", "Hiragino Sans", "Yu Gothic", "MS Gothic", sans-serif';
    case 'brush':
      return '"Yuji Syuku", "Shippori Mincho B1", "Yu Mincho", "Hiragino Mincho ProN", serif';
    case 'mincho':
      return '"Shippori Mincho B1", "Yu Mincho", "Hiragino Mincho ProN", serif';
    default:
      return '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
  }
}
