# Clash Duel Review — Gojo vs Sukuna (round 7 checklist)

## Round 11 — deploy the online server

Run this one command from the project root while logged in to PartyKit:

```bash
npx partykit deploy
```

For the `jjk-stat-clash` project under the `website-deployer` account, PartyKit prints the host
`jjk-stat-clash.website-deployer.partykit.dev`.

Set this exact environment variable on Vercel (Production), then redeploy the frontend:

```env
VITE_PARTYKIT_HOST=jjk-stat-clash.website-deployer.partykit.dev
```

Use the host only, without `https://`.

Round 7 lives on branch `assets/clash-duel-gojo-sukuna` only (nothing merged to `main`).
This file is the round 7 checklist; round 4 / 5 / 6 history stays in the item text.

Status key: **Browser** = checked in the browser (Playwright, software WebGL, 1280×720 unless noted);
**R3 browser** = checked in the browser in round 3, code not changed since; **Test only** =
typecheck / unit tests / production build / code review only, not viewed; **Not checked** = cannot be
verified in the sandbox. Known limits are written in the item line, not in the status column.

## How to open it

- Preview route: `/clash-duel` → Play (or `?autoplay=1`). Jump straight to a beat with `?t=<sec>`
  (for example `/clash-duel?t=11.3`), lock quality with `?quality=high` or `?quality=low`.
- Buttons on `/clash-duel`: Play, Jump to Red (17.72 s), Jump to Purple (30.74 s), Skip (Esc / Space
  / Enter also skip), Play again after the end card.
- In-game: `/play/local` → Standard Protocol → pick four Seal Entities → Begin Draft → pick your
  team → Finish Draft → the clash starts with the duel gate.
- Debug API on `/clash-duel` only: `window.__clashDuel.{seek(t), play(), pause(), skip(), state(),
programs(), raw, ready}`. In the real match the debug API is off.
- Contact sheets used for this review are in `.scratch-duel/r3/` (not tracked by git):
  round 7: `sheet_r7_real_full.jpg` / `sheet_r7_real_crop.jpg` (lock 11.3 / 11.65 / 11.82 in
  real code: closed pinky, thumb wrap, lower hand clear of the lead forearms), `sheet_r7_th.jpg`,
  `sheet_r7_th2.jpg`, `sheet_r7_g.jpg` (grip / thumb experiments), `r7_gate_before_click.jpg`,
  `r7_gate_after_click.jpg` (gate Skip mouse click);
  round 6: `sheet_v6_final.jpg` (row 1 round 5 before: 20.3, 20.55, 23.3, 23.4, 24.2; row 2
  round 6 after: same times), `sheet_v6b_dom.jpg` (Domain 19.95 - 25.2), `sheet_v6b_lock.jpg`
  (lock 11.3 / 11.65 / 11.82 grip), `sheet_v6b_cmp.jpg` (merge before/after), `cmp_lock6.jpg`,
  `sheet_fc.jpg` / `sheet_fd.jpg` / `sheet_th.jpg` / `sheet_tk.jpg` (finger curl tests),
  `gate6_start.jpg`, `gate6_domain.jpg`, `gate6_end.jpg`, `auto6_*.jpg`; round 5:
  `sheet_v5c.jpg` (lock 11.3/11.65/11.82 + Domain 20.85/22.15/22.3/22.6/23.4),
  `cmp_dom2.jpg` (old vs new at 22.3 and 22.6), `sheet_v5_lock.jpg`, `sheet_v5_rig.jpg`,
  `sheet_hand6.jpg` (lower-hand candidates), `v5c_*.jpg`; round 4: `sheet_v4_lock.jpg`,
  `sheet_v4_thr.jpg`, `sheet_v4_dom.jpg`, `sheet_sweep4.jpg`, `gate4_b.jpg`.

## Fighters

| #   | Item                                         | What was built                                                                                                    | Where to see it                                               | Status     |
| --- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------- |
| 1   | Gojo model and look                          | `gojo.glb` (×1.08), toon ramp, rim shader, wobbling ink outline, blindfold + hair spikes on `Head`                | `/clash-duel` 0.2–0.9 name card, 1.9–2.4 close-up, 11.1 lock  | Browser    |
| 2   | Sukuna model and look                        | `sukuna.glb` (×1.045), pink hair / red shirt, markings, toon ramp, rim, ink outline, obi / cord / tails on `Hips` | `/clash-duel` 0.2–0.9, 1.4–1.9 name card, 1.0–1.3 close-up    | Browser    |
| 3   | Clip-driven motion plus authored joint poses | Clips from `animations.glb` (run, punch, kick, defend, power_up, …) layered with `GOJO_POSES` / `SUKUNA_POSES`; round 6 adds and round 7 updates `LOCK_GRIP_POSES` (closed-finger grip with thumb wrap, item 18) | Brawl 7.4–8.6, lock 10.7–12.05, taunt 12.5–13.6, finish 32–34 | Browser    |
| 4   | Outline thickening in heavy beats            | Hull outlines thicken in brawls, lock, Domain and the final blow                                                  | 7.3–12.0, 19.8–26.3, 31.4–35                                  | R3 browser |
| 5   | Actor disposal                               | Each actor frees geometries, materials, textures, skeleton and the four-arm rig on `dispose()` (round 5: also the 14 rig instance meshes) | Skip test (Esc / Skip) closes without page errors             | Browser    |
| 6   | No physical collision between fighters       | Known limit: spacing is authored by hand, not simulated; overlaps are fixed by targets and checked by eye. Round 5: the lock gap is held by a deterministic root-nudge solver, still not a physics sim | Lock 11.0–11.86, throw 9.62–10.1                              | Browser    |

## Four arms

| #   | Item                                      | What was built                                                                                                               | Where to see it                                                                                                    | Status     |
| --- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------- |
| 7   | Sukuna's extra prop-arm rig               | Two extra arms under `Spine2`: dark crimson skin, marking bands, palm, three clawed fingers + thumb, ink outlines. **Round 5:** drawn through 14 `InstancedMesh` batches (7 part kinds × fill + ink, 72 instances when all four arms are out) instead of 72 separate rig meshes (36 fills + 36 ink outlines); silhouette and motion unchanged | Brawl throw 9.6–10.1, lock 10.7–12.0, taunt 12.5–13.6, Domain 20.6–23.2, exchange 27.7–29.0, final lunge 33.4–34.4; `sheet_v5_rig.jpg` | Browser    |
| 8   | Wrist pivots and knuckle hinges           | Wrists have rake-snap pivots and idle roll; every finger and thumb hinges at its knuckle (flare on wind-up, curl on swing)   | Taunt 12.5–13.6, Domain hero 21.5–23.1, final lunge 33.4–33.8                                                      | R3 browser |
| 9   | Re-anchoring to the chest                 | Rig re-anchors each frame to the chest in holder-yaw space, spine tilt/twist damped and clamped, scale cancels bone scale    | Lock 11.0–11.9, flurry 27.7–28.4                                                                                   | R3 browser |
| 10  | Four-arm schedule and early end           | Disjoint windows for throw, lock, taunt, barrage/domain (merged 20.84–26.3) and exchange; arms lie with Sukuna at the finish | 20.8–23.1 (Domain sheet), 34.4–36.2 (sweep)                                                                        | Browser    |
| 11  | Four arms read as extra arms, not sleeves | Placed at the sides of the torso; prop palms are open claws, not cuffs                                                       | 22.25–23.1, 27.5–28.5, 33.0                                                                                        | Browser    |

## Clash lock — round 5 / 6 changes

