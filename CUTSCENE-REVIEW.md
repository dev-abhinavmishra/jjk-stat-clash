# Cutscene Review — Round 9

Branch `freebuff/abe49b1a209a0c470556a554` (Round 9; parent Round 8 `9d44c80`). Covers all cutscenes, phase transitions, camera review, merge readiness, online, audio, fallback, reduced motion and safety.

**Status key:** **Browser** = headless Chromium unless named. **Test only** = unit/build check. **Not checked** = unverified; check it yourself.

**Where to look:** `/cutscenes` (all cutscenes, 3 phase options, sound control) · `/` → **Start Playing** (Site Intro) · `/play/local`, `/play/bot`, `/play/multiplayer/draft/:roomId`.

**Still weak:** real Safari, iPhone, Android, GPU and speakers untested. Camera review used archive screencast frames + camera code; after the fixes, only the Black Flash hold (desktop + 390×844) and Lottery drop/hold were re-shot on the built preview — the other fixed moves were checked by boundary formulas, not re-captured. Full-frame captures were 960×540 (plus 390×844 holds), not every aspect/refresh rate. Merge is a dry run only: `three` 0.188 + clash duel was not merged or played; the `/clash-duel` conflict list is in `MERGE-NOTES.md`. The main `index` bundle is unchanged (helpers were already separate chunks); ordinary play now loads the new 2.4 kB `CutsceneLoaderGate` (needed to show the loading panel while `CutsceneLoader` downloads) and the 0.5 kB `CutsceneBoundary`. The pending-download panels for `CursedConvergenceTransition`, plus the `HomeDomainOverlay`/`VictoryAmbient` rejection catches, are code-only (not browser-exercised). WPE WebKit is not Safari/iOS; Firefox has no WebGL here.

## Bundle numbers

Round 9 build, raw / gzip kB. Gzip = zlib level 9; Vite report differs slightly.

| Item                      | Before helper split      | After helper split (final)                       |
| ------------------------- | ------------------------ | ------------------------------------------------ |
| Main `index`              | 376.7 / 121.8            | 376.7 / 121.8                                    |
| `TransitionFX`            | 6.2 / 2.2                | 4.0 / 1.5 (lazy only)                            |
| `CutsceneLoader`          | 2.7 / 1.3                | 1.7 / 0.9 (lazy only)                            |
| `CutsceneLoaderGate`      | —                        | 2.4 / 1.2 (pending-download gate)                |
| `timings`                 | 1.7 / 0.7                | no separate chunk (inlined in lazy phase chunks) |
| `Home` page chunk         | 20.6 / 5.6               | 16.3 / 4.6                                       |
| `LocalDraft` / `BotDraft` | 41.8 / 10.5 · 32.4 / 9.4 | 42.3 / 10.7 · 32.9 / 9.7                         |
| `Cutscenes` page chunk    | 15.8 / 5.8               | 15.8 / 5.9                                       |

- Ordinary play `/`, `/play/local`, `/play/bot`, `/play/multiplayer`, `/cutscenes` **Browser** on the built preview: none request `TransitionFX`, `CutsceneLoader`, `timings`, `VictoryAmbient`, `HomeDomainOverlay`, `PhaseTransitionLegacy`, `CursedConvergenceTransition`, `PhaseTransitionCutscene`, `PhaseScene` or `three`. Home, draft pages and `/cutscenes` load `CutsceneLoaderGate` (draft pages via the shared Comparison component). Net ordinary JS: Home 29.5 → 18.7 kB raw, `LocalDraft` 52.4 → 44.7 kB raw, `BotDraft` 43.0 → 35.3 kB raw, `/cutscenes` 18.5 → 18.2 kB raw.
- New lazy chunks: `HomeDomainOverlay` 4.8 / 1.7 · `PhaseTransitionLegacy` 6.4 / 2.1 · `CursedConvergenceTransition` 10.0 / 3.3 · `VictoryAmbient` 2.3 / 1.0.
- Phase entry `PhaseTransitionCutscene`: 12.2 / 3.9 (overlay + timings, no Three import) · Phase 3D `PhaseScene`: 24.9 / 9.8 · Phase CSS 17.8 / 4.0.
- Archive cutscene chunks: Black Flash 50.1 / 17.2 · Domain 19.0 / 7.6 · Faceoff 11.3 / 4.6 · Winner 11.0 / 4.5 · Site Intro 9.1 / 4.0. Shared: `glb` 50.4 / 15.5 · `SpeedLines` 12.0 / 4.8 · `motion` 8.3 / 3.0 · `audio` 2.4 / 1.1 · `synth` 3.8 / 1.4. Three.js two chunks 633.2 / 159.3. Main CSS 151.5 / 18.6.

