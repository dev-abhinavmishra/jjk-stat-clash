import type { ComponentType } from 'react';

/** Props every registered cutscene component accepts. */
export interface CutsceneProps {
  /** Optional numeric parameter (Black Flash uses the hit count). */
  hits?: number;
  /** Use the short timing variant (repeat viewings). */
  short?: boolean;
  /** Visual variant key (matchup, phase, domain, palette, theme). */
  variant?: string;
  /** Hero kanji override (topKanji from gameplay overlays etc.). */
  kanji?: string;
  /** Small kicker / eyebrow override. */
  eyebrow?: string;
  /** Main title / domain name / bottom title override. */
  title?: string;
  /** Secondary line (phase label, caster name, scoreline). */
  subtitle?: string;
  /** Display names (face-off pair, winner name). */
  names?: string[];
  /** Optional beat callback for scenes that swap the phase underneath (phase transitions). */
  onSwapBeat?: () => void;
  /** Called when the cutscene ends or the player skips it. */
  onClose: () => void;
  /** Optional failure hook. Without it, a runtime failure calls onClose. */
  onError?: () => void;
}

export type CutsceneLoader = () => Promise<{ default: ComponentType<CutsceneProps> }>;

export type CutsceneStatus = 'ready' | 'planned';

/** One selectable preview option in the `/cutscenes` picker. */
export interface CutscenePickerOption {
  id: string;
  label: string;
  props?: Partial<Omit<CutsceneProps, 'onClose'>>;
}

export interface CutsceneDefinition {
  id: string;
  title: string;
  kanji: string;
  tagline: string;
  description: string;
  status: CutsceneStatus;
  duration?: string;
  /** Lazy module loader. Only present for ready cutscenes. */
  load?: CutsceneLoader;
  /** Label for the preview picker group. */
  pickerLabel?: string;
  /** Preview options; each one launches the cutscene with its own props. */
  options?: CutscenePickerOption[];
}
