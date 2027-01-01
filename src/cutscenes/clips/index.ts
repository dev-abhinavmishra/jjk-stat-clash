// Public entry for the clip clash cutscene. Loaded through a dynamic import
// from ClashDuelGate so the chunk, its CSS and every clip file stay out of
// ordinary play until a clash actually starts.
// Re-exports the shot list and cue table for tests and docs.
import './clips.css';
import { ClashClipPlayer } from './player';
import type { ClashClipHandle, ClashClipOptions } from './player';

export {
  CLASH_CLIP_CUES,
  CLASH_CLIP_DURATION,
  CLASH_CLIP_SHORT_CUES,
  CLASH_CLIP_SHORT_DURATION,
  CLASH_CLIP_SHORT_SHOTS,
  CLASH_CLIP_SHORT_TIMELINE,
  CLASH_CLIP_SHOTS,
  CLASH_CLIP_TIMELINE,
} from './shotList';
export type { ClashClipHandle, ClashClipOptions } from './player';

/**
 * Mount the clip player in `container` and resolve once every clip is loaded
 * and parked on its in-point frame. Rejects if a clip cannot load; the gate
 * then skips the cutscene cleanly (no fallback animation).
 */
export async function mountClashClips(
  container: HTMLElement,
  options: ClashClipOptions = {}
): Promise<ClashClipHandle> {
  const player = new ClashClipPlayer(container, options);
  try {
    await player.prepare();
  } catch (err) {
    player.dispose();
    throw err;
  }
  return player;
}
