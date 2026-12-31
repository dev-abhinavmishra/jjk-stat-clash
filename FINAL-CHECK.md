# Final check — cutscene work + clash duel, Rounds 1–13

Branch `final-check-animations`: real merge of `freebuff/abe49b1a209a0c470556a554` at `76a3558` and `assets/clash-duel-gojo-sukuna` at `6319d57` (7 conflicts resolved per `MERGE-NOTES.md`). `three` stays at `0.188.0` and works; `0.170` was not needed or tested. `main` is untouched and nothing deployed. Sizes are kB raw / gzip (zlib level 9) from the final merged build, unless marked Vite gzip. Details: `CUTSCENE-REVIEW.md` (Round 13 + Round 12 history), `CLASH-DUEL-REVIEW.md` (duel checklist), `MERGE-NOTES.md`. Round 13 video: [merged-phase-transition-and-full-duel-960x540.mp4](docs/cutscene-review/round13/merged-phase-transition-and-full-duel-960x540.mp4) — 960×540, 30fps, 2:49, silent: Barrier phase transition + full 37.2s duel through to `THE CLASH ENDS / 勝者 五条 悟`.

## Phase transitions (Barrier / Draft / Lottery)

- [ ] **Barrier (seal)** — 6.4s: charge 0s → curtain 1.5s → impact 2.52s (phase swaps under the flash) → burn 3.12s → hold + title `封印開始 / COMMENCE SEALING` 4.15s.
- [ ] **Draft** — 6.9s: shuffle 0s → lock 1 at 1.6s → lock 2 at 2.25s (phase swaps) → lock 3 at 3.1s → walk-in 4.15s → hold + title `選別開始 / COMMENCE DRAFTING` 4.95s.
- [ ] **Lottery** — 7.6s: summon 0s → spin 1.45s → drop 2.85s → impact 4.35s (phase swaps) → result 4.69s → hold + title `運命 / CURSED LOTTERY` 5.6s.
- [ ] **Phone Lottery framing (Round 12)** — aspect < 0.8 (phones / portrait tablets): result cuts straight to a wide tableau with Todo and the whole wheel already in frame; hold drifts in slightly; no pull-back, no Todo slide-in.
- [ ] **Phone Lottery checked** — 360×640, 390×844 and 430×932: Todo full body left of the title, wheel whole with right margin; 960×540 desktop hold unchanged.
- [ ] **Light overlay first** — overlay and beat clock render before the 3D scene; `PhaseScene` joins when loaded at the current time; the phase card swaps at the beat marked above.
- [ ] **Round 13 merged build** — Barrier played from `/cutscenes` at 960×540 (0 errors; 7.17s in the smoke video); `/play/local` Standard Protocol played the Barrier cutscene into Ban Phase and the Drafting cutscene into the draft; online `/play/multiplayer` showed the Draft overlay on both clients (skipped with Esc/Space; `introDone` released the clock); `/play/local`, `/play/bot` and `/play/multiplayer/draft/:roomId` switch at the same beat and swap the phase under the transition.

## Black Flash and the other cutscenes

- [ ] **Black Flash (1–5 hits)** — 1 hit 8.5s, each extra hit +1.0s (5 hits 12.5s): intro 3.55s, attack 0.95s, hit beats (swap 0.36s for hits 2+), outro 3.0s with title at outro + 0.78s for about 2.2s.
- [ ] **Black Flash phone metadata (Round 12)** — hit count + kanji plate on row 1; hit line 15–18px, mini line 11–12.5px on row 2; checked at 360×640, 390×844 and 430×932, clear of Yuji.
- [ ] **Domain Expansion** — 5.0s, four variants: Unlimited Void, Malevolent Shrine, Chimera Shadow Garden, Idle Death Gamble.
- [ ] **Other cutscenes** — Faceoff 5.0s (3 matchups), Winner Reveal 4.2s (Crimson / Azure / Gold), Site Intro ~3.55s (3 themes).
- [ ] **In-match use** — Barrier / Draft / Lottery transitions, Black Flash, Domain Expansion, Faceoff, Winner Reveal and site intro are wired in matches; all can be played from `/cutscenes`. The clash moment (`Finish Draft` in local/bot, both `Clash!` in online) now runs `ClashDuelGate` with the full duel and legacy fallback; `/clash-duel` previews the same duel.

## Clash duel — Gojo vs Sukuna (merged branch)

