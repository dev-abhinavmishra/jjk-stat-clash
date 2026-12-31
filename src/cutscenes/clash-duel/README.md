# Clash duel — Gojo vs Sukuna (MAPPA-style, round 7)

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

| Beat       | Start | What happens                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `faceoff`  | 0.0   | Shibuya title card (`渋谷事変`), name cards, then tight close-ups of Gojo and four-armed Sukuna                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `blue`     | 2.4   | Gojo charges Limitless Blue (`術式順転`, `蒼`), rushes in a blue trail, palm whiff                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `slash`    | 4.7   | Sukuna's Dismantle slashes (`解`); Gojo dodges, jumps and rolls as the street and a car get carved. **Round 15b:** the blue car (car 1, moved to `[4.05, 0, -0.95]`, ry −0.3) is sliced at `EVENTS.cutCar` 5.06: the whole mesh hides, a nose half and a back half slide and tip apart (`+0.32 x / −0.05 y`, `−0.26 rad`; `−0.16 x`, `+0.10 rad`), and a white-hot seam flares and fades over 0.5 s. Three additive jagged `CARVES` grooves (at 5.06 across the car's road lane, 5.68 and 6.26 in the foreground) burn into the asphalt at the slash lines; cameras 7–10 are wider so the car and carve stay in frame                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `brawl`    | 7.3   | Hand-to-hand exchange at landing range: jabs, crosses, hook, kick, then Sukuna catches the kick with all four arms, yanks Gojo in and hurls him across the street (9.6 - 10.1); **round 4:** the throw arc lifts Gojo over Sukuna's head at 9.68 - 9.8, so his body and sleeves clear Sukuna's hands; smears and mixed impact frames. **Round 15b:** the kick is `kick_breach` at speed 1.75 from local 0.08 at `kickStart` 9.06, frozen at local 0.78 (max extension; foot ≈ 0.81 m ahead of Gojo's root) at `EVENTS.throwCatch` 9.46; roots stay 1.34 m apart (Gojo −0.32, Sukuna −1.66), Sukuna's two extra top arms two-bone-IK to the shin and ankle (`CATCH_ARMS`: arms open from 9.14, target reached at `catchReachHit` 9.4, clamp 9.42→9.52, hold to 9.78, retract to 10.02), the kick stays clamped until 9.78, then Gojo is yanked and thrown (release 9.86, land 10.12); flashes, smears, ring, bursts and dust around the catch are thinned so the strike, the entering arms and the stop read. Shot 14 recentred (`[-0.82, 1.2, 0.12]` → `[-0.98, 1.22, 0.12]`, fov 41 → 35, camera z 4.95 → 4.3)                                                                                                                |
| `lock`     | 10.7  | Clash lock — IK-pinned forearms meet at the same point on screen for the whole hold, roots straining and hands trembling (`激突`, `拮抗`), then skid apart. **Round 4:** both torsos lean in and hips drop 5 cm; the lead hands clamp the opponent's upper arm/chest and the lower hands brace below. **Round 5:** a root-nudge solver holds head and chest distance at 5 – 8 cm for the whole hold (11.0 - 11.86), and Gojo's lower hand now clamps Sukuna's red forearm. **Round 6:** `LOCK_GRIP_POSES` curls Index/Middle/Ring and Thumb around the forearms on all four hands, and Gojo's lower (left) hand moves out from behind the lead forearms (`[0.01,1.13,0.31]` + left shoulder pose). **Round 7:** the pinky closes too (all four fingers z −0.9 rad), the thumb wraps across the forearm (`[-0.5,0.7,-1.25]` / `[-0.4,0.6,-1.05]` / `[-0.35,0.5,-0.85]` rad), and Gojo's lower hand moves further left (`[-0.055,1.14,0.34]` + shoulder `[0,-0.85,0.53]`) so the lead forearms stop covering it. **Round 15b:** roots stop at ±0.40 m instead of ±0.32, the wrist targets move outward to bridge the wider gap (see IK bullets), and the smash smears drop to forearm height so the faces and the gap stay clear |
| `taunt`    | 12.5  | **New:** Sukuna's mid-fight taunt — four arms unfurl while the camera orbits (`来い`); Gojo glares                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `barrage`  | 14.0  | Sukuna hovers and rains Dismantle slashes; **new:** over-the-shoulder attacker POV (14.6 - 15.18) cuts to the wide tracking shot; Gojo jumps and guards with Blue (`解`, `防`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `red`      | 16.35 | Gojo charges and fires Reversal Red (`術式反転`, `赫`); a car is thrown and Sukuna crashes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `domain`   | 19.8  | Malevolent Shrine (`領域展開`, `伏魔御厨子`): shrine rises, camera dollies through the rib tunnel over the water and bone field, the barrier holds then shatters (`崩`), Gojo is cut and rises                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `exchange` | 26.6  | **New:** final exchange — both faces in one tight profile shot (`最終決戦`), four-arm flurry Gojo weaves through, dashing palm (`砕`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `purple`   | 29.3  | Gojo merges Blue and Red into Hollow Purple (`虚式`, `茈`, `虚式「茈」`) and fires it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `finish`   | 31.4  | **New:** hard cut to Gojo standing over Sukuna, Blue spark in hand, Sukuna's last lunge, final palm strike with white/invert/black impact frames (`撃`), `決着`, `勝者 五条 悟`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

Every actor, camera, effect and overlay element is a pure function of time `T`, so the duel is
seek-safe and deterministic. `fxEvents.ts` holds all keyed effects (orbs, beams, slashes, smears,
inverted frames, flashes, bursts, rings, debris chunks, car tosses, dust, trails, kanji, impact
marks). `timeline.ts` holds root motion, clip scheduling (clips from
`public/cutscene-assets/models/animations.glb`), hand-authored joint poses layered over the clips,
Sukuna's prop-arm schedule, the kick-catch arm targets (`CATCH_ARMS`), the lock IK targets (`GOJO_IK`, `SUKUNA_IK`) and the shared `EVENTS`
table (barrier hits, Domain rise/sink windows, camera cut boundaries, blast moods).
`arena/*`, `camera.ts`, `fxEvents.ts`, `overlay.ts` and `duel.ts` read those event times from
`EVENTS` instead of repeating literals.

## Files

| File                | Role                                                                                                                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `index.ts`          | Public entry: `mountClashDuel`, guards, types, `DURATION`, `BEATS`                                                                                                                                           |
| `duel.ts`           | Renderer, scene, camera, lights, frame loop, frame guard, impact-frame kinds, debug API, skip/dispose                                                                                                        |
| `ClashDuelGate.tsx` | In-game wrapper: lazy load, Skip button, keyboard skip, legacy fallback                                                                                                                                      |
| `guards.ts`         | `prefersReducedMotion`, `hasWebGL`, `duelSupported` (no three.js imports)                                                                                                                                    |
| `timeline.ts`       | Beats, shared `EVENTS` times, root motion, clip tracks, custom poses, round 7 lock grip poses, IK targets, four-arm schedule                                                                                 |
| `camera.ts`         | 48 hand-keyed shots (positions, look targets, fov, roll, snap zooms), shakes, rumbles                                                                                                                        |
| `actors.ts`         | GLB actor: toon ramp, rim shader, inverted-hull ink outline, clip/pose sampling, allocation-free two-bone IK, four-arm rig                                                                                   |
| `arena/index.ts`    | Composes the arena modules, light pool, mood, pooled ground light, `update`, `dispose`                                                                                                                       |
| `arena/shared.ts`   | Shared arena helpers: `smooth`, `hash`, `canvasTex`, `makeGlowTexture` (imported by street, domain, debris, index)                                                                                           |
| `arena/street.ts`   | Ruined Shibuya street: sky, moon, skyline, ground, facades, signs, lamps, traffic light, cables, cars (car 1 is a splittable `cutCar` group, round 15b), static debris; round 6 merged vertex-coloured props |
| `arena/domain.ts`   | Malevolent Shrine, seals, barrier, Domain interior: rib tunnel, skull/bone field, water, reflections, ripples, foam, mist; round 6/7 reveal, barrier and rise sub-visibility                                 |
| `arena/debris.ts`   | Ambient motes and dynamic debris chunks (own scratch dummy, geometries and materials)                                                                                                                        |
| `vfx.ts`            | Pooled effects: particles, slashes, road carves (`CARVES`), decals, rings, beams (shader tubes), orbs, trails, lights                                                                                        |
| `overlay.ts`        | 2D canvas speed lines, smears, impact marks (star / burst / slash / ring), grain, flashes, CA; DOM kanji                                                                                                     |
| `fxEvents.ts`       | All keyed effect tables and kanji schedule                                                                                                                                                                   |
| `fonts.ts`          | Kanji font warm-up                                                                                                                                                                                           |
| `styles.css`        | Scoped `.clash-duel-root` / `.cd-*` / `.clash-preview-*` styles and Google Fonts import                                                                                                                      |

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
- Four-arm kick catch IK (**round 15b**, `actors.ts` + `CATCH_ARMS`): while `SUKUNA_ARMS` has
  `reach: true` (9.12–10.2), Sukuna's two extra top arms blend from their shoulder pose to a
  world-space two-bone IK target pair: sgn −1 open `[-0.9, 1.26, 0.36]` → clamp `[-1.02, 1.12, 0.15]`
  (grips the shin), sgn +1 open `[-0.86, 1.24, -0.34]` → clamp `[-1.08, 1.08, -0.1]` (grips the
  ankle); the arms enter open from 9.14, clamp from 9.42 to 9.52, hold to 9.78 and retract to
  10.02. Runtime probe at 9.6 / 9.78: Gojo foot `[-1.132, 1.053, 0.035]`, knee
  `[-0.73, 1.318, 0.129]`; Sukuna root −1.66, head `[-1.48, 1.175]`; top-arm wrists
  `[-1.057, 1.117, 0.162]` and `[-1.155, 1.09, -0.114]`, both on the leg.
- Clash lock IK (`actors.ts` + `GOJO_IK`/`SUKUNA_IK`): analytic two-bone solve on both arms of
  both fighters. Wrists are pinned to fixed world contact points around `x = 0` — round 15b
  targets: Gojo right `[-0.03, 1.28, 0.28]` (pole `[0.42, 0.8, 0.16]`), left `[0.03, 1.18, 0.3]`
  (pole `[0.55, 0.75, 0.52]`); Sukuna right `[0.06, 1.24, 0.26]` (pole `[-0.42, 0.8, 0.42]`),
  left `[-0.04, 1.28, 0.1]` (pole `[-0.6, 0.85, 0.06]`); round 7 targets were Gojo
  `[-0.06, 1.26, 0.29]` / `[-0.055, 1.14, 0.34]`, Sukuna `[0.08, 1.27, 0.16]` / `[-0.08, 1.28, 0.10]`
  — with elbows pulled toward low outward pole hints, while the roots
  push in and out against the lock (10.86 - 11.9) with y dropped by 5 cm at the lock keys. The
  lead hands clamp the opponent's upper arm/chest. **Round 5:** Gojo's lower (left) hand moved
  from `[0.13, 1.12, 0.30]` (own sleeve) to `[0.035, 1.17, 0.27]` with pole `[0.55, 0.75, 0.52]`,
  so it sits on Sukuna's red right forearm below Sukuna's open hand. **Round 6:** the left target
  moved to `[0.01, 1.13, 0.31]` with a Gojo `LeftShoulder` pose `[0, -0.42, 0.32]`. **Round 7:**
  the left target moves to `[-0.055, 1.14, 0.34]` and the shoulder pose rolls further to
  `[0, -0.85, 0.53]` (pole unchanged `[0.55, 0.75, 0.52]`; round 7 window 10.9 - 11.93, 0.12 s in,
  0.08 s out),
  so the lower hand moves left and sits fully clear of the lead forearms at 11.3, 11.65 and 11.82.
  A slow strain push plus a ~6.7 - 11.8 Hz tremble is baked into the targets, wrist poses position
  the hands, and the grip poses close them, so the forearm contact stays at the same point on
  screen for the whole hold, not just at the start. Round 15b IK segments run 10.98 - 11.92, 0.05 s
  in, 0.06 s out (full weight 11.03 - 11.86, blend-out 11.86 - 11.92). Round 7 measured on the
  round 7 targets at 10 ms steps from 11.04 to 11.82: wrist-to-target error 0.0000 m on all four
  arms, max target need 0.482 m of 0.488 m reach on Gojo's left arm (0.005 - 0.006 m slack; round
  6: 0.468 m, round 5: 0.480 m). Those wrist-error / reach figures were not re-measured for the
  round 15b targets.
