import type { CutsceneDefinition } from './types';

/**
 * Registry of every cutscene in the game.
 *
 * Ready entries expose a lazy `load` function so Three.js is only downloaded
 * when a cutscene actually starts. Each entry also lists preview options used
 * by the picker on `/cutscenes`.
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
    duration: '~2.3–3.5s full · ~1.4–2.0s short · N = 1–5 hits',
    load: () => import('./blackFlash/BlackFlashCutscene'),
    pickerLabel: 'Black Flashes',
    options: [1, 2, 3, 4, 5].map((n) => ({
      id: `hits-${n}`,
      label: `${n}`,
      props: { hits: n },
    })),
  },
  {
    id: 'clash-faceoff',
    title: 'Clash Face-Off Intro',
    kanji: '対峙',
    tagline: 'Before the first stat drops',
    description:
      'Opening stare-down before the first stat: two real 3D GLB sorcerers power up inside their auras as the moonlit shrine looms and the clash title lands.',
    status: 'ready',
    duration: '~2.5s full · ~1.6s short',
    load: () => import('./faceoff/FaceoffCutscene'),
    pickerLabel: 'Matchup',
    options: [
      { id: 'yuji-todo', label: 'Yuji vs Todo', props: { variant: 'yuji-todo' } },
      { id: 'gojo-sukuna', label: 'Gojo vs Sukuna', props: { variant: 'gojo-sukuna' } },
      { id: 'megumi-yuji', label: 'Megumi vs Yuji', props: { variant: 'megumi-yuji' } },
    ],
  },
  {
    id: 'phase-transition',
    title: 'Phase Transitions',
    kanji: '転換',
    tagline: 'Barrier · Draft · Lottery cinematics',
    description:
      'Three fast phase transitions built from effects, timing and type only: a barrier flash, a draft surge and a lottery burst. No 3D cast, items or props.',
    status: 'ready',
    duration: '~2.4–2.8s full · ~1.3–1.5s short',
    load: () => import('./phaseTransition/PhaseTransitionCutscene'),
    pickerLabel: 'Phase',
    options: [
      {
        id: 'seal',
        label: 'Barrier Phase',
        props: {
          variant: 'seal',
          kanji: '封印開始',
          eyebrow: 'Banning Phase // Phase 1',
          title: 'COMMENCE SEALING',
          subtitle: 'Phase 1 // Banning Phase',
          names: ['YUJI ITADORI', 'AOI TODO'],
        },
      },
      {
        id: 'draft',
        label: 'Draft Phase',
        props: {
          variant: 'draft',
          kanji: '選別開始',
          eyebrow: 'Drafting Phase // Phase 2',
          title: 'COMMENCE DRAFTING',
          subtitle: 'Phase 2 // Drafting Phase',
          names: ['YUJI ITADORI', 'AOI TODO'],
        },
      },
      {
        id: 'lottery',
        label: 'Lottery Phase',
        props: {
          variant: 'lottery',
          kanji: '運命',
          eyebrow: 'Destiny Phase // Phase 2',
          title: 'CURSED LOTTERY',
          subtitle: 'Phase 2 // Destiny Phase',
          names: ['YUJI ITADORI', 'AOI TODO'],
        },
      },
    ],
  },
  {
    id: 'domain-expansion',
    title: 'Domain Expansion',
    kanji: '領域展開',
    tagline: 'Unlimited Void · Shrine · Shadow · Gamble',
    description:
      'The drafted domain unfolds around its caster: hand seal, cursed energy charge, a bright release and a monumental landmark erupting behind the sorcerer.',
    status: 'ready',
    duration: '~2.5s full · ~1.6s short',
    load: () => import('./domain/DomainExpansionCutscene'),
    pickerLabel: 'Domain',
    options: [
      { id: 'void', label: 'Unlimited Void', props: { variant: 'void' } },
      { id: 'shrine', label: 'Malevolent Shrine', props: { variant: 'shrine' } },
      { id: 'shadow', label: 'Chimera Shadow Garden', props: { variant: 'shadow' } },
      { id: 'gamble', label: 'Idle Death Gamble', props: { variant: 'gamble' } },
    ],
  },
  {
    id: 'winner-reveal',
    title: 'Winner Reveal',
    kanji: '勝利',
    tagline: 'The victor takes the dais',
    description:
      'Post-clash victory cutscene: the winning sorcerer rises on a moonlit dais with a blazing halo, fluttering banners and falling gold flakes as the victory kanji and nameplate land.',
    status: 'ready',
    duration: '~3.5s full · ~2.2s short',
    load: () => import('./winner/WinnerRevealCutscene'),
    pickerLabel: 'Winner',
    options: [
      {
        id: 'crimson',
        label: 'Crimson Victory',
        props: { variant: 'crimson', names: ['YUJI ITADORI'], subtitle: '4 — 2 // SUPREMACY' },
      },
      {
        id: 'azure',
        label: 'Azure Victory',
        props: { variant: 'azure', names: ['SATORU GOJO'], subtitle: '5 — 1 // FLAWLESS' },
      },
      {
        id: 'gold',
        label: 'Gold Victory',
        props: { variant: 'gold', names: ['AOI TODO'], subtitle: '4 — 3 // BOOGIE WOOGIE' },
      },
      {
        id: 'shrine',
        label: 'Shrine Victory',
        props: { variant: 'shrine', names: ['RYOMEN SUKUNA'], subtitle: '4 — 1 // SHRINE' },
      },
      {
        id: 'shadow',
        label: 'Shadow Victory',
        props: { variant: 'shadow', names: ['MEGUMI FUSHIGURO'], subtitle: '3 — 2 // TEN SHADOWS' },
      },
      {
        id: 'gamble',
        label: 'Jackpot Victory',
        props: { variant: 'gamble', names: ['KINJI HAKARI'], subtitle: '4 — 3 // JACKPOT' },
      },
    ],
  },
  {
    id: 'site-intro',
    title: 'Site-to-Game Intro',
    kanji: '入場',
    tagline: 'Home → Play opening cinematic',
    description:
      'Opening cinematic when play starts from the home page: the camera flies through a tunnel of torii gates toward a blood moon, streaks of cursed energy racing past, before landing on the hero.',
    status: 'ready',
    duration: '~3.6s · skippable',
    load: () => import('./siteIntro/SiteIntroCutscene'),
    pickerLabel: 'Theme',
    options: [
      { id: 'enter', label: 'Enter the Clash', props: { variant: 'enter' } },
      { id: 'draft', label: 'Build Your Sorcerer', props: { variant: 'draft' } },
      { id: 'clash', label: 'The Clash Awaits', props: { variant: 'clash' } },
    ],
  },
];
