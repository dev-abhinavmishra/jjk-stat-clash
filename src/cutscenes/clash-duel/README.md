# Clash duel — Gojo vs Sukuna (MAPPA-style, round 6)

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
| `lock`     | 10.7  | Clash lock — IK-pinned forearms meet at the same point on screen for the whole hold, roots straining and hands trembling (`激突`, `拮抗`), then skid apart. **Round 4:** both torsos lean in and hips drop 5 cm; the lead hands clamp the opponent's upper arm/chest and the lower hands brace below. **Round 5:** a root-nudge solver holds head and chest distance at 5 – 8 cm for the whole hold (11.0 - 11.86), and Gojo's lower hand now clamps Sukuna's red forearm. **Round 6:** `LOCK_GRIP_POSES` curls Index/Middle/Ring and Thumb around the forearms on all four hands, and Gojo's lower (left) hand moves out from behind the lead forearms (`[0.01,1.13,0.31]` + left shoulder pose) |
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
| `timeline.ts`       | Beats, shared `EVENTS` times, root motion, clip tracks, custom poses, round 6 lock grip poses, IK targets, four-arm schedule |
| `camera.ts`         | 48 hand-keyed shots (positions, look targets, fov, roll, snap zooms), shakes, rumbles                                      |
| `actors.ts`         | GLB actor: toon ramp, rim shader, inverted-hull ink outline, clip/pose sampling, allocation-free two-bone IK, four-arm rig |
| `arena/index.ts`    | Composes the arena modules, light pool, mood, pooled ground light, `update`, `dispose`                                     |
| `arena/shared.ts`   | Shared arena helpers: `smooth`, `hash`, `canvasTex`, `makeGlowTexture` (imported by street, domain, debris, index)        |
| `arena/street.ts`   | Ruined Shibuya street: sky, moon, skyline, ground, facades, signs, lamps, traffic light, cables, cars, static debris; round 6 merged vertex-coloured props |
| `arena/domain.ts`   | Malevolent Shrine, seals, barrier, Domain interior: rib tunnel, skull/bone field, water, reflections, ripples, foam, mist; round 6 reveal/barrier sub-visibility |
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
  shear nor swing the shoulder pivots. **Round 5:** the rig draws through 14 `InstancedMesh`
  batches (7 part kinds × fill + ink outline; palm, three fingers, thumb, forearm and upper arm,
  two per side) instead of 72 separate rig meshes (36 fills + 36 ink outlines). Joint groups still animate every frame and their
  matrices are copied into the instance slots (about 72 instances when all four arms are out), so
  the silhouette and motion are unchanged.
- Clash lock IK (`actors.ts` + `GOJO_IK`/`SUKUNA_IK`): analytic two-bone solve on both arms of
  both fighters. Wrists are pinned to fixed world contact points around `x = 0` — round 6 targets:
  Gojo right `[-0.06, 1.26, 0.29]`, left `[0.01, 1.13, 0.31]`; Sukuna right `[0.08, 1.27, 0.16]`,
  left `[-0.08, 1.28, 0.10]` — with elbows pulled toward low outward pole hints, while the roots
  push in and out against the lock (10.86 - 11.9) with y dropped by 5 cm at the lock keys. The
  lead hands clamp the opponent's upper arm/chest. **Round 5:** Gojo's lower (left) hand moved
  from `[0.13, 1.12, 0.30]` (own sleeve) to `[0.035, 1.17, 0.27]` with pole `[0.55, 0.75, 0.52]`,
  so it sits on Sukuna's red right forearm below Sukuna's open hand. **Round 6:** the left target
  moves to `[0.01, 1.13, 0.31]` (pole unchanged `[0.55, 0.75, 0.52]`) and a Gojo `LeftShoulder`
  pose (`[0, -0.42, 0.32]`, 10.9 - 11.93, 0.12 s in, 0.08 s out) rolls the arm root forward about
  4 cm, so the lower hand reads below the lead arm instead of hiding behind it. A slow strain
  push plus a ~6.7 - 11.8 Hz tremble is baked into the targets, wrist poses position the hands,
  and the round 6 finger curl closes them, so the forearm contact stays at the same point on
  screen for the whole hold, not just at the start. Every target stays inside arm reach for the
  hold (measured wrist-to-target error ≤ 1.5 cm from 11.04 to 11.82; it only drifts during the
  0.07 s blend-out); max target need is 0.468 m of 0.488 m reach on Gojo's left arm (round 5:
  0.480 m).