**Round 9 helper-resolution checks (built preview, Chromium)**

- `/cutscenes` ordinary load: `CutsceneLoaderGate` only; zero `TransitionFX`, `CutsceneLoader`, `timings` or cutscene chunks. Clicking Play for a Faceoff with `CutsceneLoader` delayed 5s showed the gate panel in 77ms; Space skipped in 89ms, stayed in archive. With `CutsceneLoader` stalled 9s, the panel auto-closed at 6345ms, stayed in archive.
- Home reduced motion: zero named helpers before click; **Start Playing** requested `HomeDomainOverlay` + `TransitionFX` only.
- Bot draft normal mode with `PhaseTransitionCutscene` delayed 5s: trigger requested only the phase entry; `[data-testid="phase-loading"]` appeared in 78ms; tap skipped in 228ms, then `PhaseTransitionLegacy` + `TransitionFX` loaded and the legacy `REJECTION PHASE` overlay showed.
- Bot draft reduced motion, choosing Standard with `PhaseTransitionLegacy` delayed 5s: `[data-testid="phase-loading"]` appeared in 72ms; tap skipped in 275ms and reached the Ban Phase sealing UI. Without delay, `PhaseTransitionLegacy` + `TransitionFX` were requested at transition start.
- The new pending panel for lazy `CursedConvergenceTransition` (in the three draft pages) and the rejection catches for `HomeDomainOverlay`/`VictoryAmbient` were not browser-exercised.

## Round 9 camera review

Method: captured screencast frames from `/cutscenes` for Barrier, Draft (exact beat timestamps via MutationObserver), Lottery, Black Flash (1 and 5 hits), Faceoff (3 variants), Domain (4 variants), Winner (3 variants) and Site Intro (3 variants); reviewed contact sheets, full frames and camera code. All camera moves checked; hard cuts in Faceoff and Black Flash action beats were judged deliberate.

**Fixed**

- **Black Flash hero hold:** Yuji was centred behind the giant "BLACK FLASH" title (face hidden by the wordmark). Reframed the hero camera to put him right of the title (`camTarget` → (-2.35, 1.5, 0.72), push 8.6 → 7.5). **Browser** built preview 960×540 and 390×844: face and body clear of the title, title still fully in view. Todo overlaps behind Yuji as in the original staging.
- **Draft:** lock-1 FOV now eases 38.5 → 37.2 (was ending at 38.5 then popping to 37.0/37.2); roll is continuous from shuffle through lock-1, lock-2 and lock-3; lock-3 FOV eases 37.2 → 29 over 0.22s (was an 8.2° one-frame snap); lock-3 shake decays into the walk base (0.008) instead of stepping from 0.01–0.13; hold target lerps and the walk pulse decays instead of popping from ~0.041 to 0.006 shake. **Test only** (boundary math/code).
- **Lottery:** spin → drop camera now lerps from the spin-orbit end pose instead of cutting sideways; impact → result roll decays to 0; result shake continues from the impact end (0.144) instead of dropping to 0.02; hold target lerps (-0.65 → -0.85 x); hold shake ramps from 0. **Browser** drop/hold re-shot on built preview: wheel move reads smooth, Todo face and title in view during result/hold.
- **Barrier:** burn roll and shake continue from the impact end (roll ±0.018, shake 0.132) and decay; hold target lerps and shake ramps from 0; Todo is intentionally hidden by the ofuda, title clears it. **Test only** after formula fix; frame review showed face/title framing OK in charge and hold.
- **Site Intro:** arrival FOV starts at flight end 37.5 → 36.4, roll moves from flight end (~-0.008) → 0.01, shake ends 0.02; hold FOV 36.4 → 36, roll → 0, shake 0.02 → 0.006. **Test only**.
- **Winner:** burst target/FOV/roll ease from the intro pose; reveal target/FOV/roll/shake ease from the burst end; hold target lerps and FOV eases 36 → 35.4. **Test only**.
- **Domain:** release FOV starts at intro end 33.4 (was 34); release roll eases in/out, release shake ends 0.022 matching the domain shot; settle FOV eases `wideFov` → `wideFov - 1.4` over 0.6s and shake starts at 0.0132. **Test only**.
- **Faceoff:** all three variants reviewed; close-ups keep faces centred/visible, cuts at 1.25/2.15/3.05/3.75s are deliberate shot changes. No change.

