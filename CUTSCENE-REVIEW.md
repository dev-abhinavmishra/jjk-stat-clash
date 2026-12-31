# Cutscene Review — Round 8

Branch `freebuff/abe49b1a209a0c470556a554` (Round 8 on `b25fad0`). Covers all cutscenes, phase transitions, online, audio, fallback, reduced motion and safety.

**Status key:** **Browser** = headless Chromium unless named. **Test only** = unit/build check. **Not checked** = unverified; check it yourself.

**Where to look:** `/cutscenes` (all cutscenes, 3 phase options, sound control) · `/` → **Start Playing** (Site Intro) · `/play/local`, `/play/bot`, `/play/multiplayer/draft/:roomId`.

**Still weak:** real Safari, iPhone, Android, GPU and speakers untested. Camera motion not frame-reviewed. Ordinary play still loads small shared helpers (`TransitionFX` page effects, `CutsceneLoader` 2.7 kB, `timings` 1.8 kB), though no 3D, cutscene, phase, GLB, synth or audio chunk. WPE WebKit is not Safari/iOS; Firefox has no WebGL here.

## Bundle numbers

Round 8 build, raw / gzip kB. Gzip = zlib level 9; Vite report differs slightly (`index` 122.0, `quality` 70.6).

- Main `index`: 376.7 / 121.8
- Three.js, two chunks, total 633.2 / 159.3: `three.module` 366.7 / 89.1 · `quality` 266.6 / 70.2
- Phase entry `PhaseTransitionCutscene`: 10.6 / 3.3 (overlay + CSS only, no Three import)
- Phase 3D `PhaseScene`: 24.3 / 9.6 · Phase CSS: 17.8 / 4.0
- Archive cutscene chunks: Black Flash 50.1 / 17.2 · Domain 18.9 / 7.6 · Faceoff 11.3 / 4.6 · Winner 10.8 / 4.5 · Site Intro 9.0 / 3.9
- Shared: `glb` 50.3 / 15.4 · `SpeedLines` 12.0 / 4.7 · `motion` 8.3 / 3.0 · `audio` 2.4 / 1.1 · `synth` 3.8 / 1.4 · `timings` 1.8 / 0.7
- Other: `Cutscenes` page 15.8 / 5.9 · `CutsceneLoader` 2.7 / 1.3 · main CSS 151.5 / 18.6

**Round 8 split and ordinary play**

- Phase entry paints the DOM overlay from a light clock, then loads `PhaseScene` and attaches 3D at the current time.
- Barrier with `PhaseScene` delayed 2.2s: overlay 0.64s, canvas 4.5s, step 0 → 3 with no reset.
- Lottery delayed: overlay 0.96s, canvas 4.6s at `drop`, closed at 9.9s. Wheel angle uses elapsed time, so late attach does not jump mid-spin.
- Close-fade race: `PhaseScene` resolved 188ms into the 400ms fade; overlay closed 376ms after release, no stuck root.
- `/`, `/play/local`, `/play/bot`, `/play/multiplayer`: zero Three.js, GLB, `PhaseScene`, synth, audio, `PhaseTransitionCutscene` or cutscene scene chunks. Draft pages load only `CutsceneLoader` + `timings`; Home and drafts use `TransitionFX` for page effects.
- `audio` loads on start click. Standard Protocol requests `audio` and the phase entry; overlay paints before 3D.

## Round 8 checks (Chromium, console + network logs)

Normal flows: zero app console errors, zero page errors, zero failed app chunk requests. Preview host adds external `_vercel/insights/script.js` noise (404, sometimes `ERR_ABORTED`); ignored as hosting, not app.

**Stalled loading panels**

- Phase entry stalled: tap 54ms, Space 74ms, Esc 82ms to legacy (panel gone).
- Archive Faceoff stalled: tap 61ms, Space 70ms, Esc 90ms to close panel.
- Logs captured `console`, `pageerror`, `requestfailed` and HTTP errors: zero app errors, zero failed requests (stalled request stays pending).

**Heavy-scene failure**

- `PhaseScene` abort on `/cutscenes`: overlay closed in 53ms, no stuck root.
- `PhaseScene` abort on `/play/local`: loading panel → legacy overlay by ~0.9s → Ban Phase by 4.2s. Only intentional `PhaseScene` `ERR_FAILED`; zero page errors.

**Online — two clients**

