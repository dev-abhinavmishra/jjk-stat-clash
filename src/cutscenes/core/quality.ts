/**
 * Pixel ratio cap for the 3D cutscene canvases (never the game).
 *
 * Every device runs the full-quality cutscene path. There is no device tier
 * and no frame guard that lowers cutscene effects or resolution.
 */

export function cutscenePixelRatio(): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.devicePixelRatio || 1, 1.75);
}
