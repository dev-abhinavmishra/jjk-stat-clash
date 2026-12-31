# Cutscene 3D Asset Kit

Standalone, CC0-licensed anime-style 3D characters and a shared motion library for JJK Stat Clash
cutscenes: **Yuji**, **Todo** and **Hanami** lookalikes (Broadside 2037 base models, recoloured for
this fan project) plus **51 retargeted clips** (idle, run, punch, sword swings/combo, hit reactions,
knockback, deaths, jumps, ninja jumps, spell casts, ground pound, social poses).

Everything lives in `public/cutscene-assets/`, so Vite copies it to `dist/cutscene-assets/` and the
live site serves it at **`/cutscene-assets/`**. No existing game files were changed and no build step
is needed to use the models.

![Preview UI](screenshots/preview.jpg)

|                                   |                                                                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| ![Roster](screenshots/roster.jpg) | ![Clip sheet](screenshots/clip-sheet.jpg)                                                                                                  |
| Clean roster render (no UI).      | Six clips on the three rigs: top row `run_anime`, `punch_cross`, `sword_regular_a`; bottom row `hit_knockback`, `ground_pound`, `victory`. |

More screenshots (including the in-browser self-test result) are in [`screenshots/`](screenshots/):
`preview.jpg`, `rig-test.jpg`, `roster.jpg`, `yuji.jpg`, `todo.jpg`, `hanami.jpg`, `clip-sheet.jpg`.

---

## 1. Contents & sizes

| File                                    | Size                   | What it is                                                                                                        |
| --------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `models/yuji.glb`                       | 1,901,424 B (1.81 MiB) | Yuji Itadori lookalike — 9,790 tris, 69 joints, 17 morphs, 2 materials, 2 WebP textures                           |
| `models/todo.glb`                       | 1,820,940 B (1.74 MiB) | Aoi Todo lookalike — 9,773 tris (9,101 body + 672 top-knot), 69 joints, 17 morphs, 4 materials, 3 WebP textures   |
| `models/hanami.glb`                     | 2,011,320 B (1.92 MiB) | Hanami lookalike — 10,162 tris, 69 joints, 17 morphs, 2 materials, 2 WebP textures                                |
| `models/gojo.glb`                       | 2,066,544 B (1.97 MiB) | Satoru Gojo lookalike (clash duel) — 10,907 tris, 69 joints, 17 morphs, 5 materials, 2 WebP textures, head props  |
| `models/sukuna.glb`                     | 2,088,204 B (1.99 MiB) | Ryomen Sukuna lookalike (clash duel) — 10,799 tris, 69 joints, 17 morphs, 6 materials, 2 WebP textures, obi props |
| `models/animations.glb`                 | 1,222,168 B (1.17 MiB) | 51 animation clips on the shared skeleton; no meshes, skins or textures                                           |
| `index.html`, `styles.css`              | 6.7 KB + 27 KB         | Preview page markup and styles                                                                                    |
| `viewer.js`                             | 623 KB                 | Preview code, with three.js r170 bundled in (no network/CDN requests)                                             |
| `screenshots/*.jpg`                     | 383 KB total           | 7 evidence screenshots rendered from these assets                                                                 |
| `README.md`, `CREDITS.md` (+ root copy) | ~47 KB                 | This guide and credits                                                                                            |

**Models total (all five characters + motion): 11,110,600 bytes = 10.60 MiB.** The three original kit characters + motion are 6.63 MiB; the two clash-duel characters add 3.96 MiB. Whole folder: ~12 MB. No Draco, Meshopt or KTX2
compression and **no decoder files** are required. Nothing external is fetched at runtime.

Per-character loading (for cutscene prefetching):

- any one character: **1.74 – 2.09 MB** (duel characters Gojo / Sukuna: 1.97 / 1.99 MB)
- shared motion library: **1.17 MB** (load once, reuse for every character)
- all three kit characters + motion: **6.63 MB**; all five characters + motion: **10.60 MB**

## 2. Licenses