- Lock hand grip (**round 7**, `LOCK_GRIP_POSES` in `timeline.ts`): the Broadside GLBs do have
  finger bones (`LeftHand`/`RightHand` + `Index`/`Middle`/`Ring`/`Pinky` `1` - `4`; rest local
  quats near identity) — the earlier "no finger bones / open palms" note was wrong. During the
  lock (11.0 - 11.94, 0.08 s in, 0.08 s out) each of the four hands curls all four fingers —
  Index, Middle, Ring and Pinky joints 1 - 3 by Euler z −0.9 rad — and wraps the thumb across
  the forearm with a mixed Euler pose: Thumb joints 1 - 3 = `[-0.5, 0.7, -1.25]` /
  `[-0.4, 0.6, -1.05]` / `[-0.35, 0.5, -0.85]` rad (round 6 left the pinky open and curled the
  thumb only by z). The poses are spread into both `GOJO_POSES` and `SUKUNA_POSES`; the clips
  carry no finger tracks, so the grip is a pure function of `T`. Real preview frames at 11.3,
  11.65 and 11.82 (`sheet_r7_real_full.jpg`, `sheet_r7_real_crop.jpg`) show the closed pinky and
  wrapped thumb reading as a grip on all four hands. Limit: one fixed pose per hand, no finger
  physics or collision.
