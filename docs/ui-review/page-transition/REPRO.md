# Landing page → game page transition: reproduction (before fix)

Measured on branch `ui/de-ai-polish` (`5a807f5`) at 1440×900 and 390×844 in the Freebuff cloud
browser against the Vite dev server (`npm run dev`, port 3000). Software WebGL, no GPU. The
timings below are wall-clock on this VM. A real GPU and the built bundle change the numbers,
but the order of events and each awkward beat are the same.

Stills in `repro/` use the prefix `before-<viewport>-`.

## 1440×900 (first visit / cold module cache)

| Time from click | What the user sees |
| --- | --- |
| 0 ms | Click **Start Playing**. |
| +21 ms | A spinner panel ("LOADING OPENING CUTSCENE… / CLICK · SPACE · ESC TO CONTINUE") appears **on top of the live landing page**. The page behind it keeps moving (video, particles). |
| +3220 ms | **Dead wait ends.** The spinner is replaced by the 3D site intro cutscene. Three.js + cutscene chunks took 3.2 s to load. |
| +5654 ms | Cutscene step 1 (approach). |
| +7004 ms | Cutscene step 2 (arrival): white flash frame + inverted black/white canvas frames (`cs-flash-white`, `cs-invert`). |
| +7754 ms | Cutscene step 3 (hold): "開戦 ENTER THE CLASH / READY // 入場準備完了". |
| +8987 ms | Cutscene starts its 0.4 s close fade (`cs-closing`). **The fade is transparent, so the landing page shows through it** — the cutscene fades out into Home, not into the game. |
| +9170 ms | URL changes to `/play`. The landing page is still fully visible: the `LocalDraft` chunk is lazy, and React Router keeps the old page until it resolves. |
| +~10–12 s | `LocalDraft` mounts. Its first painted frame is **black** (wrapping `motion.div` starts at `opacity: 0`, title starts at `opacity: 0; scale: 3`). |
| +0.4 s to +1.5 s after mount | `JJK DRAFT` zooms from 3× to 1× over 1.5 s (camera jump), subtitle fades in at +0.8 s. |
| +1.8 s to +2.4 s after mount | The four mode buttons and two secondary buttons pop in one by one (delays 1.8, 1.9, 2.0, 2.1, 2.3, 2.4 s). |

Warm second run: spinner 2.1 s, cutscene 5.7 s, landing page still visible 2.1 s after the URL
became `/play`, `LocalDraft` mounted 8.1 s after the click, fully settled at 11.3 s.

## 390×844 (first visit / cold module cache)

| Time from click | What the user sees |
| --- | --- |
| 0 ms | Click **Start Playing**. |
| +0 ms | Spinner panel on top of the landing page (over the Start button). |
| +1747 ms | 3D cutscene starts. |
| +3280 ms | Step 1. |
| +4480 ms | Step 2 (arrival): white flash / inverted canvas. |
| +5080 ms | Step 3 (hold). |
| +6130 ms | Close fade starts over the landing page. The landing page shows through the cutscene. |
| +6480 ms | URL is `/play`; the landing page stays on screen for 1.47 s while the `LocalDraft` chunk loads. |
| +7947 ms | `LocalDraft` mounts to a **black** screen. |
| +~1.05 s after mount | Dim `JJK DRAFT` title only; buttons are still missing. |
| +~2.45 s after mount | Buttons are there. Total click → settled: ~10.4 s. |

## Awkward beats (both viewports)

1. **Dead wait with a spinner.** 1.7–3.2 s of spinner over the still-animating landing page
   before the cutscene starts.
2. **Spinner over live content.** The loading gate has no backdrop, so the landing page and
   the spinner show together.
3. **White flash.** The site intro's arrival beat flashes white and inverts the canvas.
4. **Fade into the wrong page.** The cutscene's close fade reveals the landing page again;
   the route swap only happens after the fade.
5. **Stale landing page after the URL changes.** `LocalDraft` is lazy, so `/play` shows the
   landing page for 1.5–2.1 s.
6. **Black frame, then a 3× zoom.** `LocalDraft` mounts black, then the title scales from 3×
   to 1× — a camera jump.
7. **Content pops in after the fade.** Subtitle, mode buttons and secondary buttons arrive
   between 0.8 s and 2.4 s after mount.
8. **Two animations overlap.** Cutscene close fade runs over the live landing page; then the
   landing page stays while the game mounts.
9. **Audio.** No audio was observed starting late: the site intro has no audio cues, and the
   landing page video is muted. (`primeCutsceneAudio` fires on the first pointer gesture.)

Total: **~11.3 s** click → game fully settled at 1440×900 and **~10.4 s** at 390×844, with
three distinct surfaces (spinner/Hero → 3D cutscene → landing page again → black → zoomed
draft menu).
