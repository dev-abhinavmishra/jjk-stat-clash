# Merge notes — Round 9 dry run (merge waits on the duel branch)

**Status (Round 10): the merge now waits for `assets/clash-duel-gojo-sukuna` to stop.** The dry run below is a snapshot of `db68e1b`. On Round 10, `git ls-remote` showed the branch at `71e6586` (the other agent moved it on). Do not start the merge until it stops. Then fetch the final head, re-check these conflicts and auto-merges against it, and update this file before merging. Nothing is merged and our branch has not been touched by the other branch.

Dry run only: fetched `origin/assets/clash-duel-gojo-sukuna` (`db68e1b`), created throwaway local branch `tmp-merge-dry-r9` from `freebuff/abe49b1a209a0c470556a554` (`f20af95`), ran `git merge --no-commit --no-ff FETCH_HEAD`, listed conflicts, aborted and deleted the throwaway branch. Merge base: `dd4eb83`. Our branch later moved from `f20af95` to `abd607f` (Round 9 gates and audit fixes); those edits do not touch the conflict list below or `CursedConvergenceTransition.tsx`, but re-check against the final duel head anyway.

## Conflicting files (7)

| File                                          | What ours needs                                                  | What theirs needs                                                                                  | Take / action                                                                                                |
| --------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `CREDITS.md` (add/add)                        | Kit credits: Yuji/Todo/Hanami CC0, animations, viewer.js.        | Same plus Gojo/Sukuna sources, clash-duel section and font licenses (122 lines; superset of ours). | Take **theirs**; keep root and `public/cutscene-assets/CREDITS.md` identical.                                |
| `public/cutscene-assets/CREDITS.md` (add/add) | Copy of root CREDITS.                                            | Copy of root CREDITS with Gojo/Sukuna.                                                             | Take **theirs**; sync with root file.                                                                        |
| `public/cutscene-assets/README.md` (add/add)  | Kit guide: 3 characters + animation, sizes, preview.             | Same plus Gojo/Sukuna rows, 10.60 MiB total, normals/prop notes, duel references.                  | Take **theirs**.                                                                                             |
| `public/cutscene-assets/viewer.js` (add/add)  | Prettier-formatted bundle (27,471 lines).                        | Same code minified (3,856 lines). Prettier on theirs equals ours byte-for-byte.                    | Keep **ours** (already formatted); no functional difference.                                                 |
| `package.json`                                | Added `three` and `@types/three` `^0.188.0` for all 6 cutscenes. | Added `three` and `@types/three` `^0.170.0` for the clash duel.                                    | Take **ours** (`^0.188.0`); keep one `three` version.                                                        |
| `package-lock.json`                           | Lock for `three`/`@types/three` 0.188.0 + its deps.              | Lock for 0.170.0.                                                                                  | Take **ours**, then run `npm install --package-lock-only` (do not hand-merge); regenerate if npm changes it. |
| `src/App.tsx`                                 | Lazy `CutscenesPage` + `/cutscenes` route.                       | Lazy `ClashDuelPreview` + `/clash-duel` route.                                                     | Keep **both** lazy declarations and **both** routes.                                                         |

## Auto-merged — keep both sides

- `src/components/CursedConvergenceTransition.tsx`: theirs renames the old overlay to `LegacyCursedConvergence` and exports `CursedConvergenceTransition` wrapping it in `ClashDuelGate`; `ClashDuelGate` dynamically imports `./index` (three + styles.css) and falls back to the legacy overlay. Our Round 9 lazy imports in `LocalDraft`, `BotDraft` and `MultiplayerDraft` (`lazy(...)` + `Suspense`) stay. Do **not** restore a static import of `CursedConvergenceTransition` or `TransitionFX` in draft pages; that keeps `TransitionFX`, the game, and `ClashDuelGate` out of ordinary play until a transition starts.
- `public/cutscene-assets/models/`: theirs adds `gojo.glb` and `sukuna.glb`; `yuji/todo/hanami/animations.glb`, screenshots, `index.html` and `styles.css` auto-merge identical. Keep all files.
- `src/cutscenes/clash-duel/**`, `src/pages/ClashDuelPreview.tsx`, `CLASH-DUEL-REVIEW.md` are new on their side; no overlap with our cutscenes.

## Order to apply

1. `git checkout --theirs CREDITS.md public/cutscene-assets/CREDITS.md public/cutscene-assets/README.md`; copy root `CREDITS.md` over the public copy and confirm `diff` is empty.
2. Keep our `public/cutscene-assets/viewer.js` (or take theirs and run `npx prettier --write public/cutscene-assets/viewer.js`).
3. `git checkout --ours package.json package-lock.json`; run `npm install --package-lock-only`, then check `three` is `0.188.0` in both files. Their duel code was developed on 0.170 — after install run `npm run build`, open `/clash-duel`, and play a clash transition to confirm GLTF loading/shaders work on 0.188.
4. Resolve `src/App.tsx`: keep `CutscenesPage`/`/cutscenes` and add `ClashDuelPreview`/`/clash-duel` (both lazy).
5. Verify `src/components/CursedConvergenceTransition.tsx` contains `ClashDuelGate`, and `LocalDraft`/`BotDraft`/`MultiplayerDraft` still lazy-load `CursedConvergenceTransition` behind `Suspense`.
6. Verify `public/cutscene-assets/models/{gojo,sukuna}.glb` exist and `/clash-duel` is lazy; then run `npx tsc --noEmit`, `npx vitest run`, `npm run build`.
7. Smoke-check after merge: `/clash-duel` loads and plays; draft clash start plays the duel (or legacy fallback on reduced motion); ordinary `/`, `/play/local`, `/play/bot` still request none of `TransitionFX`, `CutsceneLoader`, `timings`, `CursedConvergenceTransition`, `PhaseTransitionCutscene`, `three`.