- Street merge (**round 6**, `arena/street.ts`): static street props are merged into vertex-coloured
  geometries (`partMatrix`, `mergeColored`, `buildCarGeometry`): four cars 40 → 4 meshes sharing
  one material, six lamps 18 → 1 and their ground pools 4 → 1, eight sign glows 8 → 1, seven
  storefront strips 7 → 1 and their pools 7 → 1, four moon craters 4 → 1, the traffic light 4 → 1,
  eight rebar pillars 8 → 1, and the three skyline planes 3 → 1. That cuts the street from 130
  draw calls to about 40 with the same silhouette and colours; the slashed/wreck car stays upright
  as before (its old flip flag was already overwritten).
- Lock head/chest gap solver (**round 5**, `LOCK_HOLD` + `evalLockHold` in `timeline.ts`, applied in
  `duel.ts`): both fighters lean in (round 15b: `Spine -0.05`, `Spine1 -0.1`, `Spine2 -0.04` on x,
  10.98 - 11.96, 0.1 s in, 0.08 s out; round 7 was `Spine -0.09`, `Spine1 -0.18`, `Spine2 -0.07`)
  and hips drop 5 cm as before. Then, while the hold is active (11.02 - 11.9, 0.04 s in, 0.04 s out), the
  runtime measures the world gap between the two `Head` bones and between the two `Spine2`
  (chest) bones after sampling. If head gap > `headGap` (0.86 m) or chest gap > `chestGap`
  (0.86 m), both roots are nudged symmetrically toward each other along the head-to-head ground
  direction by `min(maxShift, excess × 0.5 × weight)` (`Actor.setRootNudge`), then both actors are
  re-sampled and the wrist IK re-anchors. It is a pure function of `T`. **Round 15b** moved the
  authored roots from ±0.32 m to ±0.40 m so the fighters stand a full arm's length apart with the
  forearms bridging the space (the solver pulls the roots in only to between ±0.29 and ±0.40 m).
  Probe on the Round 15b build: head-bone centre gap 0.825 / 0.842 / 0.847 / 0.854 m at 11.1 /
  11.3 / 11.6 / 11.8; chest-bone gap 0.853 / 0.866 / 0.860 / 0.855 m (Round 7 numbers were
  0.636 - 0.662 m head, 0.678 - 0.720 m chest). After 11.9 the weight ramps out and the natural
  skid apart resumes. Round 15b also removed the 11.42 invert/flash so the hold is not broken by
  an impact frame.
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
  (`t1 = 24.46`) is still active, so the barrier slice stays on. **Round 7:** after the barrier
  (`24.46 < T < 26.3`, Gojo rising) the interior draws only the water base, both ripples, the
  sun halo and the red backdrop until `EVENTS.skullRiseStart` (24.9); from 24.9 the three skull
  instanced meshes join them through 26.25 (`riseEarlyKids` / `riseKids` sets; `riseSkulls` holds
  the skull fills, sockets and ink). Bones, reflections, foam, sun disc and mist are hidden there;
  at 26.3 the street cut takes over. Pixel-diff (hide vs force all children visible, 320×180):
  0.000% changed pixels at 20.0, 20.3, 20.55, 23.2, 23.3, 23.4, 24.2, 24.4, 24.46, 24.461,
  24.465, 24.47, 24.7, 24.86, 24.88, 24.9, 24.91, 24.93, 24.94, 24.95, 25.0, 25.2, 25.3, 25.4,
  25.5, 25.8, 26.0, 26.25 and 26.29.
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
- **Round 7 draw stats** at 1280 × 720, quality `high` (software WebGL). Gojo's rise
  (`24.46 < T < 26.3`) is now sliced: 24.461: 99 / 68,652 → 87 / 49,684; 24.47 - 24.5: 98 /
  68,580 → 86 / 49,612; 24.7: 96 / 68,546 → 84 / 49,578; 24.9: 88 / 63,158; 24.93 - 24.95: 89 /
  63,160 (the highest rise frame); 25.2: 95 / 68,774 → 86 / 63,384; 25.4: 84 / 63,496; 26.0: 91 /
  68,652 → 82 / 63,262; 26.25: 82 / 63,262. The 26.3 cut stays 63 / 49,150. The six street /
  Domain snapshots are unchanged from round 6: 11.4 lock 63 / 47,552; 14.8 barrage 74 / 48,034;
  22.3 Domain hero 74 / 66,338; 26.9 exchange 71 / 47,602; 30.8 purple 75 / 47,150; 33.9 finish
  71 / 47,628. Reveal 20.3 / 20.55 = 74 / 49,574; barrier 23.3 = 89 / 50,138, 23.4 = 91 /
  50,142, 24.2 / 24.3 = 87 / 49,904, 24.4 = 85 / 49,900, 24.46 = 85 / 49,670 (all unchanged; a
  0.01 s sweep over 23.21 - 24.46 finds the barrier range 81 - 93 calls, 40 of 126 samples over
  90, peak 93 at 23.42 - 23.43 and 23.7; at 23.4 all four visible children — water, rippleA,
  rippleB, backdrop — contribute 4.15% / 1.14% / 0.27% / 2.80% of pixels, and the one zero-pixel
  layer on some frames (rippleA at 23.7 / 24.0) saves only 1 call, 93 → 92, so the barrier slice
  was left as is). The exact 23.2 hero-camera edge stays at 99 / 68,926: a per-child pixel probe
  found only 4 children with zero pixels (mist sprites 15, 19 and 20 and backdrop 23); hiding
  them gives 95 calls, still over 90, and every other child adds visible pixels, so it was left
  at 99. The rise 24.461 - 26.25 is 82 - 89 calls (0.02 s sweep over the whole range: min 82,
  max 89 at 24.941, no sample at or above 90). Programs: 33 with 0 failed after the probe seeks
  and a 0.1 s sweep (0 page errors). 1 s sweep: max 97 calls at t = 16. 0.1 s sweep: peak 100
  calls at t = 15.9 (street barrage beat, not touched in round 7).
