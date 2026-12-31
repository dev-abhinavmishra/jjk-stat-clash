import {
  CutsceneEngine,
  type CutsceneEngineCallbacks,
  type CutsceneSetupContext,
  type ManagedCutsceneEngine,
} from '../core/engine';
import { PHASE_TIMINGS } from './timings';
import { setupSeal } from './seal';
import { setupDraft } from './draft';
import { setupLottery } from './lottery';
import type { PhasePreset } from './presets';
import type { PhaseVariant } from './beats';

export interface PhaseEngineArgs {
  container: HTMLElement;
  callbacks: CutsceneEngineCallbacks;
  variant: PhaseVariant;
  preset: PhasePreset;
  startAt?: number;
}

/**
 * Heavy 3D side of the phase transitions. Only reached through the dynamic
 * import in PhaseTransitionCutscene so the overlay paints before Three.js.
 */
export function createPhaseEngine({
  container,
  callbacks,
  variant,
  preset,
  startAt = 0,
}: PhaseEngineArgs): ManagedCutsceneEngine {
  const timing = PHASE_TIMINGS[variant];
  const setup = (ctx: CutsceneSetupContext) => {
    if (variant === 'draft') return setupDraft(ctx, preset);
    if (variant === 'lottery') return setupLottery(ctx, preset);
    return setupSeal(ctx, preset);
  };
  return new CutsceneEngine({
    container,
    duration: timing.duration,
    callbacks,
    setup,
    startAt,
  });
}
