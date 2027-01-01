# Clip cutscene source clips

Six clips cut from the reference videos Abhinav chose (2026-12-31). All are 960x540, H.264, yuv420p, no audio track, faststart, in `public/cutscene-clips/`.

Why clips: the code-built 3D cutscenes read as low detail to Abhinav. He wants the cutscenes to use real anime footage as the base.

Copyright: these clips come from a fan animation and an AI-made cinematic on YouTube, not from licensed footage. Abhinav knows the risk and chose to use them for now. Sources are listed so they can be swapped or removed later.

## Sources

| Source | Video                                            | Author                                                                           |
| ------ | ------------------------------------------------ | -------------------------------------------------------------------------------- |
| A      | Fyemaj, "Gojo vs Sukuna Full Video               | Jujutsu Kaisen Fan Animation", 8:15, `youtube.com/watch?v=JJDdDe47rvo`           | fan animation, Gojo vs Sukuna    |
| B      | MUGEN X, "Gojo vs Sukuna: The First Domain Clash | AI Animated Cinematic (Jujutsu Kaisen)", 15 s, `youtube.com/watch?v=memJHX1SHUs` | AI-made, monochrome domain clash |

Not used: Crunchyroll "Black Flash!" (`oX4TFLIxWNU`, has a TOHO logo watermark and subtitles on every frame) and Himura509AI "Triple Domain Expansion" (`XP-bt1qE3Ug`, Chinese subtitles and a channel end card). Raw downloads of all four are in the Buffy thread folder, not in the repo.

## Clips

| File                       | Size                   | Source and in-out  | Length | What happens                                                                                                                             |
| -------------------------- | ---------------------- | ------------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `01_duel_clash_start.mp4`  | 2,591,258 B (2.47 MiB) | A 1:41.5 to 1:57.0 | 15.5 s | Gojo blue cursed-energy fists, wide street stand-off, both dash in, red fist clash, aerial run, a glimpse of the void clash, Gojo's eye. |
| `02_duel_red_slash.mp4`    | 3,340,049 B (3.19 MiB) | A 1:57.0 to 2:17.0 | 20.0 s | Red-tinted Sukuna counter slashes, rubble and debris, flip through the air, white slash burst, dark slash burst, Gojo looking up.        |
| `03_duel_street.mp4`       | 3,901,611 B (3.72 MiB) | A 2:17.0 to 2:43.0 | 26.0 s | Street dash and chase, close clashes, Sukuna grin, blue hit, white and red bursts, fists meet, purple aura starts.                       |
| `04_duel_impact_flash.mp4` | 2,673,026 B (2.55 MiB) | A 2:43.0 to 2:57.0 | 14.0 s | White impact frames and black silhouettes, blue eye close-up, blue-white flashes, blue domain shapes, Sukuna hand close-up.              |
| `05_duel_purple.mp4`       | 2,729,870 B (2.60 MiB) | A 2:57.0 to 3:16.0 | 19.0 s | Purple cursed energy, glowing purple orb, Gojo with bright eyes, purple lightning. Good for the Domain Expansion beat.                   |
| `06_domain_clash_mono.mp4` | 2,834,417 B (2.70 MiB) | B 0:00 to 0:13.2   | 13.2 s | Monochrome domain clash: ruined city, Malevolent Shrine, Gojo and Sukuna inside their domains. No subtitles or logos.                    |

All six clips total 18,070,231 B (17.23 MiB). Clip 05 was re-cut in `e7c4a02` (2026-12-31) to remove baked-in letterbox bars, and clip 04's remaining 32 px top/bottom bars (from frame 140, t = 5.833 s, to the end) were cropped at source in Round 19: the picture area (960x476 at y = 32) is scaled back to 960x540. Every clip is now clean full-bleed 960x540, and the player applies no zoom.

## Notes for the player

- Every clip starts and ends inside a shot, so a hard cut at the clip boundary lands on motion. Clip 02 has one dark frame near 7 s; cut around it or flash through it.
- All clips are silent. The game's own cues supply sound.
- Source A has no burned subtitles across these ranges.

## Round 17 clip cutscene (the clash renderer)