| #   | Item                                      | What was built                                                                                                                                                                                                                                                                               | Where to see it                              | Status  |
| --- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ------- |
| 12  | Lean in, hips drop, root gap solver       | Round 4 lean poses kept (`Spine -0.09`, `Spine1 -0.18`, `Spine2 -0.07` on x; root y −0.05). **Round 5:** `LOCK_HOLD` + `evalLockHold` (11.02–11.9, 0.06 s in, 0.03 s out) plus `Actor.setRootNudge`: after sampling, head and chest (`Spine2`) gaps are measured; if head > 0.655 m or chest > 0.74 m both roots shift symmetrically along the head-to-head ground line by `min(maxShift, excess × 0.5 × weight)`, then re-sample and re-pin IK. Pure function of `T` | 11.0–11.9                                   | Browser |
| 13  | Faces stay 5–8 cm for the whole hold      | Head-bone centre gap 0.636–0.662 m at 20 ms steps over 11.0–11.86 (5–8 cm face gap; was 0.636 → 0.861 in round 4); chest-bone gap 0.678–0.720 m; gap opens after release (0.855 m at 11.9, 1.38 m at 11.92)                                                                               | 11.0, 11.2, 11.34, 11.6, 11.8, 11.86, 11.9  | Browser |
| 14  | Wrist pinning still holds                 | Analytic two-bone IK on all four arms; round 7 measured wrist-to-target error 0.0000 m on all four arms at 10 ms steps from 11.04 to 11.82 (before the blend-out starts at 11.83); max target need 0.482 m of 0.488 m reach on Gojo's left arm (0.005–0.006 m slack; round 6: 0.468 m; round 5: 0.480 m); strain push + 6.7–11.8 Hz tremble kept | 10.95–11.9 | Browser |
| 15  | Gojo's lower hand on Sukuna's arm         | Round 5: left IK target `[0.035,1.17,0.27]`. **Round 6:** `[0.01,1.13,0.31]` + `LeftShoulder` `[0,-0.42,0.32]`. **Round 7:** left target `[-0.055,1.14,0.34]` (pole `[0.55,0.75,0.52]` unchanged) + `LeftShoulder` `[0,-0.85,0.53]` (10.9–11.93, 0.12 s in, 0.08 s out; arm root moves ~7 cm toward Sukuna), so the lower hand sits left of and below the lead forearms and stays in frame at 11.3 / 11.65 / 11.82. Lead hands unchanged: Gojo R `[-0.06,1.26,0.29]`, Sukuna R `[0.08,1.27,0.16]`, L `[-0.08,1.28,0.10]` | 11.3, 11.65, 11.82 (`sheet_r7_real_full.jpg`, `sheet_r7_real_crop.jpg`) | Browser |
| 16  | Gap no longer opens in the strain push    | Round 4 limit closed: from 11.4 to 11.86 the head gap stays 0.648–0.662 m (was ~20 cm by 11.8)                                                                                                                              | 11.5–11.86                                   | Browser |
| 17  | Gojo's lower hand off own sleeve          | Round 4 limit closed: the lower beige hand overlaps Sukuna's red right forearm / sleeve at 11.3, 11.65 and 11.82. **Round 6:** it reads below the lead arm on the red sleeve. **Round 7:** moved further left with a further shoulder roll, so at 11.3, 11.65 and 11.82 the whole lower hand is clear of the lead forearms and in frame on Sukuna's red forearm; limit: still a fixed pose, no collision | 11.3, 11.65, 11.82 (`sheet_r7_real_full.jpg`, `sheet_r7_real_crop.jpg`) | Browser |
| 18  | Closed-finger grip with thumb wrap (round 7) | The GLB rig has finger bones (`LeftHand`/`RightHand` + `Index`/`Middle`/`Ring`/`Pinky` `1`–`4`; rest local quats near identity) — the earlier "no finger bones / open palms" note was wrong. `LOCK_GRIP_POSES` (10.94–11.92, 0.10 s in, 0.08 s out) curls all four fingers — Index, Middle, Ring and Pinky joints 1–3 by Euler z −0.9 rad — and swings the thumb across the forearm: Thumb 1–3 = `[-0.5,0.7,-1.25]` / `[-0.4,0.6,-1.05]` / `[-0.35,0.5,-0.85]` rad, on all four hands (spread into `GOJO_POSES` and `SUKUNA_POSES`). Round 7 closes the pinky (round 6 left it open) and replaces the round 6 thumb curl (−1.0 / −0.7 / −0.5 z) with the wrap. Limit: one fixed pose per hand, no finger physics or collision | 11.3, 11.65, 11.82 (`sheet_r7_real_full.jpg`, `sheet_r7_real_crop.jpg`; tests `sheet_r7_th.jpg`, `sheet_r7_g.jpg`) | Browser |

## Overhead throw — round 4 changes

| #   | Item                                   | What was built                                                                                                                   | Where to see it                                         | Status  |
| --- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------- |
| 19  | Throw arc lifted over Sukuna's head    | Gojo root keys raised: 9.8 y 0.72 (was 0.5), 9.94 x 0.5 y 0.62 (was 0.42 / 0.46); Sukuna steps to x −1.44 at 9.92, −1.72 at 10.3 | 9.62–10.1                                               | Browser |
| 20  | No hand or sleeve overlap in the throw | Gojo's body and sleeves clear Sukuna's hands from 9.68 to 9.86; only Gojo's leg touches Sukuna's hands on the intended catch     | 9.62, 9.7, 9.78, 9.86, 10.02, 10.1 (`sheet_v4_thr.jpg`) | Browser |
| 21  | Catch, release, landing beats kept     | Catch at 9.6, release at 9.8, land at 10.08; smears, `投` and `砕` marks unchanged                                               | 9.6, 9.8, 10.08                                         | Browser |
| 22  | White impact frame hides 9.7–9.75      | The bleached impact frame covers most of 9.7–9.75, so the cleanest views are 9.78 and 9.86                                       | 9.78, 9.86                                              | Browser |

## Beats and timecodes