- **Round 7 natural run timing** (real autoplay with no skip, `/clash-duel?autoplay=1&quality=auto`,
  1280 × 720, software WebGL): an rAF sampler recorded wall time, `state().t` and `state().beat`
  each frame. 617 advancing frames reached t = 37.2 (done) in 172.2 s wall (2 min 52 s; average
  3.6 fps), `lite = true` from the first sampled frame (t = 0.257), 0 page errors. The loop caps
  `dt` at 0.06 s, so below ~16 fps the 37.2 s timeline stretches in wall time. Per-beat frame
  spacing (ms):

  | Beat (start T)                    | Frames | Median | Worst |
  | --------------------------------- | ------ | ------ | ----- |
  | faceoff (0.0; sampled from 0.257) | 35     | 267    | 316   |
  | blue (2.4)                        | 39     | 266    | 333   |
  | slash (4.7)                       | 43     | 250    | 284   |
  | brawl (7.3)                       | 57     | 267    | 317   |
  | lock (10.7)                       | 30     | 300    | 333   |
  | taunt (12.5)                      | 25     | 267    | 367   |
  | barrage (14.0)                    | 39     | 283    | 317   |
  | red (16.35)                       | 57     | 283    | 367   |
  | domain (19.8)                     | 114    | 300    | 583   |
  | exchange (26.6)                   | 45     | 234    | 316   |
  | purple (29.3)                     | 35     | 233    | 284   |
  | finish (31.4)                     | 97     | 250    | 401   |

  The sampler's first frame was at t = 0.257 (after the duel was ready), so the first 0.26 s of
  faceoff is not in the table.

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

