# Cutscene Review — Round 14 + Round 13 (real merge) + Round 12 history

Branch `final-check-animations`: Round 13 real merge of Round 12 `76a3558` and `assets/clash-duel-gojo-sukuna` `6319d57` (7 conflicts resolved per `MERGE-NOTES.md`). `three` stays at 0.188.0 and works; 0.170 was not rebuilt or tested. `main` is untouched and nothing was deployed; only `final-check-animations` was pushed. Round 12 history follows from `## Round 12 history` onward.

**Status key:** **Browser** = headless Chromium unless named. **Test only** = unit/build check. **Not checked** = unverified; check it yourself.

**Where to look:** `/clash-duel` (duel preview) · `/cutscenes` (all cutscenes, 3 phase options, sound control) · `/` → **Start Playing** (Site Intro) · `/play/local`, `/play/bot`, `/play/multiplayer/draft/:roomId`. Round 13 video: [merged-phase-transition-and-full-duel-960x540.mp4](docs/cutscene-review/round13/merged-phase-transition-and-full-duel-960x540.mp4).

**Round 14 (same branch at `bd0c28b`, built preview, 1280×900, software WebGL, headless Chromium):** full continuous `/play/local` and `/play/bot` matches ran draft -> gate -> duel natural end (no skip) -> compare -> expansion/winner -> Play Again. Gate `playing` lasted 167.42s local and 162.31s bot (170.71s / 164.67s from mount); 0 page errors and 0 console errors in both. Reduced motion (`prefers-reduced-motion: reduce`) and WebGL forced off on `/play/local` both used legacy transitions and the legacy `CURSED CONVERGENCE` clash overlay (0.59s / 0.62s to legacy, compare 5.2s later), with 0 duel/Three chunks and 0 errors; WebGL-off `/clash-duel?autoplay=1` shows `Skipped by guard`, and `/cutscenes` disables all 6 Play buttons. Box-by-box status (41 PROVEN, 28 NOT PROVEN) and evidence are in `FINAL-CHECK.md`.

**Round 13 still weak (history; local natural gate and bot runs are now covered in Round 14):** real Safari, iPhone, Android, GPU and speakers untested; all duel runtime and capture numbers are software WebGL only. The Round 13 video is silent, 30fps resampled from a ~3.5–6fps CDP screencast, wall-paced (37.2s timeline stretched to ~161.6s active capture; 2:49 total = 169.3s, from 7.17s transition + ~161.6s duel capture + 3.2s end-card hold minus ~2.5s of boundary cuts/clamped frame durations), and covers Barrier plus the full duel only. The online smoke run skipped the 37.2s duel after both gates reached `playing`; the full natural run to the winner was done on `/clash-duel`. `/play/local` full draft reached the gate and skipped it, not a full natural match. Online bans/picks were sent over each page's socket, not clicked through dropdowns, on local PartyKit bridged through a test-only same-origin proxy that also rewrites the baked PartyKit host in transit (source and dist files on disk unchanged). Duel open limits (99 calls at 23.2, fixed lock grip, fixed rise-switch times, low-poly skull/bones, no device fps) stay as in `CLASH-DUEL-REVIEW.md` and `FINAL-CHECK.md`. The other agent's later backend commits are not pulled yet.

## Round 13 checks (merged branch, built preview)