- **Draft room**: Barrier on both (light overlay before canvas). Bans locked. Draft overlay both with note + `00:30`. One stayed open >4s: clock stayed `00:30`, other client kept the note. Both done: note cleared, clock `00:28`. Zero app errors/failed chunks.
- **Lottery room**: Barrier then Lottery overlay both. Note + `00:30` held while one stayed open, then `00:28`. Zero app errors/failed chunks.
- **One client fails its chunk**: p2 aborted `PhaseTransitionCutscene` on both intros; p2 used legacy twice and reached Ban/Drafting. p1 3D held clock at `00:30`; p2 kept note. After p1 finished: note cleared, clock `00:28`. p1 zero; p2 only 2 intentional `ERR_FAILED`.

**Site Intro and reduced motion**

- **Site Intro** 390×844: Start Playing mounted canvas + **ENTER THE CLASH** in 1.7s; Esc → `/play`. Zero app errors/failed requests.
- **Reduced motion** Home: skipped 3D, legacy timer, `/play`; no cutscene/Three chunk. `/cutscenes`: audio button + slider disabled, **Sound cues locked**.
- **Reduced motion** local Standard Protocol: legacy overlay in 0.39s, no `.cs-root`/loader, reached Ban Phase; zero app errors/failed requests.

**Phase series polish**

- Same ink (`#fff8ec` fill, warm cream, `#050207` dark), serif 900 kanji, offset treatment on titles, marks, crests and slots. Chip row on all three; Draft gets opening burst. One dark ink base for scrims/tickers.
- Distinct: Barrier curtain-led, Draft left-aligned with slots, Lottery wheel-led.
- Camera: opening FOV 41, roll -0.035; main/lock-3 impact ~29 FOV + 0.24 shake; hold FOV 36. Draft slots 1-2 keep closer framing (38.5 / 37.2). Draft opening lands on lock-1 camera; lock 3 uses shared close-lens impact + pull-back.
- 360×640 and 1440×900: titles, kanji, chips, names, tickers and slots in view; zero steady clipping; no horizontal overflow.

## Cutscene engine

- **Shared 3D stage + GLB fade** — all six cutscenes. **Browser** — Round 7 mounted/skipped four in-match cutscenes + three phases on `/cutscenes`; WPE WebKit mounted Phase and Black Flash with software GL. Round 8 archive phases passed.
- **Skip controls** — click/tap, Space, Esc; loading panels too. **Browser** — Round 7 archive/local skips + timeout paths; Round 8 all 6 stalled-panel skips and close fade passed.
- **Safety watchdog** — auto-close `max(6.5s, duration × 2.6 + 4s)`; phase fallback 7s; loader 6s. **Browser** — Round 7 forced Draft watchdog under slow network + 100× CPU throttle fired at ~22.9s (walk/step 4), closed cleanly, reached Drafting. Round 8 runs closed/skipped cleanly.
- **Chunk failure** — stalled/failed lazy chunk never blocks draft or match. **Browser** — Round 7 stalled/aborted Phase, Faceoff and Domain recovered with no stuck overlay/black frame; runtime draw failures closed archive Phase in 41ms, Black Flash in 56ms, match Phase fell back to legacy. Round 8 stalled skips, `PhaseScene` abort (archive closed 53ms, match legacy → Ban Phase) passed.
- **Clean close fade** — 0.4s fade, small brightness lift, no white pump. **Browser** — Round 6 frames; Rounds 7–8 closes/skips clean; late 3D resolve during fade still closed.
- **Three.js outside main bundle** — **Browser + Test only** — main entry has no `WebGLRenderer`; phase entry (10.6 kB) has no Three import; Three loads after overlay paint.

## Cutscenes

- **Black Flash** (1–5 hits) — **Browser** — Round 7 archive mount/skip; WPE WebKit with blocked audio; context loss closed in 265ms.
- **Clash Face-Off Intro** (3 matchups) — **Browser** — Round 7 local match at 360/1440: plates and names in view, long names fit; chunk abort/stall resumed compare rows.
- **Domain Expansion** (4 domains) — **Browser** — Round 7 local saved-draft match 360/1440: `Chimera Shadow Garden` by `SHADOW SORCERER` ran 5.29/5.38s, no steady clipping, abort resumed rows and reached report.
- **Winner Reveal** (3 variants) — **Browser** — Round 7 local match 360: `THE GREAT SORCERER` + score in view for 2.67s; archive variants passed.
- **Site-to-Game Intro** (3 variants) — **Browser** — Round 6 archive/Home; Round 8 Start Playing passed.
- **Barrier Phase** — ofuda curtain, burning names, **COMMENCE SEALING**. **Browser** — Round 7 360/1440: title ~3.2s, names in view, no clipping; abort/context loss fell back. Round 8 polish, abort fallback and online passed.
- **Draft Phase** — three slots lock, Yuji walks in, **COMMENCE DRAFTING**. **Browser** — Round 7 title 2.9s, ticker wraps, slot labels fit. Round 8 polish, online Draft, held clock and failed-chunk fallback passed.
- **Lottery Phase** — wheel, ball drop, **CURSED LOTTERY**. **Browser** — Round 7 360/1440: no title/name clipping, names wrap. Round 8 polish, deferred attach and online Lottery passed.

