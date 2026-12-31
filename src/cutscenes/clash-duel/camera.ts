// Camera shot list, snap zooms, impact shake and handheld drift (round 3, 37.2 s).
import { beatT, DURATION, EVENTS, type Ease } from './timeline';

export interface CamState {
  px: number;
  py: number;
  pz: number;
  lx: number;
  ly: number;
  lz: number;
  fov: number;
  roll: number;
}

interface Shot {
  t0: number;
  t1: number;
  a: { p: [number, number, number]; l: [number, number, number]; fov: number; roll?: number };
  b: { p: [number, number, number]; l: [number, number, number]; fov: number; roll?: number };
  ease?: Ease;
  cut?: boolean; // hard cut at t0 (no blending with previous shot)
}

export const SHOTS: Shot[] = [
  // 0. Face-off: crane down the ruined street onto the two fighters
  {
    t0: 0.0,
    t1: 0.95,
    ease: 'out',
    a: { p: [0.6, 7.4, 14.6], l: [0.0, 3.6, -6.0], fov: 46 },
    b: { p: [0.3, 2.3, 9.8], l: [0.0, 1.45, 0.1], fov: 40 },
  },
  // 1. Gojo close-up (white hair, blindfold): camera in front of him
  {
    t0: 0.95,
    t1: 1.75,
    ease: 'inout',
    cut: true,
    a: { p: [0.95, 1.68, 1.78], l: [2.66, 1.6, 0.2], fov: 35, roll: -0.03 },
    b: { p: [1.38, 1.64, 1.3], l: [2.66, 1.58, 0.2], fov: 27, roll: 0.02 },
  },
  // 2. Sukuna close-up: four arms unfurl behind his shoulders
  {
    t0: 1.75,
    t1: 2.4,
    ease: 'out',
    cut: true,
    a: { p: [-0.72, 1.62, 2.0], l: [-2.62, 1.52, -0.06], fov: 35, roll: 0.03 },
    b: { p: [-0.95, 1.58, 1.62], l: [-2.64, 1.5, -0.06], fov: 30, roll: -0.02 },
  },
  // 3. Blue charge: low hero angle from Gojo's front-right
  {
    t0: 2.4,
    t1: 3.25,
    ease: 'inout',
    cut: true,
    a: { p: [0.55, 1.35, 2.75], l: [2.62, 1.42, 0.2], fov: 40 },
    b: { p: [1.15, 1.42, 2.15], l: [2.55, 1.42, 0.2], fov: 32 },
  },
  // 4. Blue rush: whip pan ahead of Gojo as he blurs past
  {
    t0: 3.25,
    t1: 3.85,
    ease: 'inout',
    cut: true,
    a: { p: [-3.1, 1.35, 3.3], l: [2.4, 1.35, 0.2], fov: 42, roll: 0.06 },
    b: { p: [-3.5, 1.3, 2.7], l: [-0.6, 1.28, 0.2], fov: 36, roll: -0.05 },
  },
  // 5. Blue palm strike whiff
  {
    t0: 3.85,
    t1: 4.46,
    ease: 'out',
    cut: true,
    a: { p: [-2.9, 1.42, 3.0], l: [-0.75, 1.35, 0.18], fov: 40 },
    b: { p: [-2.35, 1.36, 2.55], l: [-0.85, 1.32, 0.15], fov: 30 },
  },
  // 6. Reset two-shot
  {
    t0: 4.46,
    t1: 4.7,
    ease: 'inout',
    cut: true,
    a: { p: [-0.6, 1.62, 7.2], l: [-1.85, 1.35, -0.05], fov: 42 },
    b: { p: [-0.7, 1.58, 6.7], l: [-1.9, 1.35, -0.05], fov: 40 },
  },
  // 7. Slash 1: Sukuna, dodging Gojo and the parked car all in frame so the car cut reads
  {
    t0: 4.7,
    t1: 5.2,
    ease: 'out',
    cut: true,
    a: { p: [-0.15, 2.1, 8.8], l: [0.3, 1.05, -0.65], fov: 47 },
    b: { p: [0.05, 1.9, 8.0], l: [0.55, 1.0, -0.55], fov: 42 },
  },
  // 8. Slash 2 / Gojo jumps: the carve line runs across the foreground road
  {
    t0: 5.2,
    t1: 5.9,
    ease: 'inout',
    cut: true,
    a: { p: [0.1, 1.5, 6.2], l: [0.95, 1.3, 0.1], fov: 45 },
    b: { p: [0.35, 1.32, 5.45], l: [1.1, 1.4, 0.2], fov: 39 },
  },
  // 9. Slash 3 & roll: higher angle keeps the carved road and the roll clear of each other
  {
    t0: 5.9,
    t1: 6.6,
    ease: 'inout',
    cut: true,
    a: { p: [1.65, 2.25, 4.9], l: [1.1, 0.8, 0.55], fov: 45 },
    b: { p: [1.9, 2.0, 4.4], l: [1.3, 0.75, 0.8], fov: 40 },
  },
  // 10. Approach: both fighters and the carved street / cut car stay in frame
  {
    t0: 6.6,
    t1: 7.3,
    ease: 'inout',
    cut: true,
    a: { p: [-0.35, 2.0, 6.9], l: [0.15, 1.0, 0.1], fov: 45 },
    b: { p: [-0.65, 1.82, 6.25], l: [-0.2, 1.05, 0.08], fov: 40 },
  },
  // 11. Brawl: jab / cross / block
  {
    t0: 7.3,
    t1: 7.86,
    ease: 'inout',
    cut: true,
    a: { p: [0.45, 1.5, 4.3], l: [-0.2, 1.32, 0.12], fov: 38 },
    b: { p: [0.05, 1.46, 3.8], l: [-0.15, 1.32, 0.12], fov: 34 },
  },
  // 12. Counter exchange
  {
    t0: 7.86,
    t1: 8.45,
    ease: 'inout',
    cut: true,
    a: { p: [-1.75, 1.46, 3.3], l: [-0.15, 1.32, 0.14], fov: 37 },
    b: { p: [-1.25, 1.42, 2.85], l: [-0.25, 1.32, 0.14], fov: 31 },
  },
  // 13. Gojo's hook lands
  {
    t0: 8.45,
    t1: 9.0,
    ease: 'out',
    cut: true,
    a: { p: [0.3, 1.46, 3.0], l: [-0.45, 1.34, 0.12], fov: 36 },
    b: { p: [0.0, 1.4, 2.65], l: [-0.55, 1.32, 0.12], fov: 28 },
  },
  // 14. Kick and four-arm catch: side-on, both fighters in frame, slow push-in through the hold
  {
    t0: 9.0,
    t1: EVENTS.throwRelease,
    ease: 'inout',
    cut: true,
    a: { p: [0.35, 1.28, 4.95], l: [-0.82, 1.2, 0.12], fov: 41 },
    b: { p: [0.1, 1.3, 4.3], l: [-0.98, 1.22, 0.12], fov: 35 },
  },
  // 15. Yank, overhead throw and landing: wide
  {
    t0: EVENTS.throwRelease,
    t1: 10.7,
    ease: 'out',
    cut: true,
    a: { p: [0.0, 1.5, 5.8], l: [-0.4, 1.32, 0.08], fov: 42 },
    b: { p: [0.18, 1.55, 6.4], l: [-0.25, 1.38, 0.05], fov: 41 },
  },
  // 16. Clash lock: side profile with both bodies and the clear space between them in frame
  {
    t0: 10.7,
    t1: 11.4,
    ease: 'out',
    cut: true,
    a: { p: [0.3, 1.62, 4.95], l: [0.0, 1.32, 0.2], fov: 37, roll: 0.02 },
    b: { p: [0.14, 1.56, 4.3], l: [0.0, 1.3, 0.2], fov: 32, roll: -0.02 },
  },
  // 17. Clash lock hold: slow push-in keeping the gap and the braced forearms in frame
  {
    t0: 11.4,
    t1: 11.94,
    ease: 'inout',
    cut: true,
    a: { p: [0.14, 1.56, 4.15], l: [0.0, 1.3, 0.2], fov: 31, roll: -0.02 },
    b: { p: [0.06, 1.52, 3.55], l: [0.0, 1.29, 0.2], fov: 27, roll: 0.02 },
  },
  // 18. Shockwave break: both skid apart
  {
    t0: 11.94,
    t1: 12.45,
    ease: 'out',
    cut: true,
    a: { p: [0.2, 1.5, 5.0], l: [-0.1, 1.3, 0.12], fov: 46, roll: 0.05 },
    b: { p: [0.3, 1.52, 5.5], l: [-0.35, 1.32, 0.1], fov: 42, roll: -0.03 },
  },
  // 19. Taunt: slow low-angle orbit around four-armed Sukuna
  {
    t0: 12.45,
    t1: 13.55,
    ease: 'inout',
    cut: true,
    a: { p: [-0.9, 1.12, 3.2], l: [-2.15, 1.38, 0.02], fov: 40 },
    b: { p: [-0.15, 1.55, 2.35], l: [-1.95, 1.46, 0.02], fov: 31 },
  },
  // 20. Gojo answers the taunt: close-up glare
  {
    t0: 13.55,
    t1: 14.05,
    ease: 'out',
    cut: true,
    a: { p: [0.65, 1.62, 1.6], l: [1.55, 1.58, 0.2], fov: 33 },
    b: { p: [0.95, 1.6, 1.22], l: [1.55, 1.58, 0.2], fov: 26 },
  },
  // 21. Sukuna leaps
  {
    t0: 14.05,
    t1: 14.6,
    ease: 'inout',
    cut: true,
    a: { p: [-0.2, 0.86, 4.6], l: [-2.55, 1.75, -0.2], fov: 47 },
    b: { p: [-0.45, 0.95, 5.0], l: [-2.9, 2.0, -0.3], fov: 43 },
  },
  // 22. Dismantle barrage: behind airborne Sukuna, over his shoulder down at Gojo
  {
    t0: 14.6,
    t1: 15.18,
    ease: 'inout',
    cut: true,
    a: { p: [-4.9, 2.08, 0.58], l: [1.2, 1.32, 0.3], fov: 48, roll: 0.05 },
    b: { p: [-4.4, 1.9, 0.05], l: [2.05, 1.26, 0.5], fov: 42, roll: -0.03 },
  },
  // 23. Dismantle barrage: wide tracking as the crescent waves chase Gojo down the street
  {
    t0: 15.18,
    t1: 15.62,
    ease: 'inout',
    cut: true,
    a: { p: [0.45, 1.42, 7.15], l: [-0.15, 1.5, 0.18], fov: 45 },
    b: { p: [0.9, 1.35, 6.5], l: [0.25, 1.5, 0.3], fov: 40 },
  },
  // 24. Gojo cornered, jumping and blocking
  {
    t0: 15.62,
    t1: 16.34,
    ease: 'out',
    cut: true,
    a: { p: [0.85, 1.18, 3.35], l: [2.4, 1.38, 0.86], fov: 39 },
    b: { p: [1.3, 1.3, 2.95], l: [2.3, 1.36, 0.86], fov: 32 },
  },
  // 24. Red charge: push in on Gojo's front
  {
    t0: 16.34,
    t1: 17.6,
    ease: 'inout',
    cut: true,
    a: { p: [0.1, 1.48, 2.45], l: [2.02, 1.42, 0.8], fov: 37, roll: 0.02 },
    b: { p: [0.78, 1.56, 1.65], l: [2.0, 1.44, 0.8], fov: 26, roll: -0.03 },
  },
  // 25. Red blast over Gojo's shoulder toward Sukuna
  {
    t0: 17.6,
    t1: 18.1,
    ease: 'out',
    cut: true,
    a: { p: [3.95, 1.95, 3.3], l: [-2.0, 1.3, 0.0], fov: 48, roll: 0.04 },
    b: { p: [3.6, 1.85, 3.05], l: [-2.4, 1.26, -0.05], fov: 43, roll: -0.03 },
  },
  // 26. Sukuna crash
  {
    t0: 18.1,
    t1: 19.15,
    ease: 'out',
    cut: true,
    a: { p: [-1.35, 1.38, 5.3], l: [-4.65, 1.05, -0.45], fov: 44 },
    b: { p: [-2.15, 1.26, 4.65], l: [-5.05, 0.95, -0.48], fov: 36 },
  },
  // 27. Rubble settles / Sukuna rises
  {
    t0: 19.15,
    t1: EVENTS.domainCast,
    ease: 'inout',
    cut: true,
    a: { p: [-2.55, 1.28, 4.7], l: [-5.15, 0.95, -0.5], fov: 36 },
    b: { p: [-2.85, 1.08, 5.7], l: [-5.15, 1.3, -0.48], fov: 41 },
  },
  // 28. Domain reveal: shrine erupts behind Sukuna (領域展開)
  {
    t0: EVENTS.domainCast,
    t1: EVENTS.domainCut,
    ease: 'out',
    cut: true,
    a: { p: [-1.9, 1.0, 7.0], l: [-5.7, 2.2, -0.7], fov: 46, roll: -0.05 },
    b: { p: [-1.0, 1.5, 9.8], l: [-6.0, 3.6, -1.2], fov: 52, roll: 0.03 },
  },
  // 29. Domain interior dolly: through the rib tunnel, over blood water and skulls to the shrine
  {
    t0: EVENTS.domainCut,
    t1: 22.15,
    ease: 'inout',
    cut: true,
    a: { p: [1.2, 1.5, 8.2], l: [-5.2, 2.72, 0.8], fov: 48, roll: 0.02 },
    b: { p: [-1.6, 1.5, 5.2], l: [-8.3, 2.35, 0.7], fov: 44, roll: -0.02 },
  },
  // 30. Sanctuary: Sukuna on the shrine steps, four arms spread, skull facade and sun behind.
  // The end frame aims a little lower and wider so water, foam and reflection stay in frame.
  {
    t0: 22.15,
    t1: EVENTS.shots.heroEnd,
    ease: 'inout',
    cut: true,
    a: { p: [-1.6, 1.5, 5.2], l: [-8.3, 2.35, 0.7], fov: 44 },
    b: { p: [-4.75, 1.62, 4.85], l: [-8.8, 1.98, 0.45], fov: 42 },
  },
  // 31. Barrier: Gojo inside the domain, Dismantle crescents hammer his shield
  {
    t0: EVENTS.shots.heroEnd,
    t1: EVENTS.shots.barrierEnd,
    ease: 'inout',
    cut: true,
    a: { p: [0.15, 1.45, 3.0], l: [1.25, 1.32, 0.6], fov: 40, roll: 0.02 },
    b: { p: [0.62, 1.35, 2.5], l: [1.2, 1.32, 0.58], fov: 32, roll: -0.03 },
  },
  // 32. Barrier shatters: whip out as Gojo is cut and knocked back
  {
    t0: EVENTS.shots.barrierEnd,
    t1: EVENTS.shots.escapeEnd,
    ease: 'out',
    cut: true,
    a: { p: [1.75, 1.48, 2.6], l: [1.5, 1.32, 0.58], fov: 40, roll: -0.06 },
    b: { p: [2.2, 1.62, 3.8], l: [1.62, 1.28, 0.55], fov: 46, roll: 0.04 },
  },
  // 33. Gojo rises: push-in, blue aura starts
  {
    t0: EVENTS.shots.escapeEnd,
    t1: EVENTS.shots.riseEnd,
    ease: 'inout',
    cut: true,
    a: { p: [0.35, 1.55, 2.25], l: [1.62, 1.5, 0.5], fov: 34 },
    b: { p: [0.8, 1.58, 1.78], l: [1.58, 1.5, 0.5], fov: 27 },
  },
  // 34. Domain shatters: back on the night street
  {
    t0: EVENTS.shots.riseEnd,
    t1: EVENTS.shots.shatterEnd,
    ease: 'out',
    cut: true,
    a: { p: [-0.4, 1.5, 7.6], l: [-0.6, 1.35, 0.1], fov: 46, roll: 0.03 },
    b: { p: [-0.3, 1.48, 7.0], l: [-0.4, 1.35, 0.1], fov: 42 },
  },
  // 35. Final exchange: both faces in one tight profile frame (push-in)
  {
    t0: EVENTS.shots.shatterEnd,
    t1: 27.72,
    ease: 'inout',
    cut: true,
    a: { p: [0.12, 1.5, 4.2], l: [-0.2, 1.47, 0.2], fov: 30 },
    b: { p: [0.02, 1.49, 3.62], l: [-0.2, 1.47, 0.2], fov: 26 },
  },
  // 36. Four-arm flurry: Gojo weaves through the crescents
  {
    t0: 27.72,
    t1: 28.36,
    ease: 'inout',
    cut: true,
    a: { p: [0.3, 1.35, 5.2], l: [-0.35, 1.35, 0.15], fov: 44, roll: 0.05 },
    b: { p: [0.9, 1.25, 4.4], l: [-0.1, 1.3, 0.25], fov: 38, roll: -0.04 },
  },
  // 37. Gojo's dashing palm lands
  {
    t0: 28.36,
    t1: 29.3,
    ease: 'out',
    cut: true,
    a: { p: [1.9, 1.55, 2.4], l: [-1.1, 1.38, 0.1], fov: 40, roll: -0.04 },
    b: { p: [1.65, 1.5, 2.75], l: [-1.3, 1.36, 0.1], fov: 35, roll: 0.03 },
  },
  // 38. Hollow Purple merge: push in on Gojo's hands
  {
    t0: 29.3,
    t1: 30.34,
    ease: 'inout',
    cut: true,
    a: { p: [0.15, 1.54, 2.25], l: [1.0, 1.46, 0.32], fov: 32 },
    b: { p: [0.42, 1.58, 1.72], l: [0.98, 1.46, 0.32], fov: 25 },
  },
  // 39. Purple launch: wide side view of the beam
  {
    t0: 30.34,
    t1: 31.44,
    ease: 'out',
    cut: true,
    a: { p: [0.7, 1.9, 8.4], l: [-1.8, 1.75, -0.15], fov: 53, roll: 0.04 },
    b: { p: [0.0, 2.1, 10.2], l: [-2.4, 1.9, -0.25], fov: 58, roll: -0.02 },
  },
  // 40. Explosion wreckage: Sukuna down in the smoke (leading into the hard cut)
  {
    t0: 31.44,
    t1: 32.06,
    ease: 'out',
    cut: true,
    a: { p: [-2.2, 1.5, 6.4], l: [-5.0, 1.0, -0.45], fov: 42 },
    b: { p: [-2.8, 1.4, 5.6], l: [-5.25, 0.95, -0.45], fov: 36 },
  },
  // 41. Final blow setup: Gojo stands over the rising Sukuna (medium two-shot)
  {
    t0: 32.06,
    t1: 32.85,
    ease: 'out',
    cut: true,
    a: { p: [-4.8, 1.38, 3.4], l: [-4.88, 1.24, -0.12], fov: 37 },
    b: { p: [-4.8, 1.36, 2.9], l: [-4.88, 1.26, -0.12], fov: 31 },
  },
  // 42. Gojo raises his hand: a small Blue spark
  {
    t0: 32.85,
    t1: 33.48,
    ease: 'out',
    cut: true,
    a: { p: [-3.62, 1.56, 1.75], l: [-4.75, 1.42, 0.06], fov: 34 },
    b: { p: [-4.02, 1.6, 1.18], l: [-4.75, 1.42, 0.06], fov: 27 },
  },
  // 43. Sukuna snarls and lunges (over Gojo's shoulder)
  {
    t0: 33.48,
    t1: 33.8,
    ease: 'out',
    cut: true,
    a: { p: [-3.9, 1.95, 2.3], l: [-5.1, 1.3, -0.25], fov: 32 },
    b: { p: [-4.15, 1.85, 2.0], l: [-5.0, 1.32, -0.22], fov: 27 },
  },
  // 44. The final palm strike: side impact shot, then follow-through
  {
    t0: 33.8,
    t1: 34.42,
    ease: 'out',
    cut: true,
    a: { p: [-3.55, 1.52, 2.9], l: [-4.85, 1.34, -0.15], fov: 41, roll: 0.05 },
    b: { p: [-3.95, 1.5, 3.6], l: [-5.25, 1.28, -0.2], fov: 45, roll: -0.04 },
  },
  // 45. Aftermath two-shot: Gojo standing, Sukuna flat
  {
    t0: 34.42,
    t1: 35.3,
    ease: 'inout',
    cut: true,
    a: { p: [-3.3, 1.55, 5.6], l: [-5.15, 1.05, -0.25], fov: 42 },
    b: { p: [-3.65, 1.46, 5.05], l: [-5.2, 1.0, -0.25], fov: 38 },
  },
  // 46. Final hero wide
  {
    t0: 35.3,
    t1: DURATION + 0.2,
    ease: 'inout',
    cut: true,
    a: { p: [-3.2, 1.52, 6.5], l: [-5.0, 1.05, -0.28], fov: 42 },
    b: { p: [-2.85, 1.4, 5.9], l: [-4.85, 1.0, -0.28], fov: 38 },
  },
];

