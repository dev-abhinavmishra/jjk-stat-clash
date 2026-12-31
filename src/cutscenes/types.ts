import type { ComponentType } from 'react';

/** Props every registered cutscene component accepts. */
export interface CutsceneProps {
  /** Optional numeric parameter (Black Flash uses the hit count). */
  hits?: number;
  /** Called when the cutscene ends or the player skips it. */
  onClose: () => void;
}

export type CutsceneLoader = () => Promise<{ default: ComponentType<CutsceneProps> }>;

export type CutsceneStatus = 'ready' | 'planned';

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
}