## Width and timing

- **Phase titles/names** — 360×640 + 1440×900. **Browser** — Round 7 steady-state zero clipping, title holds ~3.2/2.9/3.1s; long local names fit at 360. Round 8 zero clipping, no overflow at both sizes.
- **Four in-match moments** — 360×640 + 1440×900. **Browser** — Round 7 archive/local match: zero steady-state clipping; longest tested name 18 chars; inputs capped at 24; 23/24-char names shrink to 10px in Barrier and fit at 360.

## Online path

- **Waiting note** — `Waiting for opponent intro…` while local clock is held. **Browser** — Round 6 Lottery; Round 8 Draft + Lottery showed, stayed while other client held it, cleared after both done.
- **Held 30s clock** — stays `00:30` until both finish/skip; release before first tick. **Browser** — Round 8 Draft + Lottery held `00:30`, then `00:28`. Also **Test only** (`turnClock`).
- **Slow-client heartbeat** — `introAlive` every 2.5s, 45s cap. **Browser** — Round 6 Lottery held to 18.3s; Round 8 held >4s past other client's finish. Also **Test only**.
- **Silent/old-client fallback** — 12s silence or 45s cap starts clock. **Browser** — Round 6 Lottery with messages blocked: note cleared, `00:29` by 13.0s; server unchanged. Also **Test only**. Gate cleanup/lockout: **Test only**.

## Audio and fallback

- **Cues** — 8 synthesized cues, lazy synth (~3.8 kB). **Browser** — Round 5 Chromium unmute; Round 7 failed chunks added zero cues; guard tests pass. WPE had no audio device (`InvalidStateError`) but stayed clean. Real speakers **Not checked**.
- **Mute + volume** — `/cutscenes` header, localStorage, 60% default, master 0.8. **Browser** — Chromium/Firefox toggle; reduced motion locks button + slider (Round 8 rechecked).
- **Quiet levels + fail-safe** — short low levels; zero silent; missing Web Audio silent. **Test only** — `cutsceneAudio` tests cover throwing AudioContext; Chromium/WPE throwing-audio override clean. Real speaker loudness + Safari/iPhone resume **Not checked**.
- **No WebGL** — legacy flow, no Three chunks, archive Play disabled. **Browser** — Round 7 Chromium + WPE WebKit WebGL null: all 6 archive Play buttons disabled; Standard Protocol reached Banning via legacy, zero errors.
- **Reduced motion** — no 3D cutscenes, legacy match flow, sound muted. **Browser** — Round 6 local match; Round 8 Home, `/cutscenes` control, local Standard Protocol passed.
- **Online intro never finishes** — 12s silence/45s cap starts clock. **Browser** — Round 6 Lottery blocked-message run; server unchanged. Also **Test only**.

## Safety rules

- **A cutscene never blocks a match** — **Browser** — Round 7 local saved-draft match reached final report; Play Again → Confirm returned to `/play/local` mode select. Round 8 online Draft/Lottery, failed-chunk client reached Drafting; local `PhaseScene` abort reached Ban Phase.
- **No white flash, jump or cut title on close** — **Browser** — Round 6 last-600ms frames; Rounds 7–8 closes/skips clean; late 3D attach no longer pops the Lottery wheel.

## Browsers and devices

- **Headless Chromium** — **Browser** — Round 7 zero stuck overlays/error panels/black frames; main scripts had no console listeners. Round 8 attached console + network logs to all flows: zero app errors, zero failed app chunk requests in normal flows. Only intentional injected failures logged (2 aborted entry chunks online; 1 aborted `PhaseScene` in fallback checks).
- **Headless WebKit (WPE + llvmpipe)** — software GL only. **Browser** — Round 7: WebGL 2.0 reported; `/cutscenes` loaded; phase mounted/closed; zero app errors (6 TLS/font/GTM/vercel noise entries); audio failed safely; WebGL-off and throwing-audio clean; 360px Domain step 3 not reached in 18s. **Not Safari/iOS.**
- **Headless Firefox (Linux)** — **Browser (partial)** — Round 6: `/cutscenes` zero errors, audio controls toggle, synth cues build 5 oscillators. No WebGL, so 3D could not run.
- **Real Safari / iPhone / Android / GPU / speakers** — **Not checked** — speaker loudness and Safari/iPhone audio resume unverified. WPE is not Safari/iOS.
