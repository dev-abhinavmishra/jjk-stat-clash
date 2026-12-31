import type { CutsceneDefinition } from './types';

/**
 * Registry of every cutscene in the game.
 *
 * Ready entries expose a lazy `load` function so Three.js is only downloaded
 * when a cutscene actually starts. Planned entries are placeholders for later
 * rounds; the preview page lists them as TODO.
 */
export const CUTSCENES: CutsceneDefinition[] = [
  {
    id: 'black-flash',
    title: 'Black Flash',
    kanji: '黒閃',
    tagline: 'Yuji × Todo × Hanami',
    description:
      'Night forest duel. Yuji lands N Black Flashes on Hanami while Todo claps and swaps him into position with Boogie Woogie.',
    status: 'ready',
    duration: '~7.5–11.8s · N = 1–5 hits',
    load: () => import('./blackFlash/BlackFlashCutscene'),
  },
  {
    id: 'clash-faceoff',
    title: 'Clash Face-Off Intro',
    kanji: '対峙',
    tagline: 'TODO · next round',
    description:
      'Opening stare-down before the first stat: the two drafted sorcerers power up inside their auras as the clash title lands.',
    status: 'planned',
    duration: 'Planned · ~5s',
  },
  {
    id: 'phase-transition',
    title: 'Phase Transitions',
    kanji: '転換',
    tagline: 'TODO · next round',
    description:
      'Ban phase and draft phase changes staged as 3D anime title cards, replacing the code-made PhaseTransition overlays.',
    status: 'planned',
    duration: 'Planned · ~3s',
  },
  {
    id: 'domain-expansion',
    title: 'Domain Expansion',
    kanji: '領域展開',
    tagline: 'TODO · next round',
    description:
      'The drafted domain (Unlimited Void, Malevolent Shrine, Chimera Shadow Garden…) unfolds around its caster with a sure-hit reveal.',
    status: 'planned',
    duration: 'Planned · ~6s',
  },
  {
    id: 'winner-reveal',
    title: 'Winner Reveal',
    kanji: '勝利',
    tagline: 'TODO · next round',
    description:
      'Post-clash victory cutscene: the winning sorcerer stands in the moonlight as the series score and grade stamp drop in.',
    status: 'planned',
    duration: 'Planned · ~5s',
  },
  {
    id: 'site-intro',
    title: 'Site-to-Game Intro',
    kanji: '入場',
    tagline: 'TODO · next round',
    description:
      'Opening cinematic from the home page into the game, replacing the current compressed video transition.',
    status: 'planned',
    duration: 'Planned · ~4s',
  },
];

export function getCutscene(id: string): CutsceneDefinition | undefined {
  return CUTSCENES.find((cutscene) => cutscene.id === id);
}

export const READY_CUTSCENES = CUTSCENES.filter((cutscene) => cutscene.status === 'ready');
