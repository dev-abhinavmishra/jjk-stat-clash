let webglSupport: boolean | null = null;

/** True when the browser can create a WebGL context for the 3D cutscenes. */
export function isWebGLAvailable(): boolean {
  if (webglSupport !== null) return webglSupport;
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    webglSupport = !!gl;
    try {
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // Ignore context cleanup errors.
    }
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

/** True when the player asked the operating system for less motion. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * In-game cutscenes auto-play only when WebGL exists and motion is allowed.
 * When false, the existing TransitionFX / ClashRow animations stay in charge.
 */
export function canAutoPlayCutscenes(): boolean {
  return isWebGLAvailable() && !prefersReducedMotion();
}