- **Merge** — branch `final-check-animations` created from `76a3558`; merged `assets/clash-duel-gojo-sukuna` at `6319d57` (`6319d576b8a302dc60812980d5cada3d5c1623b5`), merge commit is the tip of this branch (not on `main`; pushed `final-check-animations` only). 7 conflicts resolved per `MERGE-NOTES.md`: credits/README theirs, root + public CREDITS identical, `viewer.js` ours, `package.json` / `package-lock.json` ours then `npm install --package-lock-only`; `src/App.tsx` keeps both lazy routes `/cutscenes` and `/clash-duel`. Auto-merged `CursedConvergenceTransition.tsx` wraps `ClashDuelGate` with `LegacyCursedConvergence` fallback; draft pages keep lazy + Suspense.
- **Toolchain** — `three` 0.188.0 and `@types/three` 0.188.0 in `package.json`, lock file and `node_modules`. The duel was written against 0.170; 0.188.0 loaded the GLBs, compiled shaders and played all beats to the winner, so the 0.170 fallback was not needed and not tested. `npx tsc --noEmit` 0 errors; `npx vitest run` 21/21 in 4 files; `npm run build` 0 errors (6.89s final build). Main entry has no `WebGLRenderer`; only `three.module` / `three.core` contain it. `CursedConvergenceTransition` (12.9 kB) holds the `ClashDuelGate` label; `/clash-duel` is lazy.
- **`/clash-duel` on 0.188.0 (built preview)** — `/clash-duel?autoplay=1&quality=auto` at 960×540 mounted `.clash-duel-root` + `canvas.cd-gl`, `lite=true`; seek checks at 11.4 (lock), 22.3 (Domain) and 34.2 (finish) rendered with 0 page errors and empty `programs()` failed list; sampled frames show the lock grip, Domain and final blow. Natural run at 960×540 (`?quality=auto&t=0`, Play) reached `done` at t=37.2 after 617 captured frames over ~161.6s active wall (~3.8fps), `lite=true`, all 12 beats in order, 0 page errors; end card `THE CLASH ENDS / 勝者 五条 悟 — the duel finished` appeared and held.
- **Local `/play/local` full draft (built preview, 1280×900)** — Standard Protocol → Barrier phase cutscene played to Ban phase → sealed Riko Amanai, Misato Kuroi, Yu Haibara, Junpei Yoshino (4/4) → Begin Draft → Drafting phase cutscene played → filled 12/13 required slots per player (Binding Vow optional) → Finish Draft → `[data-clash-duel-gate]` reached `playing` with `.clash-duel-root` + canvas and `SKIP ESC` visible; DOM Skip closed the gate and the compare rows + `INITIATE EXPANSION` returned. 0 page errors. The 37.2s duel was not run to natural end in this local flow (full natural run done on `/clash-duel`).
- **Online draft clash (built preview + local PartyKit, 1280×900)** — test harness only: a same-origin proxy on port 3000 served the built `dist` and forwarded `/parties` WebSockets to local PartyKit on 1999, rewriting the baked PartyKit host in the JS response; source/dist files were not changed. Two Chromium pages: host created room `O2RQ8R`, guest opened the room URL; host clicked Initiate Clash; Banning phase reached; bans submitted over each page's socket (`charles`/`reggie`, `hazenoki`/`remi`); both Draft overlays appeared and were skipped; `introDone` sent; 12 picks per player sent over each page's own WebSocket on alternating turns; both reached `Draft Complete`; guest then host clicked `Clash!`; both gates went `loading → playing` (aria-label `Gojo vs Sukuna clash duel`, canvas mounted; [online-built-clash-duel-playing.jpg](docs/cutscene-review/round13/online-built-clash-duel-playing.jpg)); host DOM click on `.cd-skip-btn` closed both gates and both reached comparison (`INITIATE EXPANSION`, phase `comparing`). 0 page errors and no app console errors; the 37.2s duel was skipped in this online run.
- **Video (Round 13)** — [merged-phase-transition-and-full-duel-960x540.mp4](docs/cutscene-review/round13/merged-phase-transition-and-full-duel-960x540.mp4): H.264 yuv420p, 960×540, 30fps, 2:49, ~22 MB, silent. Starts with the archive Barrier phase transition (loader and archive frames trimmed; 7.17s) and then the full duel from `/clash-duel?quality=auto&t=0` (12 beats, t=0→37.2, end card held 3.2s). Recorded from the built preview in four pause/resume segments because software WebGL runs the 37.2s timeline at ~0.23× and the tool call limit is 115s; segment boundaries were joined with no skipped timeline frames. Frame pacing uses capture timestamps (clamped 0.01–0.5s; boundary cuts 0.05s). Decoded samples confirm Barrier, faceoff/lock, Domain (Malevolent Shrine), Purple, finish, winner wide and end card; 0 capture page errors.
- **Ordinary routes on the merged built preview** — request logs at 960×540: `/` loaded only its route chunks + `CutsceneLoaderGate`; `/play/local` loaded its route chunks + `CutsceneLoaderGate` + `CutsceneBoundary` (plus regular `SystemProtocol`); `/cutscenes` loaded its route chunk + `CutsceneLoaderGate` + `audio`; none requested `ClashDuelPreview`, `CursedConvergenceTransition`, the lazy duel chunk, `three.*`, `GLTFLoader`, `styles`, `TransitionFX`, `PhaseTransitionCutscene`, `PhaseScene` or any archive cutscene chunk.
- **Merged bundle numbers (raw / gzip kB, zlib 9)** — main `index` 377.0 / 121.9 (Vite gzip 122.1; was 376.7 / 121.8), main CSS 151.8 / 18.7. Lazy helpers: `CutsceneLoaderGate` 2.4 / 1.2, `CutsceneLoader` 1.7 / 0.9, `CutsceneBoundary` 0.5 / 0.4, `TransitionFX` 4.0 / 1.5, `HomeDomainOverlay` 4.8 / 1.7, `VictoryAmbient` 2.3 / 1.0, `ClashDuelPreview` 5.7 / 2.4, `CursedConvergenceTransition` 12.9 / 4.4, `audio` 2.4 / 1.1, `synth` 3.8 / 1.4. Duel: lazy runtime `index-C-mNX32A.js` 141.2 / 48.4, `GLTFLoader` 47.2 / 14.1, duel CSS `styles` 11.7 / 3.0, `three.module` 366.7 / 89.1 + `three.core` 268.4 / 70.6 = 635.1 / 159.7. Phase: entry 12.3 / 3.9, `PhaseScene` 25.3 / 9.9, phase CSS 18.0 / 4.1, legacy 6.4 / 2.1. Archive: Black Flash 50.2 / 17.2 + CSS 19.8 / 4.9; Domain 19.0 / 7.6 + 6.4 / 1.7; Faceoff 11.4 / 4.6 + 6.0 / 1.7; Winner 11.0 / 4.5 + 6.1 / 1.7; Site Intro 9.1 / 4.0 + 5.9 / 1.6. Shared: `glb` 3.2 / 1.7 (loader split out as `GLTFLoader`), `SpeedLines` 12.0 / 4.8, `motion` 8.4 / 3.0.

## Round 12 history