## Round 15b — beat 3, beat 4 and beat 5 fixes

Full move list, frames and measured numbers: `FINAL-CHECK.md` (Round 15b) and
`docs/cutscene-review/round15b/` (21 stills at 960×540 + `duel-motion.mp4`, 960×540, 30 fps,
37.2 s, silent).

- **Beat 3 (`slash`)**: car 1 (blue) moved into the beat frame and rebuilt as a `cutCar` group
  (`cutWhole` + front/back halves split at local x = 0 + a seam `cutGlow`); at `EVENTS.cutCar`
  5.06 it splits apart with a hot seam; `CARVES` add three additive jagged road grooves; shots
  7–10 are wider so the car and carve read; dust/bursts/chunks around it are thinned.
- **Beat 4 (`brawl`)**: kick frozen at max extension at 9.46, Gojo root −0.32 vs Sukuna −1.66,
  extra-arm `CATCH_ARMS` IK (`reach` window 9.12–10.2), shot 14 recentred and tightened, catch
  effects thinned (see bullets above).
- **Beat 5 (`lock`)**: roots ±0.40, `LOCK_HOLD` caps 0.86 / 0.86, wrist targets moved outward,
  11.42 invert/flash removed, smash smears lowered to forearm height (see bullets above).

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

## Round 7 limits / next round