- [ ] **Beat 1 `faceoff` 0.0** — Shibuya title card `渋谷事変`, name cards, close-ups of Gojo and four-armed Sukuna (0.0–2.4).
- [ ] **Beat 2 `blue` 2.4** — Gojo charges Limitless Blue (`術式順転`, `蒼`), blue-trail rush, palm whiff.
- [ ] **Beat 3 `slash` 4.7** — Sukuna's Dismantle (`解`); Gojo dodges, jumps, rolls; car and street are carved.
- [ ] **Beat 4 `brawl` 7.3** — hand-to-hand jabs/crosses/hook/kick; four-arm kick catch at 9.6; yank and overhead throw 9.68–10.1; landing 10.08.
- [ ] **Beat 5 `lock` 10.7** — clash lock enter 10.7, IK hold 10.95–11.9, held 5–8 cm 11.0–11.86, `激突` → `拮抗`, white break 12.0, end 12.05.
- [ ] **Beat 6 `taunt` 12.5** — Sukuna's four-arm taunt (`来い`) while the camera orbits; Gojo glares (12.5–13.6).
- [ ] **Beat 7 `barrage` 14.0** — Sukuna hovers and rains Dismantle slashes; over-the-shoulder 14.6–15.18, wide tracking 15.18–16.35; Gojo guards with Blue (`解`, `防`).
- [ ] **Beat 8 `red` 16.35** — Reversal Red (`術式反転`, `赫`): charge 16.5–17.6, fire 17.6–18.1, car thrown, Sukuna crashes 18.1–19.15, rubble/rise 19.15–19.8.
- [ ] **Beat 9 `domain` 19.8** — Malevolent Shrine (`領域展開`, `伏魔御厨子`), rib tunnel, hero, barrier, Gojo cut and rise, shatter 26.3–26.75.
- [ ] **Beat 10 `exchange` 26.6** — tight profile two-shot (`最終決戦`) 26.6–27.72, four-arm flurry 27.72–28.36, dashing palm (`砕`) 28.36–29.3.
- [ ] **Beat 11 `purple` 29.3** — Gojo merges Blue and Red into Hollow Purple (`虚式`, `茈`, `虚式「茈」`); merge 29.3–30.34, launch 30.36, hit 30.74, explosion/wreckage to 32.06.
- [ ] **Beat 12 `finish` 31.4** — Gojo over rising Sukuna with a Blue spark; last lunge; final palm strike with white/invert/black impact (`撃`) 33.8–34.42; `決着`, hero wide 35.3–36.5, `勝者 五条 悟` 36.5–37.2.
- [ ] **End state at 37.2** — RAF stops at `t=37.2`; `/clash-duel` shows `THE CLASH ENDS / 勝者 五条 悟 — the duel finished` with Play again; inside `ClashDuelGate` the overlay closes and returns to the match.
- [ ] **Lock** — IK-pinned forearms at one point; root-nudge solver holds head gap 0.636–0.662 m (5–8 cm) and chest gap 0.678–0.720 m over 11.0–11.86; wrist-to-target error 0.0000 m on all four arms at 10 ms steps 11.04–11.82; max reach need 0.482 m of 0.488 m on Gojo's left arm (0.005–0.006 m slack). Closed-finger grip: all four fingers including pinky at z −0.9 rad on all four hands; thumb wrap Thumb 1–3 = `[-0.5,0.7,-1.25]` / `[-0.4,0.6,-1.05]` / `[-0.35,0.5,-0.85]` rad. Gojo's lower left hand target `[-0.055,1.14,0.34]`, `LeftShoulder` `[0,-0.85,0.53]`; clear of the lead forearms and on Sukuna's red forearm at 11.3 / 11.65 / 11.82. Limit: one fixed pose per hand, no finger physics or collision.
- [ ] **Domain** — 19.8–26.3: cast + shrine rise 19.8–20.62; rib-arch tunnel dolly 20.62–22.15; sanctuary hero 22.15–23.2; barrier 23.2–24.46 with 8 Dismantle hits 23.26–24.26 and break 24.42 / 24.46; Gojo rises 24.46–26.3; shatter 26.3–26.75; street restored at 26.3. Draw stats at 1280×720 quality `high`: hero 22.3 = 74 calls / 66,338 tris; reveal 20.3 = 74 / 49,574; barrier 23.21–24.46 = 81–93 calls / 49.7k–50.1k tris (23.3 = 89/50,138; 23.4 = 91/50,142; peak 93 at 23.42–23.43 and 23.7; exact 23.2 edge 99 / 68,926; exact 24.46 85 / 49,670); rise 24.461–26.25 = 82–89 calls / 49.6k–63.5k tris; 26.3 cut = 63 / 49,150; 0.000% pixel diffs; 33 shader programs, 0 failed.
- [ ] **Hands / four arms** — Sukuna's two extra prop arms under `Spine2` use 14 `InstancedMesh` batches (7 part kinds × fill + ink; 72 instances when all four arms are out); wrist rake-snap pivots, knuckle hinges, chest re-anchoring; disjoint schedules (throw, lock, taunt, merged barrage/Domain 20.84–26.3, exchange, finish) with arms lying with Sukuna at the finish. Hand checks: Gojo's lower hand is fully visible, left of and below the lead forearms, on Sukuna's red forearm at 11.3 / 11.65 / 11.82; no sleeve overlap in the overhead throw 9.62–10.1.
- [ ] **Frame numbers** — Round 7 natural autoplay at 1280×720 (`?autoplay=1&quality=auto`, no skip): 617 advancing frames, 172.2 s wall (2 min 52 s, average 3.6 fps), done at t=37.2, `lite=true` from the first sampled frame (t=0.257), 0 page errors. Per-beat frames: faceoff 35 (sampled from 0.257), blue 39, slash 43, brawl 57, lock 30, taunt 25, barrage 39, red 57, domain 114, exchange 45, purple 35, finish 97; per-beat medians 217–300 ms, worst frame 583 ms (Domain). Round 6 at 480×270: 58.3 s wall, 12.2 fps. Round 13 on the merged build at 960×540: 617 captured frames in 12 beats in order, t=0→37.2 done in ~161.6 s active wall (~3.8 fps, `lite=true`), end card `勝者 五条 悟`, 0 page errors.
- [ ] **Preview, gate and guards** — `/clash-duel` is a lazy route with Play, Jump to Red/Purple, Skip, Play again; debug API `window.__clashDuel` exists only there; `ClashDuelGate` is the single completion owner, shows Skip, lazy-loads the duel, and has a 9 s watchdog; reduced motion / no WebGL / load, shader or context errors fall back to the legacy clash animation; Esc / Space / Enter and the Skip button close it.
- [ ] **Round 13 merged smoke — duel** — `three` 0.188.0 works for `/clash-duel` and draft clashes. `/clash-duel` at 960×540: mounts `.clash-duel-root` + `canvas.cd-gl`; seek checks 11.4 (lock), 22.3 (Domain), 34.2 (finish) render with 0 page errors; natural run reaches the winner end card. `/play/local` full draft (12/13 picks per side at 1280×900): Finish Draft → `[data-clash-duel-gate]="playing"` → Skip → compare rows + `INITIATE EXPANSION`, 0 page errors. Built-preview online draft clash (local PartyKit via same-origin proxy; room `O2RQ8R`, bans + 12 picks per player by socket): both gates `loading → playing` (`aria-label="Gojo vs Sukuna clash duel"`, canvas), host Skip closed both gates, both phases `comparing`, 0 page errors; see `CUTSCENE-REVIEW.md` Round 13 checks.
- [ ] **Duel open limits — frame rate** — real-device frame rate and the `lite` threshold are unmeasured; software WebGL only (Round 7 at 1280×720: 617 advancing frames / 172.2s / 3.6fps; Round 13 at 960×540: 617 captured frames / ~161.6s active wall / ~3.8fps). The Round 13 video is wall-paced and silent, encoded 30fps from a ~3.5–6fps CDP screencast.
- [ ] **Duel open limits — draw calls** — the 23.2 hero edge stays 99 calls / 68,926 tris (hiding all zero-pixel children only reaches 95; every other child adds visible pixels); barrier frames 23.21–24.46 stay 81–93 calls (40/126 samples > 90, peak 93 at 23.42–23.43 and 23.7) because all four visible layers add pixels at 23.4; the 0.1s sweep peaks at 100 calls at t=15.9 (street barrage, untouched).
- [ ] **Duel open limits — pose and Domain** — the lock grip is one fixed pose per hand with no finger physics or collision, overlap checked by eye at 11.3 / 11.65 / 11.82; Gojo's left wrist has only 0.005–0.006 m slack. Domain rise slice switches at fixed times (24.46 / 24.9 / 26.3) matched to pixel probes; skull teeth and bones are low-poly; water reflections leave the frame 22.85–23.2; one alias remains (`domainHeroEnd` / `shots.heroEnd`); street merge raised triangles about 230–350 on street beats; contact sheets live in untracked `.scratch-duel/`, not in the repo.
- [ ] **Duel open limits — coverage** — all regression coverage is software-WebGL and headless Chromium; no real device run. Round 13's local full-draft gate and online gate were skipped after `playing`; the natural 37.2s run to the winner was on `/clash-duel` at 960×540. Round 6's full natural gate match (~131s wall) was not repeated.