**Reviewed, unchanged:** Barrier charge/curtain/hold framing, Seal title over ofuda, Draft slot/hero framing, Domain four hold shots (face visible, small by design), Winner hold, Site Intro hold, Black Flash close-ups/action cuts.

## Merge readiness dry run

Fetched `origin/assets/clash-duel-gojo-sukuna` (`db68e1b`), ran `git merge --no-commit --no-ff FETCH_HEAD` on throwaway local branch `tmp-merge-dry-r9` from `f20af95`; merge base `dd4eb83`. **7 conflicts:** `CREDITS.md`, `public/cutscene-assets/CREDITS.md`, `public/cutscene-assets/README.md`, `public/cutscene-assets/viewer.js` (all add/add), `package.json`, `package-lock.json`, `src/App.tsx`. Throwaway branch aborted/deleted; our branch clean. Per-file resolution and order: `MERGE-NOTES.md`. Auto-merged: `CursedConvergenceTransition.tsx` (their `ClashDuelGate` wrapper; our draft pages lazy-load it), plus `gojo.glb`/`sukuna.glb` and identical kit assets. No merge performed.

## Round 8 checks (Chromium, console + network logs)

Normal flows: zero app console errors, zero page errors, zero failed app chunk requests. Preview host adds external `_vercel/insights/script.js` noise (404, sometimes `ERR_ABORTED`); ignored as hosting, not app. Round 9: one 404 noise entry on ordinary routes; zero page errors; intentional delayed chunks stayed pending and were aborted by navigation only.

**Stalled loading panels**

- Phase entry stalled: tap 54ms, Space 74ms, Esc 82ms to legacy (panel gone). Round 9 Phase entry + legacy after tap: 78ms to panel, 228ms to fallback. With the legacy chunk itself delayed 5s on reduced motion: phase panel 72ms, tap 275ms to Ban Phase.
- Archive Faceoff stalled: tap 61ms, Space 70ms, Esc 90ms to close panel. Round 9 with lazy `CutsceneLoader` delayed 5s: gate panel 77ms, Space 89ms; stalled 9s: auto-skip 6345ms, archive intact.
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
- **Reduced motion** Home: skipped 3D, legacy timer, `/play`; no cutscene/Three chunk. Round 9 Home reduced motion requested `HomeDomainOverlay` + `TransitionFX` only on Start.
- **Reduced motion** local Standard Protocol: legacy overlay in 0.39s, no `.cs-root`/loader, reached Ban Phase; zero app errors/failed requests.

**Phase series polish**

- Same ink (`#fff8ec` fill, warm cream, `#050207` dark), serif 900 kanji, offset treatment on titles, marks, crests and slots. Chip row on all three; Draft gets opening burst. One dark ink base for scrims/tickers.
- Distinct: Barrier curtain-led, Draft left-aligned with slots, Lottery wheel-led.
- Camera: opening FOV 41, roll -0.035; main/lock-3 impact ~29 FOV + 0.24 shake; hold FOV 36. Draft slots 1-2 keep closer framing (38.5 / 37.2). Draft opening lands on lock-1 camera; lock 3 uses shared close-lens impact + pull-back.
- 360×640 and 1440×900: titles, kanji, chips, names, tickers and slots in view; zero steady clipping; no horizontal overflow.

## Cutscene engine

