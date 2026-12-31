# Clash duel — Gojo vs Sukuna (MAPPA-style, round 1)

A self-contained, code-built 3D duel that plays once when a clash starts (or on the preview
route `/clash-duel`). It runs about 26.4 seconds, can be skipped at any point, and falls back to
the legacy clash transition on any guard failure or error.

## Entry point

```ts
import { mountClashDuel, duelSupported } from './clash-duel';

if (duelSupported()) {
  const handle = await mountClashDuel(containerEl, {
    keys: true, // Space / Enter / Escape also skip
    quality: 'auto', // 'auto' allows the frame guard to drop heavy effects; 'high' locks them on
    onDone: (reason) => {}, // 'complete' | 'skip' | 'error'
    onError: (err) => {}, // mount/asset/shader error -> caller should show the legacy fallback
    onBeat: (id, label) => {},
  });
  handle.play();
  // handle.pause(); handle.skip(); handle.dispose();
}
```

- `mountClashDuel(container, options)` resolves once models, arena and the first frame are ready.
  It rejects with `ClashDuelUnsupportedError` when WebGL is missing or reduced motion is on.
- `duelSupported()` (in `guards.ts`) = not `prefers-reduced-motion: reduce` and WebGL available.
  It has no three.js imports, so gates can use it without loading the heavy chunk.
- `ClashDuelGate.tsx` wraps the legacy `CursedConvergenceTransition`: it swaps the phase
  immediately, dynamically imports the duel only when supported, shows a Skip button, and renders
  the legacy animation on any error, on a 9 s load watchdog, or when guards reject. `onComplete`
  fires exactly once (finish, skip or fallback).
- `index.ts` is the only module other systems should import. Three.js is pulled in through the
  dynamic `import()` inside `mountClashDuel`'s module graph; the gate keeps it out of the main
  bundle until a clash actually starts.

## Timeline (`timeline.ts`, `DURATION = 26.4`)

| Beat        | Start | What happens                                                                              |
| ----------- | ----- | ----------------------------------------------------------------------------------------- |
| `faceoff`   | 0.0   | Shibuya title card (`渋谷事変`), name cards, moon and rain-lit standoff                   |
| `blue`      | 2.7   | Gojo charges Limitless Blue (`術式順転`, `蒼`), rushes in a blue trail                    |
| `slash`     | 5.2   | Sukuna's Dismantle slash (`解`); Gojo ducks under it and the slash cuts the street        |
| `brawl`     | 7.8   | Hand-to-hand exchange: jabs, crosses, hook, kick, smears and inverted impact frames       |
| `dismantle` | 11.2  | Sukuna hovers and rains Dismantle slashes; Gojo guards with Blue (`防`)                   |
| `red`       | 14.2  | Gojo charges and fires Reversal Red (`術式反転`, `赫`); a car is thrown and crashes       |
| `domain`    | 17.0  | Sukuna opens Malevolent Shrine (`領域展開`, `伏魔御厨子`), shrine ribs, skull, blood rain |
| `purple`    | 20.2  | Gojo merges Blue and Red into Hollow Purple (`虚式`, `茈`, `虚式「茈」`) and fires it     |
| `aftermath` | 22.3  | Explosion settles, Sukuna collapses and lies still, `決着` and `勝者 五条 悟`, fade out   |

Every actor, camera, effect and overlay element is a pure function of time `T`, so the duel is
seek-safe and deterministic. `fxEvents.ts` holds all keyed effects (orbs, beams, slashes, smears,
inverted frames, flashes, bursts, rings, debris chunks, car tosses, dust, trails, kanji).
`timeline.ts` holds root motion, clip scheduling (clips from `public/cutscene-assets/models/animations.glb`)
and hand-authored joint poses layered over the clips.

## Files

| File                | Role                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| `index.ts`          | Public entry: `mountClashDuel`, guards, types, `DURATION`, `BEATS`                                     |
| `duel.ts`           | Renderer, scene, camera, lights, frame loop, frame guard, debug API, skip/dispose                      |
| `ClashDuelGate.tsx` | In-game wrapper: lazy load, Skip button, keyboard skip, legacy fallback                                |
| `guards.ts`         | `prefersReducedMotion`, `hasWebGL`, `duelSupported` (no three.js imports)                              |
| `timeline.ts`       | Beats, root motion, clip tracks, custom poses, anchor queries                                          |
| `camera.ts`         | 35 hand-keyed shots (positions, look targets, fov, roll, snap zooms), shakes, rumbles                  |
| `actors.ts`         | GLB actor: toon ramp, rim shader, inverted-hull ink outline, clip/pose sampling                        |
| `arena.ts`          | Code-built ruined Shibuya street: facades (canvas textures), far row, moon, signs, cars, shrine, seals |
| `vfx.ts`            | Pooled effects: particles, slashes, decals, rings, beams (shader tubes), orbs, trails, lights          |
| `overlay.ts`        | 2D canvas speed lines, smears, impact stars, grain, flashes, chromatic aberration; DOM kanji           |
| `fxEvents.ts`       | All keyed effect tables and kanji schedule                                                             |
| `fonts.ts`          | Kanji font warm-up                                                                                     |
| `styles.css`        | Scoped `.clash-duel-root` / `.cd-*` / `.clash-preview-*` styles and Google Fonts import                |

