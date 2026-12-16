---
name: marp-video-direction
description: Decompose a nobeamer Marp deck into identified elements and author declarative .video.yaml timelines. Use for element inspection, timing, reveals/hides, camera zoom/pan, highlights, spotlights, transforms, transitions, optional narration cues, and reviewing or exporting the resulting Remotion composition.
---

# Direct a video from a Marp deck

1. **Inspect and decompose the deck first.** Run [scripts/video.mjs](scripts/video.mjs) in `inspect` mode on the `.marp.md` file (saving to `scratch/nobeamer-video/<job>/elements.yaml` or reading stdout) to obtain the catalog of slides and semantic element IDs (`s1-heading-1`, `s5-math-1-row-1`, `s2-postit-1`, etc.). Also read the original `.marp.md` and any supplied narration or timed transcript. Keep the deck's wording, language, formulas, images, and theme in the original.
2. **Author the YAML timeline.** Create or edit `scratch/nobeamer-video/<job>/<deck>.video.yaml` in the deck project. Before writing, check that existing directories and file symlinks resolve inside the project. Ensure the project's existing ignore rules cover the recipe and edit `.gitignore` only when needed and when its target is inside the project. Set `source` to the original deck, relative to the recipe (for a deck at the project root, use `../../../deck.marp.md`).
3. **Reference decomposed IDs freely.** Write contiguous scenes from `00:00.000`, identifying each slide by its Marp heading ID or numeric slide ID. All content elements start **hidden by default** at the start of each scene (`initialVisibility: hidden`, except `bg-image`; set `initialVisibility: visible` on a scene to override). Sequence actions freely across the 5 animation families (`reveal`/`hide`, `zoom`/`pan`/`resetView`, `highlight`/`clearHighlight`, `spotlight`/`clearSpotlight`, `transform`/`resetTransform`). Use `stagger` with `target: [...]` arrays to reveal lists or calculation rows in sequence. Use `customTargets` only as an escape hatch for CSS selectors not covered by the catalog.
4. **Time scenes and cues.** Write times as `MM:SS.mmm`. Give a silent scene a `duration` and time its events from the scene start with a leading `+`, so changing one scene leaves the others intact. When the user supplies audio, use absolute times, reference it in `narration`, and use `cues` to name verified moments in the track. If only an untimed script is available, or for a silent video, report proposed timings as provisional.
5. **Check, always preview, and only export on request.** Run `check` after each edit and fix any invalid IDs or times it reports. **Always launch Remotion Studio (`preview`)** after `check` passes and present/open the `http://localhost:<port>` URL so the video can be inspected visually. Keep the recipe and all automatically generated files inside the deck project. **NEVER run `render` or generate `.mp4` files during tests or verification** — use `render` only when the user explicitly asks for an MP4 export and provides a destination.

## Recipe format (`.video.yaml`)

```yaml
source: ../../../deck.marp.md
fps: 30
scenes:
  - slide: example-slide
    duration: 00:08.000
    cues:
      intro: +00:00.500
      focus: +00:02.500
    actions:
      - type: reveal
        target: s1-heading-1
        at: +00:00.100
      - type: reveal
        target: [s1-list-1-item-1, s1-list-1-item-2]
        on: intro
        effect: rise
        stagger: 0.7
      - type: zoom
        target: s1-list-1-item-2
        on: focus
        scale: auto
      - type: highlight
        target: s1-list-1-item-2
        at: +00:03.200
        kind: marker
        color: "#fde047"
      - type: spotlight
        target: s1-list-1-item-2
        at: +00:04.200
        dim: 0.55
      - type: clearSpotlight
        at: +00:06.200
      - type: resetView
        at: +00:06.500
```

