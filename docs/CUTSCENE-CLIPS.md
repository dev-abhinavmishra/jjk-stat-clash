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

| File                       | Source and in-out  | Length | What happens                                                                                                                             |
| -------------------------- | ------------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `01_duel_clash_start.mp4`  | A 1:41.5 to 1:57.0 | 15.5 s | Gojo blue cursed-energy fists, wide street stand-off, both dash in, red fist clash, aerial run, a glimpse of the void clash, Gojo's eye. |
| `02_duel_red_slash.mp4`    | A 1:57.0 to 2:17.0 | 20.0 s | Red-tinted Sukuna counter slashes, rubble and debris, flip through the air, white slash burst, dark slash burst, Gojo looking up.        |
| `03_duel_street.mp4`       | A 2:17.0 to 2:43.0 | 26.0 s | Street dash and chase, close clashes, Sukuna grin, blue hit, white and red bursts, fists meet, purple aura starts.                       |
| `04_duel_impact_flash.mp4` | A 2:43.0 to 2:57.0 | 14.0 s | White impact frames and black silhouettes, blue eye close-up, blue-white flashes, blue domain shapes, Sukuna hand close-up.              |
| `05_duel_purple.mp4`       | A 2:57.0 to 3:16.0 | 19.0 s | Purple cursed energy, glowing purple orb, Gojo with bright eyes, purple lightning. Good for the Domain Expansion beat.                   |
| `06_domain_clash_mono.mp4` | B 0:00 to 0:13.2   | 13.2 s | Monochrome domain clash: ruined city, Malevolent Shrine, Gojo and Sukuna inside their domains. No subtitles or logos.                    |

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