| #   | Beat              | What was built                                                                                                                                                                                         | Where to see it (timecodes)                                                                                                                                                                       | Status  |
| --- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 23  | Face-off 0.0      | Title card `渋谷事変` / SHIBUYA INCIDENT — NIGHT, name cards `五条 悟` and `両面宿儺`, then tight close-ups of both fighters                                                                           | 0.0–0.4 title, 0.9–1.4 Gojo card, 1.4–1.9 Sukuna card, 1.9–2.4 close-ups                                                                                                                          | Browser |
| 24  | Blue 2.4          | Gojo charges Limitless Blue (`術式順転`, `蒼`), rushes in a blue trail, palm whiff                                                                                                                     | 2.4–3.4 charge, 3.5–4.2 rush, 4.1–4.4 whiff                                                                                                                                                       | Browser |
| 25  | Slash 4.7         | Sukuna's Dismantle slashes (`解`); Gojo dodges, jumps and rolls; a car and the street are carved                                                                                                       | 4.8–5.2 slashes, 5.0 car cut, 5.0–6.2 dodge/jump/roll, 6.3–7.0 carved car                                                                                                                         | Browser |
| 26  | Brawl 7.3         | Hand-to-hand: jabs, crosses, hook, kick; Sukuna catches the kick with all four arms (9.6), yanks and hurls Gojo (9.68–10.1); smears and mixed impact frames                                            | 7.4–8.6 strikes, 9.34 kick, 9.6 catch, 9.78 throw, 10.08 land                                                                                                                                     | Browser |
| 27  | Lock 10.7         | Clash lock: IK-pinned forearms at one point, faces 5–8 cm for the whole hold (round 5 root-nudge solver; round 4 only at the tightest point), lower hand on Sukuna's forearm, roots strain, hands tremble, `激突` → `拮抗`, then white break and skid apart. **Round 6:** curled finger grip on all four hands, Gojo's lower hand visible below the lead arm. **Round 7:** closed pinky + thumb wrap on all four hands; lower hand clear of the lead forearms at 11.3 / 11.65 / 11.82 | 10.7 enter, 10.95–11.9 IK hold, 11.0–11.86 held 5–8 cm, 12.0 break, end 12.05 | Browser |
| 28  | Taunt 12.5        | Sukuna's mid-fight taunt: four arms unfurl while the camera orbits (`来い`); Gojo glares                                                                                                               | 12.5–13.6                                                                                                                                                                                         | Browser |
| 29  | Barrage 14.0      | Sukuna hovers and rains Dismantle slashes; over-the-shoulder attacker POV cuts to the wide tracking shot; Gojo jumps and guards with Blue (`解`, `防`)                                                 | 14.0–14.6 slashes, 14.6–15.18 OTS, 15.18–16.35 wide tracking, 16.0–16.3 guard                                                                                                                     | Browser |
| 30  | Red 16.35         | Gojo charges and fires Reversal Red (`術式反転`, `赫`); a car is thrown and Sukuna crashes; rubble settles                                                                                             | 16.5–17.6 charge, 17.6–18.1 fire, 18.1–19.15 crash, 19.15–19.8 rubble / rise                                                                                                                      | Browser |
| 31  | Domain 19.8       | `領域展開`, shrine rises, camera dollies through the rib tunnel over water and bone field, hero frame of four-armed Sukuna, barrier holds then shatters (`崩`), Gojo is cut and rises, Domain shatters. **Round 6:** tunnel visible 20.62–22.16 only; reveal draws sun only; barrier stage draws water base, ripples and backdrop only. **Round 7:** the rise (24.46–26.3) draws water, ripples, sun halo and backdrop only until 24.9, then adds the three skull instanced meshes (82–89 calls) | 19.8–20.62 cast + shrine rise, 20.62–22.15 tunnel dolly, 22.15–23.2 sanctuary hero, 23.2–24.46 barrier, 24.42–24.58 break, 24.46–26.3 Gojo rises, 26.3–26.75 shatter | Browser |
| 32  | Exchange 26.6     | Final exchange: both faces in one tight profile shot (`最終決戦`), four-arm flurry Gojo weaves through, dashing palm (`砕`)                                                                            | 26.6–27.72 profile, 27.72–28.36 flurry, 28.36–29.3 dashing palm                                                                                                                                   | Browser |
| 33  | Purple 29.3       | Gojo merges Blue and Red into Hollow Purple (`虚式`, `茈`, `虚式「茈」`), fires the beam, explosion wreckage                                                                                           | 29.3–30.34 merge, 30.36 launch, 30.74 hit, 30.74–32.06 explosion/wreckage                                                                                                                         | Browser |
| 34  | Finish 31.4       | Gojo stands over rising Sukuna with a Blue spark; Sukuna snarls and lunges; final palm strike with white/invert/black impact (`撃`), aftermath, `決着`, hero wide, `勝者 五条 悟`                      | 31.44–32.06 wreckage, 32.06–32.85 two-shot, 32.85–33.48 Blue spark, 33.48–33.8 lunge, 33.8–34.42 palm strike + `撃`, 34.42–35.3 aftermath + `決着`, 35.3–36.5 hero wide, 36.5–37.2 `勝者 五条 悟` | Browser |
| 35  | End state at 37.2 | RAF stops, end card appears on `/clash-duel`; in the gate the overlay closes and returns to the match. **Round 6:** natural autoplay with no skip at 480×270 reached t = 37.2 / end card in 58.3 s wall (`lite = true`, 12.2 fps, 0 page / console errors); the full natural match in `/play/local` returned to the draft compare rows in ~131 s wall. **Round 7:** natural autoplay with no skip at 1280×720 (`quality=auto`, software WebGL): 617 advancing frames, 172.2 s wall (average 3.6 fps), done at t = 37.2, `lite = true` from the first sampled frame (t = 0.257), 0 page errors; per-beat medians 217–300 ms, worst 583 ms in the Domain | `auto6_end.jpg`, `gate6_end.jpg`; round 7 rAF sampler, see Round 7 performance | Browser |

## Arena and Domain

| #   | Item                                   | What was built                                                                                                                                                                                                                                    | Where to see it                                                                                          | Status              |
| --- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------- |
| 36  | Ruined Shibuya street                  | Sky, moon, stars, skyline, ground, facades, signs, lamps, traffic light, cables, cars, static debris — all code-built, no external textures. **Round 6:** merged into vertex-coloured geometries via `partMatrix` / `mergeColored` / `buildCarGeometry`: 4 cars 40 → 4 (shared material), 6 lamps 18 → 1 + pools 4 → 1, sign glows 8 → 1, storefront strips 7 → 1 + pools 7 → 1, moon craters 4 → 1, traffic light 4 → 1, rebar pillars 8 → 1, skyline 3 → 1; street draws 130 → ~40, wreck stays upright as before                                                                                           | 0–19.8 and 26.3–37.2                                                                                     | Browser             |
| 37  | Arena split and shared helpers (round 5) | `arena/street.ts` (street), `arena/domain.ts` (shrine, seals, barrier, Domain interior), `arena/debris.ts` (motes + dynamic debris), `arena/index.ts` (composition, light pool, mood, ground light, update, dispose); **round 5:** `arena/shared.ts` holds `smooth`, `hash`, `canvasTex`, `makeGlowTexture`, imported by all four modules; static debris stays in `street.ts`; **round 6:** `mergeColored` / `partMatrix` / `buildCarGeometry` in `street.ts`, interior sub-visibility in `domain.ts` with named `revealKids` / `barrierKids` sets; **round 7:** `riseEarlyKids` / `riseKids` / `riseSkulls` in `domain.ts` and `EVENTS.skullRiseStart` in `timeline.ts` | Round 5: 37-frame sweep at 1 s steps after the round 5 edits, 0 page errors, 31 programs 0 failed. **Round 6:** 1 s sweep, 32 programs 0 failed, max 97 calls (t = 16); street frames re-checked after the merge (`v6b_8_3`, `13`, `17`, `33_6`: cars, lamps, signs, traffic light, craters, skyline, debris all present). **Round 7:** 0.1 s sweep, 0 page errors, 33 programs 0 failed; rise 24.461–26.25 = 82–89 calls, peak 100 calls at t = 15.9 (street barrage, untouched), 1 s sweep max 97 (t = 16); six snapshots unchanged | Browser + Test only |
| 38  | Dynamic debris and motes               | Ambient motes and pooled debris chunks with own scratch dummy, geometry and material                                                                                                                                                              | Brawl, Red crash, Purple blast, finish                                                                   | Browser             |
| 39  | Malevolent Shrine exterior and seals   | Shrine with horned skull facade, rib pillars, steps, seal rings, red sun disc + halo, crimson sky, drifting mist. **Round 5:** static shrine parts merged into one geometry per material (dark, dark-red, crimson, bone, bone-shade + one merged pupil mesh) via `makeShrine`/`mergeParts`; two eye sprites and halo kept | 19.86–20.62 reveal; 22.15–23.2 hero (`cmp_dom2.jpg` old/new)                                             | Browser             |
| 40  | Domain interior (20.62–26.3)           | Rib-arch tunnel, skull + long-bone field (31 skulls, 84 bones, 5 instanced draws), crimson haze wall that hides the street, red sun, mist; all animated from `T` (seek-safe). **Round 5:** skull 192 tris (was 304), sockets + nose 54 (was 166), bone 32 (was 208); rib tunnel hidden from `EVENTS.domainTunnelEnd` (22.16) on (behind camera in shot 30, no visible change). **Round 6:** tunnel visible only 20.62–22.16; reveal (`T <= 20.62`) draws the named `sun` disc only; barrier (`23.2 < T <= 24.46` — strict at 23.2 so the hero camera keeps the full interior, inclusive at 24.46 because the barrier shot is still active) draws the named `water`, `rippleA`, `rippleB`, `backdrop` only (sets built from named children, not indices); full interior otherwise. **Round 7:** rise (`24.46 < T < 26.3`) draws `riseEarlyKids` (water, rippleA, rippleB, sunHalo, backdrop) until 24.9, then `riseKids` (adds skull fills, sockets and ink) through 26.25; bones, reflections, foam, sun disc and mist stay hidden | 20.62–23.2; hide 20.61–23.2; interior sinks 26.25–26.65; tunnel visible 20.85, hidden 22.3 | Browser |
| 41  | Water, reflections, ripples, foam      | Depth-graded blood-water base, two additive reflection strips, two scrolling ripple-line layers, two foam strips; fixed render order water → reflection → ripples → foam                                                                          | 20.85–22.62                                                                                              | Browser             |
| 42  | Water layer extended for hero push-in  | Water and ripple planes 15.6 × 8.8 at x −7.1, z 2.3 (was 10.4 × 7.6 at −4.6, 2.6); reflections at x −8.4 and −10.5; foam strips at z 2.1 and 2.72 near x −8.8; shot 30 ends lower and wider (p `[-4.75,1.62,4.85]`, l `[-8.8,1.98,0.45]`, fov 42) | `?t=22.45`, `?t=22.62` (water/foam in frame), `?t=22.85` (water leaving), `?t=23.1` (close-up, no water) | Browser             |
| 43  | Reflection strip visible in wide shots | Reflection strips moved toward the shrine so they stay in frame through the tunnel dolly and early push-in                                                                                                                                        | 20.85, 21.4, 21.9, 22.25, 22.45                                                                          | Browser             |
| 44  | Barrier shield and shatter             | Blue barrier dome around Gojo; 8 Dismantle hits 23.26–24.26; break at 24.42 / 24.46; `崩`; Gojo knocked back and cut (detailed frames in round 3, sweep frame at 24.2 in round 4). **Round 6:** barrier shots 23.21–24.46 draw only water base, two ripple layers and red backdrop from the interior group: 85–93 calls / 49.7k–50.1k tris (0.01 s sweep 23.21–24.46: 81–93, 40 of 126 samples over 90, peak 93 at 23.42–23.43 and 23.7; round 6 wrote 85–92; 23.4 was 133 / 68.6k; 24.2 was 112 / 68.3k; exact 24.46 stays sliced at 85 / 49,670, 0.000% diff). **Round 7:** left as is (all four barrier layers add visible pixels at 23.4; see row 102) | 23.2–24.6 | Browser |
| 45  | Domain shatter cut back to street      | Interior and shrine sink and shatter 26.3–26.75; street restored at 26.3                                                                                                                                                                          | 26.3–26.75                                                                                               | Browser             |

