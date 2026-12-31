# Clash duel — Gojo vs Sukuna (MAPPA-style, round 2)

A self-contained, code-built 3D duel that plays once when a clash starts (or on the preview
route `/clash-duel`). It runs about 37.2 seconds, can be skipped at any point, and falls back to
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

## Timeline (`timeline.ts`, `DURATION = 37.2`)

| Beat       | Start | What happens                                                                                                                                                                                   |
| ---------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `faceoff`  | 0.0   | Shibuya title card (`渋谷事変`), name cards, then tight close-ups of Gojo and four-armed Sukuna                                                                                                |
| `blue`     | 2.4   | Gojo charges Limitless Blue (`術式順転`, `蒼`), rushes in a blue trail, palm whiff                                                                                                             |
| `slash`    | 4.7   | Sukuna's Dismantle slashes (`解`); Gojo dodges, jumps and rolls as the street and a car get carved                                                                                             |
| `brawl`    | 7.3   | Hand-to-hand exchange: jabs, crosses, hook, kick, counter, smears and mixed impact frames                                                                                                      |
| `lock`     | 10.7  | **New:** clash lock — both rush in, forearms crossed, faces inches apart (`激突`, `拮抗`), then skid apart                                                                                     |
| `taunt`    | 12.5  | **New:** Sukuna's mid-fight taunt — four arms unfurl while the camera orbits (`来い`); Gojo glares                                                                                             |
| `barrage`  | 14.0  | Sukuna hovers and rains Dismantle slashes; Gojo jumps and guards with Blue (`解`, `防`)                                                                                                        |
| `red`      | 16.35 | Gojo charges and fires Reversal Red (`術式反転`, `赫`); a car is thrown and Sukuna crashes                                                                                                     |
| `domain`   | 19.8  | Malevolent Shrine (`領域展開`, `伏魔御厨子`): shrine rises, camera dollies through the rib tunnel over the water and bone field, the barrier holds then shatters (`崩`), Gojo is cut and rises |
| `exchange` | 26.6  | **New:** final exchange — both faces in one tight profile shot (`最終決戦`), four-arm flurry Gojo weaves through, dashing palm (`砕`)                                                          |
| `purple`   | 29.3  | Gojo merges Blue and Red into Hollow Purple (`虚式`, `茈`, `虚式「茈」`) and fires it                                                                                                          |
| `finish`   | 31.4  | **New:** hard cut to Gojo standing over Sukuna, Blue spark in hand, Sukuna's last lunge, final palm strike with white/invert/black impact frames (`撃`), `決着`, `勝者 五条 悟`                |

Every actor, camera, effect and overlay element is a pure function of time `T`, so the duel is
seek-safe and deterministic. `fxEvents.ts` holds all keyed effects (orbs, beams, slashes, smears,
inverted frames, flashes, bursts, rings, debris chunks, car tosses, dust, trails, kanji, impact
marks). `timeline.ts` holds root motion, clip scheduling (clips from
`public/cutscene-assets/models/animations.glb`), hand-authored joint poses layered over the clips
and Sukuna's prop-arm schedule.

## Files

| File                | Role                                                                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------------- |
| `index.ts`          | Public entry: `mountClashDuel`, guards, types, `DURATION`, `BEATS`                                             |
| `duel.ts`           | Renderer, scene, camera, lights, frame loop, frame guard, impact-frame kinds, debug API, skip/dispose          |
| `ClashDuelGate.tsx` | In-game wrapper: lazy load, Skip button, keyboard skip, legacy fallback                                        |
| `guards.ts`         | `prefersReducedMotion`, `hasWebGL`, `duelSupported` (no three.js imports)                                      |
| `timeline.ts`       | Beats, root motion, clip tracks, custom poses, Sukuna four-arm schedule, anchor queries                        |
| `camera.ts`         | 47 hand-keyed shots (positions, look targets, fov, roll, snap zooms), shakes, rumbles                          |
| `actors.ts`         | GLB actor: toon ramp, rim shader, inverted-hull ink outline, clip/pose sampling, four-arm prop rig on `Spine2` |
| `arena.ts`          | Code-built ruined Shibuya street: facades, far row, moon, signs, cars, shrine, seals, domain interior, barrier |
| `vfx.ts`            | Pooled effects: particles, slashes, decals, rings, beams (shader tubes), orbs, trails, lights                  |
| `overlay.ts`        | 2D canvas speed lines, smears, impact marks (star / burst / slash / ring), grain, flashes, CA; DOM kanji       |
| `fxEvents.ts`       | All keyed effect tables and kanji schedule                                                                     |
| `fonts.ts`          | Kanji font warm-up                                                                                             |
| `styles.css`        | Scoped `.clash-duel-root` / `.cd-*` / `.clash-preview-*` styles and Google Fonts import                        |

## Look (MAPPA-style effects)

- Smear arcs on the fastest swings (`SMEARS`) and hand-drawn speed lines (radial, horizontal).
- Three impact-frame styles (`INVERTS.kind`): classic negative (`cd-inverted`), bleached white-hot
  (`cd-impact-white`) and crushed ink-brush black (`cd-impact-black`), mixed so big hits differ.
