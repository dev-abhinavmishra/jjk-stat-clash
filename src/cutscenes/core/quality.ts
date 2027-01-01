/**
 * Lightweight device tiering + frame-rate guard for the 3D cutscenes.
 *
 * Nothing here touches the main game renderer. Cutscenes only reduce their own
 * effects (and their own pixel ratio) when a device is slow.
 */

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

interface NavigatorWithHints extends Navigator {
  deviceMemory?: number;
  connection?: NetworkInformationLike;
}

let softwareGlCache: boolean | null = null;

/**
 * True when WebGL is rendered in software (SwiftShader, llvmpipe, ...).
 * Software WebGL pays every pixel on the CPU, so the 3D cutscenes start in
 * their low tier there. Cached: one throwaway context per page.
 */
export function isSoftwareGL(): boolean {
  if (softwareGlCache !== null) return softwareGlCache;
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) {
      softwareGlCache = false;
      return false;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(
      ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    );
    try {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      /* ignore */
    }
    softwareGlCache = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);
  } catch {
    softwareGlCache = false;
  }
  return softwareGlCache;
}

/** Best-effort guess at low-end phones / tablets / budget laptops. */
export function isLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithHints;
  try {
    if (nav.connection?.saveData) return true;
    if (nav.connection?.effectiveType && /(^|-)2g$/.test(nav.connection.effectiveType)) return true;
    const cores = nav.hardwareConcurrency || 4;
    const memory = nav.deviceMemory ?? 4;
    const coarse =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    if (cores <= 2 || memory <= 2) return true;
    // Phones and tablets: start in low quality when the device is modest.
    if (coarse && (cores <= 4 || memory <= 4)) return true;
    // Touch devices reporting low memory are low-end even with more cores.
    if (coarse && memory <= 3) return true;
  } catch {
    // Ignore restricted navigator fields.
  }
  return false;
}

/** Pixel ratio cap for cutscene canvases (never the game). */
export function cutscenePixelRatio(low: boolean): number {
  if (typeof window === 'undefined') return 1;
  const dpr = window.devicePixelRatio || 1;
  if (low) return isSoftwareGL() ? 0.75 : 1;
  return Math.min(dpr, 1.75);
}