## Audio

- [ ] **Eight cues** — `charge`, `whoosh`, `lock`, `hit`, `impact`, `tick`, `title`, `resolve`; synthesized with Web Audio, no audio files; `synth` is a 3.8 kB lazy chunk.
- [ ] **Controls** — `/cutscenes` mute + volume (default 60%, master gain 0.8, saved to localStorage); reduced motion locks the control and mutes cues; per-clip cue overrides exist.
- [ ] **Fail-safe** — no Web Audio or a throwing AudioContext gives silence, never an error; zero volume produces no sound.
- [ ] **Duel audio** — the duel is silent; no audio hook was added to `/clash-duel` or the gate.

## Fallbacks and safety

- [ ] **No WebGL** — legacy flow, no Three chunks; archive Play buttons are disabled; the duel guard falls back to the legacy clash overlay.
- [ ] **Reduced motion** — no 3D cutscenes, legacy match flow, sound muted; Home and draft transitions still finish; duel skipped and legacy clash overlay used.
- [ ] **Loading gate** — `CutsceneLoaderGate` shows a panel; click / Space / Esc skips while the chunk downloads; chunk reject/stall falls back or closes cleanly.
- [ ] **Other lazy failures** — `HomeDomainOverlay` and `VictoryAmbient` rejections return nothing and leave the page usable; `CursedConvergenceTransition` pending panel supports tap, skip and timeout.
- [ ] **Skip / close** — click, Space or Esc closes any cutscene; clean 0.4s close fade; late 3D resolves during the fade still close.
- [ ] **Watchdogs** — cutscene `max(6.5s, duration × 2.6 + 4s)`; phase legacy fallback 7s; loader and gate 6s; legacy / convergence pending 6.5s; phase swap safety 6.5s after mount; duel gate 9s.
- [ ] **Online intro hold** — 30s clock waits for both clients; `introAlive` heartbeat every 2.5s (45s cap); 12s silence or 45s cap releases the clock.

