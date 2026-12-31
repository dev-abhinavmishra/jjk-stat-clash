# Credits & licenses — cutscene 3D asset kit

All third-party **3D assets** (character models and animation clips) shipped in this kit are
**CC0 1.0 Universal** (public-domain dedication):
<https://creativecommons.org/publicdomain/zero/1.0/>. No attribution is legally required — it is
given here as a courtesy. No CC BY, paid, or login-gated asset is included.

The preview page code (`public/cutscene-assets/index.html`, `styles.css`, `viewer.js`) is original to
this repository and licensed MIT (see the repository `LICENSE` file). `viewer.js` bundles
**three.js r170** (MIT); its license notice is reproduced at the bottom of this file. Keep this file
with any redistribution of `viewer.js`.

Asset paths below are relative to `public/cutscene-assets/`. This file exists twice with identical
content: `CREDITS.md` at the repository root (canonical) and `public/cutscene-assets/CREDITS.md`.

## Character models

All three characters are built from Broadside 2037 free 3D anime (VRM) avatars, published under
CC0 1.0. Broadside's own credit line: _"Characters by Broadside 2037 (CC0) - https://broadside2037.com/free-avatar-packs"_.

| File                | Source asset                                                                               | Author                                       | License |
| ------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------- | ------- |
| `models/yuji.glb`   | "Activity" (#100) — <https://broadside2037.com/free-3d-anime-characters>                   | Broadside 2037 (Vector Meldrew & Matt Mason) | CC0 1.0 |
| `models/todo.glb`   | "Cue" (#5730), Broadside free avatar pack — <https://broadside2037.com/free-avatar-packs>  | Broadside 2037 (Vector Meldrew & Matt Mason) | CC0 1.0 |
| `models/hanami.glb` | "Shubz" (#345), Broadside free avatar pack — <https://broadside2037.com/free-avatar-packs> | Broadside 2037 (Vector Meldrew & Matt Mason) | CC0 1.0 |

Changes made for this kit (all derived from the CC0 originals):

- Recoloured the albedo atlases with hue-selective HSV remaps to suggest Yuji Itadori (pink hair,
  Jujutsu-navy hoodie, grey pants), Aoi Todo (black hair, navy tiger-print hoodie, black pants) and
  Hanami (moss-green skin, olive hoodie, bark-brown pants); bright prints were toned down to grey.
- Converted VRM → glTF 2.0 (`.glb`), re-encoded the albedo textures as 1024×1024 WebP (quality 90),
  removed emissive maps and unused textures, removed `NORMAL` morph targets (kept 17 `POSITION`
  morph targets), and kept unlit `KHR_materials_unlit` materials.
- Build differentiation: the character root node carries a scale — Yuji ×1.0 (1.73 m), Todo ×1.10
  (≈1.90 m plus top-knot), Hanami ×1.16 (≈2.01 m).
- Todo only: added a procedural top-knot mesh (`Todo_Topknot` / `Todo_Bun_Mesh`, 672 triangles,
  375 vertices, own 256×256 WebP texture) parented to `Head`.
- Wrapped each character in a single root node (`Yuji`, `Todo`, `Hanami`) rotated 180° around Y so
  every character faces +Z.
- Cleaned file metadata: `asset.copyright` names Broadside 2037, and `extensionsUsed` lists only the
  extensions actually present (`EXT_texture_webp`, `KHR_materials_unlit`).

## Animations

| File                    | Source                                                                                                           | Author         | License |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------- | ------- |
| `models/animations.glb` | Animation Library — <https://supavoxel.com/animation-library> ("Free 3D Animations: A Library of 160 CC0 Clips") | SupaVoxel Team | CC0 1.0 |

Changes made for this kit:

- 51 of the 160 clips were retargeted onto the Broadside "Perseus" (#3016) skeleton with SupaVoxel's
  browser retargeting tool and exported as one GLB; that export was stripped to the 22 animated
  bones' tracks plus a clean rig root (no meshes, skins, or textures).
- Clip names converted to `snake_case`; each clip carries this repo's own extras
  `{ category, loop, travel }` (not from SupaVoxel).
- Hips horizontal start offset zeroed in every clip; keys baked at 30 fps (22 rotation tracks + Hips
  translation).
- Metadata cleaned: `asset.copyright` names the SupaVoxel Animation Library, and no unused
  extensions are listed.

## Preview page & screenshots

| Item                                                                          | Author                                                 | License                    |
| ----------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------- |
| `index.html`, `styles.css`, `viewer.js`                                       | JJK Stat Clash (this repository)                       | MIT (repository `LICENSE`) |
| three.js r170 (`0.170.0`), bundled inside `viewer.js` — <https://threejs.org> | three.js authors                                       | MIT (notice below)         |
| `screenshots/*.jpg`                                                           | Rendered from the CC0 models above in the preview page | CC0 1.0                    |

## Evaluated but not included

Mesh2Motion, KayKit Character Animations, Quaternius Universal Base Characters, and Vinish.Dev base
bodies/animations were evaluated as candidates and are **not** shipped here, so no attribution or
royalty is owed for them.

## Third-party license notice — three.js

`public/cutscene-assets/viewer.js` bundles three.js r170 (<https://threejs.org>). Its license:

```
The MIT License

Copyright © 2010-2024 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```