The clip cutscene is now the default renderer for the in-game clash duel when the draft reaches its end (`ClashDuelGate`). Code: `src/cutscenes/clips/` (`types.ts`, `shotList.ts`, `player.ts`, `clips.css`, `index.ts`). The 3D duel in `src/cutscenes/clash-duel/` stays behind a flag as the fallback.

### Renderer flag

| Setting                                     | Result                                                              |
| ------------------------------------------- | ------------------------------------------------------------------- |
| default                                     | clip cutscene                                                       |
| `?clash3d=1` in the URL                     | 3D duel                                                             |
| `localStorage['jjk-clash-renderer'] = '3d'` | 3D duel                                                             |
| `?clash3d=0` in the URL                     | clip cutscene (overrides storage)                                   |
| reduced motion                              | legacy CSS transition (as before)                                   |
| any clip fails to load / prepare / decode   | automatic fallback to the 3D duel, then legacy if 3D is unsupported |

The `/clash-duel` dev preview route still mounts the 3D duel directly.

### Shot list (`src/cutscenes/clips/shotList.ts`)

12 shots, 38.70 s total. In/out are source-clip seconds; timeline seconds account for speed.

| #   | Shot id               | Beat              | Clip                       | In (s) | Out (s) | Speed | Cut         | Timeline    |
| --- | --------------------- | ----------------- | -------------------------- | ------ | ------- | ----- | ----------- | ----------- |
| 1   | `clash-start-open`    | clash start       | `01_duel_clash_start.mp4`  | 0.00   | 2.30    | 1.0   | hard (open) | 0.00-2.30   |
| 2   | `clash-start-faceoff` | clash start       | `01_duel_clash_start.mp4`  | 5.80   | 8.42    | 0.85  | white flash | 2.30-5.38   |
| 3   | `red-slash-1`         | red slash counter | `02_duel_red_slash.mp4`    | 0.85   | 1.95    | 1.0   | black       | 5.38-6.48   |
| 4   | `red-slash-2`         | red slash counter | `02_duel_red_slash.mp4`    | 2.33   | 3.95    | 1.0   | white flash | 6.48-8.10   |
| 5   | `street-1`            | street fight      | `03_duel_street.mp4`       | 5.35   | 9.90    | 1.0   | hard        | 8.10-12.65  |
| 6   | `street-2`            | street fight      | `03_duel_street.mp4`       | 13.55  | 16.85   | 1.0   | white flash | 12.65-15.95 |
| 7   | `impact-flash`        | impact flash      | `04_duel_impact_flash.mp4` | 6.30   | 10.10   | 1.0   | white flash | 15.95-19.75 |
| 8   | `purple-domain-1`     | purple domain     | `05_duel_purple.mp4`       | 0.25   | 3.75    | 0.9   | white flash | 19.75-23.64 |
| 9   | `purple-domain-2`     | purple domain     | `05_duel_purple.mp4`       | 8.00   | 13.00   | 1.0   | hard        | 23.64-28.64 |
| 10  | `domain-clash-1`      | domain clash      | `06_domain_clash_mono.mp4` | 2.05   | 6.15    | 1.0   | black       | 28.64-32.74 |
| 11  | `domain-clash-2`      | domain clash      | `06_domain_clash_mono.mp4` | 7.47   | 11.95   | 1.0   | white flash | 32.74-37.22 |
| 12  | `domain-clash-end`    | domain clash      | `06_domain_clash_mono.mp4` | 11.98  | 13.16   | 0.8   | white flash | 37.22-38.70 |

Skipped source footage: clip 02 2.04-2.25 s (dark frames), clip 03 4.5-4.6 / 5.14-5.32 / 20.3-20.46 / 22.84-23.08 s (black frames) and the scene cut at 10.17 s, clip 04 2.7-3.04 s (black frames), clip 05 15.7-15.9 s (black frame), clip 01 8.5-8.85 s (white flash), clip 06 6.2-7.2 s (shows other characters: girl + Megumi).

### Player (`src/cutscenes/clips/player.ts`)

