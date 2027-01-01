# Round 22 proof — Start Playing transition (Home → /play)

Base: `2e55397` (`main`). Viewports: **1440x900** and **390x844**.
Environment: production build (`npm run build`) served by `vite preview` at `127.0.0.1:4176`. Headless Chromium (Playwright headless shell), software WebGL (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --no-sandbox`), DPR 1, `hardwareConcurrency=4`, `deviceMemory=8`. The VM has 2 vCPUs and a steady background load, so absolute numbers are one sample. All raw data is in `logs/`.

## 1. What the transition is

A short app-level overlay (`src/components/LandingTransition.tsx`, state machine in `src/utils/landingTransition.ts`, styles in `src/index.css`) that survives the route change.

1. **Click Start Playing** (or the hero title): the overlay mounts at once and covers the page.
   - **Slash mode (default):** a black plate with a hard slanted edge and a red leading bar sweeps in from the right (180 ms). Four curse-energy streaks (three red, one gold, slanted, CSS gradients) cross the cover. At 85–205 ms the inked game name stamps on: `JJK STAT` (off-white) / `CLASH` (red) with hard offset shadows (black + red / black + gold), skewed type, a red seal sigil with dark/gold slashes, a mono kicker `CURSED ENTRY // GATE 01`, and a hard red/gold underline.
   - **Fade mode (reduced motion or low-end device):** plain black veil fades in 90 ms, fades out 180 ms. No plate, no type, no streaks.
2. **Game ready underneath:** at the same time Home loads the `/play` chunk (already warmed by the idle preload / hover). The route swap happens only after the chunk is loaded **and** the cover has run for 210 ms (90 ms in fade mode). `/play` mounts with `landingArrival` set, so its long staggered intro is skipped and the start menu renders in its final layout. `LocalDraft` signals `markLandingPainted()` after two animation frames; only then does the overlay enter **reveal**. A 1200 ms watchdog starts the reveal anyway if paint is never signalled, so the overlay can never stick.
3. **Reveal:** the plate slashes off to the left in 230 ms with a red-orange cursed-energy trail, while the title slides out. During reveal the overlay is `pointer-events: none`, and it unmounts when the reveal ends. The game is then interactive.

Effects, timing and type only: no 3D, no characters, no props, no images, no canvas, no spinner, no white flash. Only `transform` and `opacity` animate.

Other changes: `Home.tsx` starts the transition and waits for chunk + cover before navigating; `LocalDraft.tsx` drops the old veil, adds `data-landing-arrival`, and signals paint; `App.tsx` mounts the overlay; `pageTransition.ts` keeps the chunk loader + arrival flag; the old landing fade / `.page-reveal-veil` CSS is removed. Direct `/play`, `/play/local` and Back to Home are untouched.

## 2. Measured click → game usable

`measure.mjs` clicks the real **Start Playing** button, records rAF frame gaps, and marks "usable" when the overlay is gone, the route is `/play`, the start menu has painted, and a hit-test on the **Standard Protocol** button centre hits that button. In the warm runs the page sits 2.6 s on the landing page before the click (idle preload done); "cold" clicks as soon as the button is clickable (no extra wait).

| run                           | mode  | click → usable | avg fps | longest gap  | gaps >50 ms | gaps >100 ms | phase marks after click (ms)                                              |
| ----------------------------- | ----- | -------------- | ------- | ------------ | ----------- | ------------ | ------------------------------------------------------------------------- |
| 1440 warm                     | slash | **611.7 ms**   | 27.8    | **166.8 ms** | 5           | 1            | cover 73, /play cover 232, game painted 309, reveal 385, overlay gone 611 |
| 390 warm                      | slash | **526.2 ms**   | 55.1    | **66.6 ms**  | 1           | 0            | cover 40, /play game painted 232, reveal 334, overlay gone 526            |
| 1440 cold                     | slash | **601.7 ms**   | 48.2    | 83.4 ms      | 2           | 0            | cover 20, /play cover 299, game painted 342, reveal 368, overlay gone 601 |
| 390 cold                      | slash | **552.4 ms**   | 50.7    | 66.7 ms      | 1           | 0            | cover 18, /play cover 248, game painted 274, reveal 363, overlay gone 552 |
| 1440 reduced motion           | fade  | **377.9 ms**   | 50.3    | 116.7 ms     | 1           | 1            | cover 18, /play game painted 134, reveal 190, overlay gone 378            |
| 390 reduced motion            | fade  | **447.1 ms**   | 40.3    | 133.4 ms     | 1           | 1            | cover 29, /play game painted 187, reveal 266, overlay gone 447            |
| 1440 low-end (2 cores / 2 GB) | fade  | **421.4 ms**   | 28.5    | 150 ms       | 3           | 1            | cover 25, /play game painted 122, reveal 197, overlay gone 421            |
| 390 low-end (2 cores / 2 GB)  | fade  | **350.1 ms**   | 71.4    | 33.3 ms      | 0           | 0            | cover 15, /play game painted 129, reveal 172, overlay gone 350            |

All eight runs are under 1 s from click to usable. Phase marks are sampled on animation frames, so the first cover mark lags the click by up to one frame and reveal/gone marks lag by up to one frame on slow frames (the 1440 warm longest gap is 166.8 ms).

### Direct links and Back to Home

| check                                                                                                        | 1440                                                                                                                                | 390                                              |
| ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `/play`                                                                                                      | no transition overlay ever mounts (`ltSeen: false`), no `data-landing-arrival`, normal intro path, Standard Protocol button present | same                                             |
| `/play/local`                                                                                                | same                                                                                                                                | same                                             |
| Back to Home: Start Playing → /play usable → Standard Protocol → bottom **Menu** → `/` → Start Playing again | back home works, second move usable **560.3 ms** (overlay gone, game ready)                                                         | back home works, second move usable **505.2 ms** |

## 3. Stills

Frozen frames from `stills.mjs` (it holds the cover or reveal-finish timer and scrubs the CSS animations to the exact time; capture via CDP):

| file                           | what it shows                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------- |
| `stills/1440-nav-70ms.png`     | 1440: red-edged plate entering from the right over the landing page, streak crossing        |
| `stills/1440-nav-205ms.png`    | 1440: covered plate with inked title, seal sigil, kicker and streaks                        |
| `stills/1440-reveal-70ms.png`  | 1440: plate leaving with red-orange trail, title fading out, game page peeking on the right |
| `stills/1440-reveal-150ms.png` | 1440: game start page fully revealed                                                        |
| `stills/1440-game.png`         | 1440: settled game page after the move                                                      |
| `stills/390-nav-70ms.png`      | 390: slash entering over the landing page                                                   |
| `stills/390-nav-205ms.png`     | 390: covered plate with title, sigil, kicker and streaks                                    |
| `stills/390-reveal-70ms.png`   | 390: plate leaving with red trail, game cards behind                                        |
| `stills/390-reveal-150ms.png`  | 390: game start page revealed                                                               |
| `stills/390-game.png`          | 390: settled game page                                                                      |

## 4. Open / limits

- Measured in headless Chromium with software rendering on a 2-vCPU VM with background load, not on a real GPU or physical phone. Frame rates move between runs.
- The 1 s target holds when the `/play` chunk is warm (idle preload) or loads within the cover time on local preview. On a slow network the cover holds the static title plate (no spinner) until the chunk arrives, so the move can take longer than 1 s; time-to-usable then follows the download.
- Reduced motion and low-end devices (`isLowEndDevice()`: saveData, 2G, ≤2 cores or ≤2 GB, or coarse pointer with ≤4 cores / ≤4 GB) get the fast fade by design, not the slash.
- Stills freeze CSS animations at chosen times; real-device font rendering may differ (Space Grotesk / JetBrains Mono from Google Fonts; the sandbox had no CJK glyphs on the landing page in some frames).

## 5. Checks

- `npx tsc --noEmit` — pass (exit 0).
- `npm run build` — pass.
- `npx vitest run` — 18 files, 103 tests passed.

## 6. Reproduce

```bash
export FONTCONFIG_FILE=/tmp/r21/fonts.conf
export LD_LIBRARY_PATH=/tmp/arsys/usr/lib/x86_64-linux-gnu:/tmp/arsys/lib/x86_64-linux-gnu:/tmp/arsys/usr/lib
npm run build && npx vite preview --port 4176 --host 127.0.0.1 &
cd docs/cutscene-review/round22
node measure.mjs --base http://127.0.0.1:4176 --viewport 1440x900 --out logs/full-1440.json
node measure.mjs --base http://127.0.0.1:4176 --viewport 390x844 --kind reduced --out logs/reduced-390.json
node measure.mjs --base http://127.0.0.1:4176 --viewport 1440x900 --kind direct --out logs/direct-1440.json
node measure.mjs --base http://127.0.0.1:4176 --viewport 1440x900 --kind back --out logs/back-1440.json
node stills.mjs --base http://127.0.0.1:4176 --viewport 1440x900 --freeze nav --times 70,205 --outDir stills --prefix 1440
```
