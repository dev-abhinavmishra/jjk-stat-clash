// Lightweight runtime guards shared by the gate and the duel entry.
// Kept free of three.js imports so the gate can stay in the main bundle.

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function hasWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function duelSupported(): boolean {
  return !prefersReducedMotion() && hasWebGL();
}

/** Renderer for the in-game clash cutscene. */
export type ClashRendererPreference = 'clips' | '3d';
export const CLASH_RENDERER_STORAGE_KEY = 'jjk-clash-renderer';

/**
 * Clips are the default clash renderer. The 3D duel stays behind a flag as the
 * fallback: `?clash3d=1` in the URL (wins over storage) or
 * `localStorage['jjk-clash-renderer'] = '3d'`. `?clash3d=0` forces clips.
 */
export function clashRendererPreference(): ClashRendererPreference {
  if (typeof window === 'undefined') return 'clips';
  try {
    const param = new URLSearchParams(window.location.search).get('clash3d');
    if (param === '1') return '3d';
    if (param === '0') return 'clips';
    if (window.localStorage?.getItem(CLASH_RENDERER_STORAGE_KEY) === '3d') return '3d';
  } catch {
    // Restricted storage or URL: keep the default.
  }
  return 'clips';
}

/** Clips need no WebGL; reduced motion cuts straight to the next state (no animation). */
export function clipsSupported(): boolean {
  return !prefersReducedMotion();
}