**Round 12 still weak (history):** real Safari, iPhone, Android, GPU and speakers untested. Round 12 motion captures are silent, headless Chromium with software GL, 30fps output resampled from a ~20–47fps CDP screencast, and cover only Barrier, Draft, Lottery and Domain (Unlimited Void) at 960×540 and 390×844. Winner, Site Intro, Domain, Black Flash and Faceoff variants and intermediate action beats still have single-frame checks only; WPE and Firefox were not rerun. Phone fixes were checked with stills at 360×640, 390×844 and 430×932, plus the 390×844 motion clips; 360/430 motion was not recorded and Black Flash 1–4 hit holds were not re-shot. The Lottery result beat still contains the built-in brief impact invert/blackout flash (about 0.13s from the impact overlay's `InvertFrame`/flash), then cuts to the stable tableau; there is no camera pull-back and no Todo slide-in. Overlay checks used the local reduced-motion flow; post-rejection buttons were clicked on the built preview. Online proof used a throwaway uncommitted merge build (Round 10 head + duel `71e6586`) on Vite dev with local PartyKit and picks sent over each client's socket; the online gate was not rerun on `6319d57` before Round 13, and the 37.2s duel was skipped before its natural end.

## Round 12 bundle numbers (history)

Final Round 12 build (raw / gzip kB, gzip = zlib level 9; Vite report differs slightly). The table is kept as split history from Round 9; the bullets below give the final Round 12 numbers, including the phone CSS edits.

| Item                      | Before helper split      | After helper split (Round 9)                     |
| ------------------------- | ------------------------ | ------------------------------------------------ |
| Main `index`              | 376.7 / 121.8            | 376.7 / 121.8                                    |
| `TransitionFX`            | 6.2 / 2.2                | 4.0 / 1.5 (lazy only)                            |
| `CutsceneLoader`          | 2.7 / 1.3                | 1.7 / 0.9 (lazy only)                            |
| `CutsceneLoaderGate`      | —                        | 2.4 / 1.2 (pending-download gate)                |
| `timings`                 | 1.7 / 0.7                | no separate chunk (inlined in lazy phase chunks) |
| `Home` page chunk         | 20.6 / 5.6               | 16.3 / 4.6                                       |
| `LocalDraft` / `BotDraft` | 41.8 / 10.5 · 32.4 / 9.4 | 42.3 / 10.7 · 32.9 / 9.7                         |
| `Cutscenes` page chunk    | 15.8 / 5.8               | 15.8 / 5.9                                       |

- Ordinary play `/`, `/play/local`, `/play/bot`, `/play/multiplayer`, `/cutscenes` **Browser** on the built preview (Round 9 check; modules unchanged): none request `TransitionFX`, `CutsceneLoader`, `timings`, `VictoryAmbient`, `HomeDomainOverlay`, `PhaseTransitionLegacy`, `CursedConvergenceTransition`, `PhaseTransitionCutscene`, `PhaseScene` or `three`. Home, draft pages and `/cutscenes` load `CutsceneLoaderGate` (draft pages via the shared Comparison component). Net ordinary JS: Home 29.5 → 18.7 kB raw, `LocalDraft` 52.4 → 44.7 kB raw, `BotDraft` 43.0 → 35.3 kB raw, `/cutscenes` 18.5 → 18.2 kB raw.
- Final Round 12 build: main `index` 376.7 / 121.8 (Vite gzip report 122.0; main JS unchanged by the cutscene split) · main CSS 151.7 / 18.7.
- Final lazy helpers: `CutsceneLoaderGate` 2.4 / 1.2 · `CutsceneLoader` 1.7 / 0.9 · `CutsceneBoundary` 0.5 / 0.4 · `TransitionFX` 4.0 / 1.5 · `HomeDomainOverlay` 4.8 / 1.7 · `VictoryAmbient` 2.3 / 1.0 · `CursedConvergenceTransition` 10.0 / 3.3 · `audio` 2.4 / 1.1 · `synth` 3.8 / 1.4.
- Final phase chunks: `PhaseTransitionCutscene` entry 12.2 / 3.9 (overlay + timings, no Three import) · Phase 3D `PhaseScene` 25.2 / 9.9 · phase CSS 18.0 / 4.1 · `PhaseTransitionLegacy` 6.4 / 2.1.
- Final archive chunks (JS + CSS): Black Flash 50.1 / 17.2 + 19.8 / 4.9 · Domain 19.0 / 7.6 + 6.4 / 1.7 · Faceoff 11.3 / 4.6 + 6.0 / 1.7 · Winner 11.0 / 4.5 + 6.1 / 1.7 · Site Intro 9.0 / 4.0 + 5.9 / 1.6. Shared: `glb` 50.3 / 15.4 · `SpeedLines` 12.0 / 4.7 · `motion` 8.3 / 3.0.
- Final Three.js chunks: 366.7 / 89.1 + 266.6 / 70.2 = 633.3 / 159.3.

**Round 9 helper-resolution checks (built preview, Chromium)**

- `/cutscenes` ordinary load: `CutsceneLoaderGate` only; zero `TransitionFX`, `CutsceneLoader`, `timings` or cutscene chunks. Clicking Play for a Faceoff with `CutsceneLoader` delayed 5s showed the gate panel in 77ms; Space skipped in 89ms, stayed in archive. With `CutsceneLoader` stalled 9s, the panel auto-closed at 6345ms, stayed in archive.
- Home reduced motion: zero named helpers before click; **Start Playing** requested `HomeDomainOverlay` + `TransitionFX` only.
- Bot draft normal mode with `PhaseTransitionCutscene` delayed 5s: trigger requested only the phase entry; `[data-testid="phase-loading"]` appeared in 78ms; tap skipped in 228ms, then `PhaseTransitionLegacy` + `TransitionFX` loaded and the legacy `REJECTION PHASE` overlay showed.
- Bot draft reduced motion, choosing Standard with `PhaseTransitionLegacy` delayed 5s: `[data-testid="phase-loading"]` appeared in 72ms; tap skipped in 275ms and reached the Ban Phase sealing UI. Without delay, `PhaseTransitionLegacy` + `TransitionFX` were requested at transition start.
- Round 9 did not browser-exercise the pending panel for lazy `CursedConvergenceTransition` (in the three draft pages) or the rejection catches for `HomeDomainOverlay`/`VictoryAmbient`. Round 10 did all three; see Round 10 checks.

## Round 9 camera review

Method: captured screencast frames from `/cutscenes` for Barrier, Draft (exact beat timestamps via MutationObserver), Lottery, Black Flash (1 and 5 hits), Faceoff (3 variants), Domain (4 variants), Winner (3 variants) and Site Intro (3 variants); reviewed contact sheets, full frames and camera code. All camera moves checked; hard cuts in Faceoff and Black Flash action beats were judged deliberate.

**Fixed**

- **Black Flash hero hold:** Yuji was centred behind the giant "BLACK FLASH" title (face hidden by the wordmark). Reframed the hero camera to put him right of the title (`camTarget` → (-2.35, 1.5, 0.72), push 8.6 → 7.5). **Browser** built preview 960×540 and 390×844: face and body clear of the title, title still fully in view. Todo overlaps behind Yuji as in the original staging.
- **Draft:** lock-1 FOV now eases 38.5 → 37.2 (was ending at 38.5 then popping to 37.0/37.2); roll is continuous from shuffle through lock-1, lock-2 and lock-3; lock-3 FOV eases 37.2 → 29 over 0.22s (was an 8.2° one-frame snap); lock-3 shake decays into the walk base (0.008) instead of stepping from 0.01–0.13; hold target lerps and the walk pulse decays instead of popping from ~0.041 to 0.006 shake. Round 9 checked by boundary math/code; **Browser** re-shot in Round 10 (lock 1/2/3, walk, hold; see Round 10 checks).
- **Lottery:** spin → drop camera now lerps from the spin-orbit end pose instead of cutting sideways; impact → result roll decays to 0; result shake continues from the impact end (0.144) instead of dropping to 0.02; hold target lerps (-0.65 → -0.85 x); hold shake ramps from 0. **Browser** drop/hold re-shot on built preview: wheel move reads smooth, Todo face and title in view during result/hold. Round 10 re-shot spin/drop/result/hold at both sizes; see Round 10 checks.
- **Barrier:** burn roll and shake continue from the impact end (roll ±0.018, shake 0.132) and decay; hold target lerps and shake ramps from 0; Todo is intentionally hidden by the ofuda, title clears it. Round 9 checked by formulas and frame review (charge/hold framing OK); **Browser** re-shot in Round 10 (impact/burn/hold; see Round 10 checks).
- **Site Intro:** arrival FOV starts at flight end 37.5 → 36.4, roll moves from flight end (~-0.008) → 0.01, shake ends 0.02; hold FOV 36.4 → 36, roll → 0, shake 0.02 → 0.006. Round 9 checked by formulas; **Browser** re-shot in Round 10 (approach/arrival/hold; see Round 10 checks).
- **Winner:** burst target/FOV/roll ease from the intro pose; reveal target/FOV/roll/shake ease from the burst end; hold target lerps and FOV eases 36 → 35.4. Round 9 checked by formulas; **Browser** re-shot in Round 10 (burst/reveal/hold; see Round 10 checks).
- **Domain:** release FOV starts at intro end 33.4 (was 34); release roll eases in/out, release shake ends 0.022 matching the domain shot; settle FOV eases `wideFov` → `wideFov - 1.4` over 0.6s and shake starts at 0.0132. Round 9 checked by formulas; **Browser** re-shot in Round 10 (release/domain/settle, Unlimited Void; see Round 10 checks).
- **Faceoff:** all three variants reviewed; close-ups keep faces centred/visible, cuts at 1.25/2.15/3.05/3.75s are deliberate shot changes. No change.

**Reviewed, unchanged:** Barrier charge/curtain/hold framing, Seal title over ofuda, Draft slot/hero framing, Domain four hold shots (face visible, small by design), Winner hold, Site Intro hold, Black Flash close-ups/action cuts.

## Round 10 checks

Built preview: `vite preview` serving the final `dist` (same app code as Round 9 `abd607f`), headless Chromium. Camera screenshots used CDP `Page.captureScreenshot` at 960×540 and 390×844 from `/cutscenes` in the default options (Black Flash 5 hits). The camera capture pages did not attach console/pageerror listeners; the overlay checks below did and reported zero page errors, only hosting 404 noise and intentional aborted chunks. Camera lines describe framing only; boundary continuity stays with the Round 9 formula/code checks.

### Camera re-shoot (960×540 + 390×844)

Each line is from one frame per beat at both sizes on the default `/cutscenes` option. These stills check framing and visibility, not boundary continuity.

- **Draft lock 1 — Browser:** lock-1 frame shows all three slot frames large, slot 1 lit and the third card still landing. At both sizes the three slots, labels and cards stay fully in frame (no clipping).
- **Draft lock 2 — Browser:** frame shows slot 2 filled beside slot 1 while the 呪 card falls. Three slots readable at both sizes; nothing clipped.
- **Draft lock 3 — Browser:** close-lens impact frame shows the third slot with its card frame enlarged. Walk and hold frames (also captured) show Yuji fully in frame right of the title on 390×844 and 960×540; title clear at both sizes.
- **Lottery spin → drop → result — Browser:** spin frame shows the wheel tight with Yuji left (desktop); drop frame shows the closer wheel and `BALL DROP // 抽選中`. Result/hold frames show the wheel and `運命 CURSED LOTTERY` title centred. On 960×540 Todo stands fully visible at left; on 390×844 Todo sits at the left edge and is partly cropped (face visible) while the title stays clear.
- **Barrier — Browser:** impact frame is the inverted white/red 封 flash; burn and hold frames show the ofuda curtain with burned names, title `封印開始 COMMENCE SEALING` centred and vertical red name tags at the edges. Todo hidden by the ofuda as designed; no clipping at both sizes.
- **Site Intro — Browser:** approach frame shows the torii/moon flight; arrival frame shows the hero flare, and hold frame shows the hero centred with face clear; `開戦 / ENTER THE CLASH` is readable at both sizes (lower-left on desktop, bottom centre on 390×844). No clipping. Variant re-shot: Enter the Clash only; Build Your Sorcerer / The Clash Awaits not re-shot.
- **Winner Reveal — Browser:** burst frame shows 勝利 / VICTORY with the halo; reveal frame shows the champion with title at top and nameplate at bottom; hold frame keeps the champion centred and `YUJI ITADORI` / `4 — 2 // SUPREMACY` in view. No title or name clipping at both sizes. Variant re-shot: Crimson only; Azure/Gold not re-shot.
- **Domain Expansion — Browser:** release frame shows the orb and shock rings around the caster (inverted white frame on the 390×844 capture); domain frame shows 無量空処 / UNLIMITED VOID over the ring landmark; settle frame shows the caster under the ring with the title lockup at the bottom. Face visible (small on desktop by design), no clipping at both sizes. Variant re-shot: Unlimited Void only; Shrine/Shadow/Gamble not re-shot.
- **Black Flash hold (5 hits) — Browser:** title `BLACK FLASH` and Yuji stand side by side at both sizes; face and full body clear of the wordmark, 5/5 hit box in the top-right corner. The small `虎杖悠仁 × 東堂葵 // HANAMI DOWN` metadata line sits at Yuji's midsection on 390×844; his face and the title stay clear. Images below (the 390×844 shot was recaptured with the archive scrollbar hidden; the 960×540 shot is desktop context). 5-hit hold only; 1–4 hits not re-shot.

**Black Flash hold, 390×844:**

![Black Flash hold — 390x844](docs/cutscene-review/round10/blackflash-hold-390x844.jpg)

**Black Flash hold, 960×540:**

![Black Flash hold — 960x540](docs/cutscene-review/round10/blackflash-hold-960x540.jpg)

### Forced overlay checks (built preview)

- **CursedConvergenceTransition pending panel** — **Browser:** held `CursedConvergenceTransition-*.js` for 2.6s, then clicked **Finish Draft** with full saved-draft players. `[data-testid="phase-loading"]` (`role="status"`, `aria-label="Loading clash transition"`) appeared 115ms after the chunk request; after 450ms it read `LOADING CLASH TRANSITION · TAP TO CONTINUE`. When the chunk arrived, Cursed Convergence mounted and the page reached the comparison screen (`Initiate Expansion` present, panel gone). No page errors; one hosting 404.
  - **Skip while pending:** held the chunk 3.8s and tapped the panel. The panel closed and the comparison screen was active while the chunk was still pending; the late chunk resolved and the page stayed on comparison. No page errors.
  - **Timeout while pending:** held the chunk 9s. The panel appeared 116ms after the request; the 6.5s timeout opened the comparison screen ~7.3s after the panel appeared (6.5s timeout plus detection latency) with the panel gone. The held chunk resolved 1.6s later and the page stayed on comparison. No page errors; one hosting 404.
- **HomeDomainOverlay rejection** — **Browser:** aborted `HomeDomainOverlay-*.js` on reduced-motion Home and clicked **Start Playing**. The request failed once; the rejection catch returned null, so no overlay layer showed and Home remained on screen (Start button present 500ms after the click). The 2.5s transition timer then navigated to `/play` (landed ~3.5s after click start). No page errors; console had the intentional `ERR_FAILED` plus one hosting 404. Home was not clicked again after the failure.
- **VictoryAmbient rejection** — **Browser:** aborted `VictoryAmbient-*.js` and ran a full local comparison in reduced motion (no cutscenes). The request failed once; after ~26.3s the finished panel showed `WINNER!`, winner `ALPHA` and the `POST-CLASH ANALYSIS` report; both rendered normally. No page errors; console had the intentional `ERR_FAILED` plus one hosting 404. Buttons in the finished panel were not clicked after the failure.

## Round 11 checks

Built preview (`vite preview`, `dist` from this branch), headless Chromium. Phone shots at 390×844 and variants at 960×540 came from `/cutscenes` with the archive scrollbar hidden. Still frames check framing only.

### Phone framing fixes (re-shot 390×844)

- **Lottery hold — Browser:** `lottery.ts` now adds a narrow-aspect-only pull-back and shifts the result/hold target toward the wheel (portrait factor for aspect < 0.8; impact unchanged; desktop aspect 1.78 stays on the old path). Re-shot 390×844 hold: Todo's full body is inside the left edge with a small margin; wheel and `運命 CURSED LOTTERY` title are clear. The result beat is a pull-back and Todo enters from the left before hold. 360×640 spot check: Todo also fully in frame. 960×540 hold re-shot: framing matches the old desktop shot (Todo and wheel clear).
- **Black Flash metadata — Browser:** `@media (max-width: 720px)` in `blackFlash.css` turns `.bf-title-row` into a two-column grid: the hit count and a wrapped metadata block (`max-width: 96px`, hits 14px, mini line 9px) sit in the left column, with the kanji plate below. Re-shot 5-hit hold at 390×844: `5 BLACK FLASHES`, `虎杖悠仁 × 東堂葵`, `// HANAMI DOWN` and `5/5` are readable and stay left of Yuji's torso; face and body are clear. 360×640 spot check: metadata still stays clear of Yuji. The desktop 960×540 layout is outside the media query and was not changed.

**Lottery hold, 390×844 (after fix):**

![Lottery hold — 390x844](docs/cutscene-review/round11/lottery-hold-390x844.jpg)

**Black Flash hold, 390×844 (after fix):**

![Black Flash hold — 390x844](docs/cutscene-review/round11/blackflash-hold-390x844.jpg)

### Post-rejection paths

- **Victory panel buttons after `VictoryAmbient` failure — Browser:** aborted `VictoryAmbient-*.js` and ran the full local saved-draft comparison in reduced motion. The finished panel showed `WINNER! ALPHA`, `POST-CLASH ANALYSIS` and all four buttons. **Share** → label became `[ COPIED! ]`. **Play Again** → `New Game?` modal → **Confirm** → local start screen (`Standard Protocol` and `Load Saved Draft` visible; winner panel gone). In a second run **New Matchup** → Ban Phase with the same players, series `ALPHA: 1 BRAVO: 0`, seals `0 / 4`; winner panel gone. In a third run **Return to Hub** → `/play` (loader at 600ms; a direct `/play` load shows `Standard Protocol`). One intentional aborted `VictoryAmbient` chunk per run; zero page errors and no app console errors.
- **Home Start again after `HomeDomainOverlay` failure — Browser:** two separate Home visits, each with `HomeDomainOverlay-*.js` aborted once. First **Start Playing** stayed on Home; a second click ~750ms later was ignored while the transition guard was active; the page reached `/play` ~2.8s after the first click. Returning to `/` and repeating the same two clicks reached `/play` again in ~2.9s. Zero page errors and no app console errors in both visits.

### Variants at 960×540 (one line each)

- **Winner Azure — Browser:** burst/reveal/hold clean; Satoru Gojo on the pedestal, `勝利 VICTORY`, `SATORU GOJO` and `5 — 3 // FLAWLESS` in view.
- **Winner Gold — Browser:** burst/reveal/hold clean; Kinji Hakari on the pedestal, green palette, `KINJI HAKARI` and `4 — 3 // JACKPOT` in view.
- **Site Intro — Build Your Sorcerer — Browser:** approach/arrival/hold clean; blue hero under the moon, `選定 / BUILD YOUR SORCERER` lockup bottom-left, no clipping.
- **Site Intro — The Clash Awaits — Browser:** approach/arrival/hold clean; gold hero, `決闘 / THE CLASH AWAITS` lockup in view, no clipping.
- **Domain — Malevolent Shrine — Browser:** release/domain/settle clean; red gate and skull shrine, Sukuna visible, `伏魔御廚子 / MALEVOLENT SHRINE` and cast line in view.
- **Domain — Chimera Shadow Garden — Browser:** release/domain/settle clean; blue ring and elephant head, Megumi visible, `嵌合暗翳庭 / CHIMERA SHADOW GARDEN` and cast line in view.
- **Domain — Idle Death Gamble — Browser:** release/domain/settle clean; pachinko wheel and confetti, Hakari visible, `坐殺博徒 / IDLE DEATH GAMBLE` and cast line in view.
- **Black Flash 1-hit — Browser:** hold clean; `×1`, `1/1`, `1 BLACK FLASH` and `Yuji` right of the title, no overlap.
- **Black Flash 2-hit — Browser:** hold clean; `×2`, `2/2`, `2 BLACK FLASHES`; Yuji clear with a faint Todo follow-in echo.
- **Black Flash 3-hit — Browser:** hold clean; `×3`, `3/3`, `3 BLACK FLASHES`; Yuji clear of title and metadata.
- **Black Flash 4-hit — Browser:** hold clean; `×4`, `4/4`, `4 BLACK FLASHES`; Yuji clear of title and metadata.

Site Intro hold shots were clean when taken just after hold start (+90ms); an earlier +520ms capture showed the archive card fading through, which is the normal close fade.

### Online draft clash transition (throwaway merged build)

- **Merged `ClashDuelGate` path — Browser + local PartyKit:** made a throwaway uncommitted merge in a temporary worktree (our HEAD `7612f62` + duel `71e6586`; 7 conflicts resolved as in `MERGE-NOTES.md`; `npx tsc --noEmit` 0 and `npm run build` 0; nothing committed, pushed or merged). Served it with temporary Vite dev on port 3000 with `/parties` proxied to local PartyKit on 1999. Two Chromium pages joined one room; host clicked **Initiate Clash**; seal and draft overlays were skipped; bans and 12 picks per player were sent over each page's own WebSocket; both pages showed `DRAFT COMPLETE 0 / 2 sorcerers ready`. Both clicked **Clash!** (guest first, host second). Both `[data-clash-duel-gate]` went `loading` → `playing` about 5.7s after the host's Clash click, `aria-label="Gojo vs Sukuna clash duel"`, `<canvas>` mounted, gate text `渋谷事変 SHIBUYA INCIDENT — NIGHT`; the screenshot (from the earlier run) shows Gojo. The host Skip button was activated with a DOM `.click()` because a pointer click timed out under WebGL load; both gate overlays closed and both clients reached comparison (`Initiate Expansion` visible). Zero page errors and no app console errors. **Not covered:** the 37.2s duel was skipped before its natural finish; this test merge used the Round 10 head (Round 11 edits touch only `blackFlash.css` and `lottery.ts`), Vite dev rather than the built preview, and picks were sent by socket rather than clicked through every dropdown.

![Merged online ClashDuelGate playing, 1280×900](docs/cutscene-review/round11/merged-online-clash-duel-playing.jpg)

## Round 12 checks

Built preview (`vite preview`, `dist` from this branch), headless Chromium. Stills at 360×640, 390×844 and 430×932 came from `/cutscenes` with the archive scrollbar hidden; the 960×540 hold was compared with the earlier desktop shot. Motion capture used CDP `Page.startScreencast` on the same build. Stills check framing only; the clips show motion.

### Phone fixes (re-shot 360×640, 390×844, 430×932)

- **Lottery result/hold — Browser:** replaced the Round 11 narrow pull-back/shift with a portrait/narrow branch (`aspect < 0.8`, covering phones and portrait tablets; `pullK = 0`). Impact still ends on the close-up, then the result beat hard-cuts to a wide tableau (camera z 20.9 → 20.55, camera + target x shifted right by 0.28 so the scene sits left) with Todo and the whole wheel already in frame; hold drifts in slightly (z 20.55 → 20.25) at hold FOV 36. At 360×640, 390×844 and 430×932: Todo's full body sits left of the title stack, the wheel is whole with right margin, and the result frame already shows both. A `max-width: 380px` rule narrows only the Lottery title/names at 360 so Todo clears the title stack. Desktop 960×540 hold matches the earlier shot (aspect 1.78 stays on the old path). The 390×844 motion clip (below) confirms the result cuts to the full tableau and holds with no pull-back or Todo slide-in; the brief black/white flash at the cut is the impact overlay's `InvertFrame`/flash (about 0.13s), not a dropped frame. 360×640 result-early and hold stills are in `docs/cutscene-review/round12/`.
- **Black Flash metadata — Browser:** mobile `.bf-title-row` is now row 1 = hit count + kanji plate, row 2 = metadata spanning the left area (`max-width: min(176px, 46vw)`); hit line `clamp(15px, 4vw, 18px)` at line-height 1.15, mini line `clamp(11px, 2.9vw, 12.5px)` at 1.3 and 0.78 alpha; kanji plate 32px. Measured at 360×640: hits 15px, mini 11px; 390×844: 15.6px / 11.3px; 430×932: 17.2px / 12.5px (was 14px / 9px). Re-shot 5-hit holds at all three sizes: `5 BLACK FLASHES`, `虎杖悠仁 × 東堂葵 // HANAMI DOWN` and `5/5` are readable and clear of Yuji; count + kanji fit row 1 with clearance. Desktop 960×540 layout is outside the mobile media query and unchanged. 1–4 hit holds were not re-shot.

**Lottery result (360×640, +160ms) and hold (360×640, 390×844, 430×932):**

![Lottery result early — 360x640](docs/cutscene-review/round12/lottery-result-360x640.jpg)
![Lottery hold — 360x640](docs/cutscene-review/round12/lottery-hold-360x640.jpg)
![Lottery hold — 390x844](docs/cutscene-review/round12/lottery-hold-390x844.jpg)
![Lottery hold — 430x932](docs/cutscene-review/round12/lottery-hold-430x932.jpg)

**Black Flash 5-hit hold (360×640, 390×844, 430×932):**

![Black Flash hold — 360x640](docs/cutscene-review/round12/blackflash-hold-360x640.jpg)
![Black Flash hold — 390x844](docs/cutscene-review/round12/blackflash-hold-390x844.jpg)
![Black Flash hold — 430x932](docs/cutscene-review/round12/blackflash-hold-430x932.jpg)

### Motion captures (Round 12)

Method: built preview in headless Chromium; one full play each of Barrier, Draft, Lottery (default phase options) and Domain Expansion (Unlimited Void) at viewport 960×540 and 390×844 from `/cutscenes`. CDP `Page.startScreencast` captured compositor frames (~20–47fps); frames were trimmed to the first painted cutscene frame (loader panel and archive lead removed) and encoded to H.264 `yuv420p` 30fps MP4 with faststart, silent (no audio track). Durations 5.3–8.6s; the eight clips in `docs/cutscene-review/round12/` total about 9.6 MB (plus the Round 12 phone stills). Every file was probed (codec, size, frame count, duration) and checked with start/mid/end and contact-sheet frames; no loader frames, archive frames or stuck black endings remain. Flash frames near impacts are intended inversion flashes.

| Cutscene                                 | 960×540                                                                                 | 390×844                                                                                 |
| ---------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Barrier (full 6.4s phase transition)     | [barrier-960x540.mp4](docs/cutscene-review/round12/barrier-960x540.mp4) — 8.1s, 1.74 MB | [barrier-390x844.mp4](docs/cutscene-review/round12/barrier-390x844.mp4) — 7.6s, 1.18 MB |
| Draft (full 6.9s phase transition)       | [draft-960x540.mp4](docs/cutscene-review/round12/draft-960x540.mp4) — 7.1s, 1.09 MB     | [draft-390x844.mp4](docs/cutscene-review/round12/draft-390x844.mp4) — 7.2s, 0.84 MB     |
| Lottery (full 7.6s phase transition)     | [lottery-960x540.mp4](docs/cutscene-review/round12/lottery-960x540.mp4) — 8.6s, 1.72 MB | [lottery-390x844.mp4](docs/cutscene-review/round12/lottery-390x844.mp4) — 8.2s, 1.39 MB |
| Domain Expansion — Unlimited Void (5.0s) | [domain-960x540.mp4](docs/cutscene-review/round12/domain-960x540.mp4) — 5.9s, 0.88 MB   | [domain-390x844.mp4](docs/cutscene-review/round12/domain-390x844.mp4) — 5.3s, 0.76 MB   |

- **Barrier — motion:** opening `結界` title and red charge light, ofuda curtain rising with burning names, inverted impact flash at the swap, burn, then `封印開始 / COMMENCE SEALING` hold. The 390×844 clip keeps the title and paper tags inside the frame.
- **Draft — motion:** orbiting cards and blue grid, lock 1/2/3 card drops with the swap at lock 2, Yuji walking in, then `選別開始 / COMMENCE DRAFTING` hold. The 390×844 clip keeps all three slots and the hero in frame.
- **Lottery — motion:** wheel summoning on the floor seal, spin and ball drop, impact invert flash, hard cut to the result tableau (desktop old framing; phone Round 12 framing with Todo and whole wheel), slight hold drift, then `運命 / CURSED LOTTERY` hold. On the 390×844 clip Todo is in frame from the first result frame and stays put; the wheel is not cropped on the right.
- **Domain Expansion — motion:** hand seal, charge with bright release flash, barrier rings and landmark erupting around the caster, then `無量空処 / UNLIMITED VOID` lockup. The 390×844 clip keeps caster, rings and lockup inside the tall frame.
- **Limits:** silent video (audio is verified separately), headless Chromium software GL, 30fps output from a variable-rate screencast (timing kept from frame timestamps; not 60fps), one variant per type, phone clips only at 390×844 (360×640 and 430×932 checked with stills only), portrait aspects 0.70–0.80 now use the same Lottery tableau by code but were not separately captured, and no motion capture for Black Flash, Faceoff, Winner or Site Intro.

### Motion capture spot checks

- **All 8 files — Build + ffprobe:** H.264, 30fps, exact 960×540 or 390×844, 158–258 frames, 5.27–8.60s, faststart; decoded start/mid/end frames and contact sheets show the cutscene from first frame to fade-out with no loader or archive lead.
- **Lottery 390×844 — Browser frames:** result boundary shows impact close-up, ~0.13s of black/white invert flash, then the full tableau with Todo at left and the whole wheel; hold continues with a small drift. Todo does not enter from the left; the camera does not pull back.
- **Blackout / flash frames — Browser frames:** Barrier, Draft, Lottery and Domain all contain short dark/white frames at their impact/release flashes (for example Draft lock 1/lock 2 around 1.9s and 2.8s, Domain release around 2.4s); these match the overlay's inversion/flash layers and are kept as intended motion.

## Round 12 merge readiness dry run (history — merge completed in Round 13)

**Round 12 note (superseded in Round 13): merge waits for the duel branch to stop.** On Round 12, the branch moved twice: `71e6586` → `2dd8cef` → `6319d57` ("Round 7 audit fixes: exact barrier range, 23.2 wording, rise stage cleanup"), with `main` still at `3bf44e0`. `git merge-tree --write-tree --name-only HEAD 6319d57` (no worktree, no merge) reports the **same 7 conflicts** listed below and auto-merges the rest, including `CursedConvergenceTransition.tsx` and `ClashDuelGate.tsx`. Changes since `71e6586` are four files only (`CLASH-DUEL-REVIEW.md`, `src/cutscenes/clash-duel/README.md`, `arena/domain.ts`, `timeline.ts`); the last step (`2dd8cef` → `6319d57`) touched `CLASH-DUEL-REVIEW.md`, `README.md` and `arena/domain.ts`. `ClashDuelGate.tsx` is unchanged. Do not merge until the other agent stops; then fetch the final head, re-check the conflict list against it, and update `MERGE-NOTES.md` before merging. No merge has been started. Round 11 built and tested an uncommitted throwaway merge of `7612f62` + `71e6586` (same 7 conflicts; online `ClashDuelGate` path passed; see Round 11 checks); the worktree was removed. That online proof was on `71e6586`, not `6319d57`, and skipped the 37.2s duel before its natural end.

Dry run: fetched `origin/assets/clash-duel-gojo-sukuna` (`db68e1b`), ran `git merge --no-commit --no-ff FETCH_HEAD` on throwaway local branch `tmp-merge-dry-r9` from `f20af95`; merge base `dd4eb83`. **7 conflicts:** `CREDITS.md`, `public/cutscene-assets/CREDITS.md`, `public/cutscene-assets/README.md`, `public/cutscene-assets/viewer.js` (all add/add), `package.json`, `package-lock.json`, `src/App.tsx`. Throwaway branch aborted/deleted; our branch clean. Per-file resolution, order and hold status: `MERGE-NOTES.md`. Auto-merged on the snapshot: `CursedConvergenceTransition.tsx` (their `ClashDuelGate` wrapper; our draft pages lazy-load it), plus `gojo.glb`/`sukuna.glb` and identical kit assets.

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
- **Chunk failure** — stalled/failed lazy chunks recover in the tested paths; **Browser** — Round 7 stalled/aborted Phase, Faceoff and Domain recovered with no stuck overlay/black frame; runtime draw failures closed archive Phase in 41ms, Black Flash in 56ms, match Phase fell back to legacy. Round 8 stalled skips, `PhaseScene` abort passed; Round 9 loader-pending and legacy-pending panels passed; Round 10 exercised the `CursedConvergenceTransition` pending panel (delayed, and tapped before the chunk arrived) plus the `HomeDomainOverlay`/`VictoryAmbient` rejection catches on the built preview.
- **Clean close fade** — 0.4s fade, small brightness lift, no white pump. **Browser** — Round 6 frames; Rounds 7–8 closes/skips clean; late 3D resolve during fade still closed.
- **Three.js outside main bundle** — **Browser + Test only** — main entry has no `WebGLRenderer`; phase entry (12.2 kB with inlined timings) has no Three import; Three loads after overlay paint.
- **Lazy helpers** — `TransitionFX`, `CutsceneLoader`, `timings`, legacy/convergence overlays resolve only when a transition or cutscene starts; `CutsceneLoaderGate` (2.4 kB) stays in ordinary play to show the loading panel while `CutsceneLoader` downloads. **Browser** — Round 9 built preview: ordinary routes request none of the named helpers; archive play, Home reduced-motion start, phase entry + tap fallback, legacy-pending start, and draft reduced-motion start resolve the expected chunks. `VictoryAmbient` is a separate lazy chunk for the finished Comparison panel (not requested on ordinary `/play/*`). Round 10 requested `CursedConvergenceTransition` at Draft finish (pending panel, tap skip and 6.5s timeout), `HomeDomainOverlay` at reduced-motion Start (aborted chunk returned null) and `VictoryAmbient` at the finished panel (aborted chunk returned null); pages stayed on their normal content.

## Cutscenes

- **Black Flash** (1–5 hits) — **Browser** — Round 7 archive mount/skip; WPE WebKit with blocked audio; context loss closed in 265ms. Round 9 hold reframed; Round 10 re-shot the 5-hit hold at 960×540 and 390×844; Round 11 moved the 390×844 metadata to a left column clear of Yuji and re-shot the 5-hit hold, plus 1–4 hit holds at 960×540. Round 12 moved the metadata under count + kanji, enlarged it to 15–18px hits / 11–12.5px mini and re-shot the 5-hit hold at 360×640, 390×844 and 430×932 (Round 12 checks); 1–4 hit holds were not re-shot. **Not checked** after Round 12: intermediate action frames, WPE.
- **Clash Face-Off Intro** (3 matchups) — **Browser** — Round 7 local match at 360/1440: plates and names in view, long names fit; chunk abort/stall resumed compare rows. Round 9 frame review all 3 variants: faces centred; no camera change.
- **Domain Expansion** (4 domains) — **Browser** — Round 7 local saved-draft match 360/1440: `Chimera Shadow Garden` by `SHADOW SORCERER` ran 5.29/5.38s, no steady clipping, abort resumed rows and reached report. Round 9 frame review all 4: faces visible in hold (wide by design), no text collision. Round 10 re-shot Unlimited Void release/domain/settle frames at 960×540 and 390×844: face visible (small on desktop by design), lockup clear. Round 11 re-shot Shrine, Shadow and Gamble release/domain/settle at 960×540 (Round 11 checks); all four variants now re-shot.
- **Winner Reveal** (3 variants) — **Browser** — Round 7 local match 360: `THE GREAT SORCERER` + score in view for 2.67s; archive variants passed. Round 9 frame review. Round 10 re-shot Crimson Victory burst/reveal/hold frames at 960×540 and 390×844: champion centred, nameplate clear. Round 11 re-shot Azure and Gold at 960×540 (Round 11 checks); all three variants now re-shot.
- **Site-to-Game Intro** (3 variants) — **Browser** — Round 6 archive/Home; Round 8 Start Playing passed. Round 9 frame review. Round 10 re-shot Enter the Clash approach/arrival/hold frames at 960×540 and 390×844: face clear in hold, title in view. Round 11 re-shot Build Your Sorcerer and The Clash Awaits at 960×540 (Round 11 checks); all three themes now re-shot.
- **Barrier Phase** — ofuda curtain, burning names, **COMMENCE SEALING**. **Browser** — Round 7 360/1440: title ~3.2s, names in view, no clipping; abort/context loss fell back. Round 8 polish, abort fallback and online passed. Round 9 frame review. Round 10 re-shot impact/burn/hold frames at 960×540 and 390×844: title centred, names visible, no clipping; Todo hidden by the ofuda as designed.
- **Draft Phase** — three slots lock, Yuji walks in, **COMMENCE DRAFTING**. **Browser** — Round 7 title 2.9s, ticker wraps, slot labels fit. Round 8 polish, online Draft, held clock and failed-chunk fallback passed. Round 9 frame review. Round 10 re-shot lock 1, lock 2 and lock 3 (plus walk and hold) frames at 960×540 and 390×844: slots readable, Yuji stands right of the title with full body in frame on walk/hold.
- **Lottery Phase** — wheel, ball drop, **CURSED LOTTERY**. **Browser** — Round 7 360/1440: no title/name clipping, names wrap. Round 8 polish, deferred attach and online Lottery passed. Round 9 drop/hold re-shot. Round 10 re-shot spin/drop/result/hold frames at 960×540 and 390×844: result/hold title clear; desktop Todo visible at left; on 390×844 Todo was partly cropped at the left edge. Round 11 fixed the narrow-aspect result/hold framing and re-shot 390×844 hold (Todo fully in frame) and 960×540 hold (unchanged). Round 12 replaced that pull-back with a hard cut to the full portrait tableau: 360/390/430 stills show Todo and the whole wheel from the result on, desktop unchanged, and the 390×844 motion capture shows the cut + hold drift; see Round 12 checks.

## Width and timing

- **Phase titles/names** — 360×640 + 1440×900. **Browser** — Round 7 steady-state zero clipping, title holds ~3.2/2.9/3.1s; long local names fit at 360. Round 8 zero clipping, no overflow at both sizes.
- **Four in-match moments** — 360×640 + 1440×900. **Browser** — Round 7 archive/local match: zero steady-state clipping; longest tested name 18 chars; inputs capped at 24; 23/24-char names shrink to 10px in Barrier and fit at 360.
- **Black Flash hold 390×844** — **Browser** Round 9 built preview, Round 10 re-shoot and Round 11 re-shoot: title and Yuji face/body in view; metadata now in the left column clear of Yuji; no steady clipping. Round 11 image in Round 11 checks.
- **Round 10 camera re-shoot** — **Browser** 960×540 + 390×844 built preview: Draft lock 1/2/3, Lottery spin/drop/result, Barrier, Site Intro, Winner Reveal, Domain Expansion release/settle and Black Flash 5-hit hold captured and inspected; no steady clipping or broken frames seen in these stills (framing only; see Round 10 checks).
- **Round 11 framing re-shoot** — **Browser** built preview: Lottery hold 390×844 + 960×540 and Black Flash 5-hit hold 390×844 re-shot after fixes; variants re-shot at 960×540 (Winner Azure/Gold, Site Intro Build/Clash, Domain Shrine/Shadow/Gamble, Black Flash 1–4 hits); all clean in these stills (framing only; see Round 11 checks).
- **Round 12 phone framing** — **Browser** built preview: Lottery result-early + hold and Black Flash 5-hit hold stills at 360×640, 390×844 and 430×932, plus 960×540 Lottery hold unchanged; all clean (no Todo/title overlap, whole wheel, readable metadata; see Round 12 checks).

## Online path

- **Waiting note** — `Waiting for opponent intro…` while local clock is held. **Browser** — Round 6 Lottery; Round 8 Draft + Lottery showed, stayed while other client held it, cleared after both done. Round 9 pages changed only lazy wrapper imports. Round 11 merged-gate online draft run: after both skipped the draft intro, the note was gone and drafting ran; see Round 11 checks.
- **Online draft clash transition (merged gate)** — **Browser + local PartyKit** — Round 11 throwaway merged build: two clients reached `draftComplete`, both entered `ClashDuelGate` (`loading`→`playing`, Gojo vs Sukuna canvas), host skip closed both overlays and both reached comparison; zero errors; caveats in Round 11 checks.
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

- **A cutscene never blocks a match** — **Browser** — Round 7 local saved-draft match reached final report; Play Again → Confirm returned to `/play/local` mode select. Round 8 online Draft/Lottery, failed-chunk client reached Drafting; local `PhaseScene` abort reached Ban Phase. Round 9 fallback paths loaded and showed legacy; delayed legacy panel skipped to Ban Phase; archive loader stall auto-skipped back to archive. Round 11: after `VictoryAmbient` abort, Share, Play Again → Confirm, New Matchup and Return to Hub all worked on the finished panel; after `HomeDomainOverlay` abort, Start again/return retries reached `/play`; merged online gate skip reached comparison on both clients. Full matches not re-run in Round 9.
- **No white flash, jump or cut title on close** — **Browser** — Round 6 last-600ms frames; Rounds 7–8 closes/skips clean; late 3D attach no longer pops the Lottery wheel.

## Browsers and devices

- **Headless Chromium** — **Browser** — Round 7 zero stuck overlays/error panels/black frames; Round 8 attached console + network logs to all flows: zero app errors, zero failed app chunk requests in normal flows. Round 9 built preview: ordinary routes, helper-start checks and delayed loader/legacy panels zero page errors; only external preview-host 404 noise. Round 10 built preview: three forced overlay checks (aborted Home chunk, aborted Victory chunk, delayed/skipped/timed-out Cursed chunk) zero page errors; only hosting 404 noise and the intentional aborted chunks. Round 11 built preview: three post-rejection Victory panel runs and two Home retry visits logged zero page errors and no app console errors (intentional aborted chunks only); merged-gate online draft run logged zero page errors and no app console errors. Round 11 camera re-shoots and variant captures did not attach error listeners. Round 12 built preview: phone stills and 8 CDP motion captures decoded and inspected (all clean start/end frames); capture runs did not attach error listeners.
- **Headless WebKit (WPE + llvmpipe)** — software GL only. **Browser** — Round 7: WebGL 2.0 reported; `/cutscenes` loaded; phase mounted/closed; zero app errors (6 TLS/font/GTM/vercel noise entries); audio failed safely; WebGL-off and throwing-audio clean; 360px Domain step 3 not reached in 18s. **Not Safari/iOS.** Round 9 not run on WPE.
- **Headless Firefox (Linux)** — **Browser (partial)** — Round 6: `/cutscenes` zero errors, audio controls toggle, synth cues build 5 oscillators. No WebGL, so 3D could not run. Round 9 not run on Firefox.
- **Real Safari / iPhone / Android / GPU / speakers** — **Not checked** — speaker loudness and Safari/iPhone audio resume unverified. WPE is not Safari/iOS.
