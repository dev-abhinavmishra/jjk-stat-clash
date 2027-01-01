# Round 20 proof — cutscene visual pass

Base: `cutscenes/clip-cutscenes` at `b5f44f7`. Viewports: **1440x900** and **390x844**.
Times are ms from the in-page MutationObserver recorder (`logs/*.json`) unless marked.
Environment: Vite dev server, software WebGL (slow frames; DOM states can skip at 1440).

## What was recorded

- `clash-clip04-shot7-{1440x900.png,390x844.jpg}`, `clash-clip06-shrine-{1440x900.png,390x844.jpg}`, `clash-clip13-end-390x844.jpg`
- `blackflash-impact-{1440x900,390x844}.png`, `blackflash-title-5hit-{1440x900,390x844}.png`
- `phase-seal-hold-*`, `phase-draft-{lock2,hold}-*`, `phase-lottery-hold-*` (both sizes)
- `inmatch-{faceoff,blackflash-title,domain-shrine}-390x844.png` (real local match at 390)
- Archive variants, both sizes: `faceoff-{yuji-todo,gojo-sukuna,megumi-yuji}-*`, `domain-{void-gojo,shrine-sukuna,shadow-megumi,gamble-hakari}-*`, `winner-{azure-gojo,shrine-sukuna,shadow-megumi,gamble-hakari,crimson-yuji,gold-todo}-*`
- `settings-cutscenes-{auto,full,short,off}-1440x900.png`, `settings-cutscenes-{short,off}-390x844.png`
- `round18-reshoot/1440x900/still-01..13-*.jpg`, `round18-reshoot/390x844/still-01..13-*.jpg` (re-shot from the new clip playback)
- Raw logs: `logs/`

## Fixed before the final recordings

1. **Draft phase transition crashed to the legacy fallback** — `PhaseEffectOverlay` asked for an `impact` beat that draft does not have. It now uses `getSwapBeat(variant, short)`. Test added (all overlay beats exist for seal/draft/lottery, full + short).
2. **Black Flash white/invert flash** — removed `bf-canvas-invert`, full-screen `.bf-impact-flash` (and `mix-blend-mode: difference`); impact is a local centred red/black burst plus a contrast/saturate punch. No full-screen white or inverted layer remains in BF.
3. **Shared flashes** — `.cs-flash` / `.cs-flash-white` are now a centred soft bloom / halo (no `inset: 0`, no `#fff` fill). `.cd-inverted` / `.cd-impact-white` use contrast/saturate/drop-shadow. Removed `.ph-invert-frame`. `tests/cutsceneFlash.test.ts` guards these CSS rules.
4. **Clash gate (clip cutscene)** — opaque `#020104` loading cover while the gate loads (root is transparent, no background flash), wipe rendered only in `playing`/exit, and the clip handle stays mounted until the 180 ms exit wipe has covered it (exit wipe now sweeps over the last clip frame). Preload now also warms the clips chunk; LocalDraft preloads the gate + clips chunk once the draft is complete.
5. **Cutscenes OFF skipped nothing at Finish Draft** — LocalDraft mounted the lazy gate which showed the loading hint + a black cover frame. With OFF, `Finish Draft` now goes straight to comparison (266 ms to `Initiate Expansion`, 0 gate/loading/phase events).
6. **Archive winner options** — gold names corrected to `AOI TODO / 4 — 3 // BOOGIE WOOGIE`; added missing Sukuna (`shrine`), Megumi (`shadow`), Hakari (`gamble`) winner options. Cast tests added.
7. **Black Flash pacing test** — first impact 0.78 s, 100 ms hold per hit, full 2.26 s, short 0.46 s.

## Measured

### 1. Clash cutscene in a real local match

- **1440 full run** (`logs/m1-clip-1440.json`, `logs/m3-full-1440.json`):
  Finish Draft click 52 → `phase-loading` hint 74 → gate loading cover 1013 (renderer clips, `cd-root` opaque) → clips idle 1760 → ready 1975 → playing 2015 → wipe-in clip-path `inset(0 0 0 X%)`: 0% at 2093, 9.2% at 2265, 99.5% at 2382, 100% at 2519 (CSS 180 ms; software frame sampling stretches the wall time). The cover is present before the wipe starts, so no background frame shows.
