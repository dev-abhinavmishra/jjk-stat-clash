# Round 21 proof — remove cutscene fallbacks, cut clash cutscene lag

Base: `7c53619` (`cutscenes/clip-cutscenes`). Viewports: **1440x900** and **390x844**.
Environment: production build (`npm run build`) served by `vite preview` at `127.0.0.1:4174` (before build from the same base served at `127.0.0.1:4175`). Headless Chromium (Playwright headless shell) with software WebGL: `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --no-sandbox`, DPR 1, `hardwareConcurrency=4`, `deviceMemory=8`. The VM has 2 vCPUs and a steady background load (~1.7–2.0); absolute fps moves between runs, so read the numbers as one paired before/after sample, not a clean lab benchmark. Frame gaps come from the in-page rAF recorder in `measure.mjs` (`fps`, frames, `>50 ms`, `>100 ms`, longest gap). Raw data: `logs/`.

## 1. Fallbacks removed (every one is a clean hold or skip now)

| Removed                                                                           | Where                                                                                                                    | Now                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clash 3D fallback on clip error/timeout                                           | `src/cutscenes/clash-duel/ClashDuelGate.tsx`                                                                             | Clip error or 15 s load watchdog skips with the 180 ms exit wipe (`beginExit('error' \| 'skip')`). 3D duel only when explicitly selected (`?clash3d=1` / `jjk-clash-renderer=3d`).                                                                        |
| 453-line legacy clash renderer                                                    | `src/components/CursedConvergenceTransition.tsx`                                                                         | Thin `ClashDuelGate` wrapper.                                                                                                                                                                                                                             |
| Legacy phase transition animation + `PhaseLoadingFallback` (`phase-loading` hint) | `src/components/PhaseTransition.tsx`, deleted `src/components/PhaseTransitionLegacy.tsx`                                 | Only the lazy phase cutscene remains. Off / reduced motion / no WebGL / chunk or render error: `onPhaseSwap` + `onComplete` fire immediately (no animation). `Suspense` fallback is `null`. Safety timer only swaps the phase state, never the animation. |
| Old site intro / domain overlay                                                   | Deleted `src/components/HomeDomainOverlay.tsx`                                                                           | Gone.                                                                                                                                                                                                                                                     |
| 3D site intro cutscene                                                            | Deleted `src/cutscenes/siteIntro/SiteIntroCutscene.tsx` + `siteIntro.css`, removed from `src/cutscenes/registry.ts`      | Gone.                                                                                                                                                                                                                                                     |
| Spinner / loading-panel fallbacks                                                 | Deleted `src/components/LoadingSpinner.tsx`; `src/cutscenes/CutsceneLoader.tsx`, `CutsceneLoaderGate.tsx`, `src/App.tsx` | Plain opaque dark cover (`#020104` / `#050505`), no spinner or text. Chunk error / timeout / click / Space / Esc = clean skip (`onFallback` only advances state, no animation).                                                                           |
| Route-chunk spinner                                                               | `src/App.tsx` `PageSuspense`                                                                                             | Static dark div.                                                                                                                                                                                                                                          |
| `legacy` mode, old chrome, topline, skip-hint UI                                  | `src/cutscenes/core/CutsceneStage.tsx`, `src/cutscenes/core/cutscene.css`                                                | Removed; the stage always renders the current cutscene with the 180 ms wipe.                                                                                                                                                                              |
| Lazy-wrapper fallback renderer (online phase transition)                          | `src/pages/MultiplayerDraft.tsx`                                                                                         | Static `PhaseTransition` / `CursedConvergenceTransition` import; the `Suspense` failed-import component is gone. PartyKit socket/state code unchanged.                                                                                                    |
| Draft pages                                                                       | `src/pages/LocalDraft.tsx`, `src/pages/BotDraft.tsx`                                                                     | Static imports; `onPhaseSwap` state change wrapped in `startTransition`.                                                                                                                                                                                  |
| Archive copy saying Five                                                          | `src/pages/Cutscenes.tsx`                                                                                                | Shows the five real cutscenes.                                                                                                                                                                                                                            |

Reduced motion, Off mode, low power and errors never swap to a second animation. A clip/shot that cannot play holds its last frame at a cut (5 s boundary timeout) or exits through `onError` with the exit wipe; a playing cutscene always finishes as itself.

## 2. Lag changes

