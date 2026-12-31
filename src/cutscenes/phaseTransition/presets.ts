import type { PhaseVariant } from './beats';

export interface PhasePreset {
  kanji: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  chargeLabel: string;
  primary: string;
  accent: string;
  bg: string;
  torii: string;
}

export const PHASE_PRESETS: Record<PhaseVariant, PhasePreset> = {
  seal: {
    kanji: '結界',
    title: 'BARRIER PHASE',
    subtitle: 'THE VEIL DESCENDS',
    eyebrow: 'PHASE SHIFT // 結界',
    chargeLabel: 'BARRIER FORMING // 結界形成',
    primary: '#ef3340',
    accent: '#f5c451',
    bg: '#05040c',
    torii: '#3a1420',
  },
  draft: {
    kanji: '選定',
    title: 'DRAFT PHASE',
    subtitle: 'CHOOSE YOUR SORCERER',
    eyebrow: 'PHASE SHIFT // 選定',
    chargeLabel: 'DRAFT FORMING // 選定開始',
    primary: '#4f7cff',
    accent: '#e8ecff',
    bg: '#03050e',
    torii: '#18224a',
  },
  lottery: {
    kanji: '抽選',
    title: 'LOTTERY PHASE',
    subtitle: 'FATE DRAWS THE LOT',
    eyebrow: 'PHASE SHIFT // 抽選',
    chargeLabel: 'FATE CONVERGING // 運命収束',
    primary: '#f5c451',
    accent: '#ff6a5c',
    bg: '#08050a',
    torii: '#4a2a16',
  },
};
