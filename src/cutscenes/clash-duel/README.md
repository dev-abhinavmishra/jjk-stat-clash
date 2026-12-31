# Clash duel — Gojo vs Sukuna (MAPPA-style, round 4)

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

| Beat       | Start | What happens                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `faceoff`  | 0.0   | Shibuya title card (`渋谷事変`), name cards, then tight close-ups of Gojo and four-armed Sukuna                                                                                                                                                                                                                                                                                                              |
| `blue`     | 2.4   | Gojo charges Limitless Blue (`術式順転`, `蒼`), rushes in a blue trail, palm whiff                                                                                                                                                                                                                                                                                                                           |
| `slash`    | 4.7   | Sukuna's Dismantle slashes (`解`); Gojo dodges, jumps and rolls as the street and a car get carved                                                                                                                                                                                                                                                                                                           |
| `brawl`    | 7.3   | Hand-to-hand exchange at landing range: jabs, crosses, hook, kick, then Sukuna catches the kick with all four arms, yanks Gojo in and hurls him across the street (9.6 - 10.1); **round 4:** the throw arc lifts Gojo over Sukuna's head at 9.68 - 9.8, so his body and sleeves clear Sukuna's hands; smears and mixed impact frames                                                                         |
| `lock`     | 10.7  | Clash lock — IK-pinned forearms meet at the same point on screen for the whole hold, roots straining and hands trembling (`激突`, `拮抗`), then skid apart. **Round 4:** both torsos lean in and hips drop 5 cm, so the faces close to about 5 cm at the tightest point (11.1 - 11.3); the lead hands clamp the opponent's upper arm/chest and the lower hands brace below, which removes the four-hand pile |
| `taunt`    | 12.5  | **New:** Sukuna's mid-fight taunt — four arms unfurl while the camera orbits (`来い`); Gojo glares                                                                                                                                                                                                                                                                                                           |
| `barrage`  | 14.0  | Sukuna hovers and rains Dismantle slashes; **new:** over-the-shoulder attacker POV (14.6 - 15.18) cuts to the wide tracking shot; Gojo jumps and guards with Blue (`解`, `防`)                                                                                                                                                                                                                               |
| `red`      | 16.35 | Gojo charges and fires Reversal Red (`術式反転`, `赫`); a car is thrown and Sukuna crashes                                                                                                                                                                                                                                                                                                                   |
| `domain`   | 19.8  | Malevolent Shrine (`領域展開`, `伏魔御厨子`): shrine rises, camera dollies through the rib tunnel over the water and bone field, the barrier holds then shatters (`崩`), Gojo is cut and rises                                                                                                                                                                                                               |
| `exchange` | 26.6  | **New:** final exchange — both faces in one tight profile shot (`最終決戦`), four-arm flurry Gojo weaves through, dashing palm (`砕`)                                                                                                                                                                                                                                                                        |
| `purple`   | 29.3  | Gojo merges Blue and Red into Hollow Purple (`虚式`, `茈`, `虚式「茈」`) and fires it                                                                                                                                                                                                                                                                                                                        |
| `finish`   | 31.4  | **New:** hard cut to Gojo standing over Sukuna, Blue spark in hand, Sukuna's last lunge, final palm strike with white/invert/black impact frames (`撃`), `決着`, `勝者 五条 悟`                                                                                                                                                                                                                              |

Every actor, camera, effect and overlay element is a pure function of time `T`, so the duel is
seek-safe and deterministic. `fxEvents.ts` holds all keyed effects (orbs, beams, slashes, smears,
inverted frames, flashes, bursts, rings, debris chunks, car tosses, dust, trails, kanji, impact
marks). `timeline.ts` holds root motion, clip scheduling (clips from
`public/cutscene-assets/models/animations.glb`), hand-authored joint poses layered over the clips,
Sukuna's prop-arm schedule, the lock IK targets (`GOJO_IK`, `SUKUNA_IK`) and the shared `EVENTS`
table (barrier hits, Domain rise/sink windows, camera cut boundaries, blast moods).
`arena/*`, `camera.ts`, `fxEvents.ts`, `overlay.ts` and `duel.ts` read those event times from
`EVENTS` instead of repeating literals.