- **Clip player (`src/cutscenes/clips/player.ts`)**
  - No canvas at all during playback (removed per-frame luma readback + 2D redraw loop that stalled 24 s at 1440 before).
  - Every shot gets its own `<video>`, all 6 clips (13 shots) loaded and parked on their in-point frame before the first shot (`PRELOAD_CONCURRENCY=2`), zero load/seek at cuts. Only the active video layer stays in the DOM; parked layers live detached so Chromium does not composite them.
  - Warm-up pass during the covered loading phase shows every FX layer for two frames so image decode/layer creation do not stall shot 1.
  - Effects are compositor-friendly: one static grain tile PNG (transform boil 12 fps), pre-baked transparent PNG speed-line / streak layers (one per effect, baked on CPU canvases at prepare), one solid impact div, pre-baked soft PNG brand-mask blob, solid flash/black/fade, title cards. Per frame only `transform`/`opacity` change; no CSS filter, blur, backdrop-filter, blend mode or canvas readback.
  - Warm grade baked into `public/cutscene-clips/06_domain_clash_warm.mp4` (ffmpeg colour matrix, 960x540, 30 fps, no audio); three warm shots point at it.
  - Cut-switch sync seek relaxed (0.6 s drift / 3 s cooldown) so slow frames do not trigger seek storms.
  - 36 s timeline uses real elapsed time capped at 0.5 s per frame.
- **Gate (`ClashDuelGate.tsx`)**: while mounted, hides the page behind the opaque gate (siblings along the DOM chain, restored on close) so its animated layers cost no GPU work; no backdrop-filter on the skip button (`src/index.css`).
- **Phase swaps**: `LocalDraft` / `BotDraft` `onPhaseSwap` sets draft phase inside `startTransition` (phase-draft 1440: 4.0 → 20.3 fps).
- **3D on software GL** (`src/cutscenes/core/quality.ts`, `core/engine.ts`, `blackFlash/engine.ts`, `duel.ts`, `CutsceneStage.tsx`, `BlackFlashCutscene.tsx`): `isSoftwareGL()` starts the low tier / lite duel; cutscene pixel ratio 0.75 on software GL.
- **Smaller cleanup**: `shotList.ts` / `types.ts` / `manifest.json` add the warm clip; `tests/clashClips.test.ts` updated (6 used files, warm clip checks); full rewrite of `clips.css` FX rules.

## 3. Measured before / after

All values from `logs/{before,after}-{1440,390}-{full,short,off}.{json,log}` and `logs/{before,after}-*-duel.{json,log}`. `fps`, `frames`, `>50` (>50 ms gaps), `>100` (>100 ms gaps), `max` (longest gap). Before clip column: the clip failed after 1 frame and the gate fell back to the 3D duel (clash-gate includes the fallback).

### 3.1 Full mode — 1440x900

| segment          | before                                           | after                                                                 |
| ---------------- | ------------------------------------------------ | --------------------------------------------------------------------- |
| phase-seal       | 50.3 fps, 131 f, >100 1, max 183 ms              | 49.2 fps, 129 f, >100 1, max 233 ms                                   |
| phase-draft      | 4.0 fps, 12 f, >100 4, max 1300 ms               | 20.3 fps, 65 f, >100 3, max 817 ms                                    |
| faceoff (3D)     | 8.1 fps, 32 f, >100 6, max 1400 ms               | 0.7 fps, 4 f, >100 3, max 1917 ms                                     |
| domain (3D)      | 6.1 fps, 20 f, >100 7, max 967 ms                | 9.0 fps, 30 f, >100 9, max 483 ms                                     |
| winner (3D)      | 8.1 fps, 32 f, >100 4, max 2150 ms               | 10.4 fps, 39 f, >100 12, max 533 ms                                   |
| Black Flash (3D) | 3.2 fps, 9 f, >100 1, max 2250 ms                | 1.9 fps, 6 f, >100 1, max 2517 ms                                     |
| clip             | 1 frame in 1865 ms, then failed                  | **7.2 fps, 370 f, 51.8 s, >50 115, >100 88, max 3917 ms — completed** |
| clash gate       | 30.2 s, 9 f, >100 5, max 23 732 ms (3D fallback) | 57.4 s, 378 f, >100 91, max 3917 ms — clip complete, 180 ms wipe out  |

Per-shot clip (after, 1440 full): open 3.2 fps / 2.9 s; faceoff 2.1 / 3.8 s; red-slash-1 59.9 / 2.8 s; red-slash-2 1.9 / 2.1 s; street-1 1.3 / 7.1 s; street-2 1.5 / 5.2 s; impact-flash 2.1 / 5.0 s; purple-domain-1 26.8 / 3.6 s; purple-domain-2 15.1 / 8.8 s; shrine 5.1 / 3.1 s; hollow 11.2 / 1.8 s; seals 5.0 / 3.8 s; end 24.6 / 1.7 s. All 13 shots in order.

### 3.2 Full mode — 390x844

