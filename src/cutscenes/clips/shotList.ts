// Data-driven shot list for the clip clash cutscene (Round 17).
// Six real anime clips, recut to the duel beats: clash start -> red slash counter ->
// street fight -> impact flash -> purple domain -> domain clash.
//
// In/out points were picked on action frames, away from every black frame in the
// source clips (see docs/CUTSCENE-CLIPS.md): clip 02 has a dark frame at 2.04-2.08 s
// (skipped between shots 3 and 4), clip 03 at 5.21-5.25 s, 20.38 s and 22.92-23.0 s,
// clip 04 at 2.75-3.0 s and clip 05 at 15.79 s.
import type { CutsceneCueId } from '../core/audio';
import type { ClipShot } from './types';

export interface TimedShot extends ClipShot {
  index: number;
  start: number;
  end: number;
  duration: number;
}

export const CLASH_CLIP_SHOTS: ClipShot[] = [
  {
    id: 'clash-start-open',
    beat: 'clash start',
    clip: '01_duel_clash_start.mp4',
    in: 0.0,
    out: 2.3,
    speed: 1,
    // FamilyMart storefront signage behind Sukuna (left vertical sign + right fascia).
    // Rectangles overhang the frame edge so the feathered ellipse still covers edge signs.
    blurPatch: [
      // 0.00-0.41 s: hand raised over the signs.
      { x: -0.06, y: 0.36, w: 0.34, h: 0.5, from: 0.0, to: 0.41 },
      { x: 0.54, y: 0.63, w: 0.6, h: 0.34, from: 0.0, to: 0.41 },
      // 0.37-0.57 s: flame fills frame, fascia at the right edge.
      { x: 0.7, y: 0.38, w: 0.38, h: 0.28, from: 0.37, to: 0.57 },
      // 0.60-1.32 s: Sukuna close-up, fascia signs either side of the hand.
      { x: -0.05, y: 0.2, w: 0.36, h: 0.28, from: 0.6, to: 1.32 },
      { x: 0.37, y: 0.18, w: 0.28, h: 0.28, from: 0.6, to: 1.32 },
      // 1.28-1.84 s: both fascia signs plus the small vertical sign above the left one.
      { x: -0.04, y: 0.2, w: 0.34, h: 0.28, from: 1.28, to: 1.84 },
      { x: 0.12, y: 0.08, w: 0.2, h: 0.22, from: 1.28, to: 1.84 },
      { x: 0.4, y: 0.18, w: 0.28, h: 0.28, from: 1.28, to: 1.84 },
    ],
    camera: { push: 0.08 },
    overlays: ['grain', 'vignette'],
    effects: [
      {
        kind: 'speed-lines',
        at: 0.9,
        duration: 1.2,
        style: 'horiz',
        color: '160,210,255',
        strength: 0.55,
      },
      { kind: 'impact-flash', at: 1.05, duration: 0.22, strength: 0.35, color: '#ffd7c9' },
    ],
    cue: 'whoosh',
    cues: [
      { at: 1.02, cue: 'hit' },
      { at: 1.75, cue: 'charge' },
    ],
  },
  {
    id: 'clash-start-faceoff',
    beat: 'clash start',
    clip: '01_duel_clash_start.mp4',
    in: 5.8,
    out: 8.42,
    speed: 0.85,
    cut: 'white-flash',
    camera: {
      push: 0.06,
      shake: [
        { at: 1.64, strength: 1.0, duration: 0.5 },
        { at: 2.05, strength: 1.3, duration: 0.45 },
      ],
    },
    overlays: ['grain', 'vignette'],
    effects: [
      {
        kind: 'speed-lines',
        at: 1.3,
        duration: 0.6,
        style: 'radial',
        color: '255,255,255',
        strength: 0.8,
      },
      { kind: 'impact-flash', at: 1.63, duration: 0.3, strength: 0.6, color: '#ffe9e0' },
      { kind: 'red-streaks', at: 1.9, duration: 0.6, strength: 0.65 },
    ],
    titles: [
      {
        at: 0.12,
        duration: 1.45,
        text: '渋谷事変',
        sub: 'SHIBUYA INCIDENT — NIGHT',
        style: 'ink',
        pos: 'center',
        size: 'xl',
        color: 'white',
      },
      {
        at: 0.22,
        duration: 1.75,
        text: '五条 悟  VS  両面宿儺',
        style: 'tag',
        pos: 'bottom',
        size: 'md',
        color: 'crimson',
      },
    ],
    cue: 'charge',
    cues: [
      { at: 1.15, cue: 'whoosh' },
      { at: 1.63, cue: 'impact' },
      { at: 2.3, cue: 'hit' },
    ],
  },
  {
    id: 'red-slash-1',
    beat: 'red slash counter',
    clip: '02_duel_red_slash.mp4',
    in: 0.85,
    out: 1.95,
    speed: 1,
    cut: 'black',
    camera: {
      push: 0.1,
      shake: [{ at: 0.3, strength: 0.8, duration: 0.4 }],
    },
    overlays: ['grain', 'vignette'],
    effects: [
      { kind: 'red-streaks', at: 0, duration: 0.95, strength: 0.9 },
      { kind: 'impact-flash', at: 0.12, duration: 0.25, strength: 0.45, color: '#ff3b30' },
      {
        kind: 'speed-lines',
        at: 0.02,
        duration: 0.7,
        style: 'radial',
        color: '255,120,120',
        strength: 0.75,
      },
    ],
    titles: [
      {
        at: 0.03,
        duration: 1.75,
        text: '解',
        sub: 'RED SLASH COUNTER',
        style: 'brush',
        pos: 'mid-left',
        size: 'xl',
        color: 'crimson',
        rot: -6,
      },
    ],
    cue: 'whoosh',
    cues: [{ at: 0.32, cue: 'hit' }],
  },
  {
    id: 'red-slash-2',
    beat: 'red slash counter',
    clip: '02_duel_red_slash.mp4',
    in: 2.33,
    out: 3.95,
    speed: 1,
    cut: 'white-flash',
    camera: {
      push: 0.07,
      shake: [
        { at: 0.12, strength: 0.9, duration: 0.4 },
        { at: 1.05, strength: 0.8, duration: 0.35 },
      ],
    },
    overlays: ['grain', 'vignette'],
    effects: [
      { kind: 'red-streaks', at: 0, duration: 1.3, strength: 0.85 },
      {
        kind: 'speed-lines',
        at: 0.55,
        duration: 0.85,
        style: 'radial',
        color: '255,150,150',
        strength: 0.7,
      },
      { kind: 'impact-flash', at: 0.9, duration: 0.3, strength: 0.55, color: '#ff3b30' },
      { kind: 'black-streaks', at: 0.15, duration: 0.9, strength: 0.5 },
    ],
    titles: [
      {
        at: 0.12,
        duration: 1.4,
        text: '反撃',
        sub: 'COUNTER',
        style: 'slam',
        pos: 'mid-right',
        size: 'xl',
        color: 'gold',
        rot: 6,
      },
    ],
    cue: 'whoosh',
    cues: [
      { at: 0.1, cue: 'hit' },
      { at: 0.9, cue: 'whoosh' },
    ],
  },
  {
    id: 'street-1',
    beat: 'street fight',
    clip: '03_duel_street.mp4',
    in: 5.35,
    out: 9.9,
    speed: 1,
    cut: 'hard',
    // FamilyMart signage in the Shibuya street behind the fighters. Windows follow the
    // clip's sub-cuts (6.33, 6.92, 7.67, 8.46, 8.92 s) so no patch sits on a close-up.
    blurPatch: [
      // 6.14-6.33 s: close two-shot, fascia behind Sukuna at left.
      { x: -0.06, y: 0.29, w: 0.5, h: 0.22, from: 6.14, to: 6.33 },
      // 6.35-6.62 s: red-tinted close-up, sign behind Sukuna's arm.
      { x: 0.1, y: 0.36, w: 0.4, h: 0.24, from: 6.35, to: 6.62 },
      // 6.93-7.62 s: close-up sign behind Gojo's arm.
      { x: -0.12, y: 0.25, w: 0.74, h: 0.26, from: 6.93, to: 7.25 },
      { x: -0.1, y: 0.24, w: 0.52, h: 0.28, from: 7.23, to: 7.62 },
      // 7.65-8.42 s: wide shots, storefront at right.
      { x: 0.66, y: 0.27, w: 0.36, h: 0.3, from: 7.65, to: 7.94 },
      { x: 0.72, y: 0.26, w: 0.33, h: 0.32, from: 7.92, to: 8.3 },
      { x: 0.62, y: 0.25, w: 0.38, h: 0.34, from: 8.28, to: 8.42 },
      // 8.90-9.90 s: wide street action, signs on the left and centre-left.
      { x: -0.08, y: 0.6, w: 0.26, h: 0.26, from: 8.9, to: 9.08 },
      { x: 0.17, y: 0.6, w: 0.2, h: 0.24, from: 8.9, to: 9.08 },
      { x: 0.58, y: 0.6, w: 0.14, h: 0.22, from: 8.9, to: 9.08 },
      { x: -0.08, y: 0.59, w: 0.28, h: 0.32, from: 9.06, to: 9.38 },
      { x: 0.2, y: 0.6, w: 0.2, h: 0.24, from: 9.06, to: 9.38 },
      { x: -0.08, y: 0.62, w: 0.34, h: 0.28, from: 9.3, to: 9.43 },
      { x: 0.3, y: 0.73, w: 0.17, h: 0.19, from: 9.3, to: 9.43 },
      { x: -0.08, y: 0.62, w: 0.34, h: 0.28, from: 9.41, to: 9.6 },
      { x: 0.36, y: 0.72, w: 0.17, h: 0.19, from: 9.41, to: 9.61 },
      { x: -0.06, y: 0.63, w: 0.36, h: 0.27, from: 9.58, to: 9.73 },
      { x: 0.42, y: 0.71, w: 0.19, h: 0.19, from: 9.58, to: 9.73 },
      { x: 0.26, y: 0.65, w: 0.23, h: 0.24, from: 9.71, to: 9.9 },
      { x: 0.44, y: 0.65, w: 0.17, h: 0.24, from: 9.71, to: 9.9 },
    ],
    camera: {
      push: 0.05,
      pan: { from: [-1.2, 0.4], to: [1.2, -0.4], scale: 1.08 },
      shake: [
        { at: 1.12, strength: 0.9, duration: 0.45 },
        { at: 3.35, strength: 1.0, duration: 0.45 },
        { at: 4.2, strength: 0.8, duration: 0.4 },
      ],
    },
    overlays: ['grain', 'vignette'],
    effects: [
      {
        kind: 'speed-lines',
        at: 0.15,
        duration: 1.5,
        style: 'horiz',
        color: '255,150,150',
        strength: 0.5,
      },
      { kind: 'red-streaks', at: 0.9, duration: 1.3, strength: 0.7 },
      { kind: 'impact-flash', at: 1.18, duration: 0.28, strength: 0.45, color: '#ffe9e0' },
      { kind: 'black-streaks', at: 2.1, duration: 1.2, strength: 0.55 },
      {
        kind: 'speed-lines',
        at: 3.25,
        duration: 1.0,
        style: 'radial',
        color: '255,170,150',
        strength: 0.75,
      },
      { kind: 'impact-flash', at: 3.38, duration: 0.28, strength: 0.5, color: '#ffe9e0' },
    ],
    titles: [
      {
        at: 0.3,
        duration: 1.5,
        text: '激突',
        sub: 'STREET FIGHT',
        style: 'tag',
        pos: 'top',
        size: 'md',
        color: 'white',
      },
    ],
    cue: 'whoosh',
    cues: [
      { at: 1.2, cue: 'hit' },
      { at: 2.35, cue: 'whoosh' },
      { at: 3.38, cue: 'hit' },
      { at: 4.3, cue: 'lock' },
    ],
  },
  {
    id: 'street-2',
    beat: 'street fight',
    clip: '03_duel_street.mp4',
    in: 13.55,
    out: 16.85,
    speed: 1,
    cut: 'white-flash',
    camera: {
      push: 0.09,
      shake: [
        { at: 0.28, strength: 1.1, duration: 0.5 },
        { at: 1.4, strength: 0.9, duration: 0.45 },
        { at: 2.85, strength: 0.8, duration: 0.4 },
      ],
    },
    overlays: ['grain', 'vignette'],
    effects: [
      {
        kind: 'speed-lines',
        at: 0.03,
        duration: 0.85,
        style: 'radial',
        color: '255,190,170',
        strength: 0.8,
      },
      { kind: 'impact-flash', at: 0.26, duration: 0.3, strength: 0.55, color: '#ffe9e0' },
      { kind: 'red-streaks', at: 0.05, duration: 1.05, strength: 0.75 },
      { kind: 'black-streaks', at: 1.7, duration: 0.95, strength: 0.55 },
      {
        kind: 'speed-lines',
        at: 2.25,
        duration: 0.85,
        style: 'horiz',
        color: '255,210,190',
        strength: 0.5,
      },
      { kind: 'impact-flash', at: 2.82, duration: 0.3, strength: 0.45, color: '#ffffff' },
    ],
    titles: [
      {
        at: 0.16,
        duration: 1.2,
        text: '撃',
        sub: 'IMPACT',
        style: 'slam',
        pos: 'mid-left',
        size: 'xl',
        color: 'gold',
        rot: -7,
      },
    ],
    cue: 'charge',
    cues: [
      { at: 0.28, cue: 'impact' },
      { at: 1.4, cue: 'hit' },
      { at: 2.3, cue: 'whoosh' },
    ],
  },
  {
    id: 'impact-flash',
    beat: 'impact flash',
    clip: '04_duel_impact_flash.mp4',
    in: 6.3,
    out: 10.1,
    speed: 1,
    cut: 'white-flash',
    // Clip 04 in e7c4a02 still carries 32 px baked bars from ~6.0 s to the end;
    // this shot (6.3-10.1 s) zooms 540/476 to crop them.
    zoom: 1.135,
    camera: {
      push: 0.11,
      shake: [
        { at: 0.22, strength: 0.9, duration: 0.4 },
        { at: 1.02, strength: 1.2, duration: 0.55 },
        { at: 2.35, strength: 1.0, duration: 0.45 },
        { at: 3.3, strength: 0.9, duration: 0.35 },
      ],
    },
    overlays: ['grain', 'vignette'],
    effects: [
      { kind: 'impact-flash', at: 0.02, duration: 0.35, strength: 0.75, color: '#e8f6ff' },
      {
        kind: 'speed-lines',
        at: 0.65,
        duration: 1.15,
        style: 'radial',
        color: '160,210,255',
        strength: 0.85,
      },
      { kind: 'impact-flash', at: 1.02, duration: 0.3, strength: 0.65, color: '#bfe4ff' },
      { kind: 'black-streaks', at: 1.2, duration: 1.0, strength: 0.5 },
      {
        kind: 'speed-lines',
        at: 2.2,
        duration: 1.25,
        style: 'radial',
        color: '255,255,255',
        strength: 0.8,
      },
      { kind: 'impact-flash', at: 2.35, duration: 0.32, strength: 0.55, color: '#ffffff' },
      {
        kind: 'speed-lines',
        at: 3.0,
        duration: 0.8,
        style: 'horiz',
        color: '160,210,255',
        strength: 0.5,
      },
    ],
    titles: [
      {
        at: 0.3,
        duration: 1.45,
        text: '閃光',
        sub: 'IMPACT FLASH',
        style: 'slam',
        pos: 'center',
        size: 'xl',
        color: 'blue',
      },
    ],
    cue: 'impact',
    cues: [
      { at: 1.02, cue: 'hit' },
      { at: 2.35, cue: 'impact' },
      { at: 3.3, cue: 'hit' },
    ],
  },
  {
    id: 'purple-domain-1',
    beat: 'purple domain',
    clip: '05_duel_purple.mp4',
    in: 0.25,
    out: 3.75,
    speed: 0.9,
    cut: 'white-flash',
    camera: { push: 0.12 },
    overlays: ['grain', 'vignette'],
    effects: [
      { kind: 'impact-flash', at: 0.08, duration: 0.3, strength: 0.45, color: '#d9b8ff' },
      {
        kind: 'speed-lines',
        at: 0.45,
        duration: 1.6,
        style: 'radial',
        color: '205,160,255',
        strength: 0.65,
      },
      { kind: 'red-streaks', at: 0.55, duration: 1.05, strength: 0.55 },
      { kind: 'black-streaks', at: 1.75, duration: 1.0, strength: 0.55 },
      { kind: 'impact-flash', at: 2.85, duration: 0.35, strength: 0.45, color: '#f1dcff' },
    ],
    titles: [
      {
        at: 0.35,
        duration: 2.0,
        text: '領域展開',
        sub: 'DOMAIN EXPANSION',
        style: 'ink',
        pos: 'center',
        size: 'giant',
        color: 'white',
      },
    ],
    cue: 'charge',
    cues: [
      { at: 0.35, cue: 'title' },
      { at: 2.85, cue: 'impact' },
    ],
  },
  {
    id: 'purple-domain-2',
    beat: 'purple domain',
    clip: '05_duel_purple.mp4',
    in: 8.0,
    out: 13.0,
    speed: 1,
    cut: 'hard',
    camera: {
      push: 0.08,
      shake: [
        { at: 0.95, strength: 0.6, duration: 0.4 },
        { at: 3.05, strength: 0.85, duration: 0.45 },
      ],
    },
    overlays: ['grain', 'vignette'],
    effects: [
      { kind: 'impact-flash', at: 0.03, duration: 0.28, strength: 0.35, color: '#e3ccff' },
      {
        kind: 'speed-lines',
        at: 0.2,
        duration: 1.35,
        style: 'radial',
        color: '205,160,255',
        strength: 0.5,
      },
      { kind: 'black-streaks', at: 1.45, duration: 1.45, strength: 0.5 },
      { kind: 'red-streaks', at: 2.35, duration: 1.25, strength: 0.6 },
      {
        kind: 'speed-lines',
        at: 2.95,
        duration: 1.25,
        style: 'radial',
        color: '220,180,255',
        strength: 0.7,
      },
      { kind: 'impact-flash', at: 3.12, duration: 0.32, strength: 0.5, color: '#f1dcff' },
    ],
    titles: [
      {
        at: 0.4,
        duration: 2.0,
        text: '無量空処',
        sub: 'UNLIMITED VOID',
        style: 'vertical',
        pos: 'mid-right',
        size: 'xl',
        color: 'blue',
      },
    ],
    cue: 'lock',
    cues: [
      { at: 1.0, cue: 'hit' },
      { at: 1.9, cue: 'whoosh' },
      { at: 3.12, cue: 'impact' },
    ],
  },
  {
    id: 'domain-clash-shrine',
    beat: 'domain clash',
    clip: '06_domain_clash_mono.mp4',
    in: 2.05,
    out: 4.4,
    speed: 1,
    cut: 'black',
    cutHold: 0.14,
    grade: 'warm',
    camera: {
      push: 0.08,
      pan: { from: [-0.8, 0.25], to: [0.8, -0.25], scale: 1.05 },
      shake: [{ at: 1.15, strength: 0.9, duration: 0.45 }],
    },
    overlays: ['grain', 'vignette'],
    effects: [
      { kind: 'impact-flash', at: 0.14, duration: 0.3, strength: 0.35, color: '#ffe2bd' },
      {
        kind: 'speed-lines',
        at: 0.5,
        duration: 1.1,
        style: 'radial',
        color: '255,214,160',
        strength: 0.45,
      },
      { kind: 'black-streaks', at: 0.7, duration: 1.4, strength: 0.4 },
      { kind: 'red-streaks', at: 1.0, duration: 1.2, strength: 0.35 },
    ],
    titles: [
      {
        at: 0.03,
        duration: 1.5,
        text: '伏魔御廚子',
        sub: 'MALEVOLENT SHRINE',
        style: 'ink',
        pos: 'center',
        size: 'xl',
        color: 'crimson',
      },
    ],
    cue: 'impact',
    cues: [
      { at: 0.12, cue: 'title' },
      { at: 1.6, cue: 'lock' },
    ],
  },
  {
    id: 'domain-clash-hollow',
    beat: 'domain clash',
    clip: '05_duel_purple.mp4',
    in: 13.82,
    out: 15.45,
    speed: 1,
    cut: 'white-flash',
    camera: {
      push: 0.09,
      shake: [
        { at: 0.52, strength: 1.0, duration: 0.4 },
        { at: 1.08, strength: 0.85, duration: 0.35 },
      ],
    },
    overlays: ['grain', 'vignette'],
    effects: [
      { kind: 'impact-flash', at: 0.02, duration: 0.25, strength: 0.45, color: '#d9b8ff' },
      {
        kind: 'speed-lines',
        at: 0.2,
        duration: 1.2,
        style: 'radial',
        color: '205,160,255',
        strength: 0.7,
      },
      { kind: 'red-streaks', at: 0.45, duration: 1.0, strength: 0.55 },
      { kind: 'black-streaks', at: 0.15, duration: 1.1, strength: 0.45 },
      { kind: 'impact-flash', at: 0.72, duration: 0.3, strength: 0.5, color: '#f1dcff' },
    ],
    titles: [
      {
        at: 0.3,
        duration: 1.25,
        text: '茈',
        sub: 'HOLLOW PURPLE',
        style: 'brush',
        pos: 'mid-right',
        size: 'xl',
        color: 'purple',
        rot: 5,
      },
    ],
    cue: 'charge',
    cues: [
      { at: 0.3, cue: 'whoosh' },
      { at: 0.72, cue: 'impact' },
      { at: 1.2, cue: 'hit' },
    ],
  },
  {
    id: 'domain-clash-seals',
    beat: 'domain clash',
    clip: '06_domain_clash_mono.mp4',
    in: 9.9,
    out: 11.9,
    speed: 1,
    cut: 'white-flash',
    grade: 'warm',
    camera: {
      push: 0.08,
      shake: [
        { at: 0.16, strength: 0.8, duration: 0.35 },
        { at: 1.02, strength: 0.9, duration: 0.4 },
      ],
    },
    overlays: ['grain', 'vignette'],
    effects: [
      { kind: 'impact-flash', at: 0.06, duration: 0.25, strength: 0.4, color: '#ffe2bd' },
      {
        kind: 'speed-lines',
        at: 0.25,
        duration: 1.1,
        style: 'radial',
        color: '255,220,170',
        strength: 0.55,
      },
      { kind: 'black-streaks', at: 0.35, duration: 1.0, strength: 0.4 },
      { kind: 'red-streaks', at: 0.75, duration: 0.9, strength: 0.5 },
      { kind: 'impact-flash', at: 1.02, duration: 0.3, strength: 0.5, color: '#ffe9e0' },
    ],
    titles: [
      {
        at: 0.15,
        duration: 1.45,
        text: '拮抗',
        sub: 'DOMAIN CLASH',
        style: 'slam',
        pos: 'top',
        size: 'lg',
        color: 'gold',
      },
    ],
    cue: 'impact',
    cues: [
      { at: 0.2, cue: 'title' },
      { at: 1.02, cue: 'hit' },
    ],
  },
  {
    id: 'domain-clash-end',
    beat: 'domain clash',
    clip: '06_domain_clash_mono.mp4',
    in: 11.98,
    out: 13.16,
    speed: 0.8,
    cut: 'white-flash',
    grade: 'warm',
    camera: { push: 0.06 },
    overlays: ['grain', 'vignette'],
    effects: [
      { kind: 'impact-flash', at: 0, duration: 0.35, strength: 0.6, color: '#ffffff' },
      {
        kind: 'speed-lines',
        at: 0.05,
        duration: 1.0,
        style: 'radial',
        color: '255,255,255',
        strength: 0.55,
      },
      { kind: 'black-streaks', at: 0.1, duration: 0.9, strength: 0.4 },
    ],
    titles: [
      {
        at: 0,
        duration: 0.85,
        text: '決着',
        sub: 'THE CLASH ENDS',
        style: 'ink',
        pos: 'center',
        size: 'xl',
        color: 'white',
      },
      {
        at: 0.35,
        duration: 1.35,
        text: '勝者 五条 悟',
        sub: 'WINNER — GOJO SATORU',
        style: 'name',
        pos: 'left',
        size: 'lg',
        color: 'blue',
      },
    ],
    cue: 'title',
    cues: [{ at: 0.55, cue: 'resolve' }],
  },
];