- **Visibility (`reveal`, `hide`)**: `effect` accepts `auto` (`reveal` only), `fade`, `rise`, `drop`, `zoom-in`, `write`, `pop`, `type` (with live cursor caret), `from-left`, `from-right`, `unroll`, `power`, `paper-open`, `split-settle` (for `bg-image` split panels: holds full-screen and closes down to the slide's left/right split percentage), plus optional `duration` (seconds), `easing` (`smooth | snappy | spring | linear`), and `stagger` (seconds). Elements can be revealed and hidden multiple times. If a container is revealed and its children have no own `reveal`, they appear with it; if children have their own `reveal`, they wait for their own timestamps.
- **Camera (`zoom`, `pan`, `resetView`)**: `zoom` takes `target` (`string | string[]`), `scale` (number or `auto`), `padding`, `duration`, and `easing`; `pan` takes `x` (0–100), `y` (0–100), optional `scale`, `duration`, and `easing`. Both clamp automatically to slide edges so the viewport never exposes blank borders.
- **Emphasis (`highlight`, `clearHighlight`)**: `kind` accepts `underline`, `outline`, `circle`, `bracket`, `marker`, `pulse`, `glow`, with optional `color`, `duration`, `persist` (`true`/`false`), and `stagger`.
- **Spotlight (`spotlight`, `clearSpotlight`)**: dims the rest of the slide (`dim`, `padding`, `radius`, `softness`, `duration`) around one or more `target` IDs. Consecutive `spotlight` actions morph their cutout smoothly from target to target.
- **Element motion (`transform`, `resetTransform`)**: animates `dx`, `dy`, `scale`, `rotate`, `duration`, and `easing` on elements cleanly alongside reveals.
- **Transitions (`transition`)**: optional per outgoing scene (`sheet`, `morph`, `wipe`, `dissolve`, `none`, or `{ kind, duration }`). Without one, the renderer picks `morph` when a side photo moves between slides and `sheet` otherwise.

## Choreography & Pacing

- **Rhythm**: follow an **establish → focus → emphasize → release** cycle per beat. Reveal the heading and context first, bring in supporting cards or calculation rows with `stagger` (`0.4s`–`1.2s`), zoom or spotlight the active concept, emphasize with `highlight` (`marker`/`circle`/`bracket`), and `resetView` / `clearSpotlight` before the outgoing transition.
- **Recommended pairings**: use `split-settle` on cover/split `bg-image` panels (`s1-bg-1`) so the hero image opens full-screen before closing into its side split as the heading enters (`type`), `write` on handwritten Caveat subtitles (`section.lead h2` — reveals letter-by-letter with a soft ink feather across wrapped lines, without a caret) and formulas/calculation rows (smooth left-to-right vector sweep), `paper-open` or `from-left`/`from-right` with `snappy` or `spring` easing on cards/post-its, `unroll` + `rise` stagger on lists/tables, `power` on code blocks, `drop` with `spring` for punchy conclusions, and `zoom-in` for focal callouts.

## Commands

Run [scripts/video.mjs](scripts/video.mjs) from the deck project. `inspect` and `check` run without Remotion or a browser.

If npm dependencies are missing (check whether `scratch/nobeamer-video/dependencies/node_modules` exists, or if `remotion` is on `PATH`), **install them automatically inside `scratch/nobeamer-video/dependencies`** after verifying `scratch/` is covered by `.gitignore`:

```sh
skill_dir="/absolute/path/to/marp-video-direction"
mkdir -p scratch/nobeamer-video/dependencies
cp "$skill_dir/scripts/package.json" scratch/nobeamer-video/dependencies/
npm install --omit=dev --prefix scratch/nobeamer-video/dependencies
```

Add `--omit=optional` only when running automated unit tests without Remotion Studio. For interactive direction work, install the full dependencies (without `--omit=optional`) so `preview` is always available. Keep Chrome/Chromium browser installation for `render` in the user's hands if no browser executable is found.

```sh
skill_dir="/absolute/path/to/marp-video-direction"
node "$skill_dir/scripts/video.mjs" inspect deck.marp.md --out scratch/nobeamer-video/job/elements.yaml
node "$skill_dir/scripts/video.mjs" check scratch/nobeamer-video/job/deck.video.yaml
# Always open Remotion Studio for visual inspection:
node "$skill_dir/scripts/video.mjs" preview scratch/nobeamer-video/job/deck.video.yaml
# Only run render when the user explicitly requests an MP4 export:
node "$skill_dir/scripts/video.mjs" render scratch/nobeamer-video/job/deck.video.yaml --output /chosen/path/video.mp4
```