| segment          | before                                          | after                                                                 |
| ---------------- | ----------------------------------------------- | --------------------------------------------------------------------- |
| phase-seal       | 46.5 fps, 121 f, >100 1, max 150 ms             | 32.1 fps, 85 f, >100 5, max 283 ms                                    |
| phase-draft      | 25.1 fps, 70 f, >100 6, max 417 ms              | 32.6 fps, 89 f, >100 1, max 967 ms                                    |
| faceoff (3D)     | 9.9 fps, 30 f, >100 7, max 533 ms               | 6.9 fps, 21 f, >100 7, max 867 ms                                     |
| domain (3D)      | 9.5 fps, 32 f, >100 7, max 1533 ms              | 15.9 fps, 53 f, >100 6, max 817 ms                                    |
| winner (3D)      | 10.0 fps, 39 f, >100 13, max 450 ms             | 11.4 fps, 43 f, >100 15, max 467 ms                                   |
| Black Flash (3D) | 9.7 fps, 26 f, >100 8, max 500 ms               | 9.6 fps, 23 f, >100 5, max 750 ms                                     |
| clip             | 1 frame in 1279 ms, then failed                 | **21.9 fps, 826 f, 37.9 s, >50 133, >100 71, max 983 ms — completed** |
| clash gate       | 11.2 s, 11 f, >100 4, max 9300 ms (3D fallback) | 41.3 s, 890 f, >100 79, max 983 ms — clip complete, 180 ms wipe out   |

Per-shot clip (after, 390 full): open 4.4 fps / 2.5 s; faceoff 4.0 / 3.5 s; red-slash-1 4.8 / 1.1 s; red-slash-2 3.8 / 1.6 s; street-1 16.9 / 4.5 s; street-2 37.0 / 3.2 s; impact-flash 26.4 / 4.2 s; purple-domain-1 41.2 / 3.9 s; purple-domain-2 33.4 / 5.7 s; shrine 24.5 / 2.7 s; hollow 16.2 / 1.7 s; seals 11.0 / 2.0 s; end 17.6 / 1.4 s. All 13 shots in order; clip playing→complete 38 s for the 36 s timeline.

### 3.3 Short mode

| run                                       | before                                                              | after                                                                                 |
| ----------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| short 1440 clip / gate                    | 2 frames in 4.9 s, failed; gate 40.4 s, max 28 832 ms (3D fallback) | 2.9 fps, 89 f, 30.9 s, >50 51, >100 46, max 1833 ms; gate 35.9 s — complete, 7 shots  |
| short 1440 phase-seal / phase-draft       | 43.1 / 18.1 fps                                                     | 40.2 / 13.8 fps (phase-draft max 2617 ms)                                             |
| short 1440 faceoff / domain / winner / bf | not reached (gate stalled)                                          | 0.8 / 11.8 / 12.9 / 1.9 fps                                                           |
| short 390 clip / gate                     | 1 frame in 1.1 s, failed; gate 16.0 s, max 13 766 ms (3D fallback)  | 17.2 fps, 377 f, 21.8 s, >50 66, >100 36, max 817 ms; gate 24.3 s — complete, 7 shots |
| short 390 phase-seal / phase-draft        | 35.9 / 26.2 fps                                                     | 41.1 / 31.8 fps                                                                       |
| short 390 faceoff / domain / winner / bf  | 5.9 / 10.3 / 10.9 / 6.5 fps                                         | 4.4 / 15.4 / 9.4 / 9.4 fps                                                            |

### 3.4 Off mode

| run      | before                                                          | after                                                                                               |
| -------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| off 1440 | clash-start → comparison 3 s; spinner 0, phase hint 0, legacy 0 | clash-start → comparison 2 s; no gate, no clip; spinner 0, wipe 0, phase hint 0, loader 0, legacy 0 |
| off 390  | clash-start → comparison 2 s; all signals 0                     | clash-start → comparison 1 s; no gate, no clip; all signals 0                                       |

`phaseHint` events over the whole flow: before 5 events / 2 ms non-zero → after 1 event / 0 ms (the `phase-loading` hint is gone).

### 3.5 3D duel (`/clash-duel?autoplay=1&quality=auto`, 15 s hold)

| run  | before                                                                                                                                  | after                                                                                                                                   |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 1440 | 27 f, 18.8 s, **avgFps 1.8**, avg gap 558 ms, median 83 ms, p95 2150 ms, longest 3467 ms, >50 13, >100 11; t=1.3 s (faceoff), lite=true | 51 f, 16.4 s, **avgFps 3.4**, avg gap 298 ms, median 50 ms, p95 1150 ms, longest 2150 ms, >50 24, >100 22; t=1.7 s (faceoff), lite=true |
| 390  | 57 f, 16.7 s, **avgFps 3.7**, avg gap 267 ms, median 233 ms, p95 717 ms, longest 2167 ms, >50 38, >100 33; t=2.76 s (blue), lite=true   | 82 f, 15.9 s, **avgFps 5.4**, avg gap 186 ms, median 133 ms, p95 417 ms, longest 1733 ms, >50 57, >100 50; t=3.97 s (blue), lite=true   |