- Two pooled `<video>` layers (A/B), 960x540 H.264 clips, `muted`, `playsInline`, `preload="auto"`. No clip audio: all sound comes from the existing cue table (`playCutsceneCue`, cue names in `CLASH_CLIP_CUES`).
- Lazy: `ClashDuelGate` dynamic-imports `./clips`, so the module, CSS and clips load only when a clash starts; `/` and `/play/local` load no three and no clip files until then.
- Preloading: the next shot's clip is loaded and seeked on the hidden layer as soon as the current shot starts. At the cut, if the next shot is not ready, the current clip pauses and holds its last frame at the cut point until it is ready (or a 5 s timeout fails over to the 3D duel).
- Sync: a `requestAnimationFrame` clock owns the timeline; drift over 120 ms is corrected by seeking the active video. Frame rate is capped at 60 Hz by rAF; decode cost is reduced on low-end devices (`isLowEndDevice()`) by dropping canvas DPR to 1 and drawing fewer particles.
- Effects on a DPR-capped canvas: impact flash, speed lines (radial/horizontal), red streaks, black streaks, film grain (overlay blend, 24 fps boil). CSS/DOM: vignette, start/end fade, white-flash cuts, black dip cuts, camera push-in / pan / hit shake on `.cc-stage`, and title cards ported from the 3D overlay (`slam`, `brush`, `ink`, `vertical`, `tag`, `band`, `name`).
- Same gate contract as the 3D duel: Skip button, Esc/Space/Enter skip, phase swap on mount, completion once, end returns to the compare screen.

### Browser verification (2026-12-31, real Chromium on `/play/local`)

- `/` and `/play/local` before the gate: no requests for `/cutscene-clips/*`, `src/cutscenes/clips/*` or three chunks. The clips module + CSS + player chunk (`index-CGwQwlU_.js`, 27.3 kB) is fetched only after Finish Draft; clip files load one by one during the cutscene (all 206 partial responses).
- Default run at 960x540: gate loaded clips at 0.74 s, playback started at 1.24 s, gate closed at 39.93 s (playback 38.69 s = shot-list duration), all 12 shots played in order, no paused video, no page or console errors, end returned to the compare screen.
- `?clash3d=1`: no clip requests, renderer `3d` playing after 3.2 s (two canvases), skip closed back to compare.
- Fallback test (route returns 404 for clip 01, `?clash3d=0`): renderer `clips` -> `3d` at 1.27 s, 3D playing at 3.63 s, skip closed back to compare; no page errors.
- Phone viewport 390x844 DPR 2: playback started at 1.08 s and played the full 38.67 s, overlay canvas 585x1266 (DPR capped at 1.5), no errors; title fit at 390 px confirmed by a standalone 390 px render of `clips.css`.
- `blackdetect` on the recording: only the intentional 0.37 s fade-in at t=0 is dark; no black gap at any of the 11 cuts. Freezedetect only flags source holds and the white/black cut masks (0.2-0.33 s).

### Review artifacts

- `docs/cutscene-review/round17/clip-cutscene.mp4`: 960x540, H.264 yuv420p, 30 fps, silent, 38.77 s, 15.4 MB. Full playthrough recorded from the running player on `/play/local` (CDP screencast, trimmed to the cutscene, encoded CRF 25).
- `docs/cutscene-review/round17/still-01..12-*.jpg`: page screenshots taken inside the running player, one per shot (960x540). `still-13-domain-clash-sukuna.jpg` is a frame from the recording inside shot 11.

### Known big-screen issues