- Lock hand grip (**round 6**, `LOCK_GRIP_POSES` in `timeline.ts`): the Broadside GLBs do have
  finger bones (`LeftHand`/`RightHand` + `Index`/`Middle`/`Ring`/`Pinky` `1` - `4`; rest local
  quats near identity) — the earlier "no finger bones / open palms" note was wrong. During the
  lock (10.94 - 11.92, 0.10 s in, 0.08 s out) each hand curls Index, Middle and Ring joints 1 - 3
  by Euler z -0.9 rad and Thumb joints 1 - 3 by -1.0 / -0.7 / -0.5 rad, so all four hands close
  around the opponent's forearm instead of staying flat open palms. The poses are spread into
  both `GOJO_POSES` and `SUKUNA_POSES`; the pinky stays open and the clips carry no finger tracks,
  so the curl is a pure function of `T`.
- Street merge (**round 6**, `arena/street.ts`): static street props are merged into vertex-coloured
  geometries (`partMatrix`, `mergeColored`, `buildCarGeometry`): four cars 40 → 4 meshes sharing
  one material, six lamps 18 → 1 and their ground pools 4 → 1, eight sign glows 8 → 1, seven
  storefront strips 7 → 1 and their pools 7 → 1, four moon craters 4 → 1, the traffic light 4 → 1,
  eight rebar pillars 8 → 1, and the three skyline planes 3 → 1. That cuts the street from 130
  draw calls to about 40 with the same silhouette and colours; the slashed/wreck car stays upright
  as before (its old flip flag was already overwritten).
- Lock head/chest gap solver (**round 5**, `LOCK_HOLD` + `evalLockHold` in `timeline.ts`, applied in
  `duel.ts`): both fighters lean in (`Spine -0.09`, `Spine1 -0.18`, `Spine2 -0.07` on x) and hips
  drop 5 cm as before. Then, while the hold is active (11.02 - 11.9, 0.06 s in, 0.03 s out), the
  runtime measures the world gap between the two `Head` bones and between the two `Spine2`
  (chest) bones after sampling. If head gap > `headGap` (0.655 m) or chest gap > `chestGap`
  (0.74 m), both roots are nudged symmetrically toward each other along the head-to-head ground
  direction by `min(maxShift, excess × 0.5 × weight)` (`Actor.setRootNudge`), then both actors are
  re-sampled and the wrist IK re-anchors. It is a pure function of `T`. Measured at 20 ms steps from
  11.0 to 11.86: head-bone centre gap 0.636 - 0.662 m (about 5 - 8 cm face gap), chest-bone gap
  0.678 - 0.720 m, against 0.636 → 0.86 before. After 11.86 the weight ramps out in 0.03 s and the
  natural skid apart resumes (0.855 m at 11.9, 1.38 m at 11.92). The solver only pulls the
  roots together; the natural pose already dips to 0.636 m at 11.22 (the 5 cm edge), so the head
  gap stays in 0.636 - 0.662 m and never needs pushing apart.
- Sukuna's Domain re-staging is animated: he dashes back from the street mark to the shrine steps
  (20.40 - 21.06, `run_anime`) as the domain cuts in, and walks back out behind the camera during
  Gojo's close-up (25.08 - 26.28, `walk`), then runs in to his final-exchange mark (26.3 - 26.95).
  No teleport at the 20.62 cut or at 25.37.