## MAPPA-style effects

| #   | Item                             | What was built                                                                                                                                                                                                                           | Where to see it                                                            | Status  |
| --- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------- |
| 46  | Smear arcs on fast swings        | Keyed smear arcs on punches, the throw, flurry and final palm                                                                                                                                                                            | 7.52, 8.57, 9.7–10.0, 11.98, 27.9, 28.5, 33.85                             | Browser |
| 47  | Speed lines                      | Radial and horizontal hand-drawn speed lines in the 2D overlay                                                                                                                                                                           | 11.2, 15.4, 28.5, 33.9 (reduced count in `lite`)                           | Browser |
| 48  | Three impact-frame styles        | Negative (`cd-inverted`), bleached white (`cd-impact-white`) and ink black (`cd-impact-black`), mixed per hit                                                                                                                            | 4.1, 9.7, 10.08, 12.0, 18.1, 24.5, 26.7, 30.74, 33.9, 34.6                 | Browser |
| 49  | Four manga impact marks          | `star`, `burst`, `slash`, `ring` impact marks on hits                                                                                                                                                                                    | 9.6, 10.08, 18.1, 24.42, 30.74, 33.9                                       | Browser |
| 50  | Snap zooms, roll, shake, rumbles | 41 keyed `SNAPS` FOV kicks/push-ins, camera roll, impact shakes and rumbles aligned with hits                                                                                                                                            | e.g. 3.88, 9.6, 10.08, 11.42, 11.98, 17.72, 18.1, 22.2, 30.74, 33.84, 33.9 | Browser |
| 51  | Cursed-energy VFX                | Blue/Red/Purple trails, orb sprites, shader beam tubes, shock rings, dust, debris chunks, car tosses, barrier shards                                                                                                                     | 2.4–4.4, 16.35–19.8, 23.2–26.3, 29.3–31.4, 32.85–34.4                      | Browser |
| 52  | Post layers                      | Edge chromatic aberration, film grain, flashes, letterbox bars (CA + grain stripped in `lite`)                                                                                                                                           | Impact frames across the sweep                                             | Browser |
| 53  | Kanji typography                 | DOM overlay: `渋谷事変`, `五条 悟`, `両面宿儺`, `術式順転`, `蒼`, `解`, `投`, `激突`, `拮抗`, `来い`, `防`, `術式反転`, `赫`, `領域展開`, `伏魔御厨子`, `崩`, `最終決戦`, `砕`, `虚式`, `茈`, `虚式「茈」`, `撃`, `決着`, `勝者 五条 悟` | Beats above; kanji timings in `fxEvents.ts`                                | Browser |

## Cameras

| #   | Item                                 | What was built                                                                                                                                                                                   | Where to see it                                                                                                                                                                    | Status     |
| --- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 54  | Hand-keyed shot list                 | 48 shots in `camera.ts` with positions, look targets, fov, roll, cut flags; snap zooms, shakes, rumbles read `EVENTS` (reviewed with the 1 s sweep + beat frames, not every shot frame by frame) | Cut list: 10.7, 12.5, 14.6, 15.18, 17.6, 18.1, 19.15, 19.8, 20.62, 22.15, 23.2, 24.46, 25.3, 26.3, 26.75, 27.72, 28.36, 29.3, 30.34, 31.44, 32.06, 32.85, 33.48, 33.8, 34.42, 35.3 | Browser    |
| 55  | Domain tunnel dolly and hero push-in | Shot 29 (20.62–22.15) dollies through the rib tunnel; shot 30 (22.15–23.2) pushes in on four-armed Sukuna, round 4 ends lower/wider; round 5 tunnel hidden from 22.16, hero frame 74 calls / 66.3k tris. **Round 6:** reveal 20.3 / 20.55 = 74 calls / 49.6k tris (was 144–145 / 69.6k), barrier 23.3–23.4 = 89–91 calls / 50.1k tris (was 131–133 / 68.6k), exact 23.2 edge keeps the hero camera and full interior at 99 calls / 68.9k tris, exact 24.46 edge stays on the barrier slice at 85 calls / 49.7k tris. **Round 7:** rise 24.461–26.25 = 82–89 calls / 49.6k–63.5k tris (was 91–99 / 68.5k–68.8k); 23.2 edge stays 99 / 68.9k | 20.62–23.2 (`sheet_v5c.jpg`, `cmp_dom2.jpg`; round 4 `sheet_v4_dom.jpg`) | Browser |
| 56  | Over-the-shoulder and wide barrage   | OTS attacker POV 14.6–15.18 cuts to the wide tracking shot 15.18–16.35                                                                                                                           | 14.6–16.35 (sweep 15.2)                                                                                                                                                            | R3 browser |
| 57  | Final exchange profile and flurry    | Tight profile two-shot with push-in 26.6–27.72; flurry 27.72–28.36; dashing palm 28.36–29.3                                                                                                      | 26.6–29.3                                                                                                                                                                          | Browser    |
| 58  | Finish camera run                    | Wreckage, two-shot, Blue spark close-up, OTS lunge, palm strike, aftermath, hero wide                                                                                                            | 31.44–37.2                                                                                                                                                                         | Browser    |

## Skip, fallback, reduced motion, gate