| Asset                                                                               | Source                                                         | Author                                       | License                      |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------- | ---------------------------- |
| `yuji.glb` ("Activity" #100), `todo.glb` ("Cue" #5730), `hanami.glb` ("Shubz" #345) | broadside2037.com free 3D anime characters / free avatar packs | Broadside 2037 (Vector Meldrew & Matt Mason) | **CC0 1.0**                  |
| `animations.glb` (51 of 160 clips)                                                  | supavoxel.com/animation-library                                | SupaVoxel Team                               | **CC0 1.0**                  |
| Preview page code (`index.html`, `styles.css`, `viewer.js`)                         | this repository                                                | JJK Stat Clash                               | MIT (repo `LICENSE`)         |
| three.js r170 (bundled inside `viewer.js`)                                          | threejs.org                                                    | three.js authors                             | MIT (notice in `CREDITS.md`) |

All 3D assets (models and clips) are CC0, so there is no attribution obligation and no CC BY asset
is included. The preview page code is this repository's own (MIT, repo `LICENSE`) and bundles
three.js r170 (MIT; its notice is reproduced in `CREDITS.md`). Full asset-by-asset credits and the
list of modifications are in [`CREDITS.md`](CREDITS.md) (identical copy at the repository root).
Mesh2Motion, KayKit, Quaternius and Vinish.Dev were reviewed and are **not** used.

## 3. Loading in three.js (r170 or newer)

```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const BASE = '/cutscene-assets/models';
const loader = new GLTFLoader();
const [yujiGltf, todoGltf, hanamiGltf, libGltf] = await Promise.all([
  loader.loadAsync(`${BASE}/yuji.glb`),
  loader.loadAsync(`${BASE}/todo.glb`),
  loader.loadAsync(`${BASE}/hanami.glb`),
  loader.loadAsync(`${BASE}/animations.glb`), // clips only — do not add libGltf.scene to your scene
]);

const clips = Object.fromEntries(libGltf.animations.map((c) => [c.name, c]));

// Add one character (use SkeletonUtils.clone for every extra copy of the same character).
const hero = cloneSkinned(yujiGltf.scene);
scene.add(hero);
hero.traverse((o) => {
  if (o.isSkinnedMesh) o.frustumCulled = false; // rest-pose bounds are too small for deaths/knockbacks
});

// One AnimationMixer per character. Tracks bind by bone name, so any ancestor of the rig works.
const mixer = new THREE.AnimationMixer(hero);
let current = null;

function play(id, { loop = false, fade = 0.15 } = {}) {
  const next = mixer.clipAction(clips[id]);
  next.reset();
  next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
  next.clampWhenFinished = true; // one-shots hold their last frame
  if (current && current !== next) next.crossFadeFrom(current, fade, false);
  next.play();
  current = next;
  return next;
}

// In the render loop:
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  mixer.update(clock.getDelta());
  renderer.render(scene, camera);
});

// Expressions are morph targets on the body mesh (dictionary keys = target names below).
const body = hero.getObjectByName('Yuji_Body');
function setFace(name, value) {
  // value 0..1
  const i = body.morphTargetDictionary[name];
  if (i !== undefined) body.morphTargetInfluences[i] = value;
}
setFace('angry', 1);

play('fighting_idle', { loop: true });
```

`mixer.addEventListener('finished', ...)` fires when a one-shot ends. three.js pauses an action that
finished with `clampWhenFinished`; call `action.reset()` (or clear `action.paused`) before replaying
it, and note that switching a finished one-shot to `LoopRepeat` requires `action.paused = false`.

## 4. Asset contract (what the cutscene engine must know)

### Scene graph and rig

- Scene root of each character GLB: one node named **`Yuji`**, **`Todo`** or **`Hanami`**, rotated
  **180° around Y** (`rotation = [0, 1, 0, 0]`) and scaled for build: **Yuji ×1.0, Todo ×1.10,
  Hanami ×1.16**. Keep it; do not rename joints inside the rig.
- Children of the root: `Hips` (the skeleton: 69 joints, root bone `Hips`) and the skinned body node
  **`Yuji_Body` / `Todo_Body` / `Hanami_Body`** (meshes `Yuji_Mesh`, `Todo_Mesh`, `Hanami_Mesh`).
- Todo only: `Head` has one extra rigid mesh child **`Todo_Topknot`** (mesh `Todo_Bun_Mesh`, material
  `Todo_Bun`, 672 tris / 375 vertices). It follows the head automatically and has no morph targets.
- **Orientation:** every character faces **+Z**. The character's **left** side is **+X**
  (`LeftHand` is at +X, `RightHand` at −X). Attach weapons/props as children of `RightHand` or
  `LeftHand`.
- **Size:** 1 unit = 1 metre, +Y up. T-pose height to the top of the head is **≈ 1.73 m (Yuji)**,
  **≈ 1.90 m (Todo, plus top-knot)** and **≈ 2.01 m (Hanami)** — baked into each root node's scale
  (1.0 / 1.10 / 1.16). Hips sit at y ≈ 0.90 / 0.99 / 1.05 (Yuji / Todo / Hanami) in the idle clips.
  Feet stand on y = 0: Yuji's and Hanami's bind-pose meshes start at y ≈ 0, while Todo's bind-pose
  mesh dips to y ≈ −0.07 (shoe sole) — raise Todo's root by a few cm if you need strict floor contact.
- Rest pose is a **T-pose** with identity rotations; all characters share the exact same
  skeleton and node names, so one clip plays on all of them.

**Clash duel characters — `models/gojo.glb`, `models/sukuna.glb` (added on branch `assets/clash-duel-gojo-sukuna`):**

- Roots **`Gojo`** (×1.08) and **`Sukuna`** (×1.045); same 69-joint skeleton, 17 morphs, 2 WebP textures
  each, same orientation rules (face +Z, left = +X, T-pose rest). Root extras: `{ character, source,
license: "CC0-1.0", scale }`.
- Extra rigid prop meshes (no morph targets, follow the skeleton): Gojo — `Gojo_Blindfold` and
  `Gojo_HairSpikes` parented to `Head` (materials `Gojo_Blindfold`, `Gojo_Hair`); Sukuna —
  `Sukuna_Obi`, `Sukuna_ObiCord`, `Sukuna_ObiTails` parented to `Hips` (materials `Sukuna_Obi`,
  `Sukuna_ObiCord`). Body materials: `Gojo_Mat1/2/1_Blend` and `Sukuna_Mat1/2/1_Blend`.
- Extensions used: `EXT_texture_webp`, `KHR_materials_unlit`, `KHR_texture_transform`. They store **no
  animation clips** — play clips from `models/animations.glb` on them.
- **No vertex normals** are stored on these two GLBs (the source pack omits them): call
  `computeVertexNormals()` after load, or use your own shader. The duel replaces the unlit materials
  with toon + rim + inverted-hull outline shaders.
- Sukuna is a two-arm model; the four-arm silhouette is not included in this round.

**69 joints:** `Hips, Spine, Spine1, Spine2, Neck, Head, HeadTop_End, LeftEye, RightEye,`
`LeftShoulder, LeftArm, LeftForeArm, LeftHand, LeftHand_Gun, LeftHand{Thumb,Index,Middle,Ring,Pinky}{1..4},`
`RightShoulder, RightArm, RightForeArm, RightHand, RightHand_Gun, RightHand{Thumb,Index,Middle,Ring,Pinky}{1..4},`
`LeftUpLeg, LeftLeg, LeftFoot, LeftToeBase, LeftToe_End, RightUpLeg, RightLeg, RightFoot, RightToeBase, RightToe_End`.

**Bones animated by the clip library (22):** `Hips, Spine, Spine1, Spine2, Neck, Head,`
`LeftShoulder, LeftArm, LeftForeArm, LeftHand, RightShoulder, RightArm, RightForeArm, RightHand,`
`LeftUpLeg, LeftLeg, LeftFoot, LeftToeBase, RightUpLeg, RightLeg, RightFoot, RightToeBase`.

Not animated by any clip (they stay in bind pose — drive them yourself if needed): the 40 finger
joints, `LeftHand_Gun`, `RightHand_Gun`, `LeftEye`, `RightEye`, `HeadTop_End`, `LeftToe_End`,
`RightToe_End`. For eye look-at, rotate `LeftEye` / `RightEye`; the `look_*` morphs also move the
pupils.

### Materials, textures and extensions

- glTF extensions **used:** `EXT_texture_webp` and `KHR_materials_unlit` (character GLBs only).
  `animations.glb` lists no extensions at all.
- glTF extensions **required:** **`EXT_texture_webp`** — there is no PNG/JPEG fallback, so a loader
  without WebP support will reject the file. three.js r170, Babylon.js, `<model-viewer>`, Godot 4 and
  Blender 4 handle it. `GLTFLoader` from three.js r170 needs no extra plugin.
- **No Draco, Meshopt, KTX2/Basis or other decoders are needed.**
- All materials are **unlit** (`KHR_materials_unlit`): `MeshBasicMaterial` in three.js, no lights
  required. Base colour factor is white; the look comes entirely from the albedo texture.

| Character | Materials                                                                           | Notes                                                                              |
| --------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Yuji      | `Yuji_Mat1` (skin/face/hair atlas), `Yuji_Mat2` (outfit atlas)                      | alpha `MASK` cutoff 0.5; Mat1 double-sided                                         |
| Todo      | `Todo_Mat1`, `Todo_Mat2`, `Todo_Mat1_Blend` (shares `Todo_Mat1_Albedo`), `Todo_Bun` | `MASK` 0.5; `Todo_Mat1_Blend` is alpha `BLEND`; `Todo_Bun` is opaque, single-sided |
| Hanami    | `Hanami_Mat1`, `Hanami_Mat2`                                                        | alpha `MASK` 0.5; Mat1 double-sided                                                |

Textures are embedded 1024×1024 WebP (quality 90; Todo's bun 256×256, 3 KB), 2–3 per character.
Emissive maps and unused textures were removed.

**If you want lit characters** (e.g. to react to cutscene lights), swap the materials after load:

```js
hero.traverse((o) => {
  const src = o.material;
  if (!src || !src.map) return;
  o.material = new THREE.MeshStandardMaterial({
    map: src.map, // already sRGB
    alphaTest: src.alphaTest ?? 0.5,
    transparent: src.transparent,
    side: src.side,
    roughness: 0.85,
    metalness: 0,
  });
});
```

Morph targets and skinning keep working with the new material, but only `POSITION` morph targets
were kept (`NORMAL` targets were removed to halve file size), so morph expressions will not change
shading normals. Good enough for unlit or softly lit scenes.

### Expressions — 17 morph targets

Morph targets live on the body mesh (`Yuji_Body` / `Todo_Body` / `Hanami_Body`), names are in mesh
extras `targetNames` and in three.js `mesh.morphTargetDictionary`. Values are 0..1 and can be
combined (e.g. `angry` + `blink`).

| Index | Target name                                       | Typical use (VRM-style naming)              |
| ----- | ------------------------------------------------- | ------------------------------------------- |
| 0–4   | `a`, `e`, `i`, `o`, `u`                           | mouth shapes / visemes (ah, eh, ee, oh, oo) |
| 5     | `fun`                                             | open-eyed smile                             |
| 6     | `sorrow`                                          | sad                                         |
| 7     | `joy`                                             | closed-eye smile                            |
| 8     | `angry`                                           | angry / brows down                          |
| 9     | `blink`                                           | both eyes closed                            |
| 10    | `blink_r`                                         | right eye blink                             |
| 11    | `blink_l`                                         | left eye blink                              |
| 12    | `extra_12`                                        | unused in the source model (leave at 0)     |
| 13–16 | `look_right`, `look_left`, `look_down`, `look_up` | eye look direction                          |

The preview page has a **Face & lip-sync** panel in the sidebar (section 03) with a button for each
target; it shows one expression at a time (Neutral resets). Animation clips do not key morph targets;
drive them from your own dialogue/timeline code (you can combine several in the engine).

### Animation library — `models/animations.glb`

- 51 clips, each with exactly **23 channels**: rotation for the 22 body bones + translation for
  `Hips`. Linear interpolation, keys baked at **30 fps**. Length 0.40 – 4.83 s.
- No meshes, skins or textures inside — only 23 nodes: a root named `AnimationLibrary_Rig` (same
  180° Y rotation) plus the 22 animated bones. Do not add `animations.glb`'s scene to your scene; just
  reuse `gltf.animations`.
- Tracks bind **by node name** (`Hips.quaternion`, …). Load the character GLB as-is (or clone it with
  `SkeletonUtils.clone`) and create `new THREE.AnimationMixer(characterRoot)`.
- Each clip has extras **`{ category, loop, travel }`** in the GLB JSON. `category` and `loop` are
  this kit's own grouping/default-loop suggestions; `travel` is the maximum horizontal distance (m)
  the Hips travel from the start of the clip, in Hips-local units (exact for Yuji; multiply by 1.10
  for Todo and 1.16 for Hanami).
- **Hips translation is baked in** (there is no separate root-motion track; the root node stays at the
  origin). Every clip starts with Hips horizontal position at **(x = 0, z = 0)** and only Hips Y is
  kept for crouches/jumps. 42 clips stay within 0.2 m of the origin.
- **Moving clips** (Hips travel > 0.2 m in the table below; distances are for Yuji and scale with
  the root: ×1.10 Todo, ×1.16 Hanami), world forward = +Z:
  - `sword_regular_a` — lunges up to 0.82 m forward and returns to the start.
  - `sword_regular_c` — ends **0.84 m forward** of the start.
  - `sword_combo` — spinning combo that dashes up to **2.32 m** forward and returns to the start.
  - `melee_hook` — low lunge, ends **0.29 m forward**.
  - `kick_breach` — up to 0.21 m, returns.
  - `overhand_throw` — steps up to 0.32 m, returns.
  - `roll` — travels up to 0.31 m, ends ~0.10 m forward.
  - `death_a` — falls forward, ends **0.73 m forward** of the start (last frame lies on the floor).
  - `death_d` — falls backward, ends **0.46 m back** (−Z). `death_b` ends ~0.17 m back.
  - Jumps (`jump_start`, `ninja_jump_start`, `ninja_jump_land`, `jump_land`) move ≤ 0.14 m.
  - For cutscene spacing, either let the Hips keep these offsets (root motion is baked into the bone)
    or remove the `Hips.position` track for in-place use.
- **Crossfades:** 0.15–0.2 s works well between clips. Clips with very different Hips heights
  (standing → death/ground pound) are better cut with a short 0.1 s fade. The preview recentres the
  stage on Hips XZ so traveling clips stay framed.
- **Props:** no weapons are included. Sword clips are empty-handed sword choreography from the source
  library, so they read best with a blade parented to `RightHand`. Hanami's `spell_idle`,
  `spell_shoot`, `two_hand_blast`, `ground_pound` and `power_up` work as curse-technique beats.

#### All 51 clips

`Default` = suggested loop mode (loops are seamless cycles; `once` clips hold the last frame when
`clampWhenFinished = true`). `Travel` = max horizontal Hips displacement in metres for the 1.0-scale
rig (Yuji); multiply by 1.10 for Todo and 1.16 for Hanami.

| Clip id              | Category      | Length (s) | Default | Travel (m) | Notes                                |
| -------------------- | ------------- | ---------- | ------- | ---------- | ------------------------------------ |
| `idle`               | Idles         | 3.13       | loop    | 0.01       | relaxed standing idle                |
| `idle_subtle`        | Idles         | 2.57       | loop    | 0.00       | small breathing idle                 |
| `idle_talking`       | Idles         | 3.67       | loop    | 0.00       | talking gestures                     |
| `idle_fold_arms`     | Idles         | 2.50       | loop    | 0.01       | arms folded                          |
| `idle_hurt`          | Idles         | 1.67       | loop    | 0.00       | hurt / tired stance                  |
| `fighting_idle`      | Idles         | 1.70       | loop    | 0.09       | combat-ready stance                  |
| `idle_sword`         | Idles         | 2.07       | loop    | 0.06       | sword-ready stance                   |
| `spell_idle`         | Idles         | 2.67       | loop    | 0.00       | hand raised, casting stance          |
| `run_anime`          | Locomotion    | 0.75       | loop    | 0.01       | anime-style run cycle                |
| `jog`                | Locomotion    | 1.17       | loop    | 0.04       |                                      |
| `sprint`             | Locomotion    | 0.83       | loop    | 0.04       |                                      |
| `walk`               | Locomotion    | 1.67       | loop    | 0.06       |                                      |
| `strafe_left`        | Locomotion    | 1.00       | loop    | 0.01       |                                      |
| `strafe_right`       | Locomotion    | 1.00       | loop    | 0.01       |                                      |
| `jump_start`         | Locomotion    | 1.67       | once    | 0.13       | take-off                             |
| `jump_air`           | Locomotion    | 3.13       | loop    | 0.02       | airborne loop                        |
| `jump_land`          | Locomotion    | 1.58       | once    | 0.09       | landing recovery                     |
| `run_jump`           | Locomotion    | 1.25       | once    | 0.00       | running jump                         |
| `ninja_jump_start`   | Locomotion    | 0.96       | once    | 0.14       | crouch → leap                        |
| `ninja_jump_idle`    | Locomotion    | 2.00       | loop    | 0.02       | tucked airborne loop                 |
| `ninja_jump_land`    | Locomotion    | 1.25       | once    | 0.14       | landing                              |
| `roll`               | Locomotion    | 1.83       | once    | 0.31       | dodge roll, ends ~0.10 m ahead       |
| `dodge_back`         | Locomotion    | 1.00       | once    | 0.16       | hop back                             |
| `punch_jab`          | Strikes       | 1.08       | once    | 0.06       |                                      |
| `punch_cross`        | Strikes       | 1.25       | once    | 0.03       |                                      |
| `melee_hook`         | Strikes       | 0.46       | once    | 0.33       | lunging hook, ends 0.29 m ahead      |
| `kick_breach`        | Strikes       | 1.83       | once    | 0.21       | high kick                            |
| `overhand_throw`     | Strikes       | 1.33       | once    | 0.32       | wind-up + throw                      |
| `sword_regular_a`    | Sword         | 0.46       | once    | 0.82       | lunge slash, returns to start        |
| `sword_regular_b`    | Sword         | 0.53       | once    | 0.10       | quick slash                          |
| `sword_regular_c`    | Sword         | 1.67       | once    | 0.97       | ends 0.84 m forward                  |
| `sword_combo`        | Sword         | 2.96       | once    | 2.32       | dash-in spin combo, returns to start |
| `sword_attack`       | Sword         | 1.90       | once    | 0.11       | standing sword attack                |
| `sword_air_vertical` | Sword         | 4.83       | once    | 0.06       | long aerial sword sequence           |
| `ground_pound`       | Techniques    | 2.70       | once    | 0.07       | leap / slam into the floor           |
| `two_hand_blast`     | Techniques    | 0.46       | once    | 0.00       | quick two-handed push/blast          |
| `spell_shoot`        | Techniques    | 0.63       | once    | 0.02       | one-handed shot                      |
| `power_up`           | Techniques    | 0.75       | once    | 0.01       | aura / charge-up flex                |
| `defend`             | Defense       | 0.96       | once    | 0.02       | guard flinch                         |
| `sword_block`        | Defense       | 1.25       | once    | 0.10       | sword parry                          |
| `hit_chest`          | Hits & deaths | 0.40       | once    | 0.03       | quick torso hit                      |
| `hit_head`           | Hits & deaths | 0.53       | once    | 0.03       | head snap back                       |
| `hit_knockback`      | Hits & deaths | 0.83       | once    | 0.07       | falls flat onto the back             |
| `death_a`            | Hits & deaths | 4.50       | once    | 0.73       | collapses forward, ends 0.73 m ahead |
| `death_b`            | Hits & deaths | 1.87       | once    | 0.19       | falls back                           |
| `death_c`            | Hits & deaths | 2.20       | once    | 0.10       | quick collapse                       |
| `death_d`            | Hits & deaths | 2.17       | once    | 0.48       | falls backward, ends 0.46 m behind   |
| `victory`            | Social        | 1.67       | once    | 0.04       | fist raised, knee up                 |
| `angry`              | Social        | 0.83       | once    | 0.00       | angry stomp / gesture                |
| `insult`             | Social        | 2.77       | once    | 0.03       | taunt                                |
| `head_nod`           | Social        | 0.87       | once    | 0.00       | agreement nod                        |

### Quick checklist for the cutscene engine

1. Load from `/cutscene-assets/models/{yuji,todo,hanami,animations}.glb` (kit) or
   `/cutscene-assets/models/{gojo,sukuna,animations}.glb` (clash duel); any one character can load
   without the others (1.74–2.09 MB + 1.17 MB shared clips).
2. `GLTFLoader` from three.js r170; **requires `EXT_texture_webp`**, needs **no decoder files**, and
   the materials are **unlit** (swap to `MeshStandardMaterial` if you want scene lighting).
3. `animations.glb` is a clip library only: create one `AnimationMixer` per character and play
   `clips[id]`.
4. Set `frustumCulled = false` on skinned meshes. Use `SkeletonUtils.clone` for second copies of the
   same character.
5. Characters face **+Z**, 1 unit = 1 m, feet on y = 0, heights ≈ 1.73 m / 1.90 m / 2.01 m
   (Yuji / Todo / Hanami). Each GLB root is named `Yuji` / `Todo` / `Hanami` (rotated 180° around Y,
   scale 1.0 / 1.10 / 1.16) — keep it and keep bone names.
6. Expressions are 17 morph targets on the body mesh (`angry`, `fun`, `joy`, `sorrow`, `blink`,
   `a…u`, `look_*`, …); clips do not animate them.
7. One-shots should use `LoopOnce` + `clampWhenFinished`; loops follow the table above. Hips travel
   is baked into `Hips.position` (see the moving clips list); distances in this guide are for Yuji and
   scale with the root (×1.10 Todo, ×1.16 Hanami).
8. No weapons are included; attach props to `RightHand` / `LeftHand` (character's left = +X).
9. Gojo / Sukuna (clash duel) are drop-in rig-compatible: same skeleton, clips and morph names; note
   the missing normals and the extra rigid prop meshes listed above. The duel itself lives in
   `src/cutscenes/clash-duel/` (see its `README.md`).

## 5. Preview page

Open **`/cutscene-assets/`** on the dev server (`npm run dev`), a Vite preview, or the deployed site —
it is a static page (`index.html` + `styles.css` + `viewer.js`) that fetches `./models/*.glb` from the
same folder and makes no external requests. three.js r170 is bundled inside `viewer.js`.

![Self-test](screenshots/rig-test.jpg)

What it does:

- **Cast** — switch between Yuji, Todo, Hanami, or **Lineup** (all three on the same clip, in sync,
  which also exercises `SkeletonUtils.clone`-style sharing).
- **Motion library** — all 51 clips grouped by category tabs, with loop icon and length. Selecting a
  clip plays it; the transport bar shows clip name, category, length, scrubber, play/pause, loop and
  speed. One-shots stop on the last frame; for moving clips the status tag shows `moves X.XX m` and
  the stage recentres so the character stays framed.
- **Face & lip-sync** — neutral plus the 17 morph targets (sidebar section 03; one active at a
  time, Neutral resets).
- **Camera** — `3/4`, `Front`, `Side`, `Close-up`, free orbit (drag) and zoom (wheel).
- **Stats HUD** — triangles, bones, blend shapes, GLB size for the current selection.
- **Rig self-test** — button in the sidebar (also runs automatically with `?selftest=1`). It binds
  every one of the 51 clips to all three rigs (153 bindings), samples four moments per clip, and
  checks that the clip moves bones and produces a distinct pose per clip, that all 17 morphs exist,
  and reports moved-bone counts and rotation range. It also lists per-clip measurements.
- **Keyboard:** `Space` play/pause, `←` / `→` step clips, drag to orbit, scroll to zoom.

### URL parameters (handy for deterministic screenshots)

| Parameter  | Values                                                                                                                                                | Effect                                          |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `char`     | `yuji` (default), `todo`, `hanami`, `lineup`                                                                                                          | character or the 3-character line-up            |
| `clip`     | any clip id from the table                                                                                                                            | clip to select (default `fighting_idle`)        |
| `t`        | seconds                                                                                                                                               | pauses the clip at that time (omit to autoplay) |
| `expr`     | `neutral`, `a`, `e`, `i`, `o`, `u`, `fun`, `sorrow`, `joy`, `angry`, `blink`, `blink_r`, `blink_l`, `look_right`, `look_left`, `look_down`, `look_up` | expression morph to show                        |
| `cam`      | `threeq` (default), `front`, `side`, `close`                                                                                                          | camera preset                                   |
| `ui`       | `0`                                                                                                                                                   | hide the UI (bare stage for clean renders)      |
| `selftest` | `1`                                                                                                                                                   | run the rig self-test automatically after load  |

Example: `/cutscene-assets/?char=todo&clip=sword_combo&t=1.35&cam=threeq`

Debug hooks: `window.__cutscenePreview` (`state`, `setClip`, `selectClip`, `setCharacter`, `setCamera`,
`applyExpression`, `runSelfTest`, `togglePlay`, `seek`), `document.body.dataset.ready` (`1` / `error`),
`document.body.dataset.test` (`pass` / `fail`), `window.__cutsceneAssetTest` (last self-test report).

### Evidence that it works (Chromium, desktop 1024×693)

- **Rig self-test: PASS** — `153/153 clip bindings · 51/51 clips · 3/3 rigs`, 27–46 ms across runs
  (re-run after the final rebuild: PASS in 28 ms).
  Per character: `PASS · 51/51 clips · 51/51 distinct poses · 17 morphs`; 22 animated bones per rig;
  every clip moves at least 16 bones and at least 6.1° of rotation (max 162.8° motion, 176.2° peak
  single-joint rotation). Screenshot: `screenshots/rig-test.jpg`.
- **Scripted browser interaction test** (re-run on the final build; no console errors, no page
  errors, no third-party requests from the page): initial autoplay advances time; one-shot `punch_jab` stops on its last frame and
  flips the play button back; play restarts it; switching to Todo and Lineup updates the HUD
  (3 rigs, 29,725 tris, 5.47 MB of character GLBs); `angry` sets morph index 8 on all three
  instances; category tab filters to Sword; scrubber seeks; Loop toggles; enabling Loop on a finished
  one-shot resumes looping; the self-test button reports `PASS`.
- **Screenshots** (all rendered live from the GLBs loaded by the preview page):
  - `screenshots/preview.jpg` — UI, roster line-up on `fighting_idle`
  - `screenshots/rig-test.jpg` — self-test panel showing PASS
  - `screenshots/roster.jpg` — clean Yuji / Todo / Hanami line-up
  - `screenshots/yuji.jpg`, `todo.jpg`, `hanami.jpg` — clean individual renders
  - `screenshots/clip-sheet.jpg` — six clips in action (run, punch, sword lunge, knockback, ground
    pound, victory)

### Verification in this repository

Run on the branch that adds this kit (Node install via `npm ci`):

| Check              | Result                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------ |
| `npx tsc --noEmit` | exit 0, 0 errors                                                                                 |
| `npm run build`    | exit 0, built in ~9 s; `dist/cutscene-assets/` contains all models, preview and screenshots      |
| `npx vitest run`   | 2 test files, 3 tests passed (existing `tests/smoke.test.ts`, `tests/botLogic.test.ts`)          |
| `git status`       | only new files added (`CREDITS.md`, `public/cutscene-assets/**`); no existing game file modified |

## 6. How the assets were produced (for maintainers)

1. Downloaded Broadside 2037's CC0 VRM avatars #100 "Activity", #5730 "Cue" and #345 "Shubz", and
   retargeted 51 clips from the CC0 SupaVoxel Animation Library onto the Broadside "Perseus" (#3016)
   skeleton with SupaVoxel's browser retargeter.
2. Recoloured the Broadside albedo atlases with hue-selective HSV remaps (hair, skin, outfits,
   prints), added Todo's top-knot mesh + texture, set per-character root scale (Yuji 1.0, Todo 1.10,
   Hanami 1.16), converted VRM → GLB with glTF-Transform 4.1, encoded textures as WebP, dropped
   emissive maps/textures and `NORMAL` morph targets, kept 17 morph targets with names in mesh extras.
3. Normalized the animation export: kept the 22 body-bone rotation tracks + Hips translation, renamed
   clips to `snake_case`, zeroed the Hips horizontal start offset per clip, tagged extras
   `{ category, loop, travel }` and wrote `animations.glb` with a clean rig root and the 22 animated
   bones only.
4. Cleaned GLB metadata (`asset.copyright`, unused `extensionsUsed` entries), built this preview with
   three.js r170 and esbuild (bundled into `viewer.js`), then verified with the in-page self-test,
   scripted interaction checks and the screenshots above.
5. Clash duel additions: downloaded Broadside CC0 avatars #1444 "Feiddy" (Gojo) and #6878 "Bilge"
   (Sukuna), applied hue-selective albedo recolours, added procedural blindfold/hair-spike (Gojo) and
   obi/cord/tail (Sukuna) prop meshes parented to `Head` / `Hips`, set root scale 1.08 / 1.045, kept
   the 1024-px WebP atlas textures, and wrote `gojo.glb` / `sukuna.glb`.