- **13 shots, full 1440** (`logs/m3-full-1440.json`): open 9749–12248, faceoff 12248–15381, red-slash-1 15381–16697, red-slash-2 16697–18722, street-1 18722–23829, street-2 23829–27299, impact-flash 27299–31061, purple-domain-1 31061–35412, purple-domain-2 35412–40859, shrine 40859–43618, hollow 43618–45350, seals 45350–47529, end 47529–48995. Complete 48995 → `is-out` 49010 → clip gone 49177, gate gone 49191 (**182 ms exit wipe**, covering the last frame).
- **390 full natural completion** (`logs/m1-clip-390.json`): playing 1598 → 13 shots in order → complete 37679 → clip gone 37861 (**182 ms**). All 13 shots matched their `data-clash-clip-shot` window.
- **Skip**: small top-right pill; 1440 rect x=1355, y=20, w=58.8, h=31. 1440 Skip click 33952 → clip gone 34137, gate gone 34152 (180 ms); exit wipe samples 100% → 96.5% → 60.2% → covered. 390 short-run exit: complete 28275 → `is-out` 28280 → clip gone 28458 (**183 ms**).
- **No spinner**: no `animate-spin` in the gate/loader path; cover is silent black. Dev-server chunk latency still shows the transparent text-only `phase-loading` hint briefly after Finish Draft (Finish Draft → clip ready 631 ms in the 1440 dev test; production chunks are pre-split — sizes from `npm run build` in the final report).
- **Clip 04 shot 7**: full frame, no bars, no zoom, picture fills the viewport, only the SKIP pill overlays it — see `clash-clip04-shot7-*` and `round18-reshoot/.../still-07-impact-flash.jpg`.
- **Clip 06**: warm gold/amber graded shrine shot, full frame — `clash-clip06-shrine-*`.
- **Wrong-frame hits**: none observed in shot 7 (frame sweep across the whole shot, 8 samples at both sizes) or in the 13 re-shot frames; every shot label landed inside its own window. Not a per-frame audit of every shot.

### 2. Black Flash

- Timeline (unit tests): first impact **0.78 s**, **100 ms hold per hit**, full 2.26 s (1 hit), short 0.46 s.
- **390 natural 5-hit** (`logs/archive-bf-390.json`): mount 86925; impact DOM starts 87897 (counter 1/5), 88236, 88486, 88792, 89097; impact visible 58–136 ms per hit at software frame rate (timeline hold is 100 ms); title 89672; closing 90481; gone 90629. First impact +972 ms after mount including ~0.2 s engine start.
- **1440 5-hit**: first impact DOM seen at 156233 (+1723 ms; slow engine init), title 158253, gone 160102; other impact states skipped in DOM at software fps. Impact still captured at hit 3 (`blackflash-impact-1440x900.png`, counter 3/5).
- Badge shown: 1/1 (`inmatch-blackflash-title-390x844.png`) and 5/5 (`blackflash-title-5hit-*`, "ALL HITS LANDED").
- **No white/inverted full screen**: stills show a local red/black burst and contrast punch only.

### 3. Phase transitions