| #   | Item                                       | What was built                                                                                                                                                                                                                           | Where to see it / how to test                                                                                                                                                                                                                                | Status     |
| --- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| 59  | Preview Skip button                        | `Skip ESC / SPACE` button in the top bar; calls `handle.skip()`                                                                                                                                                                          | `/clash-duel?t=11.3&quality=high` → Play → click Skip: goes to "THE CLASH ENDS" screen, no errors                                                                                                                                                            | Browser    |
| 60  | Keyboard skip                              | Esc / Space / Enter skip at any point (preview `keys: true`, gate window listener)                                                                                                                                                       | Preview Skip (click) and gate Esc (real match) both close the duel                                                                                                                                                                                           | Browser    |
| 61  | Reduced motion guard                       | `prefers-reduced-motion: reduce` → duel not mounted, legacy fallback in the gate, blocked card on preview                                                                                                                                | `/clash-duel?autoplay=1` with reduced motion emulated: shows "Reduced motion is enabled in this browser, so the duel is skipped.", button reads SKIPPED BY GUARD, no canvas                                                                                  | Browser    |
| 62  | No WebGL guard                             | Missing `webgl2`/`webgl` context → duel not mounted, legacy fallback in the gate                                                                                                                                                         | `/clash-duel?autoplay=1` with `getContext` returning null for webgl: shows "WebGL is not available in this browser, so the duel is skipped.", SKIPPED BY GUARD, no canvas                                                                                    | Browser    |
| 63  | Gate in a real match                       | `ClashDuelGate` wraps the legacy transition in LocalDraft; lazy-loads the duel, shows Skip button, debug off                                                                                                                             | **Round 6 natural run (no skip):** `/play/local` → Standard Protocol → 4 Seal Entities → Begin Draft → 12/13 picks per side → Finish Draft: gate reached `data-clash-duel-gate="playing"`, `.clash-duel-root` + `canvas.cd-gl` present, `window.__clashDuel` absent, `SKIP ESC` visible (`gate6_start.jpg`); all beats from `渋谷事変` to `勝者 五条 悟` (`gate6_domain.jpg` shows skulls + water at `伏魔御廚子`), then gate gone and draft compare rows back (`gate6_end.jpg`: `PLAYER 1` / `PLAYER 2`, `P1 METRIC` / `P2 METRIC`, `INITIATE EXPANSION`), ~131 s wall on software WebGL (draft at 960×540, duel started at 480×270, long wait frames rendered at 1024×693). **Round 7:** fresh `/play/local` draft (960×540, 12/13 picks per side) → Finish Draft → gate `playing` at 480×270 with `.clash-duel-root` + `canvas.cd-gl`, `window.__clashDuel` absent, `SKIP ESC` visible (`r7_gate_before_click.jpg`); mouse click on Skip returned to the compare rows (`r7_gate_after_click.jpg`, item 65) | Browser    |
| 64  | Gate skip returns to the match             | Esc closes the gate, disposes the duel, `onComplete` fires once and the draft page is usable again                                                                                                                                       | Same match: Esc during the duel → gate gone, canvas removed, draft page visible, no page errors                                                                                                                                                              | Browser    |
| 65  | Gate Skip button click                     | **Round 7:** confirmed with a real automated mouse click in `/play/local`. Draft reached gate `playing` at 480×270; visible `SKIP ESC` button rect (867, 20, 131×40), `elementFromPoint(933, 40)` = `BUTTON:SKIP ESC`. Real mouse move + click at (933, 40): gate attribute, `.clash-duel-root` and `canvas.cd-gl` gone in ~1.1 s (poll), draft compare rows (`P1 METRIC` / `P2 METRIC`) and `INITIATE EXPANSION` back, 0 page errors, no debug API | Same match (`r7_gate_before_click.jpg`, `r7_gate_after_click.jpg`) | Browser    |
| 66  | Gate fallback to legacy animation on error | Any load / shader / GLB / context-loss error, or the 9 s load watchdog, renders the legacy clash transition and completes once (round 3 screenshots `gate_ctxlost_fallback.jpg`, `fallback_webgl_1.jpg`; gate code unchanged in round 4) | Same draft flow with reduced motion or a forced context loss                                                                                                                                                                                                 | R3 browser |
| 67  | Overlay is skippable while loading         | Gate skip during `loading` sets done immediately and any late mount disposes itself (gate code unchanged since round 3)                                                                                                                  | Gate code path reviewed                                                                                                                                                                                                                                      | Test only  |
| 68  | Play again                                 | Preview done screen shows Play again; replays from t = 0 (replay path unchanged since round 3)                                                                                                                                           | After Skip on `/clash-duel`: Play again button visible                                                                                                                                                                                                       | Browser    |
| 69  | Legacy three.js isolation                  | Three.js and the duel code live only in the lazy duel chunk; gate file has no three.js imports                                                                                                                                           | `npm run build`: entry chunk (round 7 build `dist/assets/index-B5O1F8Xx.js`, 376.58 kB) has 0 `WebGLRenderer` matches; only the lazy duel chunk (`index-C81jGaJx.js`, 727.50 kB) has it (35 literal matches) — hashes change per build | Test only  |
| 70  | Unit tests                                 | Existing vitest suite (`tests/botLogic.test.ts`, `tests/smoke.test.ts`)                                                                                                                                                                  | `npx vitest run` (round 7): 2 files, 3 tests passed | Test only  |
| 71  | Typecheck                                  | `npx tsc --noEmit` | Round 7: 0 errors | Test only  |
| 72  | Production build                           | `npm run build` | Round 7: final build 7.7 s wall (7.24 s vite), 0 errors (chunk-size and CSS warnings only) | Test only  |

## Performance numbers (software WebGL, 1280×720, quality `high`)

Round 4 table (draw calls, triangles, points and lines were identical before and after the round 4
arena split; same six snapshots as round 3):

| Timecode | Draw calls | Triangles | Points | Lines |
| -------- | ---------- | --------- | ------ | ----- |
| 11.4     | 127        | 47,200    | 372    | 48    |
| 14.8     | 169        | 47,810    | 344    | 48    |
| 22.3     | 176        | 107,458   | 190    | 0     |
| 26.9     | 138        | 47,256    | 460    | 48    |
| 30.8     | 124        | 46,918    | 675    | 48    |
| 33.9     | 135        | 47,276    | 497    | 48    |

| #   | Item                               | Before                                                                                                                                                                                   | After (round 4)                                                                                   | Where / how                                                                                                                                                                                                                                                                                                                            | Status      |
| --- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 73  | Shader programs                    | 28 on the six-snapshot probe, 0 failed                                                                                                                                                   | 28 on the same six-snapshot probe; 30 after a full 37-frame sweep; 0 failed in both               | `renderer.info.programs.length` / `api.programs()`                                                                                                                                                                                                                                                                                     | Browser     |
| 74  | Per-frame JS update, lock          | 1.71 ms                                                                                                                                                                                  | 0.39–0.65 ms across three sessions (medians 0.40 / 0.51 / 0.65)                                   | `renderer.render` stubbed, 40 seeks × 15 ms span, 11.0–11.6, median of 3 runs per session; noisy sandbox                                                                                                                                                                                                                               | Browser     |
| 75  | Per-frame JS update, Domain        | 0.82 ms                                                                                                                                                                                  | 0.22–0.46 ms across three sessions (medians 0.25 / 0.46 / 0.27)                                   | Same method, 21.9–22.5                                                                                                                                                                                                                                                                                                                 | Browser     |
| 76  | Per-frame JS update, final         | 0.96 ms                                                                                                                                                                                  | 0.47–0.65 ms across three sessions (medians 0.49 / 0.65 / 0.49)                                   | Same method, 33.5–34.1                                                                                                                                                                                                                                                                                                                 | Browser     |
| 77  | Full `seek` + real render, lock    | 3.0 ms (single baseline run)                                                                                                                                                             | 1.2–2.1 ms across three sessions                                                                  | 16 seeks per run, median of 3 runs per session                                                                                                                                                                                                                                                                                         | Browser     |
| 78  | Full `seek` + real render, Domain  | 3.0 ms (single baseline run)                                                                                                                                                             | 1.1–2.0 ms across three sessions                                                                  | Same method                                                                                                                                                                                                                                                                                                                            | Browser     |
| 79  | Full `seek` + real render, final   | 1.5 ms (single baseline run)                                                                                                                                                             | 1.2–1.9 ms across three sessions                                                                  | Same method                                                                                                                                                                                                                                                                                                                            | Browser     |
| 80  | Per-frame allocations in hot paths | ~25 temp vectors/quats per actor per frame, fresh root/clip pose objects, a pose Map + entry objects, closures in `poseArms`/`updateAnchors`, un-cached RGB colors and trail/orb vectors | 0 objects per frame in the actor sample path, IK, four-arm rig, arena update and VFX trails/beams | `actors.ts` (`_v1..`, `_q1..`, `_e1/_e2`, `_ikTarget/_ikPole`, per-actor `rootPose`/`clipState`/`poseStates`/`ikStates`/`armsState`, `anchor()` method), `timeline.ts` out params on `evalRoot`/`evalClip`/`evalPoses`/`evalIk`/`evalArms`, `vfx.ts` memoised `cssToRgb` + `_trailRoot`/`_orbPos`, arena indexed loops + pooled lights | Test only   |
| 81  | Frame guard drops to `lite`        | —                                                                                                                                                                                        | `lite = true` in all six round 5 live 10 s runs (auto quality); cap 1.6 and drop to 1.0 confirmed with emulated `deviceScaleFactor: 2` (640×360 starts at 1.6 / 1024×576, drops to 1.0 / 640×360 in the first beat); round 3 natural autoplay reached done (480×270, 62.4 s wall, ~11.8 fps); round 6 natural autoplay at 480×270 (quality auto, no skip) reached done at t = 37.2 in 58.3 s wall, 12.2 fps, `lite = true`, 0 errors; round 7 natural autoplay at 1280×720 (quality auto, no skip): 617 advancing frames, 172.2 s wall, average 3.6 fps, `lite = true` from first sampled frame (t = 0.257), done at t = 37.2, 0 page errors | Round 5 live loop runs; round 6 natural autoplay at 480×270; round 7 natural autoplay at 1280×720 (software WebGL) | Browser     |
| 82  | Real phone frame rate              | —                                                                                                                                                                                        | Not measured (sandbox has software WebGL only)                                                    | Needs a real device: check `state().fps` and `state().lite`, especially Domain 20.6–23.2 (hero 74 calls / 66.3k tris at 22.3; reveal 74 calls / 49.6k tris at 20.3; barrier 89–91 calls / 50.1k tris at 23.3–23.4; 23.2 edge 99 calls / 68.9k tris; rise 82–89 calls / 49.6k–63.5k tris at 24.461–26.25)                                                                                                                                                                           | Not checked |

