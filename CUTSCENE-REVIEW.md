# Cutscene Review — Final Check List

Round 6 branch: `freebuff/abe49b1a209a0c470556a554`. Covers the cutscene engine, all six cutscenes, the three phase transitions, the online path, audio, fallback, reduced motion, and safety rules.

**Status key**

- **Browser** — run in a live headless Chromium browser unless another browser is named.
- **Test only** — covered by unit tests or a build check, not a browser run.
- **Not checked** — not verified. Please look at this one yourself.

**Where to look**

- `/cutscenes` — play every cutscene and all 3 phase options. Sound control is in the header.
- `/` → **Start Playing** — plays the Site-to-Game Intro.
- `/play/local`, `/play/bot`, `/play/multiplayer/draft/:roomId` — match paths.

## Cutscene engine

- **Shared 3D stage and GLB fade** — one stage shell, lazy Three.js load, GLB fade-in for actors: all six cutscenes. Status: Browser (all six mounted and skipped on `/cutscenes`, no console errors).
- **Skip controls** — click/tap, Space, or Esc skips; the loading panel also skips. Where: every cutscene. Status: Browser (archive, bot match, online overlays).
- **Safety watchdog** — cutscene auto-closes after `max(6.5s, duration × 2.6 + 4s)`; phase chunk falls back after 7s; cutscene loader falls back after 6s. Status: Not checked (timeout cases not forced in a browser).
- **Clean close fade** — 0.4s opacity fade with a small brightness lift, no white pump. Where: end of every phase transition. Status: Browser (last 600 ms captured for all 3: 13 / 14 / 23 frames; mean luma fell smoothly, title stayed fixed, no flash, jump, or cut title seen).
- **Three.js stays out of the main bundle** — cutscene chunks are lazy-loaded and named separately. Where: build output. Status: Test only (build check).

## Cutscenes

- **Black Flash** (1–5 hits) — night duel with Yuji, Todo, and Hanami. Where: `/cutscenes` → Black Flash; in a match when a Black Flash lands during the clash. Status: Browser (archive mount + skip; bot match flow).
- **Clash Face-Off Intro** (3 matchups) — stare-down before the first stat. Where: `/cutscenes` → Clash Face-Off Intro; in a match: **Initiate Expansion** → **Yes, Expand!**. Status: Browser (archive mount + skip; bot match reached the face-off step).
- **Domain Expansion** (4 domains) — hand seal, charge, release, landmark. Where: `/cutscenes` → Domain Expansion; in a match on the biggest stat win or signature stat after expansion. Status: Browser (archive mount + skip; in-match trigger not re-checked this round).
- **Winner Reveal** (3 variants) — winner on a moonlit dais with halo, banners, gold flakes. Where: `/cutscenes` → Winner Reveal; in a match before the final report. Status: Browser (archive mount + skip; in-match trigger not re-checked this round).
- **Site-to-Game Intro** (3 variants) — torii tunnel to blood moon, lands on the hero. Where: `/cutscenes` → Site-to-Game Intro; or `/` → **Start Playing**. Status: Browser (archive and Home start both checked; skip works).
- **Barrier Phase** — ofuda curtain, burning names, title **COMMENCE SEALING**. Where: `/cutscenes` → Phase Transitions → Barrier Phase; match start (bans are about to open). Status: Browser (archive full close; bot Standard match).
- **Draft Phase** — three draft slots lock, Yuji walks in, title **COMMENCE DRAFTING**. Where: `/cutscenes` → Phase Transitions → Draft Phase; after bans in Standard local, bot, and online rooms. Status: Browser (archive full close; bot Standard; online Draft Round 5).
- **Lottery Phase** — weighted wheel, ball drop, title **CURSED LOTTERY**. Where: `/cutscenes` → Phase Transitions → Lottery Phase; after bans in Cursed Lottery rooms. Status: Browser (archive full close; live two-client online Lottery, Round 6).

## Online path

- **Waiting note** — top bar shows `Waiting for opponent intro…` while the local player's clock is held and the opponent is still watching the intro. Status: Browser (live Lottery room: waiting client saw the note and `00:30`; the note cleared the moment the intro closed).
- **Held 30s clock** — turn clock stays at `00:30` until both players finish or skip the intro; release broadcast sets held=false before the first tick. Where: online Draft and Cursed Lottery. Status: Browser (Lottery live Round 6; Draft live Round 5) and Test only (`turnClock` tests).
- **Slow-client heartbeat** — a mounted intro sends `introAlive` every 2.5s; the server extends the fallback window up to a 45s cap. Status: Browser (live Lottery: `00:30` and note still held at 18.3s while the other player was still in the intro; at 24.9s the intro closed with the clock at `00:30` and the note cleared; `00:29` 1.4s later) and Test only.
- **Silent/old-client fallback** — after 12s with no heartbeat from any pending client, or at the 45s cap, the clock starts and the note clears. Status: Browser (live Lottery with intro messages blocked: note + `00:30` at 8.5s; note gone and `00:29` by 13.0s) and Test only.
- **Gate cleanup and lockout** — last pending player disconnect, host reset, and both players accepting a new round clear the gate; draft picks are ignored while held. Status: Test only (`turnClock` tests, including reset and new-round cases).