// Snap zooms / punch-ins: instant FOV kick that relaxes back.
export const SNAPS: { t: number; d: number; fov: number; push?: number }[] = [
  { t: 1.45, d: 0.22, fov: -6 },
  { t: 2.02, d: 0.22, fov: -6 },
  { t: 3.88, d: 0.28, fov: -7, push: 0.25 },
  { t: 4.78, d: 0.24, fov: -6, push: 0.2 },
  { t: 5.62, d: 0.25, fov: -4 },
  { t: 7.52, d: 0.2, fov: -4 },
  { t: 8.0, d: 0.22, fov: -5 },
  { t: 8.57, d: 0.32, fov: -9, push: 0.4 },
  { t: 9.2, d: 0.2, fov: -3 },
  { t: EVENTS.throwCatch, d: 0.3, fov: -5, push: 0.2 },
  { t: EVENTS.throwLand, d: 0.26, fov: -7, push: 0.25 },
  { t: EVENTS.lockContact, d: 0.28, fov: -4, push: 0.18 },
  { t: 11.5, d: 0.24, fov: -2.5 },
  { t: EVENTS.lockBreak, d: 0.4, fov: -10, push: 0.45 },
  { t: 12.68, d: 0.26, fov: -5 },
  { t: 13.58, d: 0.26, fov: -6, push: 0.2 },
  { t: 14.52, d: 0.24, fov: -5 },
  { t: 15.18, d: 0.22, fov: -5, push: 0.15 },
  { t: 15.92, d: 0.24, fov: -4 },
  { t: 17.72, d: 0.28, fov: -6, push: 0.2 },
  { t: 18.1, d: 0.4, fov: -10, push: 0.5 },
  { t: EVENTS.shrineRise[0], d: 0.42, fov: -9, push: 0.3 },
  { t: EVENTS.domainCut + 0.04, d: 0.3, fov: -4 },
  { t: 22.2, d: 0.3, fov: -4 },
  { t: 23.5, d: 0.2, fov: -3 },
  { t: EVENTS.barrierBreak, d: 0.3, fov: -5 },
  { t: EVENTS.barrierBreak2, d: 0.22, fov: -4 },
  { t: EVENTS.domainStreetBack, d: 0.32, fov: -4 },
  { t: 26.78, d: 0.3, fov: -5, push: 0.15 },
  { t: 27.72, d: 0.24, fov: -4 },
  { t: 28.5, d: 0.34, fov: -9, push: 0.35 },
  { t: 30.36, d: 0.3, fov: -6 },
  { t: EVENTS.purpleHit, d: 0.5, fov: -11, push: 0.4 },
  { t: 32.1, d: 0.26, fov: -4 },
  { t: 33.5, d: 0.2, fov: -4 },
  { t: 33.84, d: 0.36, fov: -9, push: 0.3 },
  { t: 33.9, d: 0.44, fov: -11, push: 0.45 },
  { t: 34.5, d: 0.4, fov: -5 },
  { t: 35.4, d: 0.4, fov: -4 },
];

