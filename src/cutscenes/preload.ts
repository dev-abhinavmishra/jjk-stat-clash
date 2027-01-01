// Warms the in-game cutscene code chunks and 3D models when a clash starts so
// the first cutscene does not wait on a loader.
import { preloadGlbCast } from './core/glb';

let started: Promise<void> | null = null;

export function preloadClashCutscenes(): Promise<void> {
  if (started) return started;
  started = Promise.allSettled([
    // The clip cutscene is the default clash renderer, so its chunk and CSS
    // must be warm before Finish Draft opens the gate.
    import('./clips'),
    import('./blackFlash/BlackFlashCutscene'),
    import('./faceoff/FaceoffCutscene'),
    import('./domain/DomainExpansionCutscene'),
    import('./winner/WinnerRevealCutscene'),
    import('./phaseTransition/PhaseTransitionCutscene'),
    preloadGlbCast(),
  ])
    .then(() => undefined)
    .catch((error) => {
      console.warn('Cutscene preload failed:', error);
      started = null;
    });
  return started;
}