- **Seal full 390**: mount 2064, impact (swap beat) 3037, hold 3643, gone 4676. Ban UI buttons appear 3867 (+830 ms after impact — the start screen's 0.8 s exit animation under `AnimatePresence mode="wait"`; hidden behind the opaque overlay).
- **Seal short**: 1440 mount 841, impact 1415, hold 1892, gone 2349 (1.51 s); 390 mount 2539, impact 3084, hold 3411, gone 4020 (1.48 s).
- **Draft full 390**: mount 4987, lock2 (swap beat) 5890 **and** ban+draft UI at 5890 (exact), hold 6952, gone 7798. **Draft short 390**: 4236 → 5865, lock2 at 4731.
- **Lottery full**: 1440 mount 4857, impact 6396 **and** ban+draft UI at 6396 (exact), hold 6911; 390 mount 6337, impact 7822 **and** ban+draft UI at 7822 (exact), hold 8433, result 8066.
- Effects and type only: phase cutscenes are DOM-only (`createEngine` returns null; 0 WebGL canvases), no people/props in any still; no text overlap seen in seal/draft/lottery holds at either size.

### 4. Face-off, domain, winner

- In-match mapping (real local match, logs): `Clash face-off cutscene: SATORU versus RYOMEN`, `Domain Expansion cutscene: MALEVOLENT SHRINE`, `Winner reveal cutscene: SATORU` (azure). BF cutscene `1 hit` on Strength and Speed rows.
- Archive stills (both sizes; 1440 archive used the low tier for speed — same cast, staging and overlays):
  - Face-off: Yuji vs Todo, Gojo vs Sukuna, Megumi vs Yuji — fighters split left/right with nameplates and soft halo rings.
  - Domain: void → Gojo, shrine → Sukuna, shadow → Megumi silhouette, gamble → Hakari silhouette. Each has the caster name lockup.
  - Winner: azure → Gojo, shrine → Sukuna, shadow → Megumi silhouette, gamble → Hakari silhouette, crimson → Yuji, gold → Todo. Crest (`勝利 VICTORY`) and winner name/score sit in the top third; scenes use soft halo/glow backdrops, not flat orbs.
- No stand-in models: `shadow` and `gamble` presets use `glb: null` (silhouette); `winnerVariantFor` maps Hakari **and Yuta** to `gamble`, and any unmapped winner to `shadow` (silhouette).
- 390 face-off: fighters sit at the side edges and are partly cropped in portrait, but both are clearly visible and split left/right with nameplates.

### 5. Cutscenes Auto/Full/Short/Off (LocalDraft → Custom Rules)

- UI: AUTO / FULL / SHORT / OFF buttons; selected has `bg-blue-600`. Persistence after reload confirmed at 1440 (OFF, FULL, SHORT, OFF again; `jjk.cutscenes.mode` + selected button) and 390 (OFF, SHORT; AUTO = key absent + AUTO selected).
- **Auto**: first run = full (13-shot clip, full seal/draft lf, full BF 2.26 s, full domain/winner); once seen = short: clip 7 shots, BF 1.36 s, seal 1.49–1.71 s, domain/winner short.
- **Full**: full 13-shot clip run at 1440 (`logs/m3-full-1440.json`); explicit FULL selected + persisted (screenshot).
- **Short**: explicit SHORT selected + reload verified both sizes. 390: seal 1.48 s, draft 1.63 s, clip **7 shots**: `clash-start-faceoff` 7651, `red-slash-2` 10724, `street-2` 12357, `impact-flash` 15657, `purple-domain-2` 19458, `domain-clash-shrine` 24457, `domain-clash-end` 26807 → complete 28275 → gone 28458 (183 ms). 1440 (Auto repeat): same 7 shots at 6692, 9948, 11908, 15417, 19185, 24281, 26903 → gone 28568 (185 ms). The 7 are a subset of the 13 full shots.
- **Off**: verifies after reload both sizes; no seal/draft/lottery overlays, no clip gate chunk/hint (`offLog []`, comparison 266 ms after Finish Draft at 1440), no in-match BF/domain/winner (only the `ui ''` event in the OFF runs); rows run naturally. Before the fix the gate's loading hint + cover flashed in OFF mode.

### 6. Stat rows (OFF mode, no cutscene interruptions)

Holds measured identically at 390 and 1440 (`logs/off-1440.json`, `logs/off-390-rows.json`):

| row                    | hold (ms) | row              | hold (ms) |
| ---------------------- | --------- | ---------------- | --------- |
| Strength               | 1008      | Domain Expansion | 1658–1801 |
| Speed                  | 1008      | Cursed Tool      | 1329–1336 |
| Durability             | 1732–1734 | Special Power 1  | 1731–1734 |
| Cursed Energy (tapped) | 602       | Special Power 2  | 1730–1731 |
| Cursed Technique       | 1809–1810 | Shikigami        | 1656–1658 |
| Body                   | 1329–1334 | Battle IQ        | 1610–1612 |
| Vow Pact               | 1814–1817 |                  |           |

- Blowout rows ≈ 1.0 s (1008–1014 ms); close rows ≈ 1.7–1.8 s (1658–1817 ms).
- **Tap advance**: click 500 ms into Cursed Energy → next row appeared 102–104 ms later.
- **Total**: natural sum ≈ 20.25 s vs old fixed 2.0 s × 13 = 26.0 s → **~22 % faster** (measured off-run: 19.3 s with one tapped row).

### 7. Round 18 stills re-shot

`round18-reshoot/1440x900/` and `round18-reshoot/390x844/`: all 13 stills, full frame, no bars. Shot 7 is the new clip 04 impact-flash (Gojo + 閃光 IMPACT FLASH), 1440 and 390.

## After merge: `origin/ui/page-transition` (`702c125`)

Merged `ui/page-transition` into `cutscenes/clip-cutscenes` on top of `2b10cc1`.
Conflicts were resolved to keep both sides:

- `ClashRow.tsx`: round 19 stat-bar transition (`duration: 0.7`) kept; the incoming branch's shadow-glow removal kept.
- `CutsceneLoader.tsx`: the `silent` opaque-cover branch is kept; the non-silent spinner panel uses the incoming `rounded-xl` style without glow.
- `LocalDraft.tsx`: import line only.

Auto-merged with both sides: new landing page transition + veil (`Home.tsx`, `App.tsx`, `index.css`, `pageTransition.ts`, `GameFooter.tsx`) and all round 19/20 cutscene and stat-row code (`startClashGate` OFF bypass, draft-complete preload, phase overlays, cutscene settings, `.cutscene-wipe`).

### Checks after merge

- `npx tsc --noEmit` 0 errors; `npm run build` exit 0; `npx vitest run` 18 files / 103 tests pass.
- Production chunks: `LocalDraft-*.js` 45.42 kB (gzip 11.67 kB), `CursedConvergenceTransition-*.js` 14.66 kB (gzip 4.92 kB), `PhaseTransitionCutscene-*.js` 8.33 kB (gzip 2.95 kB), `BlackFlashCutscene-*.js` 51.29 kB (gzip 17.60 kB), `CutsceneLoaderGate-*.js` 2.67 kB (gzip 1.27 kB), main `index-*.js` 377.65 kB (gzip 122.36 kB).

### Landing move Home -> `/play` (dev Vite server, rAF sampler)

Logs: `logs/postmerge-landing-1440.json`, `logs/postmerge-landing-390.json`.

| step                                        | 1440x900   | 390x844    |
| ------------------------------------------- | ---------- | ---------- |
| click "Start Playing" -> URL `/play`        | 264 ms     | 269 ms     |
| start menu painted (12 buttons, under veil) | 290 ms     | 286 ms     |
| veil gone, game fully visible               | **448 ms** | **417 ms** |
| spinner samples                             | 0          | 0          |
| cutscene / phase overlay samples            | 0          | 0          |
| longest frame gap                           | 48 ms      | 19 ms      |

- Click to game ready is under 0.7 s at both sizes. The veil (`.page-reveal-veil`) covers the swap (`#050505` page, no white or blank frame) and fades out over the complete menu as one block. No spinner, no overlay.
- Stills: `postmerge-play-arrived-1440x900.png`, `postmerge-play-arrived-390x844.png`.
- **Back**: browser Back from `/play` returns to Home with "Start Playing" visible, at 1440 and 390.
- **Start Playing again** (1440): second move lands with `.landing-arrived`, veil and 12 buttons.

### Direct `/play` keeps the old intro

Logs: `logs/postmerge-direct-play.json` (fresh URL load, rAF sampler, both sizes).

- `.landing-arrived` and `.page-reveal-veil` never appear.
- Title starts at scale 3 / opacity 0 and settles at scale 1 / opacity 1 by ~1.6 s.
- `Standard Protocol` stays at opacity 0 / scale 0.9 (delay 1.8 s) and settles (opacity 1, scale 1) at 4899 ms (1440) / 4124 ms (390) from navigation. 12 buttons, no error.
- Dev cold load shows the existing `LoadingSpinner` Suspense fallback while the `LocalDraft` chunk loads, then the intro plays (old behavior).

### Normal play after merge (1440, dev)

Log: `logs/postmerge-flow-1440.json`. After the landing move: Load Saved Draft -> Standard Protocol -> seal overlay -> draft overlay -> clip cutscene gate mounts (`.cd-root` / `.cc-root`) -> Skip -> comparison (`Initiate Expansion`). Round 20 flow is intact.

## Still open / limits

- **Clip cutscene `white-flash` shot cuts** (`.cc-flash`, full-viewport white layer animated per shot in `clips.css` / `shotList.ts`) are unchanged: round 17's clip spec asked for the white-flash cut style. They are not in Black Flash or the 3D/phase overlays. If "no white full screen flash anywhere" includes clip cut transitions, that is still failing and needs a style decision.
- At 1440 under software WebGL the BF `.bf-impact` DOM state is skipped between frames, so the 100 ms impact hold is only observable at 390 and in the unit timeline (1440 impact still comes from the 5-hit archive, first-impact time includes slow engine init).
- Dev-server lazy chunk load shows the transparent, text-only `phase-loading` hint briefly at Finish Draft (~0.3–0.9 s in dev; no spinner, no black frame). Production build chunk sizes: see "After merge" below.
- The seal phase's ban screen mounts ~0.83 s after the impact swap beat (0.8 s start-screen exit, hidden under the overlay). Draft and lottery swaps land on the exact beat.
- 390 face-off crops the fighters at the side edges (both still visible/split).
- 1440 archive variant stills were taken on the low tier (particles reduced) for speed; cast, staging and overlays are the same components as the in-match runs.