- **Shared 3D stage + GLB fade** — all six cutscenes. **Browser** — Round 7 mounted/skipped four in-match cutscenes + three phases on `/cutscenes`; WPE WebKit mounted Phase and Black Flash with software GL. Round 8 archive phases passed; Round 9 archive Black Flash (5 hits) and Lottery mounted on built preview.
- **Skip controls** — click/tap, Space, Esc; loading panels too. **Browser** — Round 7 archive/local skips + timeout paths; Round 8 all 6 stalled-panel skips and close fade passed; Round 9 gate/panel skips: archive loader-pending Space 89ms, loader auto-skip 6345ms, phase legacy-pending tap 275ms, phase-entry tap 228ms.
- **Safety watchdog** — auto-close `max(6.5s, duration × 2.6 + 4s)`; phase fallback 7s; loader 6s; `CutsceneLoaderGate` 6s; legacy/convergence pending panels 6.5s; phase swap safety now fixed 6.5s after mount (was beat + 1.8s; earliest beat was 2.25s → 4.05s). **Test only** for the new timeout values except the gate's 6.3s auto-skip; Round 7 forced Draft watchdog fired at ~22.9s and closed cleanly; Round 8 runs closed/skipped cleanly.
- **Chunk failure** — stalled/failed lazy chunks recover in the tested paths; **Browser** — Round 7 stalled/aborted Phase, Faceoff and Domain recovered with no stuck overlay/black frame; runtime draw failures closed archive Phase in 41ms, Black Flash in 56ms, match Phase fell back to legacy. Round 8 stalled skips, `PhaseScene` abort passed; Round 9 loader-pending and legacy-pending panels passed; the `CursedConvergenceTransition` pending panel and `HomeDomainOverlay`/`VictoryAmbient` rejection catches are code-only.
- **Clean close fade** — 0.4s fade, small brightness lift, no white pump. **Browser** — Round 6 frames; Rounds 7–8 closes/skips clean; late 3D resolve during fade still closed.
- **Three.js outside main bundle** — **Browser + Test only** — main entry has no `WebGLRenderer`; phase entry (12.2 kB with inlined timings) has no Three import; Three loads after overlay paint.
- **Lazy helpers** — `TransitionFX`, `CutsceneLoader`, `timings`, legacy/convergence overlays resolve only when a transition or cutscene starts; `CutsceneLoaderGate` (2.4 kB) stays in ordinary play to show the loading panel while `CutsceneLoader` downloads. **Browser** — Round 9 built preview: ordinary routes request none of the named helpers; archive play, Home reduced-motion start, phase entry + tap fallback, legacy-pending start, and draft reduced-motion start resolve the expected chunks. `VictoryAmbient` is a separate lazy chunk for the finished Comparison panel (not requested on ordinary `/play/*`); its finished-panel mount was not exercised in Round 9.

## Cutscenes

- **Black Flash** (1–5 hits) — **Browser** — Round 7 archive mount/skip; WPE WebKit with blocked audio; context loss closed in 265ms. Round 9 hold reframed: Yuji clear of the title on desktop and mobile. **Not checked** after reframe: 1-hit, intermediate frames, WPE.
- **Clash Face-Off Intro** (3 matchups) — **Browser** — Round 7 local match at 360/1440: plates and names in view, long names fit; chunk abort/stall resumed compare rows. Round 9 frame review all 3 variants: faces centred; no camera change.
- **Domain Expansion** (4 domains) — **Browser** — Round 7 local saved-draft match 360/1440: `Chimera Shadow Garden` by `SHADOW SORCERER` ran 5.29/5.38s, no steady clipping, abort resumed rows and reached report. Round 9 frame review all 4: faces visible in hold (wide by design), no text collision; boundary fixes **Test only**.
- **Winner Reveal** (3 variants) — **Browser** — Round 7 local match 360: `THE GREAT SORCERER` + score in view for 2.67s; archive variants passed. Round 9 frame review; camera continuity fixes **Test only**.
- **Site-to-Game Intro** (3 variants) — **Browser** — Round 6 archive/Home; Round 8 Start Playing passed. Round 9 frame review; camera continuity fixes **Test only**.
- **Barrier Phase** — ofuda curtain, burning names, **COMMENCE SEALING**. **Browser** — Round 7 360/1440: title ~3.2s, names in view, no clipping; abort/context loss fell back. Round 8 polish, abort fallback and online passed. Round 9 frame review; roll/shake fixes **Test only**.
- **Draft Phase** — three slots lock, Yuji walks in, **COMMENCE DRAFTING**. **Browser** — Round 7 title 2.9s, ticker wraps, slot labels fit. Round 8 polish, online Draft, held clock and failed-chunk fallback passed. Round 9 frame review; lock/FOV/roll/shake fixes **Test only**.
- **Lottery Phase** — wheel, ball drop, **CURSED LOTTERY**. **Browser** — Round 7 360/1440: no title/name clipping, names wrap. Round 8 polish, deferred attach and online Lottery passed. Round 9 built preview drop/hold re-shot: smooth spin→drop, faces/title clear.

## Width and timing

- **Phase titles/names** — 360×640 + 1440×900. **Browser** — Round 7 steady-state zero clipping, title holds ~3.2/2.9/3.1s; long local names fit at 360. Round 8 zero clipping, no overflow at both sizes.
- **Four in-match moments** — 360×640 + 1440×900. **Browser** — Round 7 archive/local match: zero steady-state clipping; longest tested name 18 chars; inputs capped at 24; 23/24-char names shrink to 10px in Barrier and fit at 360.
- **Black Flash hold 390×844** — **Browser** Round 9 built preview: title and Yuji face/body in view; no steady clipping.