### Round 5 performance

Draw calls / triangles before → after at 1280×720, quality `high` (software WebGL). Before values
are the six round 4 snapshots; extra Domain timecodes have after values only.

| Timecode         | Round 4 calls / tris | Round 5 calls / tris | Change              |
| ---------------- | -------------------- | -------------------- | ------------------- |
| 11.4 (lock)      | 127 / 47,200         | 69 / 47,200          | calls −46%          |
| 14.8 (barrage)   | 169 / 47,810         | 111 / 47,810         | calls −34%          |
| **22.3 (Domain hero)** | **176 / 107,458** | **74 / 66,338**    | **calls −58%, tris −38%** |
| 26.9 (exchange)  | 138 / 47,256         | 80 / 47,256          | calls −42%          |
| 30.8 (purple)    | 124 / 46,918         | 124 / 46,918         | unchanged (rig hidden) |
| 33.9 (finish)    | 135 / 47,276         | 77 / 47,276          | calls −43%          |
| 20.85 (tunnel)   | —                    | 78 / 67,622          | —                   |
| 21.5             | —                    | 78 / 67,622          | —                   |
| 21.9             | —                    | 76 / 67,618          | —                   |
| 22.15            | —                    | 76 / 67,618          | —                   |
| 22.6             | —                    | 74 / 66,338          | —                   |
| 23.1             | —                    | 76 / 66,342          | —                   |
| 23.4 (barrier)   | —                    | 133 / 68,564         | —                   |
| 24.3             | —                    | 110 / 68,244         | —                   |

Round 5 live frame time: real `play()` RAF loop, no seeks, 10 s wall per beat, quality `auto`,
software WebGL. `devicePixelRatio` is 1 in the sandbox, so the frame guard picks pixel ratio 1.0
(`renderer.getPixelRatio()` 1.0 before and after) and drops to `lite` within the first beat; every
beat ran with `lite = true`.

| Beat (start T)        | 1280×720 frames | 1280×720 median / worst | 640×360 frames | 640×360 median / worst |
| --------------------- | --------------- | ----------------------- | -------------- | ---------------------- |
| Fist fight (7.6)      | 29              | 322 ms / 702 ms         | 75             | 128 ms / 271 ms        |
| Domain (21.5)         | 13              | 667 ms / 870 ms         | 45             | 224 ms / 392 ms        |
| Final exchange (26.9) | 27              | 329 ms / 388 ms         | 75             | 129 ms / 292 ms        |

| #   | Item                                  | Before                                                                 | After (round 5)                                                                                                        | Where / how                                                                                       | Status      |
| --- | ------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------- |
| 83  | Domain hero draw stats (22.3)         | 176 calls / 107,458 tris                                               | 74 calls / 66,338 tris (cause: shrine merged per material, skull 192 tris, bone 32 tris, tunnel hidden, rig instanced) | `renderer.info.render` after `seek(22.3)`, 1280×720 `quality=high`; old/new sheets `cmp_dom2.jpg` | Browser     |
| 84  | Rig instancing                        | 72 separate rig meshes (36 fills + 36 ink outlines)                    | 14 `InstancedMesh` batches, 72 instances at 22.3; silhouettes read the same (`sheet_v5_rig.jpg`, `sheet_v5d.jpg`)     | lock 11.4: 127 → 69 calls; exchange 26.9: 138 → 80 calls; 33.9: 135 → 77 calls                    | Browser     |
| 85  | Live frame time 1280×720              | Not captured before (micro-benchmarks only)                            | Fist 322 / 702 ms median / worst (29 frames); Domain 667 / 870 ms (13); final 329 / 388 ms (27); `lite = true`, pixel ratio 1.0 | 10 s wall per beat, `play()` + rAF timestamps, software WebGL                                  | Browser     |
| 86  | Live frame time 640×360               | Not captured before (micro-benchmarks only)                            | Fist 128 / 271 ms (75 frames); Domain 224 / 392 ms (45); final 129 / 292 ms (75); `lite = true`, pixel ratio 1.0        | Same method, 640×360 viewport                                                                     | Browser     |
| 87  | Domain frames outside the hero       | —                                                                      | 20.85–22.15: 76–78 calls / 67.6k tris; 22.6–23.1: 74–76 / 66.3k; 23.4: 133 / 68.6k; 24.3: 110 / 68.2k                 | `seek` + `renderer.info.render`                                                                   | Browser     |
| 88  | Shader programs and errors            | 28 / 30 programs, 0 failed                                             | 31 programs after probe seeks and after a 37-frame sweep (1 s steps, 0 page errors), 0 failed; 0 page errors in all round 5 probes | `renderer.info.programs.length`, `api.programs()`, Playwright `pageerror`                        | Browser     |
| 89  | Live frame time, guard cap 1.6 (640×360, dpr 2) | Not captured before                                          | Guard picks pixel ratio 1.6 (1024×576, `lite = false`) then drops to `lite = true`, pixel ratio 1.0 (640×360) during the first beat. 10 s per beat: fist 113 / 435 ms median / worst (81 frames, mixes 1.6 and 1.0); Domain 183 / 360 ms (56); final 109 / 138 ms (89) | Same 10 s `play()` + rAF method, CDP `Emulation.setDeviceMetricsOverride` `deviceScaleFactor: 2` in the signed-in preview context | Browser     |

### Round 6 performance

Draw calls / triangles before → after at 1280×720, quality `high` (software WebGL). Before values
are round 5 measurements; the 23.2 edge and 24.4 have round 6 values only.