// Per-hit barrier shake strength (aligned with EVENTS.barrierHits).
const BARRIER_SHAKES: [number, number][] = [
  [0.03, 0.2],
  [0.045, 0.26],
  [0.035, 0.22],
  [0.045, 0.26],
  [0.05, 0.28],
  [0.04, 0.24],
  [0.055, 0.3],
  [0.055, 0.3],
];

// Camera shake impulses: t (start), amp (world metres), d (seconds).
export const SHAKES: { t: number; amp: number; d: number }[] = [
  { t: 3.86, amp: 0.07, d: 0.38 },
  { t: EVENTS.cutCar, amp: 0.07, d: 0.36 },
  { t: 5.44, amp: 0.03, d: 0.2 },
  { t: 5.68, amp: 0.06, d: 0.3 },
  { t: 5.92, amp: 0.04, d: 0.24 },
  { t: 6.26, amp: 0.07, d: 0.35 },
  { t: 7.52, amp: 0.04, d: 0.22 },
  { t: 7.72, amp: 0.035, d: 0.2 },
  { t: 8.0, amp: 0.055, d: 0.26 },
  { t: 8.57, amp: 0.13, d: 0.5 },
  { t: 9.2, amp: 0.03, d: 0.2 },
  { t: EVENTS.throwCatch, amp: 0.1, d: 0.42 },
  { t: 9.86, amp: 0.05, d: 0.24 },
  { t: EVENTS.throwLand, amp: 0.11, d: 0.4 },
  { t: EVENTS.lockContact, amp: 0.07, d: 0.3 },
  { t: 11.18, amp: 0.03, d: 0.2 },
  { t: 11.46, amp: 0.03, d: 0.2 },
  { t: 11.72, amp: 0.035, d: 0.22 },
  { t: EVENTS.lockBreak, amp: 0.15, d: 0.55 },
  { t: 13.42, amp: 0.03, d: 0.25 },
  { t: 14.52, amp: 0.03, d: 0.2 },
  { t: 14.94, amp: 0.04, d: 0.24 },
  { t: 15.3, amp: 0.035, d: 0.22 },
  { t: 15.92, amp: 0.08, d: 0.36 },
  { t: 17.6, amp: 0.07, d: 0.34 },
  { t: 17.76, amp: 0.17, d: 0.75 },
  { t: 18.1, amp: 0.14, d: 0.6 },
  { t: 19.84, amp: 0.1, d: 0.55 },
  { t: EVENTS.shrineRise[0], amp: 0.13, d: 0.85 },
  { t: EVENTS.domainCut + 0.04, amp: 0.05, d: 0.5 },
  ...EVENTS.barrierHits.map((t, i) => ({ t, amp: BARRIER_SHAKES[i][0], d: BARRIER_SHAKES[i][1] })),
  { t: EVENTS.barrierBreak, amp: 0.15, d: 0.6 },
  { t: EVENTS.barrierBreak2, amp: 0.08, d: 0.35 },
  { t: EVENTS.domainStreetBack, amp: 0.1, d: 0.5 },
  { t: 28.5, amp: 0.14, d: 0.55 },
  { t: 30.36, amp: 0.16, d: 0.85 },
  { t: EVENTS.purpleHit, amp: 0.26, d: 1.25 },
  { t: 31.06, amp: 0.11, d: 0.85 },
  { t: 33.5, amp: 0.04, d: 0.3 },
  { t: 33.86, amp: 0.28, d: 1.05 },
  { t: 34.1, amp: 0.12, d: 0.8 },
  { t: 34.42, amp: 0.05, d: 0.4 },
];