- Domain interior (20.62 - 23.2, hard cut back to the street at 23.2 and 26.3): rib-arch tunnel
  the camera dollies through, a rebuilt skull + long-bone field, water, crimson haze wall that
  hides the night street, red sun disc + halo behind the shrine, drifting red mist, crimson cloud
  sky. Shot 30 is a hero frame of four-armed Sukuna on the shrine steps with the horned skull
  facade and red sun behind him. Water and mist animate from `T` (seek-safe), not wall-clock time.
  **Round 5:** the rib tunnel is hidden from `EVENTS.domainTunnelEnd` (22.16) on (shot 30 starts
  at 22.15 and looks at the shrine; the tunnel is behind the camera, so it never reads in the
  hero frame). **Round 6:** the tunnel is visible only from `EVENTS.domainCut` (20.62) to
  `EVENTS.domainTunnelEnd` (22.16). Inside the interior group, the street reveal (`T <= 20.62`)
  draws only the sun disc; the barrier shots (`23.2 < T <= 24.46`) draw only the water base, the
  two ripple layers and the red backdrop (`revealKids` / `barrierKids` sets built from the named
  children, not indices); the tunnel, skulls, bones, reflections, foam, halo, mist and the rest
  are hidden there. Both boundaries match the inclusive shot ends in `camera.ts`: the boundary is
  strict at 23.2 because shot 30's `t1` is inclusive and the camera still resolves the hero shot
  at that exact instant, so the full interior stays on; at exactly 24.46 the barrier shot
  (`t1 = 24.46`) is still active, so the barrier slice stays on. Pixel-diff (hide vs force all
  children visible, 320×180): 0.000% changed pixels at 20.0, 20.3, 20.55, 23.2, 23.3, 23.4, 24.2,
  24.4 and 24.46.
- Skull and bone field: merged procedural skulls (cranium, brow, cheekbones, maxilla, mandible,
  teeth) with dark sockets/nose and knuckled long bones, drawn as five instanced meshes: toon-shaded
  bone and skull (`MeshToonMaterial` + 3-step ramp) and inverted-hull ink outlines on both, plus a
  dark sockets mesh. 31 skulls (varied scale, yaw and tilt; hero row on the right foreground bank
  and a pair on the left) and 84 bones; five instanced draws in total. **Round 5:** the source
  meshes were rebuilt lighter with the same silhouette: skull 192 tris (was 304: 8×4 cranium and
  five upper + five lower teeth as 3-sided cones), sockets + nose 54 tris (was 166), bone 32 tris
  (was 208: 4-sided shaft + two 4×2 end knobs). The shrine's static parts were merged into one
  geometry per material (`makeShrine` + `mergeParts` in `domain.ts`): dark, dark-red, crimson,
  bone, bone-shade, and one merged pupil mesh (animated through `glowParts`), plus the two eye
  sprites and the halo. That takes the Domain hero frame from 176 draw calls / 107,458 triangles
  to 74 / 66,338 (see Performance).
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
  preallocated scratch objects and pooled lights. **Round 5:** the lock gap solver reuses module
  scratch (`_lockHold`), and the four-arm rig writes into preallocated instance matrices, so the
  per-frame path still allocates nothing.
- **Round 5 draw stats** at 1280 × 720, quality `high` (software WebGL). Six round 4 snapshots,
  before → after: lock 11.4: 127 / 47,200 → 69 / 47,200; barrage 14.8: 169 / 47,810 → 111 /
  47,810; **Domain hero 22.3: 176 / 107,458 → 74 / 66,338** (−58% calls, −38% tris); exchange
  26.9: 138 / 47,256 → 80 / 47,256; purple 30.8: 124 / 46,918 → 124 / 46,918 (rig hidden); finish
  33.9: 135 / 47,276 → 77 / 47,276. Extra Domain timecodes, after only: 20.85: 78 / 67,622;
  21.5: 78 / 67,622; 21.9: 76 / 67,618; 22.15: 76 / 67,618; 22.6: 74 / 66,338; 23.1: 76 /
  66,342; 23.4 (barrier): 133 / 68,564; 24.3: 110 / 68,244. The street beats lost the separate
  four-arm rig meshes (14 instanced calls replace 72); the Domain drop comes from the shrine
  merge, the lighter skull/bone meshes and the hidden rib tunnel. Programs: 31 with 0 failed after
  the probe seeks and after a 37-frame sweep at 1 s steps (0 page errors; max 144 calls / 69,626
  tris at 20.3 during the Domain reveal, 131 / 68,560 at 23.3). Old/new captures at 22.3 and 22.6
  were compared side by side: shrine, skulls, bones, water and rig read the same at 1280 × 720.