- Four manga impact-mark shapes: `star`, `burst`, `slash`, `ring` (`IMPACT_MARKS.kind`).
- Snap zooms / punch-ins, roll and heavy shake on impacts, shock rings and rumbles (`camera.ts`).
- Rough wobbling ink outlines (inverted hull, noise-displaced in the vertex shader) plus toon ramp,
  rim light on the actors; fog, moon and rim-lit haze in the arena. Outlines thicken in brawls,
  the lock, the domain and the final blow.
- Sukuna's four-arm silhouette: a procedural prop rig parented to the `Spine2` bone (dark crimson
  skin, marking bands, palm and claws, ink outlines) that swaps in during the close-up, opening
  slashes, lock, taunt, barrage, domain, final exchange and final lunge, and lies with him at the end.
- Domain interior (20.62 - 23.2, hard cut back to the street at 23.2 and 26.3): rib-arch tunnel
  the camera dollies through, skull + long-bone field in blood water, crimson haze wall that hides
  the night street, red sun disc + halo behind the shrine, drifting red mist, crimson cloud sky.
  Shot 30 is a hero frame of four-armed Sukuna on the shrine steps with the horned skull facade
  and red sun behind him. Water and mist animate from `T` (seek-safe), not wall-clock time.
- Red-black and blue cursed-energy trails, orb sprites and shader beams, debris chunks and car tosses.
- Chromatic aberration edge layers and film grain on impacts; letterbox bars.
- DOM kanji typography: `渋谷事変`, `五条 悟`, `両面宿儺`, `術式順転`, `蒼`, `解`, `撃`, `反撃`, `激突`,
  `拮抗`, `来い`, `防`, `術式反転`, `赫`, `領域展開`, `伏魔御厨子`, `崩`, `最終決戦`, `砕`, `虚式`, `茈`,
  `虚式「茈」`, `決着`, `勝者 五条 悟`.

## Performance and safety

- Low-poly arena built from `InstancedMesh` boxes/windows/debris (no external textures; facade
  textures are small canvases drawn at load). Effects are pooled; no post-processing pass.
- Pixel ratio is capped at `min(devicePixelRatio, 1.6)` (duel canvas only).
- Frame guard samples average frame time; under ~40 fps for ~1.1 s it switches to `lite` (no grain/CA
  layers, fewer speed lines, pixel ratio 1.0 **for the duel canvas only**). The drop is one-way for
  the rest of the run, so borderline devices do not oscillate. It never touches the game resolution.
- Finished/disposed states stop the RAF loop; while paused, `tick` returns early without rendering
  (resuming on `play()`). Everything is disposed on `dispose()` (renderer + context loss, geometries,
  materials, textures, DOM nodes, listeners, including the four-arm prop rig).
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
  Buttons: Play, Jump to Red (17.72 s), Jump to Purple (30.74 s), Skip (and Play again after finishing).
  Query: `?t=<sec>` mounts paused at that time; `?autoplay=1` starts at once; `?quality=high|low|auto`.
- In-game trigger: `CursedConvergenceTransition` (used by LocalDraft, BotDraft and MultiplayerDraft at
  `activeOverlay === 'clash'`) now renders `ClashDuelGate` with the legacy transition as `fallback`.
  No engine files under `src/cutscenes/` from the other branch are touched.

## Characters and assets

- `public/cutscene-assets/models/gojo.glb` (Broadside #1444 "Feiddy", scale ×1.08) and
  `sukuna.glb` (Broadside #6878 "Bilge", scale ×1.045), same 69-joint skeleton, 17 morphs, 2 WebP
  textures; props parented to the rig (blindfold + hair spikes on `Head`; obi, cord, tails on `Hips`).
- Clips come from `public/cutscene-assets/models/animations.glb` (`run_anime`, `jump_*`, `punch_jab`,
  `punch_cross`, `melee_hook`, `kick_breach`, `sword_regular_a/b`, `spell_shoot`, `insult`, `strafe_left`,
  `walk`, `victory`, `hit_knockback`, `hit_chest`, `defend`, `power_up`, `two_hand_blast`, `death_a`,
  `fighting_idle`, `idle_hurt`, …).
- Credits: see `CREDITS.md` (root and `public/cutscene-assets/`).

## Round 2 limits / next round

- Real-device frame rate is not measured in the build sandbox (software WebGL only); the frame guard
  was observed switching to `lite` there as designed.
- The four-arm prop rig is rigid (no finger animation) and follows the spine bone; its shoulder
  pivots are approximate so extreme torso twists can pinch a shoulder into the jacket.
- The lock pose reads as a braced guard pressed into the opponent rather than a literal
  forearm-on-forearm grapple (the source rig's arms are short and the cameras are tight).
- Sukuna is re-staged onto the shrine steps during the 20.62 hard cut and moved back behind the
  camera during the tight close-up at 25.37; both jumps are hidden by the cut, not animated.
- `arena.ts` is still a single large module and a few event times (barrier hits, domain rise/sink)
  are repeated in arena, camera and fxEvents; extracting texture builders, the domain interior and
  a shared timing table is planned cleanup for round 3.
- Next round ideas: extra custom poses for the exchange and the aftermath, a dedicated four-arm
  flurry clip, per-impact colour grading, optional music/SFX through the existing audio system.