- Source is 960x540 H.264 upscaled to 1080p/1440p: edges are soft and fast motion (dash, slashes) shows compression smear; film grain at 0.13 also reads as noise on a large screen.
- Clip 04 and clip 05 have baked-in thin black letterbox bars at the top and bottom (visible in `still-07`, `still-08`, `still-09`); the full-screen player cannot remove them.
- Styles change between shots: source A is saturated colour fan animation, source B (clip 06) is a monochrome AI cinematic; the move from shot 9 to shot 10 is a clear style change even with the black cut. Source A itself varies: clip 02's close-up grin (shots 3-4, `still-03`, `still-04`) is rough and off-model and reads as a different character.
- Clip 06 monochrome wide shots are washed out and low contrast; the canvas black-streaks overlay reads as flat semi-transparent grey bars on those white frames (`still-11`), not ink streaks. Sukuna's face/render also shifts between shots 11 and 12.
- Shot 5 opens on a dark storefront frame (FamilyMart sign clearly readable); real-world FamilyMart branding is visible in clip 03 and in clip 01 (`still-01`). Copyright/trademark risk stays with the source choice.
- Some shots keep the source's own camera move under the added push/pan/shake, so the frame drifts more than the 3D duel did.
- During the first ~0.7 s of gate loading the skip button is unstyled (clips.css not fetched yet); it picks up `.cc-skip-btn` as soon as the module lands.

## Round 19 clip 04 source fix

- Clip 04 (`04_duel_impact_flash.mp4`): frames 0-139 (0.00-5.79 s) stay 960x540. From frame 140 (t = 5.833 s) to the end, the 32 px baked black bars top and bottom were cropped (`crop=960:476:0:32`) and the 476-row picture was scaled back to 960x540 with lanczos. Re-encoded H.264 yuv420p, 24 fps, 336 frames, 14.0 s, silent, faststart, 2,673,026 B. `cropdetect` from 5.8 s to the end now reports `960:540:0:0` for every frame, and top/bottom rows carry picture luma instead of black.
- Shot 7 (`impact-flash`) `zoom: 1.135` was removed from `src/cutscenes/clips/shotList.ts`; the unused `ClipShot.zoom` field and the player's `video.style.transform` scale were removed too. Shot framing is unchanged (6.30-10.10 s, timeline 15.95-19.75 s), now 1:1 instead of an upscaled crop.
- Round 18 stills and recording in `docs/cutscene-review/round18/` were captured before this source re-cut and still reflect the old zoomed shot 7; they were not re-recorded.

## Round 18 clip cutscene fixes

The Round 17 big-screen issues fixed in the player and shot list. Code: `src/cutscenes/clips/` and the always-loaded `.cc-skip-btn` block in `src/index.css`.

### Source re-cut (`e7c4a02`)

- Clips 04 and 05 are re-cut, smaller (sizes in the Clips table above) and still 14.0 s / 19.0 s long, so the clip-level in/out points still line up. Boundary frames checked: clip 04 6.30 s is the blue eye close-up and 10.10 s is the blue energy burst; clip 05 0.25 s opens the blue/red orb clash, 3.75 s is the purple clash burst, 8.00 s is Gojo's lightning-eyed close-up, 13.00 s ends the lightning close-up run, 13.82 s is Gojo's lightning close-up, 15.45 s is Sukuna's chin as the clip ends.
- Clip 05 is clean 960x540 full-bleed. Clip 04 is full-bleed for the first ~6 s, then still carries 32 px baked bars top and bottom for the rest of the clip. Shot 7 (`impact-flash`, 6.30-10.10 s) sits inside the barred part, so `ClipShot.zoom = 1.135` on that shot (1.135 = 540 / 476, the clean height) scales the video layer to crop the bars. `cropdetect` over the whole clip reports 960:540 because the first 6 s have no bars; the bars only show from ~6.0 s.

### Shot list (Round 18)

13 shots, 36.096 s total. Changes from Round 17: clip 06 is cut down to 5.825 s across 3 shots (shots 10, 12, 13) and graded warm; clip 05 adds `domain-clash-hollow` (shot 11) to carry the hollow purple beat; `blurPatch` added to shots 1 and 5; `zoom: 1.135` on shot 7.