export function clipUrl(file: string): string {
  return `/cutscene-clips/${file}`;
}

export function clipShotDuration(shot: ClipShot): number {
  return (shot.out - shot.in) / (shot.speed ?? 1);
}

export function buildClipTimeline(shots: ClipShot[]): TimedShot[] {
  let cursor = 0;
  return shots.map((shot, index) => {
    const duration = clipShotDuration(shot);
    const timed: TimedShot = { ...shot, index, start: cursor, end: cursor + duration, duration };
    cursor += duration;
    return timed;
  });
}

export const CLASH_CLIP_TIMELINE: TimedShot[] = buildClipTimeline(CLASH_CLIP_SHOTS);

export const CLASH_CLIP_DURATION = CLASH_CLIP_TIMELINE.reduce(
  (sum, shot) => sum + shot.duration,
  0
);

/** Repeat-viewing cut: the key beats only, roughly half the runtime. */
export const CLASH_CLIP_SHORT_SHOTS: ClipShot[] = CLASH_CLIP_SHOTS.filter((shot) =>
  [
    'clash-start-faceoff',
    'red-slash-2',
    'street-2',
    'impact-flash',
    'purple-domain-2',
    'domain-clash-shrine',
    'domain-clash-end',
  ].includes(shot.id)
);

export const CLASH_CLIP_SHORT_TIMELINE: TimedShot[] = buildClipTimeline(CLASH_CLIP_SHORT_SHOTS);
export const CLASH_CLIP_SHORT_DURATION = CLASH_CLIP_SHORT_TIMELINE.reduce(
  (sum, shot) => sum + shot.duration,
  0
);

export interface ClipCueEvent {
  t: number;
  cue: CutsceneCueId;
  shot: string;
}

export function buildClipCues(timeline: TimedShot[]): ClipCueEvent[] {
  return timeline
    .flatMap((shot) => {
      const list: ClipCueEvent[] = [];
      if (shot.cue) list.push({ t: shot.start, cue: shot.cue, shot: shot.id });
      for (const c of shot.cues ?? [])
        list.push({ t: shot.start + c.at, cue: c.cue, shot: shot.id });
      return list;
    })
    .sort((a, b) => a.t - b.t);
}

/** Every audio cue on the global timeline, sorted by time. */
export const CLASH_CLIP_CUES: ClipCueEvent[] = buildClipCues(CLASH_CLIP_TIMELINE);
export const CLASH_CLIP_SHORT_CUES: ClipCueEvent[] = buildClipCues(CLASH_CLIP_SHORT_TIMELINE);