## 4. Stills

`stills/after/` (captured by `measure.mjs --stills stills/after`, separate run from the measured logs):

| file                    | what it shows                                                               |
| ----------------------- | --------------------------------------------------------------------------- |
| `1440-01-clip-open.png` | clip cutscene, opening shot (warm grade, brand blob, SKIP pill) at 1440x900 |
| `1440-06-faceoff.png`   | face-off cutscene, 1440x900                                                 |
| `1440-08-domain.png`    | domain expansion cutscene, 1440x900                                         |
| `1440-09-winner.png`    | winner cutscene, 1440x900                                                   |
| `390-01-clip-open.png`  | clip cutscene, opening shot at 390x844                                      |
| `390-06-faceoff.png`    | face-off cutscene, 390x844                                                  |
| `390-07-blackflash.png` | Black Flash cutscene, 390x844                                               |
| `390-08-domain.png`     | domain expansion cutscene, 390x844                                          |
| `390-09-winner.png`     | winner cutscene, 390x844                                                    |

Note on capture: `page.screenshot` timed out in the sandbox because it waits for `document.fonts.ready` and the Google Fonts import cannot resolve offline; the harness now captures through CDP `Page.captureScreenshot` instead. During the clip only the opening shot still could be taken: a software-GL readback at 1440 takes longer than one shot lasts, so the later clip shots passed while the previous capture was in flight. The stills above are the ones that were captured; a 1440 Black Flash capture landed on a black frame and was left out (390 has a full Black Flash frame). CJK glyphs render as boxes because the sandbox has no CJK font installed.

## 5. What still fails / is weak

- **1440 software clip is still slow.** Full mode averages 7.2 fps with 88 gaps >100 ms and a 3.9 s longest gap; the 36 s timeline stretches to 51.8 s. Short 1440 averages 2.9 fps and stretches to 30.9 s. Shots 1–4 and 5–7 (clips 01–03) are slowest (1.3–3.2 fps), later shots reach 5–60 fps. The clip now finishes as itself with no fallback, but real-time playback at 1440 in software rendering is not achieved.
- **390 full starts slow.** Shots 1–4 are 3.8–4.8 fps; from street-1 on it is 11–41 fps (full run 21.9 fps avg, max 983 ms). The 36 s timeline takes 37.9 s.
- **Faceoff and Black Flash 3D regressed in this sample.** Faceoff: 8.1 → 0.7 fps at 1440, 9.9 → 6.9 fps at 390. Black Flash: 3.2 → 1.9 fps at 1440, 9.7 → 9.6 fps at 390. Both now start in the low tier on software GL (`isSoftwareGL()`), and in this 2-vCPU SwiftShader sample they became slower, not faster. Domain and Winner improved (1440: 6.1 → 9.0, 8.1 → 10.4; 390: 9.5 → 15.9, 10.0 → 11.4).
- **Phase-draft 1440** still has 3 gaps >100 ms (max 817 ms). `phase-seal` at 390 measured 32.1 fps vs 46.5 before (noise or low-tier cost; 49.2 vs 50.3 at 1440).
- **Duel** improved about 1.9× avg fps both sizes, but is still slow in software SwiftShader (3.4 fps at 1440, 5.4 fps at 390) and does not finish in the 15 s hold.
- **Environment noise.** The same config measured 16–60 fps across probe runs while the VM's background load sat at ~1.7–2.0 on 2 cores; absolute numbers in this file are one paired sample.
- Not tested on real GPU hardware or physical phones.

## 6. Checks

- `npx tsc --noEmit` — pass (exit 0).
- `npm run build` — pass (production build, `06_domain_clash_warm.mp4` in `dist/cutscene-clips/`).
- `npx vitest run` — 18 files, 103 tests passed.

## 7. Reproduce

```bash
export FONTCONFIG_FILE=/tmp/r21/fonts.conf
export LD_LIBRARY_PATH=/tmp/arsys/usr/lib/x86_64-linux-gnu:/tmp/arsys/lib/x86_64-linux-gnu:/tmp/arsys/usr/lib
cd docs/cutscene-review/round21
node measure.mjs --base http://127.0.0.1:4174 --viewport 1440x900 --mode full --out logs/after-1440-full.json
node measure.mjs --base http://127.0.0.1:4175 --viewport 1440x900 --mode full --out logs/before-1440-full.json   # before build
node measure-duel.mjs --base http://127.0.0.1:4174 --viewport 390x844 --out logs/after-390-duel.json
node measure.mjs --base http://127.0.0.1:4174 --viewport 1440x900 --mode full --stills stills/after --out logs/stills-after-1440.json
```
