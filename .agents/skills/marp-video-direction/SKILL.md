---
name: marp-video-direction
description: Decompose a nobeamer Marp deck into identified elements and author declarative .video.yaml timelines. Use for element inspection, timing, reveals/hides, camera zoom/pan, highlights, spotlights, transforms, transitions, optional narration cues, opening photo slideshows, video-call appearances, and reviewing or exporting the resulting Remotion composition.
---

# Direct a video from a Marp deck

1. **Inspect and decompose the deck first.** Run [scripts/video.mjs](scripts/video.mjs) in `inspect` mode on the `.marp.md` file (saving to `scratch/nobeamer-video/<job>/elements.yaml` or reading stdout) to obtain the catalog of slides and semantic element IDs (`s1-heading-1`, `s5-math-1-row-1`, `s2-postit-1`, `s6-svg-1-arrow-1`, etc.). Local `.svg` images are automatically inlined and decomposed into `svg-part` IDs (SVGs with >40 unnamed nodes expose only the parent `svg` unless groups have `id`/`data-name`/`inkscape:label`). Also read the original `.marp.md` and any supplied narration or timed transcript. Keep the deck's wording, language, formulas, images, and theme in the original.
2. **Author the YAML timeline.** Create or edit `scratch/nobeamer-video/<job>/<deck>.video.yaml` in the deck project. Before writing, check that existing directories and file symlinks resolve inside the project. Ensure the project's existing ignore rules cover the recipe and edit `.gitignore` only when needed and when its target is inside the project. Set `source` to the original deck, relative to the recipe (for a deck at the project root, use `../../../deck.marp.md`).
3. **Reference decomposed IDs freely.** Write contiguous scenes from `"00:00.000"`, identifying each slide by its Marp heading ID or numeric slide ID. All content elements start **hidden by default** at the start of each scene (`initialVisibility: hidden`, except `bg-image`; set `initialVisibility: visible` on a scene to override). Sequence actions freely across the 5 animation families (`reveal`/`hide`, `zoom`/`pan`/`resetView`, `highlight`/`clearHighlight`, `spotlight`/`clearSpotlight`, `transform`/`resetTransform`). Use `stagger` with `target: [...]` arrays to reveal lists, cards, or calculation rows in sequence. Use `customTargets` only as an escape hatch for CSS selectors not covered by the catalog.
4. **Time scenes and cues.** Quote all timestamps as `"MM:SS.mmm"`. Give a silent scene a `duration` and time its events from the scene start with a leading `+` (`"+00:01.000"`), so changing one scene leaves the others intact. When the user supplies audio, use absolute times, reference it in `narration`, and use `cues` to name verified moments in the track. If only an untimed script is available, or for a silent video, report proposed timings as provisional.
5. **Check, always preview, and only export on request.** Run `check` after each edit and fix any invalid IDs or times it reports. **Always launch Remotion Studio (`preview`)** after `check` passes and present/open the `http://localhost:<port>` URL so the video can be inspected visually. Keep the recipe and all automatically generated files inside the deck project. **NEVER run `render` or generate `.mp4` files during tests or verification** — use `render` only when the user explicitly asks for an MP4 export and provides a destination.

## Recipe format (`.video.yaml`)