## Files

| File                | Role                                                                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `index.ts`          | Public entry: `mountClashDuel`, guards, types, `DURATION`, `BEATS`                                                         |
| `duel.ts`           | Renderer, scene, camera, lights, frame loop, frame guard, impact-frame kinds, debug API, skip/dispose                      |
| `ClashDuelGate.tsx` | In-game wrapper: lazy load, Skip button, keyboard skip, legacy fallback                                                    |
| `guards.ts`         | `prefersReducedMotion`, `hasWebGL`, `duelSupported` (no three.js imports)                                                  |
| `timeline.ts`       | Beats, shared `EVENTS` times, root motion, clip tracks, custom poses, IK targets, four-arm schedule                        |
| `camera.ts`         | 48 hand-keyed shots (positions, look targets, fov, roll, snap zooms), shakes, rumbles                                      |
| `actors.ts`         | GLB actor: toon ramp, rim shader, inverted-hull ink outline, clip/pose sampling, allocation-free two-bone IK, four-arm rig |
| `arena/index.ts`    | Composes the arena modules, light pool, mood, pooled ground light, `update`, `dispose`                                     |
| `arena/street.ts`   | Ruined Shibuya street: sky, moon, skyline, ground, facades, signs, lamps, traffic light, cables, cars, static debris       |
| `arena/domain.ts`   | Malevolent Shrine, seals, barrier, Domain interior: rib tunnel, skull/bone field, water, reflections, ripples, foam, mist  |
| `arena/debris.ts`   | Ambient motes and dynamic debris chunks (own scratch dummy, geometries and materials)                                      |
| `vfx.ts`            | Pooled effects: particles, slashes, decals, rings, beams (shader tubes), orbs, trails, lights                              |
| `overlay.ts`        | 2D canvas speed lines, smears, impact marks (star / burst / slash / ring), grain, flashes, CA; DOM kanji                   |
| `fxEvents.ts`       | All keyed effect tables and kanji schedule                                                                                 |
| `fonts.ts`          | Kanji font warm-up                                                                                                         |
| `styles.css`        | Scoped `.clash-duel-root` / `.cd-*` / `.clash-preview-*` styles and Google Fonts import                                    |

## Look (MAPPA-style effects)

- Smear arcs on the fastest swings (`SMEARS`) and hand-drawn speed lines (radial, horizontal).
- Three impact-frame styles (`INVERTS.kind`): classic negative (`cd-inverted`), bleached white-hot
  (`cd-impact-white`) and crushed ink-brush black (`cd-impact-black`), mixed so big hits differ.
- Four manga impact-mark shapes: `star`, `burst`, `slash`, `ring` (`IMPACT_MARKS.kind`).
- Snap zooms / punch-ins, roll and heavy shake on impacts, shock rings and rumbles (`camera.ts`).
- Rough wobbling ink outlines (inverted hull, noise-displaced in the vertex shader) plus toon ramp,
  rim light on the actors; fog, moon and rim-lit haze in the arena. Outlines thicken in brawls,
  the lock, the domain and the final blow.
- Sukuna's four-arm silhouette: a procedural prop rig under `Spine2` (dark crimson skin, marking
  bands, palm, three clawed fingers + thumb, ink outlines) that swaps in during the close-up,
  opening slashes, brawl throw, lock, taunt, barrage, domain, final exchange and final lunge, and
  lies with him at the end. Wrists have their own pivots (rake-snap + idle roll) and every finger
  and thumb hinges at its knuckle (flare open on the wind-up, curl shut on the swing). The rig is
  re-anchored every frame to the chest position in the holder-yaw frame with the spine tilt/twist
  damped and clamped, and its local scale cancels the bone scale, so hard torso twists neither
  shear nor swing the shoulder pivots.
