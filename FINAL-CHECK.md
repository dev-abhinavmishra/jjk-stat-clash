# Final check — cutscene work, Rounds 1–12

Branch `freebuff/abe49b1a209a0c470556a554`. Tick each line as you check it. Raw / gzip sizes are kB (gzip = zlib level 9) from the final Round 12 build. Details and evidence: `CUTSCENE-REVIEW.md`. Merge steps: `MERGE-NOTES.md`.

## Phase transitions (Barrier / Draft / Lottery)

- [ ] **Barrier (seal)** — 6.4s: charge 0s → curtain 1.5s → impact 2.52s (phase swaps under the flash) → burn 3.12s → hold + title `封印開始 / COMMENCE SEALING` 4.15s.
- [ ] **Draft** — 6.9s: shuffle 0s → lock 1 at 1.6s → lock 2 at 2.25s (phase swaps) → lock 3 at 3.1s → walk-in 4.15s → hold + title `選別開始 / COMMENCE DRAFTING` 4.95s.
- [ ] **Lottery** — 7.6s: summon 0s → spin 1.45s → drop 2.85s → impact 4.35s (phase swaps) → result 4.69s → hold + title `運命 / CURSED LOTTERY` 5.6s.
- [ ] **Phone Lottery framing (Round 12)** — aspect < 0.8 (phones / portrait tablets): result cuts straight to a wide tableau with Todo and the whole wheel already in frame; hold drifts in slightly; no pull-back, no Todo slide-in.
- [ ] **Phone Lottery checked** — 360×640, 390×844 and 430×932: Todo full body left of the title, wheel whole with right margin; 960×540 desktop hold unchanged.
- [ ] **Light overlay first** — overlay and beat clock render before the 3D scene; `PhaseScene` joins when loaded at the current time; the phase card swaps at the beat marked above.

## Black Flash and the other cutscenes

- [ ] **Black Flash (1–5 hits)** — 1 hit 8.5s, each extra hit +1.0s (5 hits 12.5s): intro 3.55s, attack 0.95s, hit beats (swap 0.36s for hits 2+), outro 3.0s with title at outro + 0.78s for about 2.2s.
- [ ] **Black Flash phone metadata (Round 12)** — hit count + kanji plate on row 1; hit line 15–18px, mini line 11–12.5px on row 2; checked at 360×640, 390×844 and 430×932, clear of Yuji.
- [ ] **Domain Expansion** — 5.0s, four variants: Unlimited Void, Malevolent Shrine, Chimera Shadow Garden, Idle Death Gamble.
- [ ] **Other cutscenes** — Faceoff 5.0s (3 matchups), Winner Reveal 4.2s (Crimson / Azure / Gold), Site Intro ~3.55s (3 themes).
- [ ] **In-match use** — Barrier / Draft / Lottery transitions, Black Flash, Domain Expansion, Faceoff, Winner Reveal and site intro are wired in matches; all can be played from `/cutscenes`.

## Audio

- [ ] **Eight cues** — `charge`, `whoosh`, `lock`, `hit`, `impact`, `tick`, `title`, `resolve`; synthesized with Web Audio, no audio files; `synth` is a 3.8 kB lazy chunk.
- [ ] **Controls** — `/cutscenes` mute + volume (default 60%, master gain 0.8, saved to localStorage); reduced motion locks the control and mutes cues; per-clip cue overrides exist.
- [ ] **Fail-safe** — no Web Audio or a throwing AudioContext gives silence, never an error; zero volume produces no sound.

## Fallbacks and safety

- [ ] **No WebGL** — legacy flow, no Three chunks; archive Play buttons are disabled.
- [ ] **Reduced motion** — no 3D cutscenes, legacy match flow, sound muted; Home and draft transitions still finish.
- [ ] **Loading gate** — `CutsceneLoaderGate` shows a panel; click / Space / Esc skips while the chunk downloads; chunk reject/stall falls back or closes cleanly.
- [ ] **Other lazy failures** — `HomeDomainOverlay` and `VictoryAmbient` rejections return nothing and leave the page usable; `CursedConvergenceTransition` pending panel supports tap, skip and timeout.
- [ ] **Skip / close** — click, Space or Esc closes any cutscene; clean 0.4s close fade; late 3D resolves during the fade still close.
- [ ] **Watchdogs** — cutscene `max(6.5s, duration × 2.6 + 4s)`; phase legacy fallback 7s; loader and gate 6s; legacy / convergence pending 6.5s; phase swap safety 6.5s after mount.
- [ ] **Online intro hold** — 30s clock waits for both clients; `introAlive` heartbeat every 2.5s (45s cap); 12s silence or 45s cap releases the clock.