## Lazy loading and bundle numbers (merged Round 13 build)

- [ ] **Three outside main** — main entry has no `WebGLRenderer` (only `three.module` / `three.core` chunks contain it); Three.js and the duel/cutscene chunks load only on `/clash-duel` Play or a clash/cutscene trigger.
- [ ] **Ordinary play** — `/`, `/play/local`, `/play/bot`, `/play/multiplayer` and `/cutscenes` request none of the helper, duel or cutscene chunks; ordinary play loads only `CutsceneLoaderGate` 2.4 / 1.2 kB and `CutsceneBoundary` 0.5 / 0.4 kB (plus each route's own page chunks). `/clash-duel` itself lazy-loads `ClashDuelPreview` and loads the duel chunks only on Play/autoplay. Checked on the merged built preview (`/`, `/play/local`, `/cutscenes` request logs; 0 errors).
- [ ] **Main entry** — `index` 377.0 / 121.9 kB (Vite gzip report 122.1; up from 376.7 / 121.8 in Round 12); main CSS 151.8 / 18.7 kB.
- [ ] **Lazy helpers** — `CutsceneLoaderGate` 2.4 / 1.2, `CutsceneLoader` 1.7 / 0.9, `CutsceneBoundary` 0.5 / 0.4, `TransitionFX` 4.0 / 1.5, `HomeDomainOverlay` 4.8 / 1.7, `VictoryAmbient` 2.3 / 1.0, `ClashDuelPreview` 5.7 / 2.4, `CursedConvergenceTransition` 12.9 / 4.4 (holds `ClashDuelGate`), `audio` 2.4 / 1.1, `synth` 3.8 / 1.4 kB.
- [ ] **Duel chunks** — lazy runtime `index-C-mNX32A.js` 141.2 / 48.4, `GLTFLoader` 47.2 / 14.1, duel CSS `styles` 11.7 / 3.0, `three.module` 366.7 / 89.1 + `three.core` 268.4 / 70.6 = 635.1 / 159.7 kB. (Hashes change per build.)
- [ ] **Phase chunks** — entry `PhaseTransitionCutscene` 12.3 / 3.9, `PhaseScene` 25.3 / 9.9, phase CSS 18.0 / 4.1, `PhaseTransitionLegacy` 6.4 / 2.1 kB.
- [ ] **Archive chunks (JS + CSS)** — Black Flash 50.2 / 17.2 + 19.8 / 4.9; Domain 19.0 / 7.6 + 6.4 / 1.7; Faceoff 11.4 / 4.6 + 6.0 / 1.7; Winner 11.0 / 4.5 + 6.1 / 1.7; Site Intro 9.1 / 4.0 + 5.9 / 1.6 kB.
- [ ] **Shared chunks** — `glb` 3.2 / 1.7 (GLTF loader split out as `GLTFLoader` 47.2 / 14.1), `SpeedLines` 12.0 / 4.8, `motion` 8.4 / 3.0; Three.js two chunks 635.1 / 159.7 kB.

## Tests and checks

- [ ] `npx tsc --noEmit` — 0 errors.
- [ ] `npx vitest run` — 21 / 21 pass across 4 files (our suite + both duel unit test files merged in; Round 7 duel branch alone was 2 files / 3 tests).
- [ ] `npm run build` — 0 (Vite production build, merged branch).
- [ ] `tests/cutsceneAudio.test.ts` (7) — cue recipes/graphs, release, zero-volume silence, settings clamp/mute, missing Web Audio, clip overrides, throwing AudioContext.
- [ ] `tests/turnClock.test.ts` (11) — hold until both done, quick skip, lottery mode, disconnect release, grace + hard caps, heartbeats, reset / ready-to-reset paths, intro gate.
- [ ] `tests/botLogic.test.ts` (2) and `tests/smoke.test.ts` (1) — bot pick logic and app smoke render.
- [ ] `three` version — kept `0.188.0` (`three` and `@types/three`) and regenerated `package-lock.json` with `npm install --package-lock-only`; `/clash-duel`, local full-draft gate and online draft clash work on it; 0.170 fallback was not needed and not rebuilt.
- [ ] **Browser checks (Rounds 5–13)** — archive and in-match cutscenes, 360/390/430 phone stills, reduced motion, aborted/stalled chunks, post-rejection buttons, throwaway merged online gate (Round 11), Round 12 8 motion captures in `docs/cutscene-review/round12/`, and Round 13 merged built-preview smoke: `/`, `/play/local` full draft, `/clash-duel` natural run, online draft clash, Round 13 video in `docs/cutscene-review/round13/`.

## Open limits

- [ ] Real Safari, iPhone, Android, GPU and speakers are untested; WPE WebKit and Firefox were not rerun after the earlier rounds.
- [ ] Motion captures are silent (no audio track), headless Chromium with software GL: Round 12 has 8 clips (Barrier, Draft, Lottery, Domain at 960×540 and 390×844; ~20–47fps source resampled to 30fps); Round 13 has one combined video (Barrier + full duel, 960×540, 2:49 = 169.3s; 7.17s transition + ~161.6s active wall-paced duel capture + 3.2s end-card hold, less ~2.5s from boundary cuts/clamped frame durations; ~3.5–6fps source resampled to 30fps).
- [ ] Winner, Site Intro, Domain and Black Flash variants and intermediate action beats still have single-frame checks only, not motion captures; portrait aspects 0.70–0.80 use the Lottery tableau by code but were not separately captured.
- [ ] Duel-specific open limits (frame rate, draw calls, lock pose, Domain limits, coverage) are boxed in the Clash duel section above.
- [ ] Round 13 online proof used the built preview served through a test-only same-origin proxy to local PartyKit 1999, socket-sent bans/picks, and skipped the 37.2s duel after both gates reached `playing`; the local `/play/local` full-draft gate was skipped after `playing`; the full natural 37.2s duel to the winner was run on `/clash-duel` at 960×540. No real backend or production PartyKit was used.
- [ ] Merge is complete on `final-check-animations` only (this merge commit); `main` was not modified, nothing was merged into `main`, no PR was opened, and nothing was deployed. The other agent's later backend commits are not pulled yet (per instruction to wait for the follow-up).
- [ ] Old self-hosted video / legacy cutscene paths remain in the repo; `tests/e2e` is not part of `vitest` and was not run here.