| #   | Shot id               | Beat              | Clip                       | In (s) | Out (s) | Speed | Cut         | Timeline    | Round 18                                                                                   |
| --- | --------------------- | ----------------- | -------------------------- | ------ | ------- | ----- | ----------- | ----------- | ------------------------------------------------------------------------------------------ |
| 1   | `clash-start-open`    | clash start       | `01_duel_clash_start.mp4`  | 0.00   | 2.30    | 1.0   | hard (open) | 0.00-2.30   | 8 `blurPatch` ellipses over the storefront signs                                           |
| 2   | `clash-start-faceoff` | clash start       | `01_duel_clash_start.mp4`  | 5.80   | 8.42    | 0.85  | white flash | 2.30-5.38   | ink title `渋谷事変 SHIBUYA INCIDENT - NIGHT`                                              |
| 3   | `red-slash-1`         | red slash counter | `02_duel_red_slash.mp4`    | 0.85   | 1.95    | 1.0   | black       | 5.38-6.48   | -                                                                                          |
| 4   | `red-slash-2`         | red slash counter | `02_duel_red_slash.mp4`    | 2.33   | 3.95    | 1.0   | white flash | 6.48-8.10   | -                                                                                          |
| 5   | `street-1`            | street fight      | `03_duel_street.mp4`       | 5.35   | 9.90    | 1.0   | hard        | 8.10-12.65  | 20 `blurPatch` ellipses over the storefront signs (windows 6.14-9.9 s)                     |
| 6   | `street-2`            | street fight      | `03_duel_street.mp4`       | 13.55  | 16.85   | 1.0   | white flash | 12.65-15.95 | -                                                                                          |
| 7   | `impact-flash`        | impact flash      | `04_duel_impact_flash.mp4` | 6.30   | 10.10   | 1.0   | white flash | 15.95-19.75 | `zoom: 1.135` crops clip 04's residual 32 px baked bars                                    |
| 8   | `purple-domain-1`     | purple domain     | `05_duel_purple.mp4`       | 0.25   | 3.75    | 0.9   | white flash | 19.75-23.64 | ink title `領域展開 DOMAIN EXPANSION`                                                      |
| 9   | `purple-domain-2`     | purple domain     | `05_duel_purple.mp4`       | 8.00   | 13.00   | 1.0   | hard        | 23.64-28.64 | ink title `無量空処`, red ink streaks                                                      |
| 10  | `domain-clash-shrine` | domain clash      | `06_domain_clash_mono.mp4` | 2.05   | 4.40    | 1.0   | black       | 28.64-30.99 | `cutHold: 0.14`, `grade: warm`, ink title `伏魔御廚子 MALEVOLENT SHRINE` on the black hold |
| 11  | `domain-clash-hollow` | domain clash      | `05_duel_purple.mp4`       | 13.82  | 15.45   | 1.0   | white flash | 30.99-32.62 | new shot; brush title `茈 HOLLOW PURPLE` mid-right                                         |
| 12  | `domain-clash-seals`  | domain clash      | `06_domain_clash_mono.mp4` | 9.90   | 11.90   | 1.0   | white flash | 32.62-34.62 | `grade: warm`, slam title `拮抗 DOMAIN CLASH` top                                          |
| 13  | `domain-clash-end`    | domain clash      | `06_domain_clash_mono.mp4` | 11.98  | 13.16   | 0.8   | white flash | 34.62-36.10 | `grade: warm`, titles `決着 THE CLASH ENDS` + `勝者 五条 悟 WINNER - GOJO SATORU`          |

### What each fix does now