- Live timing is still software WebGL only (CPU rendering in the sandbox). Round 7 ran the real
  natural autoplay at 1280 × 720, quality `auto`, no skip: 617 advancing frames, done at
  t = 37.2 in 172.2 s wall (2 min 52 s, average 3.6 fps), `lite = true` from the first sampled
  frame (t = 0.257), 0 page errors; the Domain is the slowest beat (median 300 ms, worst 583 ms).
  This is not a device frame rate; real-phone frame rate is still not measured.
- Gate Skip button click is now confirmed: a fresh `/play/local` draft (Standard Protocol, four
  seals, 12/13 picks per side, draft at 960 × 540) started the duel at 480 × 270
  (`data-clash-duel-gate="playing"`, `.clash-duel-root`, `canvas.cd-gl`, no debug API). A real
  automated mouse click at (933, 40) on the visible `SKIP ESC` button (rect 867, 20, 131 × 40;
  `elementFromPoint` returned `BUTTON:SKIP ESC`) closed the gate: attribute, root and canvas were
  gone in about 1.1 s (poll), the draft compare rows and `INITIATE EXPANSION` came back, and there
  were 0 page errors (`r7_gate_before_click.jpg`, `r7_gate_after_click.jpg`).
- Draw-call result (item 4): the rise frames 24.461 - 26.25 went from 91 - 99 calls to 82 - 89
  calls (max 89 at 24.93 - 24.95) with 0.000% pixel diff vs all children visible. The exact 23.2
  hero-camera frame stays at 99 calls / 68,926 tris: a per-child probe at 320 × 180 found only
  four children with zero pixels (15 / 19 / 20 mist sprites and 23 backdrop); hiding all four
  gives 95 calls, still over 90, while every other child contributes visible pixels (skulls,
  bones, water, sun, mist, reflections). Going lower would remove visible content, so 23.2 was
  left at 99 and is still 0.000% diff at all-visible. The barrier slice still has frames over 90
  calls (0.01 s sweep 23.21 - 24.46: 81 - 93 calls, 40 of 126 samples over 90, peak 93 at
  23.42 - 23.43 and 23.7); all four visible layers add pixels at 23.4, and hiding the single
  zero-pixel ripple layer on some frames saves only 1 call (93 → 92), so it was left as is too.
  A 0.1 s sweep peaks at 100 calls at t = 15.9 (street barrage beat, untouched in round 7); the
  1 s sweep peaks at 97 (t = 16).