- **Round 6 draw stats** at 1280 × 720, quality `high` (software WebGL). Street merge + Domain
  slicing, round 5 → round 6 calls / tris: 11.4 lock 69 / 47,200 → 63 / 47,552; 14.8 barrage
  111 / 47,810 → 74 / 48,034; 22.3 Domain hero 74 / 66,338 → 74 / 66,338 (unchanged); 26.9
  exchange 80 / 47,256 → 71 / 47,602; 30.8 purple 124 / 46,918 → 75 / 47,150; 33.9 finish
  77 / 47,276 → 71 / 47,628 (street tris rise by about 220 - 350 from the merged vertex-coloured
  geometry). **Reveal, 20.3: 144 / 69,626 → 74 / 49,574 (−49% calls, −29% tris); 20.55:
  145 / 69,628 → 74 / 49,574; 19.9: 129 / 69,508 → 70 / 49,526. Barrier, 23.3: 131 / 68,560 →
  89 / 50,138; 23.4: 133 / 68,564 → 91 / 50,142; 24.2: 112 / 68,270 → 87 / 49,904; 24.3:
  110 / 68,244 → 87 / 49,904; 24.4: 85 / 49,900.** The exact 23.2 boundary keeps the hero camera
  and the full interior (99 / 68,926, 0.000% pixel diff vs all-visible); 23.21 is 90 / 50,140.
  The exact 24.46 frame stays on the barrier slice (85 / 49,670, 0.000% pixel diff vs
  all-visible); 24.461 - 26.0 draws the full interior at 91 - 99 calls / 68.5 - 68.8k tris; the
  26.3 cut is 63 / 49,150. A 38-frame 1 s sweep: 0 page errors, max 97 calls (t = 16), 32 programs with 0 failed
  (31 in round 5). Before/after captures at 20.3, 20.55, 23.3, 23.4 and 24.2 look the same
  (`sheet_v6_final.jpg`).
- **Round 5 live frame time** (real `play()` RAF loop, no seeks, 10 s wall per beat, quality
  `auto`, 1280 × 720 and 640 × 360 viewports, software WebGL; `devicePixelRatio` is 1 in the
  sandbox, so the frame guard picks pixel ratio 1.0 for the canvas — `renderer.getPixelRatio()`
  = 1.0 before and after — and switches to `lite` within the first beat, so every beat ran with
  `lite = true`):

  | Beat (start T)        | 1280 × 720 median / worst (frames) | 640 × 360 median / worst (frames) |
  | --------------------- | ---------------------------------- | --------------------------------- |
  | Fist fight (7.6)      | 322 ms / 702 ms (29)               | 128 ms / 271 ms (75)              |
  | Domain (21.5)         | 667 ms / 870 ms (13)               | 224 ms / 392 ms (45)              |
  | Final exchange (26.9) | 329 ms / 388 ms (27)               | 129 ms / 292 ms (75)              |

  These are software-rendered CPU numbers (about 3 fps at 720p, 8 fps at 360p), far slower than a
  phone GPU; they are useful as a relative cost check (the Domain is about twice the cost of the
  street beats) and as a capture of the real loop path, not as a device frame rate.
- **Round 5 guard cap check:** a third run at 640 × 360 with `deviceScaleFactor: 2` (CDP
  emulation in the same browser context) started with the guard's pixel-ratio cap `min(dpr, 1.6)`
  = 1.6 (canvas 1024 × 576, `lite = false`), then dropped to `lite = true` and pixel ratio 1.0
  (canvas 640 × 360) during the first beat. 10 s per beat: fist fight 113 ms median / 435 ms worst
  (81 frames, mixes 1.6 and 1.0), Domain 183 / 360 ms (56 frames, 1.0), final exchange 109 /
  138 ms (89 frames, 1.0).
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

## Round 6 limits / next round