| Timecode                | Round 5 calls / tris | Round 6 calls / tris | Change              |
| ----------------------- | -------------------- | -------------------- | ------------------- |
| 11.4 (lock)             | 69 / 47,200          | 63 / 47,552          | calls −9%, tris +0.7% |
| 14.8 (barrage)          | 111 / 47,810         | 74 / 48,034          | calls −33%          |
| **22.3 (Domain hero)**  | **74 / 66,338**      | **74 / 66,338**      | unchanged           |
| 26.9 (exchange)         | 80 / 47,256          | 71 / 47,602          | calls −11%          |
| 30.8 (purple)           | 124 / 46,918         | 75 / 47,150          | calls −40%          |
| 33.9 (finish)           | 77 / 47,276          | 71 / 47,628          | calls −8%           |
| 19.9 (reveal)           | 129 / 69,508         | 70 / 49,526          | calls −46%, tris −29% |
| **20.3 (reveal)**       | **144 / 69,626**     | **74 / 49,574**      | **calls −49%, tris −29%** |
| 20.55                   | 145 / 69,628         | 74 / 49,574          | calls −49%, tris −29% |
| 20.62 cut               | —                    | 42 / 46,110          | —                   |
| 20.85 (tunnel)          | 78 / 67,622          | 78 / 67,622          | unchanged           |
| 21.5                    | 78 / 67,622          | 78 / 67,622          | unchanged           |
| 22.0–22.15              | 76 / 67,618          | 76 / 67,618          | tunnel still visible |
| 22.2–22.6               | 74 / 66,338          | 74 / 66,338          | tunnel hidden from 22.16 |
| 23.1                    | 76 / 66,342          | 76 / 66,342          | unchanged           |
| 23.2 (hero camera edge) | —                    | 99 / 68,926          | full interior, 0.000% pixel diff |
| 23.21                   | —                    | 90 / 50,140          | —                   |
| 23.3 (barrier)          | 131 / 68,560         | 89 / 50,138          | calls −32%, tris −27% |
| **23.4 (barrier)**      | **133 / 68,564**     | **91 / 50,142**      | **calls −32%, tris −27%** |
| 24.2                    | 112 / 68,270         | 87 / 49,904          | calls −22%, tris −27% |
| 24.3                    | 110 / 68,244         | 87 / 49,904          | calls −21%, tris −27% |
| 24.4                    | —                    | 85 / 49,900          | —                   |
| 24.46 (barrier end)     | —                    | 85 / 49,670          | barrier shot still live, slice stays (0.000% diff) |
| 24.461 (full interior)  | —                    | 99 / 68,652          | —                   |
| 24.7 / 25.2             | —                    | 96 / 95 calls, 68.5k–68.8k | —             |
| 26.0                    | —                    | 91 / 68,652          | —                   |
| 26.3 cut                | —                    | 63 / 49,150          | —                   |

| #   | Item | Before | After (round 6) | Where / how | Status |
| --- | --- | --- | --- | --- | --- |
| 90 | Street merge | 130 street draws total, 103 of them the merged props: 40 car, 18 lamp, 4 pool, 8 sign glow, 7 strip, 7 pool, 4 crater, 4 traffic-light, 8 rebar, 3 skyline meshes (the other 27 are sky, stars, moon, halo, ground, facades, signs, cables, windows) | ~40 street draws; 4 cars share one material, vertex-coloured merged meshes for lamps/pools/glows/strips/craters/traffic light/rebar/skyline; craters and pillars now use vertex-coloured materials (no unused colour attribute) | `arena/street.ts` `partMatrix` / `mergeColored` / `buildCarGeometry`; street frames `v6b_8_3`, `v6b_13`, `v6b_17`, `v6b_33_6` and fresh `v6d_8_3`, `v6d_13` show cars, lamps, signs, skyline and debris; `gate6_start.jpg` also shows the traffic light and three cars; moon craters are out of those frames (checked by code and reveal frames) | Browser |
| 91 | Domain reveal (20.3) | 144 calls / 69,626 tris | 74 calls / 49,574 tris; reveal draws only interior child 13 (sun disc); 0.000% pixel diff vs all children visible | `renderer.info.render` after `seek(20.3)`; pixel diff 320×180 at 20.0 / 20.3 / 20.55; before/after `sheet_v6_final.jpg` | Browser |
| 92 | Barrier shots (23.3–23.4) | 131–133 calls / 68,560–68,564 tris | 89–91 calls / 50,138–50,142 tris; barrier stage draws only the named water, rippleA, rippleB and backdrop (no index magic); 24.2 / 24.3: 112 / 110 → 87 calls; 24.4: 85 / 49,900; exact 24.46 stays sliced at 85 / 49,670 | `seek(23.3)`, `seek(23.4)`, `seek(24.2)`, `seek(24.3)`; 0.000% pixel diff at 23.3 / 23.4 / 24.2 / 24.4 / 24.46; `sheet_v6_final.jpg` | Browser |
| 93 | 23.2 boundary and other Domain frames | Full interior drawn at 23.2 for the hero camera; round 5 extra timecodes 20.85–24.46 were 76–133 calls | 23.2 = 99 calls / 68,926 tris (full interior, 0.000% diff vs all-visible), 23.21 = 90, 24.46 = 85 / 49,670 (barrier slice, 0.000% diff); 24.461–26.0 = 91–99 calls (full interior); 1 s sweep max 97 calls at t = 16; hero 22.3 unchanged 74 / 66,338 | `seek` stats at 20 ms / 0.1 s steps; 38-frame 1 s sweep | Browser |
| 94 | Shader programs and errors (round 6) | 31 programs, 0 failed (round 5) | 32 programs after the 1 s sweep and 0 failed; 0 page errors in the seek probes; natural autoplay 0 page / console errors | `renderer.info.programs.length`, `api.programs()`, Playwright `pageerror` / `console` | Browser |
| 95 | Natural autoplay and full match (round 6) | Round 5: no natural autoplay at full size | Autoplay `?autoplay=1&quality=auto` at 480×270, no skip: t = 37.2 done, 58.3 s wall, `lite = true`, 12.2 fps, 0 errors; `/play/local` gate full natural match ~131 s wall (480×270 start, 1024×693 wait frames), all beats, back to compare rows | `auto6_*.jpg`, `gate6_start/domain/end.jpg` | Browser |

### Round 7 performance

Draw calls / triangles at 1280×720, quality `high` (software WebGL). Before values are round 6;
rise timecodes listed with a round 6 value are the ones measured in round 6.

| Timecode | Round 6 calls / tris | Round 7 calls / tris | Change |
| --- | --- | --- | --- |
| 11.4 (lock) | 63 / 47,552 | 63 / 47,552 | unchanged |
| 14.8 (barrage) | 74 / 48,034 | 74 / 48,034 | unchanged |
| 20.3 (reveal) | 74 / 49,574 | 74 / 49,574 | unchanged |
| 22.3 (Domain hero) | 74 / 66,338 | 74 / 66,338 | unchanged |
| 23.2 (hero camera edge) | 99 / 68,926 | 99 / 68,926 | unchanged (left at 99, row 97) |
| 23.3 (barrier) | 89 / 50,138 | 89 / 50,138 | unchanged |
| 23.4 (barrier) | 91 / 50,142 | 91 / 50,142 | unchanged |
| 23.21–24.46 (barrier sweep) | 85–92 stated (under-count by 1) | 81–93 calls, 40 of 126 samples > 90; peak 93 at 23.42–23.43 and 23.7 | code unchanged; range corrected |
| 24.2 / 24.3 | 87 / 49,904 | 87 / 49,904 | unchanged |
| 24.4 | 85 / 49,900 | 85 / 49,900 | unchanged |
| 24.46 (barrier end) | 85 / 49,670 | 85 / 49,670 | unchanged (slice stays) |
| 24.461 | 99 / 68,652 | 87 / 49,684 | calls −12%, tris −28% |
| 24.47–24.5 | 98 / 68,580 | 86 / 49,612 | calls −12%, tris −28% |
| 24.7 | 96 / 68,546 | 84 / 49,578 | calls −13%, tris −28% |
| 24.9 | — | 88 / 63,158 | skulls join at 24.9 |
| 24.93–24.95 | — | 89 / 63,160 | highest rise frame |
| 25.2 | 95 / 68,774 | 86 / 63,384 | calls −9%, tris −8% |
| 25.4 | — | 84 / 63,496 | — |
| 25.5 / 25.8 | — | 85 / 84 calls, 63,498 / 63,496 | — |
| 26.0 | 91 / 68,652 | 82 / 63,262 | calls −10%, tris −8% |
| 26.25 | — | 82 / 63,262 | — |
| 26.3 (cut) | 63 / 49,150 | 63 / 49,150 | unchanged |
| 26.9 / 30.8 / 33.9 | 71/47,602; 75/47,150; 71/47,628 | same | unchanged |

Round 7 natural autoplay timing (real RAF loop with no skip, `/clash-duel?autoplay=1&quality=auto`,
1280×720, software WebGL): 617 advancing frames (paused end-card frames excluded), 172.2 s wall,
done at t = 37.2, `lite = true` from the first sampled frame at t = 0.257, 0 page errors, average
3.6 fps. Frame spacing per beat (ms):

