import type { PhasePreset } from '../presets';

/** Shared props for the three per-variant phase transition overlays. */
export interface PhaseOverlayProps {
  step: number;
  beatId: string;
  low: boolean;
  preset: PhasePreset;
  players: [string, string];
  kanji: string;
  kanjiLen: 'long' | 'short';
  eyebrow: string;
  title: string;
  subtitle: string;
}