- Live frame times were last measured in round 5 (real RAF loop, software WebGL only): 3 - 6 fps
  at 1280 × 720 and 6 - 8 fps at 640 × 360, guard in `lite` at pixel ratio 1.0. Round 6 did not
  re-time the live beats; it ran a natural autoplay at 480 × 270 (`/clash-duel?autoplay=1`,
  quality `auto`, no skip): done at t = 37.2 in 58.3 s wall, `lite = true`, 12.2 fps, 0 page or
  console errors. The full natural match in the `/play/local` gate took about 131 s wall on
  software WebGL (draft at 960 × 540, duel started at 480 × 270; the long wait frames rendered at
  1024 × 693 because the viewport changed between preview calls). Real-phone frame rate is still
  not measured.
- The lock gap solver is unchanged from round 5: head gap 0.636 - 0.662 m and chest gap
  0.678 - 0.720 m for the whole hold; the closing comes from the roots, not the torsos. Reach on
  Gojo's left wrist is now 0.468 m of 0.488 m (was 0.480 m); the measured wrist error stays
  ≤ 1.5 cm.
- The round 6 grip is one fixed curl per joint (Index/Middle/Ring z −0.9 rad, Thumb −1.0 / −0.7 /
  −0.5 rad) with the pinky left open. It reads as a grip at 1280 × 720 (`sheet_v6b_lock.jpg`,
  `sheet_fc.jpg` / `sheet_fd.jpg` / `sheet_th.jpg` / `sheet_tk.jpg`), but the thumb does not wrap
  across the forearm and there is no physical collision, so palm/forearm overlap is avoided by
  pose and checked by eye only. Gojo's lower hand now reads below the lead arm on Sukuna's red
  sleeve at 11.3, 11.65 and 11.82, though the lead forearms still cover it at some instants.
- Domain calls are now all under 100 in the sampled frames: reveal 74 calls / 49,574 tris at 20.3
  (was 144 / 69,626), barrier 85 - 92 calls / 49.7k - 50.1k tris at 23.21 - 24.46 (was 131 - 133 /
  68.6k at 23.3 - 23.4), exact 23.2 boundary 99 calls / 68,926 tris (hero camera still active, full
  interior, 0.000% pixel diff vs all-visible), 24.46 stays sliced at 85 / 49,670 (0.000% diff),
  24.461 - 26.0 full interior 91 - 99 calls, hero 22.3 unchanged at 74 / 66,338. The 1 s sweep peaks
  at 97 calls (t = 16). Skull teeth and bones
  are still low-poly, so they would look faceted in a very close shot; the water reflection strips
  still leave the frame at the same times as round 5.
- Regression re-check (round 6): a real `/play/local` draft (Standard Protocol, four seals, both
  12/13 picks, Finish Draft) played the gate naturally through every beat and returned to the
  draft compare rows (no debug API, `SKIP ESC` present, ~131 s wall, software WebGL: 480 × 270
  start then 1024 × 693 wait frames); a natural autoplay with no
  skip reached the end card at 480 × 270 (58.3 s wall); water and skulls are present at 20.85 -
  23.4 in seek frames and in the gate's `伏魔御廚子` capture; street frames after the merge show
  cars, lamps, signs, traffic light, skyline, craters and debris. Not re-run live at 1280 × 720
  or on a real device.
- The street merge bakes vertex colours via `mergeColored`; per-part colour changes now go through
  that helper. The slashed/wreck car stays upright as before (its old flip flag was already
  overwritten). Static debris instancing stays in `street.ts`, dynamic debris in `debris.ts`.
- `arena/shared.ts` holds `smooth`, `hash`, `canvasTex` and `makeGlowTexture`, imported by
  `street.ts`, `domain.ts`, `debris.ts` and `index.ts`; `EVENTS` still keeps a few alias fields for
  the same time. The debug `programs()` check, draw stats and frame runs are on software WebGL in
  the build sandbox; `CLASH-DUEL-REVIEW.md` at the repo root lists what to check on device.
- Next round ideas: per-finger grip variations and a thumb wrap, a dedicated four-arm flurry clip,
  per-impact colour grading, optional music/SFX through the existing audio system, and a device
  frame-time pass for the Domain and barrier shots.