- Clash lock IK (`actors.ts` + `GOJO_IK`/`SUKUNA_IK`): analytic two-bone solve on both arms of
  both fighters. Wrists are pinned to fixed world contact points around `x = 0` — round 4 targets:
  Gojo right `[-0.06, 1.26, 0.29]`, left `[0.13, 1.12, 0.30]`; Sukuna right `[0.08, 1.27, 0.16]`,
  left `[-0.08, 1.28, 0.10]` — with elbows pulled toward low outward pole hints, while the roots
  push in and out against the lock (10.86 - 11.9) with y dropped by 5 cm at the lock keys. The
  targets are spread wider and lower than round 3, so the lead hands land on the opponent's upper
  arm/chest, the lower hands brace underneath, and the two fighters no longer stack four hands in
  the centre. A slow strain push plus a ~6.7 - 11.8 Hz tremble is baked into the targets, and wrist
  poses flatten the palms, so the forearm contact stays at the same point on screen for the whole
  hold, not just at the start. Every target stays inside arm reach for the hold (measured
  wrist-to-target error ≤ 1.5 cm from 11.04 to 11.82; it only drifts during the 0.07 s blend-out).
  Both fighters lean in at the lock (`Spine -0.09`, `Spine1 -0.18`, `Spine2 -0.07` on x), which
  brings the faces to about 5 cm at the tightest point (11.1 - 11.3): the head-bone centre gap is
  0.64 m there and 0.86 m at the end of the push, against 0.78 - 0.98 m before.
- Sukuna's Domain re-staging is animated: he dashes back from the street mark to the shrine steps
  (20.40 - 21.06, `run_anime`) as the domain cuts in, and walks back out behind the camera during
  Gojo's close-up (25.08 - 26.28, `walk`), then runs in to his final-exchange mark (26.3 - 26.95).
  No teleport at the 20.62 cut or at 25.37.
- Domain interior (20.62 - 23.2, hard cut back to the street at 23.2 and 26.3): rib-arch tunnel
  the camera dollies through, a rebuilt skull + long-bone field, water, crimson haze wall that
  hides the night street, red sun disc + halo behind the shrine, drifting red mist, crimson cloud
  sky. Shot 30 is a hero frame of four-armed Sukuna on the shrine steps with the horned skull
  facade and red sun behind him. Water and mist animate from `T` (seek-safe), not wall-clock time.
- Skull and bone field: merged procedural skulls (cranium, brow, cheekbones, maxilla, mandible,
  teeth) with dark sockets/nose and knuckled long bones, drawn as five instanced meshes: toon-shaded
  bone and skull (`MeshToonMaterial` + 3-step ramp) and inverted-hull ink outlines on both, plus a
  dark sockets mesh. 31 skulls (varied scale, yaw and tilt; hero row on the right foreground bank
  and a pair on the left) and 84 bones; five instanced draws in total.
- Water that reads as water: depth-graded blood-water base with swell bands, two additive
  reflection strips (broken shimmering columns of shrine/sun light scrolling toward camera), two
  scrolling ripple-line layers (bold elliptical arcs + wavy glints), and two foam strips lapping
  at the shrine base with scalloped foam texture. Render order is fixed (water → reflection →
  ripples → foam) so the layers stay visible; all per-frame work is UV offsets and opacities.
  **Round 4:** the water, ripple and reflection layers were re-laid toward the shrine (water plane
  15.6 × 8.8 at x = -7.1, z = 2.3; reflection strips at x = -8.4 and -10.5; foam strips at z = 2.1
  and 2.72 centred near x = -8.8) and shot 30 ends a little lower and wider (look y 1.98, fov 42),
  so water, ripples and foam stay in the bottom of the frame through 22.6, and a reflection strip
  is visible in the wide tunnel shot (20.85 - 22.25).
- Red-black and blue cursed-energy trails, orb sprites and shader beams, debris chunks and car tosses.
- Chromatic aberration edge layers and film grain on impacts; letterbox bars.
- DOM kanji typography: `渋谷事変`, `五条 悟`, `両面宿儺`, `術式順転`, `蒼`, `解`, `撃`, `反撃`, `激突`,
  `拮抗`, `来い`, `防`, `術式反転`, `赫`, `領域展開`, `伏魔御厨子`, `崩`, `最終決戦`, `砕`, `虚式`, `茈`,
  `虚式「茈」`, `決着`, `勝者 五条 悟`, plus `投` / `砕` for the four-arm throw.

## Performance and safety