See [Reference & Defaults](references/usage.md#yaml-timeline-reference) for the full schema, all 14 effect visuals/durations, highlight colors, and element kinds.

```yaml
source: ../../../deck.marp.md
fps: 30
scenes:
  - slide: cover-slide
    duration: "00:04.500"
    transition:
      kind: stage
      duration: 1.1
    actions:
      - type: reveal
        target: s1-bg-1
        at: "+00:00.350"
        effect: split-settle
        easing: snappy
      - type: reveal
        target: s1-heading-1
        at: "+00:00.850"
        effect: type
      - type: reveal
        target: s1-heading-2
        at: "+00:01.700"
        effect: write
        duration: 1.1
  - slide: diagram-slide
    duration: "00:08.500"
    cues:
      intro: "+00:00.800"
      focus: "+00:03.400"
    actions:
      - type: reveal
        target: s2-heading-1
        at: "+00:00.250"
      - type: reveal
        target: s2-svg-1
        on: intro
        effect: fade
        duration: 0.25
      - type: reveal
        target: s2-svg-1-node-a
        at: "+00:01.000"
        effect: pop
        easing: spring
      - type: reveal
        target: s2-svg-1-arrow-1
        at: "+00:01.500"
        effect: draw
      - type: reveal
        target: s2-svg-1-node-b
        at: "+00:02.100"
        effect: pop
        easing: spring
      - type: zoom
        target: s2-svg-1-node-b
        on: focus
        scale: auto
      - type: spotlight
        target: s2-svg-1-node-b
        on: focus
        dim: 0.3
      - type: transform
        target: s2-svg-1-node-b
        at: "+00:03.800"
        dy: -8
        scale: 1.05
        easing: spring
      - type: highlight
        target: s2-svg-1-node-b
        at: "+00:04.200"
        kind: glow
        color: "#fde047"
      - type: resetTransform
        target: s2-svg-1-node-b
        at: "+00:06.400"
      - type: clearSpotlight
        at: "+00:06.500"
      - type: resetView
        at: "+00:06.600"
```

- **Visibility (`reveal`, `hide`)**: `effect` accepts `auto` (`reveal` only), `fade`, `rise`, `drop`, `zoom-in`, `write`, `recess-write`, `draw`, `pop`, `type` (with live cursor caret), `from-left`, `from-right`, `unroll`, `power`, `paper-open`, `split-settle`, plus optional `duration` (seconds), `easing` (`smooth | snappy | spring | linear`), and `stagger` (seconds). `hide` plays any non-`auto` effect in reverse (default `fade`, `0.45s`). Elements can be revealed and hidden multiple times.
- **Camera (`zoom`, `pan`, `resetView`)**: `zoom` takes `target` (`string | string[]`), `scale` (number or `auto`), `padding`, `duration`, and `easing`; `pan` takes `x` (0–100), `y` (0–100), optional `scale`, `duration`, and `easing`. Both clamp automatically to slide edges.
- **Emphasis (`highlight`, `clearHighlight`)**: `kind` defaults to `auto` (`lift` on `card` elements — foreground center at `1.25x`–`1.55x` with 3D parallax drop-shadow and automatic Z-layered radial background dimming — and `underline` elsewhere); also accepts `outline`, `circle`, `bracket`, `marker`, `pulse`, `glow`, and explicit `lift`, with optional `color`, `duration`, `persist` (`true`/`false`), and `stagger`.
- **Spotlight (`spotlight`, `clearSpotlight`)**: dims the rest of the slide (`dim`, `padding`, `radius`, `softness`, `duration`) around `target` IDs.
- **Element motion (`transform`, `resetTransform`)**: animates `dx`, `dy`, `scale`, `rotate`, `duration`, and `easing` on elements cleanly alongside reveals.
- **Transitions (`transition`)**: optional per outgoing scene (`stage`, `morph`, `sheet`, `wipe`, `dissolve`, `none`, or `{ kind, duration }`). Without one, the renderer picks `morph` when both slides have a movable side photo and `stage` otherwise (keeping `--ground` stationary while side photos and content glide smoothly off and on).

## Opening slideshow (optional)

When the narration opens with informal talk before the lecture starts (a story, a question, a joke), consider covering it with a short photo slideshow instead of holding the cover slide. Photo scenes live only in the recipe, so the deck stays untouched:

```yaml
scenes:
  - image: images/bean_shoots.jpg   # relative to the recipe
    focus: [45, 60]                 # subject position in %, guides the crop and the slow push-in
    end: "00:03.820"
  - image: images/uniform_tray.jpg
    end: "00:07.000"
  - slide: cover-slide              # the last photo dissolves into the cover
    end: "00:56.400"
    actions:
      - type: reveal
        target: s1-bg-1
        at: "00:07.700"
        effect: split-settle
```

1. **Find the cut points.** Take them from the timed transcript: one photo per idea, about 2–4 s each, changing roughly 0.3 s before the phrase it illustrates. End the slideshow on the line that leads into the topic, and let the cover enter there.
2. **Get the photos.** Use the `media-stock` skill when available. Search concrete nouns from the narration, compare the candidates in a contact sheet, and prefer photos that show what is being said. For a video to be published, use sources with a clear license (Unsplash, Pixabay, Wikimedia Commons), not general web image results. Download only when the user asked for it or approved the selection.
3. **Keep them with the job.** Save the files in `scratch/nobeamer-video/<job>/images/` (landscape, at least 1280 px wide) with a `CREDITS.md` listing author, source, and page URL.
4. **Open the cover with `split-settle`** about 0.7 s after its scene starts, once the dissolve ends: the cover photo appears in full screen, like one more photo, and then makes room for the title.

Photo scenes push in slowly and dissolve (0.6 s) by default. They also work between slides, for example to introduce a case study. See [Photo scenes](references/usage.md#photo-scenes).

## Video-call appearances (optional)

1. Pick a few short moments that sound like an opening exchange, handoff, or interruption. Use `calls` on a slide scene. The shared slide stays prominent as it zooms out to make room for both cards and zooms back to full frame when they leave. Allow the return to finish on the same slide.
2. Preview with static portraits first. Give each participant a separate profile illustration for their camera-off state. For Jori and Laomedeia, use the portraits in the `video` skill's `assets/avatars/` and the [illustrated profile icons](assets/avatars/) in this skill. Copy the assets into the deck project when working in a different checkout.
3. Use the final narration and timed transcript to cue the speaker border and camera changes. Mark times as provisional when the preview is silent or the narration is untimed.
4. When a facial reaction or delivery adds something, identify that optional clip by participant, spoken phrase, interval in the final narration, and card framing. Incorporate local clips that are already supplied. Add a clip to a participant's card only for the selected interval, using an offset to skip source lead-in. Match speech clips to the corresponding final narration and keep reaction clips separate from speaking shots. The final narration provides the audio. A camera-on card uses its portrait wherever a clip is absent.

See [Video-call appearances](references/usage.md#video-call-appearances) for the recipe fields and an example.

## Choreography & Pacing

- **Rhythm**: follow an **establish → focus → emphasize → release** cycle per beat. Leave `"+00:00.350"`–`"+00:00.600"` after an incoming `stage`/`morph` transition (or `"+00:00.200"`–`"+00:00.400"` after `sheet`) before revealing the first heading so content enters cleanly as the previous slide clears. Never `zoom`, `spotlight`, or `highlight` an element before it has been revealed.
- **Containers and children**: reveal the parent container first (`paper-open` / `unroll` / short `fade`), then reveal children individually or with `stagger` (`0.4s`–`1.2s`). Untimed children appear with their parent. A child with its own `reveal` stays hidden while an ancestor is hidden. Use the catalog to target formula steps, table rows and cells, and parts of local SVGs, including SVG backgrounds.
- **Recommended pairings**: use `split-settle` on cover or post-`stage`/`sheet`/`wipe`/`dissolve` split `bg-image` panels (`s1-bg-1`) so the photo opens full-screen before closing into its side split; `type` on headings; `write` on handwritten Caveat subtitles (`section.lead h2` — letter-by-letter across wrapped lines, no caret) and MathJax formulas/rows; `recess-write` on handwritten recessed paper `quote` blockquotes (vertical center cutout opening over stationary `paper.jpg` followed by letter-by-letter ink); `draw` on SVG connectors/arrows; `pop` with `spring` on SVG nodes and `card-tag`s; `paper-open` or `from-left`/`from-right` with `snappy`/`spring` on cards/post-its (plain `highlight` on `card` elements automatically uses `lift` + Z-layered radial dimming as the default emphasis); `unroll` + `rise` on lists/tables; `power` on code blocks; `drop` with `spring` for punchy callouts; `zoom-in` for focused blocks.
- **When to use `lift` vs. `zoom`**: prefer `highlight` (`lift`) over camera `zoom` for self-contained opaque surfaces (`card`, post-its) and multi-item sequences (2–4 cards), keeping the stage steady without camera shake. Reserve camera `zoom`/`pan` for dense or continuous regions that need readability or surrounding spatial context: complex SVG diagrams/nodes with neighboring connectors, dense `math-resolution` derivations (`formula-row` steps), long code blocks or dense tables, multi-element spatial pairings (`target: [a, b]`), and fine image details.
- **Avoid these pitfalls**:
  - **No `split-settle` after `morph`**: if the previous scene used `transition: morph`, the side photo already morphs into place — do not put `split-settle` on the incoming `bg-image`.
  - **Dark `invert` slides**: `highlight: marker` uses `mix-blend-mode: multiply` and disappears on dark backgrounds; use `glow`, `outline`, `circle`, or `bracket` with light colors (`#fde047`, `#38bdf8`).
  - **Morphing `spotlight`**: consecutive `spotlight` actions glide their cutout smoothly only when they have the **same target count** (e.g., 1 target → 1 target).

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
