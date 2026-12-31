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
    id: 'domain-clash-1',
    beat: 'domain clash',
    clip: '06_domain_clash_mono.mp4',
    in: 2.05,
    out: 6.15,
    speed: 1,
    cut: 'black',
    camera: {
      push: 0.09,
      pan: { from: [-1.0, 0.3], to: [1.0, -0.3], scale: 1.06 },
      shake: [
        { at: 0.12, strength: 1.0, duration: 0.45 },
        { at: 2.35, strength: 0.9, duration: 0.5 },
      ],
    },
    overlays: ['grain', 'vignette'],
    effects: [
      { kind: 'impact-flash', at: 0.03, duration: 0.32, strength: 0.65, color: '#ffffff' },
      {
        kind: 'speed-lines',
        at: 0.45,
        duration: 1.25,
        style: 'radial',
        color: '255,255,255',
        strength: 0.65,
      },
      { kind: 'black-streaks', at: 1.15, duration: 1.45, strength: 0.6 },
      {
        kind: 'speed-lines',
        at: 2.25,
        duration: 1.25,
        style: 'horiz',
        color: '220,220,220',
        strength: 0.45,
      },
      { kind: 'impact-flash', at: 2.42, duration: 0.35, strength: 0.5, color: '#f2eee2' },
    ],
    titles: [
      {
        at: 0.4,
        duration: 1.9,
        text: '伏魔御廚子',
        sub: 'MALEVOLENT SHRINE',
        style: 'vertical',
        pos: 'mid-right',
        size: 'xl',
        color: 'crimson',
      },
    ],
    cue: 'impact',
    cues: [
      { at: 0.4, cue: 'title' },
      { at: 2.4, cue: 'lock' },
    ],
  },
  {
    id: 'domain-clash-2',
    beat: 'domain clash',
    clip: '06_domain_clash_mono.mp4',
    in: 7.47,
    out: 11.95,
    speed: 1,
    cut: 'white-flash',
    camera: {
      push: 0.07,
      pan: { from: [0.8, -0.3], to: [-0.8, 0.3], scale: 1.06 },
      shake: [
        { at: 0.35, strength: 0.7, duration: 0.4 },
        { at: 1.98, strength: 0.95, duration: 0.5 },
        { at: 3.1, strength: 0.85, duration: 0.45 },
      ],
    },
    overlays: ['grain', 'vignette'],
    effects: [
      {
        kind: 'speed-lines',
        at: 0.15,
        duration: 1.25,
        style: 'radial',
        color: '255,255,255',
        strength: 0.6,
      },
      { kind: 'black-streaks', at: 0.65, duration: 1.05, strength: 0.55 },
      { kind: 'red-streaks', at: 1.85, duration: 1.1, strength: 0.65 },
      { kind: 'impact-flash', at: 1.98, duration: 0.32, strength: 0.55, color: '#ffe9e0' },
      {
        kind: 'speed-lines',
        at: 2.95,
        duration: 1.25,
        style: 'radial',
        color: '255,200,200',
        strength: 0.75,
      },
    ],
    titles: [
      {
        at: 0.35,
        duration: 1.65,
        text: '拮抗',
        sub: 'DOMAIN CLASH',
        style: 'slam',
        pos: 'top',
        size: 'lg',
        color: 'gold',
      },
    ],
    cue: 'charge',
    cues: [
      { at: 0.9, cue: 'whoosh' },
      { at: 1.98, cue: 'impact' },
      { at: 3.1, cue: 'lock' },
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

export const CLASH_CLIP_TIMELINE: TimedShot[] = (() => {
  let cursor = 0;
  return CLASH_CLIP_SHOTS.map((shot, index) => {
    const duration = clipShotDuration(shot);
    const timed: TimedShot = { ...shot, index, start: cursor, end: cursor + duration, duration };
    cursor += duration;
    return timed;
  });
})();

export const CLASH_CLIP_DURATION = CLASH_CLIP_TIMELINE.reduce(
  (sum, shot) => sum + shot.duration,
  0
);

export interface ClipCueEvent {
  t: number;
  cue: CutsceneCueId;
  shot: string;
}

/** Every audio cue on the global timeline, sorted by time. */
export const CLASH_CLIP_CUES: ClipCueEvent[] = CLASH_CLIP_TIMELINE.flatMap((shot) => {
  const list: ClipCueEvent[] = [];
  if (shot.cue) list.push({ t: shot.start, cue: shot.cue, shot: shot.id });
  for (const c of shot.cues ?? []) list.push({ t: shot.start + c.at, cue: c.cue, shot: shot.id });
  return list;
}).sort((a, b) => a.t - b.t);