- Low-poly arena built from `InstancedMesh` boxes/windows/debris (no external textures; facade
  textures are small canvases drawn at load). Effects are pooled; no post-processing pass.
- **Round 4:** the actor sample path, IK, four-arm rig, arena update and VFX trails allocate no
  objects per frame. `poseArms`, `solveIkArm` and `solveIk` reuse module-level scratch vectors,
  quaternions and eulers (`_v1..`, `_q1..`, `_e1/_e2`, `_ikTarget/_ikPole`); each actor keeps one
  `rootPose`, `clipState`, `poseStates` array, `ikStates` array and `armsState` object, and
  `evalRoot`/`evalClip`/`evalPoses`/`evalIk`/`evalArms` write into them through optional `out`
  arguments. `updateAnchors` and `poseArms` create no closures; `cssToRgb` is memoised and the
  trail/orb scratch vectors are module-level. The arena modules and debris use indexed loops with
  preallocated scratch objects and pooled lights.
- Browser measurements at 1280 × 720, quality `high` (software WebGL): draw calls and triangles
  are unchanged by the arena split — 127 / 47,200 at 11.4; 169 / 47,810 at 14.8; 176 / 107,458 at
  22.3; 138 / 47,256 at 26.9; 124 / 46,918 at 30.8; 135 / 47,276 at 33.9. 28 shader programs on
  the six-snapshot probe (30 after a full 37-frame sweep), 0 failed in both. No live RAF frame time
  was captured; frame cost is measured as JS update (render stubbed, 40 seeks × 15 ms span) and as
  a 16-seek loop with real render. JS update, median of three runs per session across three
  sessions: lock 11.0–11.6 fell from 1.71 ms to 0.39–0.65 ms, Domain 21.9–22.5 from 0.82 to
  0.22–0.46 ms, final 33.5–34.1 from 0.96 to 0.47–0.65 ms. Full `seek` + real render: lock 3.0 →
  1.2–2.1 ms, Domain 3.0 → 1.1–2.0 ms, final 1.5 → 1.2–1.9 ms (baseline is one run, after is three).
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

## Round 4 limits / next round

- Real-device frame rate is still not measured in the build sandbox (software WebGL only); the
  frame guard drops to `lite` there by design. The Domain hero frame draws about 176 calls /
  107k triangles; the split did not change that. JS update cost fell by about half to three quarters,
  but on real phones the triangle and draw-call count is the larger cost and needs a device profile.
- The lock now closes to about 5 cm at 11.1 - 11.3, but after the strain push (11.5 - 11.8) the
  gap widens back to about 20 cm as the roots start to skid apart. Gojo's lower hand still rests on
  his own sleeve for part of the hold; it reads as bracing, not as a clean grip.
- Hand and sleeve overlap is fixed for the overhead throw (9.62 - 10.1) and the lock pile by moving
  the targets and the arc; there is still no physical collision, so other extreme poses are checked
  by eye only. The throw frames at 9.7 - 9.72 are mostly covered by the white impact frame.
- The hero push-in keeps water, ripples and foam in the bottom of the frame through about 22.62;
  after 22.85 the push-in is on Sukuna and the shrine and the water leaves the bottom edge, as
  intended. A reflection strip is visible in the wide tunnel shot (20.85 - 22.25) and at the start
  of the push-in, but not in the last close-up second.
- Water, reflection, ripple and foam planes were resized in place; the water repeat was set to
  1.5 × 1.15 and the ripple repeats to 2.6 × 2.0 / 4.0 × 2.6 to follow the larger plane, so the
  pattern density is kept and UV scroll speeds are unchanged.
- The arena is split into `arena/street.ts`, `arena/domain.ts`, `arena/debris.ts` and `arena/index.ts`
  with the same meshes and draw counts; `EVENTS` still keeps a few alias fields for the same time.
- The debug `programs()` check and browser measurements run on software WebGL in the build sandbox,
  not on a phone GPU. `CLASH-DUEL-REVIEW.md` at the repo root lists what to check on device.
- Next round ideas: per-fighter custom fist/finger poses, a dedicated four-arm flurry clip,
  per-impact colour grading, optional music/SFX through the existing audio system, and a device
  frame-time pass on the Domain interior.