| Beat (start T) | Frames | Median | Worst |
| --- | --- | --- | --- |
| faceoff (0.0; sampled from 0.257) | 35 | 267 | 316 |
| blue (2.4) | 39 | 266 | 333 |
| slash (4.7) | 43 | 250 | 284 |
| brawl (7.3) | 57 | 267 | 317 |
| lock (10.7) | 30 | 300 | 333 |
| taunt (12.5) | 25 | 267 | 367 |
| barrage (14.0) | 39 | 283 | 317 |
| red (16.35) | 57 | 283 | 367 |
| domain (19.8) | 114 | 300 | 583 |
| exchange (26.6) | 45 | 234 | 316 |
| purple (29.3) | 35 | 233 | 284 |
| finish (31.4) | 97 | 250 | 401 |

The sampler's first frame was at t = 0.257 (after the duel was ready), so the first 0.26 s of
faceoff is not in the table.

| # | Item | Before | After (round 7) | Where / how | Status |
| --- | --- | --- | --- | --- | --- |
| 96 | Rise slice 24.46–26.3 (item 4) | Round 6: 24.461–26.0 full interior, 91–99 calls / 68.5k–68.8k tris | 24.461–26.25: 82–89 calls / 49.6k–63.5k tris (max 89 at 24.93–24.95); `riseEarlyKids` (water, ripples, sun halo, backdrop) until 24.9, `riseKids` adds the three skull instanced meshes; 0.000% pixel diff vs all children visible at 24.461, 24.465, 24.47, 24.7, 24.86, 24.88, 24.9, 24.91, 24.93, 24.94, 24.95, 25.0, 25.2, 25.3, 25.4, 25.5, 25.8, 26.0, 26.25, 26.29 (320×180, threshold ΔRGB > 12) | `seek` + `renderer.info.render`, pixel diff probe; `domain.ts`, `EVENTS.skullRiseStart` | Browser |
| 97 | 23.2 hero edge (item 4) | 99 calls / 68,926 tris | Left at 99 / 68,926 tris. Per-child pixel probe at 320×180: only children 15, 19, 20 (mist sprites) and 23 (backdrop) have zero pixels; hiding all four gives 95 calls, still over 90. Every other child contributes visible pixels (0.12–13.5% each: skulls, bones, water, sun, reflections, mist), so under 90 would remove visible content. 0.000% diff vs all-visible stays | Same probe; left unchanged with reason | Browser |
| 98 | Lock grip + lower hand (item 3) | Round 6: pinky open, thumb z-curl only, lower hand covered at some instants | All four fingers incl. pinky z −0.9; thumb wrap `[-0.5,0.7,-1.25]` / `[-0.4,0.6,-1.05]` / `[-0.35,0.5,-0.85]`; lower hand target `[-0.055,1.14,0.34]`, shoulder `[0,-0.85,0.53]`; wrist error 0.0000 m on all four arms 11.04–11.82; max need 0.482 of 0.488 m (slack 0.005–0.006); lower hand fully visible, left/below the lead forearms at 11.3 / 11.65 / 11.82; head 0.636–0.662 m, chest 0.678–0.720 m unchanged | `sheet_r7_real_full.jpg`, `sheet_r7_real_crop.jpg`; IK probe at 10 ms steps | Browser |
| 99 | Natural autoplay 1280×720 (item 1) | Round 6: 480×270 only, 58.3 s wall, 12.2 fps | 617 advancing frames, 172.2 s wall (2 min 52 s; average 3.6 fps), done at t = 37.2, `lite = true` from first sampled frame (t = 0.257), 0 page errors; per-beat medians 217–300 ms, worst 583 ms (Domain); table above | rAF sampler on `/clash-duel?autoplay=1&quality=auto`, 1280×720, no skip | Browser |
| 100 | Gate Skip real mouse click (item 2) | Round 6: click timed out under software GL, unconfirmed | Real `/play/local` draft → gate `playing` at 480×270; `SKIP ESC` at (933, 40), hit test = button; real mouse click closed gate in ~1.1 s, root + canvas removed, compare rows + `INITIATE EXPANSION` back, 0 page errors | `r7_gate_before_click.jpg`, `r7_gate_after_click.jpg` | Browser |
| 101 | Shader programs and errors (round 7) | Round 6: 32 programs, 0 failed | 33 programs after probe seeks and a 0.1 s sweep, 0 failed; 0 page errors in probes, natural run and gate test | `renderer.info.programs.length`, `api.programs()`, pageerror listener | Browser |
| 102 | Barrier frames over 90 (item 4 scope note) | Round 6 wrote 85–92 calls for 23.21–24.46 | 0.01 s sweep over 23.21–24.46: 81–93 calls, 40 of 126 samples over 90, peak 93 at 23.42–23.43 and 23.7. At 23.4 all four visible interior children contribute pixels (water 4.15%, rippleA 1.14%, rippleB 0.27%, backdrop 2.80%); at 23.7 (93 calls) rippleA adds 0 pixels so hiding it saves only 1 call (92); at 24.0 (91 calls) rippleA adds 0 pixels so hiding it reaches 90, but the peak stays above 90 and 23.4 has no zero-pixel layer. Left unchanged; not one of the two round 6 frames named for item 4 (23.2 and the 24.461–26.0 rise) | Barrier 0.01 s sweep + per-child pixel probe at 23.4 / 23.6 / 23.7 / 24.0 (320×180) | Browser |

## Still weak / next round

- Real-device frame rate and the `lite` threshold: only software WebGL numbers exist (round 5
  live frame times; round 7 natural 1280×720 run: 617 advancing frames, 172.2 s wall, average
  3.6 fps, `lite = true`). No real phone GPU has run it.
- 23.2 stays at 99 calls / 68,926 tris: the hero camera sees the full interior; only 4 zero-pixel
  children exist (mist sprites 15, 19, 20 and backdrop 23; hiding them gives 95 calls, still
  > 90), so any further cut removes visible content. 0.000% diff vs all-visible is kept. Barrier
  frames also stay over 90 (23.21–24.46: 81–93 calls, 40 of 126 samples over 90 at 0.01 s steps,
  peak 93 at 23.42–23.43 and 23.7); all four visible barrier layers add pixels at 23.4, and the
  single zero-pixel ripple layer on some frames saves only 1 call, so they were left as is. The
  0.1 s sweep peaks at 100 calls at t = 15.9 (street barrage beat, untouched by round 7).
- Lock: gap solver and lean poses unchanged (head 0.636–0.662 m, chest 0.678–0.720 m); Gojo's left
  wrist reach need is 0.482 of 0.488 m (0.005–0.006 m slack), wrist error 0.0000 m from 11.04 to
  11.82 before the blend-out. The grip (all four fingers including pinky closed, thumb wrap) is
  still one fixed pose per hand, with no finger physics or collision; overlap is avoided by pose
  and checked by eye at 11.3 / 11.65 / 11.82. Gojo's lower hand is now fully visible, clear of
  the lead forearms, at those three frames.
- Domain: reveal 74 calls / 49.6k tris, barrier 85–93 calls / 49.7k–50.1k tris (peak 93 at
  23.42–23.43 and 23.7), exact 24.46 edge 85 / 49.7k, rise 24.461–26.25 = 82–89 calls /
  49.6k–63.5k tris, exact 23.2 edge 99 / 68.9k,
  hero 22.3 = 74 / 66.3k. Rise slice switches at fixed times (24.46, 24.9, 26.3) matched to
  pixel probes; skull teeth / bones are low-poly; water reflections still leave the frame
  22.85–23.2 as in round 5.
- Regression coverage is software-WebGL only: round 7 natural autoplay at 1280×720 (172.2 s wall,
  no skip) and a real `/play/local` draft → gate → mouse click on Skip (480×270 gate). Round 6's
  full natural gate match (~131 s wall) was not repeated; no real device run.
- Street merge notes from round 6 stand: tris on street beats rose about 230–350; per-part colour
  tweaks must go through `mergeColored`; slashed/wreck car orientation is unchanged.
- `arena/shared.ts` holds `smooth`, `hash`, `canvasTex`, `makeGlowTexture`; static debris stays in
  `street.ts` and dynamic debris/motes in `debris.ts`, so `chunkGeo`/`chunkMat` exist in both files.
  One alias remains in `EVENTS` (`domainHeroEnd` / `shots.heroEnd`).