## Lazy loading and bundle numbers

- [ ] **Three outside main** — main entry has no WebGL renderer; Three.js and cutscene chunks load only on Play or a match trigger.
- [ ] **Ordinary play** — `/`, `/play/local`, `/play/bot`, `/play/multiplayer` and `/cutscenes` request none of the helper or cutscene chunks; ordinary play loads only `CutsceneLoaderGate` 2.4 / 1.2 kB and `CutsceneBoundary` 0.5 / 0.4 kB.
- [ ] **Main entry** — `index` 376.7 / 121.8 kB (Vite gzip report 122.0); main CSS 151.7 / 18.7 kB; main JS bundle unchanged by the cutscene split.
- [ ] **Lazy helpers** — loader 1.7 / 0.9, TransitionFX 4.0 / 1.5, HomeDomainOverlay 4.8 / 1.7, VictoryAmbient 2.3 / 1.0, CursedConvergenceTransition 10.0 / 3.3, audio 2.4 / 1.1, synth 3.8 / 1.4 kB.
- [ ] **Phase chunks** — entry `PhaseTransitionCutscene` 12.2 / 3.9, `PhaseScene` 25.2 / 9.9, phase CSS 18.0 / 4.1, `PhaseTransitionLegacy` 6.4 / 2.1 kB.
- [ ] **Archive chunks (JS + CSS)** — Black Flash 50.1 / 17.2 + 19.8 / 4.9; Domain 19.0 / 7.6 + 6.4 / 1.7; Faceoff 11.3 / 4.6 + 6.0 / 1.7; Winner 11.0 / 4.5 + 6.1 / 1.7; Site Intro 9.0 / 4.0 + 5.9 / 1.6 kB.
- [ ] **Shared chunks** — `glb` 50.3 / 15.4, `SpeedLines` 12.0 / 4.7, `motion` 8.3 / 3.0; Three.js two chunks 366.7 / 89.1 + 266.6 / 70.2 = 633.3 / 159.3 kB.

## Tests and checks

- [ ] `npx tsc --noEmit` — 0 errors.
- [ ] `npx vitest run` — 21 / 21 pass across 4 files.
- [ ] `npm run build` — 0 (Vite production build).
- [ ] `tests/cutsceneAudio.test.ts` (7) — cue recipes/graphs, release, zero-volume silence, settings clamp/mute, missing Web Audio, clip overrides, throwing AudioContext.
- [ ] `tests/turnClock.test.ts` (11) — hold until both done, quick skip, lottery mode, disconnect release, grace + hard caps, heartbeats, reset / ready-to-reset paths, intro gate.
- [ ] `tests/botLogic.test.ts` (2) and `tests/smoke.test.ts` (1) — bot pick logic and app smoke render.
- [ ] **Browser checks (Rounds 5–12)** — archive and in-match cutscenes, 360/390/430 phone stills, reduced motion, aborted/stalled chunks, post-rejection buttons, throwaway merged build online draft gate, 8 motion captures in `docs/cutscene-review/round12/`.

## Open limits

- [ ] Real Safari, iPhone, Android, GPU and speakers are untested; WPE WebKit and Firefox were not rerun after the earlier rounds.
- [ ] Motion captures are silent (no audio track), headless Chromium with software GL, 30fps output from a ~20–47fps screencast, and cover only Barrier, Draft, Lottery and Domain (Unlimited Void) at 960×540 and 390×844.
- [ ] Winner, Site Intro, Domain and Black Flash variants and intermediate action beats still have single-frame checks only, not motion captures; portrait aspects 0.70–0.80 now use the Lottery tableau by code but were not separately captured.
- [ ] Merge is on hold for `assets/clash-duel-gojo-sukuna`; latest head checked is `6319d57` (moved twice this round), same 7 conflicts as listed in `MERGE-NOTES.md`; no merge has been started.
- [ ] Online clash-gate proof used a throwaway merge of `7612f62` + `71e6586` on Vite dev with local PartyKit, socket-sent picks, and skipped the 37.2s duel before its natural end; it was not rerun on `6319d57`.
- [ ] Old self-hosted video / legacy cutscene paths remain in the repo; `tests/e2e` is not part of `vitest` and was not run here.
- [ ] Nothing was pushed to `main`, no PR was opened, and nothing was deployed.