- Lock (round 7): all four fingers — Index, Middle, Ring and Pinky — close on all four hands
  (z −0.9 rad) and the thumb wraps across the forearm (mixed y/z Euler, see above), so the pinky
  is no longer open and the thumb is no longer a simple curl. Gojo's lower hand target is
  `[-0.055, 1.14, 0.34]` with shoulder pose `[0, -0.85, 0.53]`; at 11.3, 11.65 and 11.82 the
  whole lower hand is in frame, left of and below the lead forearms, on Sukuna's red forearm.
  Wrist error is 0.0000 m on all four arms from 11.04 to 11.82 before the blend-out; reach need is
  0.482 m of 0.488 m on Gojo's left arm (0.005 - 0.006 m slack). Head gap 0.636 - 0.662 m and
  chest gap 0.678 - 0.720 m are unchanged. The grip is still one fixed pose per hand with no
  finger physics or collision, checked by eye at 1280 × 720 (`sheet_r7_real_full.jpg`,
  `sheet_r7_real_crop.jpg`).
- Domain: reveal 74 calls / 49,574 tris at 20.3 (20.55 same), barrier shots 85 - 93 calls at
  23.21 - 24.46 (23.3: 89 / 50,138; 23.4: 91 / 50,142; peak 93 at 23.42 - 23.43 and 23.7), exact
  24.46 stays sliced at 85 / 49,670, rise 24.461 - 26.25 is 82 - 89 calls / 49.6k - 63.5k tris,
  26.3 cut 63 / 49,150, hero 22.3 unchanged at 74 / 66,338. Frames over 90 that remain: the 23.2
  edge (99 calls, left with reason above) and barrier frames up to 93 calls (all four barrier
  layers add visible pixels; left as is). Skull teeth / bones are still low-poly; water
  reflections still leave the frame at the same times as round 5 (22.85 - 23.2). The rise slice
  switches at fixed times matched to pixel probes (24.46, 24.9, 26.3).
- Regression re-check (round 7): the `/play/local` draft reached the gate and the real mouse
  click on `SKIP ESC` returned to the compare rows (details above); natural autoplay ran at
  1280 × 720 with no skip from t = 0.26 to done at t = 37.2, 0 errors. Round 6's full natural gate
  match (all beats, ~131 s wall) was not repeated in round 7. Not run on a real device.
- The street merge bakes vertex colours via `mergeColored`; per-part colour changes go through
  that helper. Static debris stays in `street.ts`, dynamic debris in `debris.ts`. `EVENTS` keeps
  the new `skullRiseStart = 24.9` time for the rise slice.
- Next round ideas: a device frame-time pass for the Domain and barrier shots, collision-aware
  hand poses, a dedicated four-arm flurry clip, per-impact colour grading, and optional music/SFX
  through the existing audio system.

## Round 15c — measured lock, arms and Domain limits

No source changes; runtime measurements on the fixed build (`docs/cutscene-review/round15c/`, full numbers and artifact-backed vs live-read notes in `FINAL-CHECK.md` Round 15c):

- Lock wrist error 0.0000 m on Gojo right/left and Sukuna right; Sukuna left reach-clamped, max miss 0.0512 m at 11.68 s (needs 0.5221 m of 0.4789 m arm). Gojo left slack 0.0128 m. Gaps at 11.1 / 11.3 / 11.6 / 11.82: head 0.8251 / 0.8415 / 0.8468 / 0.8544 m, chest 0.8527 / 0.8661 / 0.8596 / 0.8538 m. 48 finger bones exactly −0.900 rad, thumbs exact; wrist-to-forearm per-frame minimum 0.0154 / 0.0221 / 0.0228 m (all pairs 0.0154–0.1865 m).
- Four arms: `arms_probe.json` 35 boundary samples T = 1.0–35.5, 14 arm meshes every sample, 4 rigs, `anchorToSpine2` 0.0152–0.0625 m; live read 14 `InstancedMesh` / 72 instances when all four are out.
- Domain rise: skull batches / interior counts and triangle delta read live at 24.46 / 24.9 / 26.3 (frames `limit_domain_*.jpg`); barrier→rise boundary 24.46.
- Preview/gate: 9 s gate watchdog measured at 9.03 s → legacy fallback → compare 5.22 s later; context loss → gate gone 0.65 s → legacy → compare 2.18 s; `/clash-duel` Jump to Red 17.72, Jump to Purple 30.74, Play again and Esc/Space/Enter verified.