## Audio

- **Cue system** — eight synthesized cues (charge, whoosh, lock, hit, impact, tick, title, resolve) on a lazy synth chunk (~3.8 kB), output node disconnected on end. Where: all 3D cutscenes after unmuting on `/cutscenes`. Status: Browser in Chromium (Round 5: unmute primed one running context on the first tap and cues played); Firefox headless partial (unmute called `resume()`, cues created 5 oscillators, but the context stayed `suspended` because this sandbox has no audio device).
- **Mute + volume control** — button and slider in the `/cutscenes` header; saved in localStorage; default volume 60%; master gain 0.8. Where: `/cutscenes` header. Status: Browser (Chromium and Firefox toggle works; reduced motion locks it).
- **Quiet levels and fail-safe** — every cue recipe is short and low level; zero level is silent; recorded clip overrides work; missing Web Audio fails silently. Status: Test only (`cutsceneAudio` tests).
- **Real speaker loudness and audio resume** — actual sound on iPhone/Safari, Android, and desktop Firefox with speakers. Status: Not checked (real device needed).

## Fallback and reduced motion

- **No WebGL** — 3D cutscenes are skipped; legacy TransitionFX and ClashRow flow runs; no Three.js chunks load. Where: `/cutscenes` shows no Play buttons; matches still draft. Status: Browser (Chromium with WebGL off reached banning earlier; headless Firefox has no WebGL and `/cutscenes` loaded cleanly).
- **Reduced motion** — `prefers-reduced-motion: reduce` disables 3D cutscenes, uses the legacy match flow, and mutes all cutscene sound. Where: match paths and `/cutscenes` header. Status: Browser (Chromium match fallback reached banning earlier; `/cutscenes` control now shows **Sound cues locked** and is disabled).
- **Chunk stall or render error** — phase transition falls back to the legacy overlay after 7s; cutscene loader falls back after 6s; error boundary skips to the next step. Status: Not checked (not forced in a browser).
- **Online intro never finishes** — 12s with no heartbeat from any pending client, or the 45s cap, starts the clock and clears the note. Where: online Draft and Cursed Lottery. Status: Browser (live Lottery, see Online path).

## Safety rules

- **A cutscene never blocks a match** — skip works at any time; watchdog and fallback cover stalls; bot match reached the final report and `[ Play Again ]` with no console errors. Status: Browser (bot match: 12 human picks + 12 bot turns, both phase transitions, convergence overlay, face-off, compare, final report).
- **No white flash, jump, or cut title on close** — gentle fade to the page below; title rects stable; same title text through the fade. Status: Browser (Barrier, Draft, Lottery last-600 ms frames).
- **Held clock cannot lose time on a slow device** — 30s clock waits for both intros; heartbeat extends; 12s silence fallback; 45s hard cap; note clears with the clock. Status: Browser (live two-client Lottery) and Test only.
- **Picks are locked during the intro** — draft picks sent while the intro is pending are ignored. Status: Test only.
- **Sound is phone-safe and controllable** — low gain, mute button, volume slider, silence under reduced motion, no audio files to load. Status: Test only (levels and tests); real speaker check Not checked.
- **Bundle safety** — Three.js and the synth stay out of the main bundle. Where: build output (`dist/assets`). Status: Test only (build check).

## Browser and device checks

- **Headless Chromium** — archive, all cutscenes, 3 phase transitions, bot match, two-client online Draft/Lottery, reduced motion, last-600 ms close recording. Status: Browser (zero page or console errors in the runs above).
- **Headless Firefox (Linux)** — `/cutscenes` loads with zero console errors; audio controls toggle; unmute calls `resume()`; synth cues build 5 oscillators. No WebGL in this headless Firefox, so 3D cutscenes could not run. Status: Browser (partial).
- **Safari / WebKit and real phones** — WebKit headless could not start in this sandbox (`Could not create EGL display`); no real Safari, iPhone, or Android run. Status: Not checked (real device needed).