## Online path

- **Waiting note** — `Waiting for opponent intro…` while local clock is held. **Browser** — Round 6 Lottery; Round 8 Draft + Lottery showed, stayed while other client held it, cleared after both done. Round 9 pages changed only lazy wrapper imports; not re-run online.
- **Held 30s clock** — stays `00:30` until both finish/skip; release before first tick. **Browser** — Round 8 Draft + Lottery held `00:30`, then `00:28`. Also **Test only** (`turnClock`).
- **Slow-client heartbeat** — `introAlive` every 2.5s, 45s cap. **Browser** — Round 6 Lottery held to 18.3s; Round 8 held >4s past other client's finish. Also **Test only**.
- **Silent/old-client fallback** — 12s silence or 45s cap starts clock. **Browser** — Round 6 Lottery with messages blocked: note cleared, `00:29` by 13.0s; server unchanged. Also **Test only**. Gate cleanup/lockout: **Test only**.

## Audio and fallback

- **Cues** — 8 synthesized cues, lazy synth (~3.8 kB). **Browser** — Round 5 Chromium unmute; Round 7 failed chunks added zero cues; guard tests pass. WPE had no audio device (`InvalidStateError`) but stayed clean. Real speakers **Not checked**.
- **Mute + volume** — `/cutscenes` header, localStorage, 60% default, master 0.8. **Browser** — Chromium/Firefox toggle; reduced motion locks button + slider (Round 8 rechecked).
- **Quiet levels + fail-safe** — short low levels; zero silent; missing Web Audio silent. **Test only** — `cutsceneAudio` tests cover throwing AudioContext; Chromium/WPE throwing-audio override clean. Real speaker loudness + Safari/iPhone resume **Not checked**.
- **No WebGL** — legacy flow, no Three chunks, archive Play disabled. **Browser** — Round 7 Chromium + WPE WebKit WebGL null: all 6 archive Play buttons disabled; Standard Protocol reached Banning via legacy, zero errors. Round 9 legacy path lazy-loads at transition start.
- **Reduced motion** — no 3D cutscenes, legacy match flow, sound muted. **Browser** — Round 6 local match; Round 8 Home, `/cutscenes` control, local Standard Protocol passed; Round 9 Home and BotDraft transition-start helper loads checked.
- **Online intro never finishes** — 12s silence/45s cap starts clock. **Browser** — Round 6 Lottery blocked-message run; server unchanged. Also **Test only**.

## Safety rules

- **A cutscene never blocks a match** — **Browser** — Round 7 local saved-draft match reached final report; Play Again → Confirm returned to `/play/local` mode select. Round 8 online Draft/Lottery, failed-chunk client reached Drafting; local `PhaseScene` abort reached Ban Phase. Round 9 fallback paths loaded and showed legacy; delayed legacy panel skipped to Ban Phase; archive loader stall auto-skipped back to archive. Full matches not re-run in Round 9.
- **No white flash, jump or cut title on close** — **Browser** — Round 6 last-600ms frames; Rounds 7–8 closes/skips clean; late 3D attach no longer pops the Lottery wheel.

## Browsers and devices

- **Headless Chromium** — **Browser** — Round 7 zero stuck overlays/error panels/black frames; Round 8 attached console + network logs to all flows: zero app errors, zero failed app chunk requests in normal flows. Round 9 built preview: ordinary routes, helper-start checks and delayed loader/legacy panels zero page errors; only external preview-host 404 noise.
- **Headless WebKit (WPE + llvmpipe)** — software GL only. **Browser** — Round 7: WebGL 2.0 reported; `/cutscenes` loaded; phase mounted/closed; zero app errors (6 TLS/font/GTM/vercel noise entries); audio failed safely; WebGL-off and throwing-audio clean; 360px Domain step 3 not reached in 18s. **Not Safari/iOS.** Round 9 not run on WPE.
- **Headless Firefox (Linux)** — **Browser (partial)** — Round 6: `/cutscenes` zero errors, audio controls toggle, synth cues build 5 oscillators. No WebGL, so 3D could not run. Round 9 not run on Firefox.
- **Real Safari / iPhone / Android / GPU / speakers** — **Not checked** — speaker loudness and Safari/iPhone audio resume unverified. WPE is not Safari/iOS.