1. **Clip 06 style break.** Clip 06 is cut from 38.7 s of source across three long shots to 5.825 s across three short shots (shots 10, 12, 13: 2.35 s + 2.00 s + 1.48 s). Clip 05 shot 11 (`domain-clash-hollow`, 1.63 s) carries the hollow purple beat inside the domain clash, so clip 06 now reads as a short warm-toned domain cutaway instead of a second film. All three clip 06 shots use `grade: 'warm'`: `sepia(0.68) saturate(2.25) contrast(1.3) hue-rotate(-8deg)` on the video layer, which turns the monochrome source amber/gold with deeper contrast and saturation. Shot 10 cuts on black with `cutHold: 0.14` (about 4 frames of black) and the ink title `伏魔御廚子 MALEVOLENT SHRINE` assembles on the black hold (title starts 0.03 s into the shot, lasts 1.5 s), then the graded city fades up under it. Titles now sit above the flash/black mask layers, so the title card draws over the black hold instead of being hidden by it.
2. **Grain and streaks.** Film grain dropped from 0.13 to 0.06 on wide shots in the high profile (0.035 in the low-end profile). Black streaks are no longer flat translucent bars: each is drawn as a tapered, layered ink stroke (`inkStroke`) with soft edges and a pressure-style taper; red strokes use additive blending (`lighter`). An 18-row luma sample of the current frame gates streak opacity with `1 - smooth(0.52, 0.70, luma)`, so both black and red streaks stay off white/bright frames (white flash cuts, the cream title cards, clip 06's white bursts) and only draw on dark/mid-tone frames.
3. **Real-world branding.** New shot-list option `blurPatch?: BlurPatch[]` (`{ x, y, w, h, feather?, from?, to? }`, normalized source-clip coordinates, overlap past frame edges allowed, time windows in source-clip seconds). It is drawn on the 2D canvas (`drawBlurPatches`), not with CSS `backdrop-filter` (tested in Chromium: masks do not feather `backdrop-filter`, giving hard rectangles). For each active patch the current frame is drawn into a padded temp canvas at reduced resolution with `ctx.filter = blur(8.5px) brightness(0.82) saturate(0.87)`, darkened with a radial gradient, cut to a feathered ellipse with `destination-in`, and composited back through the camera transform. Shot 1 uses 8 patches across the opening (windows 0-1.84 s) and shot 5 uses 20 patches across the street beat (windows 6.14-9.9 s), following the source cuts. The FamilyMart sign text is unreadable in both clips; the patches read as soft out-of-focus depth blobs, not boxes. The temporary DOM/CSS patch boxes were removed.
4. **Softness on big screens.** High profile only: the video layer filter is `url(#cc-unsharp) contrast(1.05) saturate(1.04)`, where `#cc-unsharp` is a light unsharp mask: `feGaussianBlur stdDeviation="0.6"` plus `feComposite operator="arithmetic" k2="1.8" k3="-0.8"` (`1.8 * source - 0.8 * blur`). It was first built with `feConvolveMatrix`, but a 3x3 convolution ran at ~21 fps in software-rendered Chromium (measured rAF over 3 s) vs ~60 fps for the blur + arithmetic unsharp mask, so the blur version replaced it. Low-end profile (`isLowEndDevice()`) skips the unsharp filter and the base `contrast`/`saturate` lift, and drops grain to 0.035, so phones do not pay for the sharpening. Warm-graded shots still get the warm filter in low profile, without the unsharp filter.
5. **Skip button flash.** The `.cc-skip-btn` critical style (fixed position, mono font, border, background, padding, letter-spacing, hover) moved from lazy `src/cutscenes/clips/clips.css` into always-loaded `src/index.css`. Verified in the live gate: at the first poll where the gate Skip button existed (gate at 0.757 s after Finish Draft), `getComputedStyle` already returned `1px rgba(255, 255, 255, 0.55)` border, `rgba(4, 5, 10, 0.66)` background, JetBrains Mono, `10px 18px 10px 22px` padding, `3.36px` letter-spacing, and the `.cc-skip-btn` rule was present in loaded stylesheets. It is styled from the first painted frame now.
6. **Clean phone title still.** Phone run at 390x844 (mobile emulation), draft flow played to the gate, captured after the cut into shot 2 had settled: `phone-title-390.png` shows the ink title `渋谷事変 SHIBUYA INCIDENT - NIGHT` fully assembled and sharp at 390 px, bottom bar readable, and the blurred storefronts behind. No wipe, flash or transition frame in the still.

### Verification (2026-12-31, Chromium on `/play/local`)

- `npx tsc --noEmit`, `npx vitest run` (11 files, 77 tests) and `npm run build` pass.
- Live run: gate Skip styled at 0.757 s; playback started; shot changes observed at 0.02, 2.40, 5.45, 6.70, 8.24, 12.60, 15.99, 19.82, 23.59, 28.75, 31.39, 32.67, 34.72 s (shot-list timeline plus short preload holds), free-running page rAF ~40 fps, total playback 36.21 s vs 36.096 s timeline. One ~0.4 s preload hold at the cut into shot 11 (`domain-clash-hollow`, clip 05 on the layer that had clip 06) shows as a brief hold on the last graded clip 06 city frame before the purple cut; no skipped shots.
- Recording: 682 screencast frames selected over 36.13 s (median gap 0.05 s, max 0.30 s), encoded to `docs/cutscene-review/round18/clip-cutscene.mp4`: 960x540, H.264 yuv420p, 30 fps, silent, 36.20 s, 6.59 MB (`-preset slow -crf 25 -movflags +faststart`).
- `blackdetect=d=0.08:pix_th=0.10` on the recording reports only three dark stretches: 0.000-0.367 s (opening fade-in from black), 5.533-5.633 s (0.10 s, the fast black dip cut into shot 3), and 28.800-28.933 s (0.133 s, the deliberate `cutHold` black card into shot 10 with the title assembling on it). No other dark frames at any cut; no black gaps.
- `freezedetect=n=0.004:d=0.3` reports five 0.3 s near-static stretches (2.37-2.67, 11.67-11.97, 18.27-18.57, 23.47-23.77, 30.07-30.37 s) on low-motion frames, matching the 0.05 s median screencast gap; no longer freezes.

### Review artifacts (Round 18)

- `docs/cutscene-review/round18/clip-cutscene.mp4`: 960x540, H.264 yuv420p, 30 fps, silent, 36.20 s, 6.59 MB. Full playthrough from the running player on `/play/local`, CDP screencast trimmed to the cutscene, encoded CRF 25.
- `docs/cutscene-review/round18/still-01..13-*.jpg`: one frame per shot extracted from the recording at 0.90, 3.30, 5.95, 7.25, 10.60, 13.60, 17.00, 21.80, 26.00, 29.35, 31.55, 33.30, 35.30 s (960x540).
- `docs/cutscene-review/round18/transition-clip06-black-title.jpg`: frame at 28.95 s, the ink title `伏魔御廚子 MALEVOLENT SHRINE` assembling on the black hold before the graded city fades up.
- `docs/cutscene-review/round18/phone-title-390.png`: 390x844 phone screenshot of the title after the wipe settles.
- Round 17 artifacts in `docs/cutscene-review/round17/` are unchanged.

### Still wrong after Round 18

- Clip 04 still has the 32 px baked black bars from about 6.0 s to the end, so shot 7 relies on `zoom: 1.135` to crop them. That upscales the 960x476 picture area by 13.5% and costs some sharpness. A proper re-cut of clip 04 (0-14 s) should remove the bars and let the zoom be dropped.
- Source is still 960x540 H.264. The unsharp mask and contrast lift make edges hold up better at 1080p/1440p, but they cannot add detail: soft source edges and motion smear remain, and the 13.5% zoom on shot 7 makes that shot a bit softer.
- Clip 06 is still an AI-made cinematic and still looks simpler and softer than the fan animation even after the warm grade; the grade makes the cut read as a deliberate golden domain interlude, but the amber look differs from clip 05's purple/blue.
- Clip 02's close-up grin (shots 4) is still off-model, and clip 06's Sukuna render still shifts between shots 12 and 13.
- The blur patches are feathered ellipses placed by source time windows. They hide the FamilyMart text, but in a few frames the ellipse edge softens a character edge too (Sukuna's sleeve in shot 1, the kicking leg in shot 5). They read as depth of field/motion blur, though; if clips 01 or 03 are re-cut, the patch windows must be retimed.
- Shot 11 has a ~0.4 s preload hold on the previous shot's last frame before the cut (visible as a brief stillness on the graded city). Pre-warming both layers with clip 05 earlier would remove it.
- Resolved in Round 19: clip 04's bars are cropped at source and the shot 7 `zoom: 1.135` is dropped, so the 13.5% upscale sharpness loss on that shot no longer applies.
- The recording itself captured at ~20 fps in the cloud VM (median 0.05 s between frames, max 0.30 s), so the 30 fps mp4 has some duplicated frames. The player itself ran at ~40 fps in-page (SVG unsharp mask is desktop-only; low-end profile skips it).
- Source copyright/trademark risk stays with the source choice; the blur patches only hide the visible FamilyMart branding.