## Look (MAPPA-style effects)

- Smear arcs on the fastest swings (`SMEARS`) and hand-drawn speed lines (radial, horizontal, vertical).
- 1–2 inverted black-and-white frames on big hits (`INVERTS`, CSS `invert(1) grayscale(1)` on the stage).
- Snap zooms / punch-ins, roll and heavy shake on impacts, shock rings and rumbles (`camera.ts`).
- Rough wobbling ink outlines (inverted hull, noise-displaced in the vertex shader) plus toon ramp,
  rim light and hard shadows on the actors; fog, moon and rim-lit haze in the arena.
- Red-black and blue cursed-energy trails, orb sprites and shader beams, debris chunks and car tosses.
- Chromatic aberration edge layers and film grain on impacts; letterbox bars.
- DOM kanji typography: `渋谷事変`, `五条 悟`, `両面宿儺`, `術式順転`, `蒼`, `解`, `撃`, `反撃`, `防`,
  `術式反転`, `赫`, `領域展開`, `伏魔御厨子`, `虚式`, `茈`, `虚式「茈」`, `決着`, `勝者 五条 悟`.

## Performance and safety

- Low-poly arena built from `InstancedMesh` boxes/windows/debris (no external textures; facade
  textures are small canvases drawn at load). Effects are pooled; no post-processing pass.
- Pixel ratio is capped at `min(devicePixelRatio, 1.6)` (duel canvas only).
- Frame guard samples average frame time; under ~40 fps for ~1.1 s it switches to `lite` (no grain/CA
  layers, fewer speed lines, pixel ratio 1.0 **for the duel canvas only**). The drop is one-way for
  the rest of the run, so borderline devices do not oscillate. It never touches the game resolution.
- Finished/disposed states stop the RAF loop; while paused, `tick` returns early without rendering
  (resuming on `play()`). Everything is disposed on `dispose()` (renderer + context loss, geometries,
  materials, textures, DOM nodes, listeners).
- Reduced motion or missing WebGL: `duelSupported()` is false, so the gate renders the legacy clash
  animation and the preview route shows a blocked message. Any error while loading, rendering or on
  `webglcontextlost` calls `onError` once → the gate disposes the duel and renders the legacy
  animation; the gate also has a 9 s watchdog so a stuck loader never freezes a clash, and a late
  mount after the watchdog is disposed instead of started. The gate is the single completion owner:
  duel finish/skip and the legacy fallback's finish both go through one once-only callback.

## Debug API (preview only, `debug: true`)

`ClashDuelDebugApi` is exported as a type for tools. `window.__clashDuel.{seek(t), play(), pause(), skip(), state(), programs(), raw, ready}`.
`state()` returns `{ t, playing, done, lite, beat, fps }`; `programs()` returns shader programs
that failed to link (empty array when all shaders compile).

## Preview route and in-game trigger

- `/clash-duel` — `src/pages/ClashDuelPreview.tsx`, linked in `src/App.tsx` as a lazy route.
  Buttons: Play, Jump to Red, Jump to Purple, Skip (and Play again after finishing).
  Query: `?t=<sec>` mounts paused at that time; `?autoplay=1` starts at once; `?quality=high|low|auto`.
- In-game trigger: `CursedConvergenceTransition` (used by LocalDraft, BotDraft and MultiplayerDraft at
  `activeOverlay === 'clash'`) now renders `ClashDuelGate` with the legacy transition as `fallback`.
  No engine files under `src/cutscenes/` from the other branch are touched.

## Characters and assets

- `public/cutscene-assets/models/gojo.glb` (Broadside #1444 "Feiddy", scale ×1.08) and
  `sukuna.glb` (Broadside #6878 "Bilge", scale ×1.045), same 69-joint skeleton, 17 morphs, 2 WebP
  textures; props parented to the rig (blindfold + hair spikes on `Head`; obi, cord, tails on `Hips`).
- Clips come from `public/cutscene-assets/models/animations.glb` (`run_anime`, `jump_*`, `punch_jab`,
  `punch_cross`, `melee_hook`, `kick_breach`, `sword_combo`, `hit_knockback`, `hit_chest`, `defend`,
  `power_up`, `ground_pound`, `two_hand_blast`, `death_a`, `fighting_idle`, `idle_hurt`, …).
- Credits: see `CREDITS.md` (root and `public/cutscene-assets/`).

## Round 1 limits / next round

- Sukuna is a two-arm model; the four-arm silhouette (prop arms) is not built yet.
- Real-device frame rate is not measured in the build sandbox (software WebGL only); the frame guard
  was observed switching to `lite` there as designed.
- Next round ideas: extra custom poses for the clash lock and the final exchange, more smear and
  impact-frame variety, four-arm Sukuna, stronger Domain interior, optional music/SFX through the
  existing audio system.
