# Landing page → game page transition: proof (after fix)

Branch `ui/page-transition`. Built with `npm run build` and served with `npm run preview`
(port 3000). Recorded in the Freebuff cloud browser (headless Chromium, software WebGL, no GPU)
at 1440×900 and 390×844.

Timing comes from an in-page `requestAnimationFrame` sampler. The clock starts at the button's
`click` event. The videos are CDP screencasts assembled to 30 fps. Both recordings start about
0.5 s before the click and hold the settled game page for about 0.8 s.

## Measured results

| Step | 1440×900 | 390×844 |
| --- | --- | --- |
| Click → Home starts leaving (`.landing-leaving`) | 8 ms | 9 ms |
| URL becomes `/play` | 258 ms | 276 ms |
| Draft page mounted and painted under the veil (12 buttons in DOM) | 292 ms | 276 ms |
| Veil gone, game fully visible | **525 ms** | **476 ms** |
| **Transition length (click → game fully visible)** | **525 ms** | **476 ms** |
| **Longest frame gap** (window: click −100 ms to +1.2 s) | **50 ms** at 258 ms (the swap frame) | **17 ms** at −74 ms |
| Spinner or cutscene overlay during the move | none | none |

What happens in that window:

1. **0–240 ms:** Home content and its background fade out (`opacity` 1 → 0, `translateY` up to
   −10 px). No spinner, no cutscene, no overlay.
2. **~258–292 ms:** the route swaps to `/play`. The screen is the same `#050505` as both pages.
   `LocalDraft` mounts with all 12 start-menu buttons already in the DOM, fully laid out, under
   a `#050505` veil (`.page-reveal-veil`).
3. **292–525 ms (1440) / 276–476 ms (390):** the veil fades out over 200 ms. The whole start
   menu (title, subtitle, mode buttons, secondary buttons, footer) is revealed as one block.
   Nothing appears after the fade.

Prefetch: the `/play` chunk (`LocalDraft-*.js`) was loaded on idle before the click in both
recorded runs. A separate cold-cache test that clicked 300 ms after Home loaded (before the idle
prefetch) still swapped cleanly: draft page mounted at 272 ms, veil gone at 472 ms, no spinner.

## Files

- `after-1440x900.mp4`, `after-390x844.mp4` — screen recordings of the transition.
- `after-<viewport>-01-home.png` — Home just before the click (−93 ms).
- `after-<viewport>-02-home-exit.png` — Home fading out (124 ms / 123 ms).
- `after-<viewport>-03-swap-dark.png` — swap frame, pure `#050505` (274 ms / 273 ms).
- `after-<viewport>-04-game-reveal.png` — veil fading out over the complete draft menu
  (407 ms / 373 ms).
- `after-<viewport>-05-game-ready.png` — settled draft menu (574 ms / 540 ms).

Before-fix evidence is in `REPRO.md` and `repro/`.

## Also checked on the same production build

- **Direct `/play` (cold):** the original staggered intro still plays. The title starts at
  2.87× scale with opacity ~0, `.landing-arrived` is absent, and it settles at scale 1, opacity 1.
- **Back button:** `/play` → browser Back returns to Home with the Start Playing button; a second
  Start Playing runs the transition again. The hero title (`JJK STAT CLASH`) also starts it.
- **Reduced motion** (`prefers-reduced-motion: reduce`): instant swap — URL `/play` and the draft
  menu at 23 ms, no veil, no fade.
- **Errors:** no page errors. One console 404 for `/_vercel/insights/script.js` is the Vercel
  Analytics script on the local preview host; it is not app code and was there before.
- **Checks:** `npm run lint` (tsc --noEmit) exit 0, `npm run build` exit 0, `npx vitest run`
  10 files / 67 tests pass.

## Not checked

- Real GPU hardware, real phones, slow network throttling, Safari and Firefox (only headless
  Chromium in this VM was available).
- In-game phase transitions and other cutscenes were not touched or re-tested; the Home path no
  longer plays the 3D site intro. `SiteIntroCutscene` and `HomeDomainOverlay` files are
  unchanged and the site intro is still in the `/cutscenes` archive.