// Continuous rumble windows: amplitude + duration (window start/end).
export const RUMBLES: { t0: number; t1: number; amp: number }[] = [
  { t0: 14.62, t1: 16.2, amp: 0.012 },
  { t0: EVENTS.shrineRise[0] + 0.04, t1: EVENTS.domainHeroEnd, amp: 0.018 },
  { t0: EVENTS.domainHeroEnd, t1: EVENTS.barrierOff[1] - 0.02, amp: 0.014 },
  { t0: 30.38, t1: 31.6, amp: 0.03 },
  { t0: 33.86, t1: 34.7, amp: 0.02 },
];

function ease(kind: Ease | undefined, s: number): number {
  switch (kind) {
    case 'in':
      return s * s;
    case 'out':
      return 1 - (1 - s) * (1 - s);
    case 'inout':
      return s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2;
    default:
      return s;
  }
}

// cheap deterministic noise
function hash(n: number, seed: number): number {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function noise(t: number, seed: number): number {
  const i = Math.floor(t);
  const f = t - i;
  const a = hash(i, seed);
  const b = hash(i + 1, seed);
  const u = f * f * (3 - 2 * f);
  return (a + (b - a) * u) * 2 - 1;
}

export function evalCamera(T: number): CamState {
  let shot: Shot = SHOTS[SHOTS.length - 1];
  for (const s of SHOTS) {
    if (T >= s.t0 && T <= s.t1) {
      shot = s;
      break;
    }
  }
  const span = shot.t1 - shot.t0 || 1e-6;
  const s = ease(shot.ease, Math.min(1, Math.max(0, (T - shot.t0) / span)));
  const a = shot.a;
  const b = shot.b;
  const out: CamState = {
    px: a.p[0] + (b.p[0] - a.p[0]) * s,
    py: a.p[1] + (b.p[1] - a.p[1]) * s,
    pz: a.p[2] + (b.p[2] - a.p[2]) * s,
    lx: a.l[0] + (b.l[0] - a.l[0]) * s,
    ly: a.l[1] + (b.l[1] - a.l[1]) * s,
    lz: a.l[2] + (b.l[2] - a.l[2]) * s,
    fov: a.fov + (b.fov - a.fov) * s,
    roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * s,
  };

  // handheld drift (stronger during the brawl, the lock and the exchange)
  const drift =
    (T > beatT('brawl') && T < beatT('lock')) || (T > beatT('exchange') && T < beatT('purple'))
      ? 0.018
      : T > beatT('lock') && T < EVENTS.lockEnd + 0.25
        ? 0.014
        : 0.011;
  out.px += noise(T * 0.9, 1) * drift;
  out.py += noise(T * 1.1, 2) * drift * 0.8;
  out.lx += noise(T * 1.3, 3) * drift * 0.5;
  out.ly += noise(T * 1.2, 4) * drift * 0.5;
  out.roll += noise(T * 0.7, 5) * 0.008;

  // snap zooms
  for (const z of SNAPS) {
    const k = T - z.t;
    if (k < 0 || k > z.d) continue;
    const u = k / z.d;
    const env = Math.exp(-4.2 * u) * (1 - u);
    out.fov += z.fov * Math.min(1, 1.6 * Math.exp(-3.0 * u));
    if (z.push) {
      const dx = out.lx - out.px;
      const dy = out.ly - out.py;
      const dz = out.lz - out.pz;
      const len = Math.hypot(dx, dy, dz) || 1;
      const push = (z.push * env) / len;
      out.px += dx * push * 1.2;
      out.py += dy * push;
      out.pz += dz * push * 1.2;
    }
  }

  // impulse shakes
  for (let i = 0; i < SHAKES.length; i++) {
    const sh = SHAKES[i];
    const k = T - sh.t;
    if (k < 0 || k > sh.d) continue;
    const env = Math.pow(1 - k / sh.d, 1.6) * sh.amp;
    out.px += noise(T * 34, 10 + i) * env;
    out.py += noise(T * 38, 20 + i) * env;
    out.lx += noise(T * 30, 30 + i) * env * 0.7;
    out.ly += noise(T * 33, 40 + i) * env * 0.7;
    out.roll += noise(T * 26, 50 + i) * env * 0.16;
  }
  // continuous rumbles
  for (let i = 0; i < RUMBLES.length; i++) {
    const rb = RUMBLES[i];
    if (T < rb.t0 || T > rb.t1) continue;
    const fade = Math.min(1, (T - rb.t0) / 0.2, (rb.t1 - T) / 0.3);
    out.px += noise(T * 21, 60 + i) * rb.amp * fade;
    out.py += noise(T * 24, 70 + i) * rb.amp * fade;
    out.lx += noise(T * 19, 80 + i) * rb.amp * 0.6 * fade;
    out.ly += noise(T * 22, 90 + i) * rb.amp * 0.6 * fade;
  }
  return out;
}
