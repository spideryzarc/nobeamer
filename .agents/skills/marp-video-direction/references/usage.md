# Marp-to-video workflow

Marp renders the original deck with the nobeamer theme. First, `inspect` decomposes each slide into a catalog of identified HTML and SVG elements (`elements.yaml`). Then the agent authors a declarative `.video.yaml` timeline referencing those IDs freely with predefined animations, and the Remotion renderer interprets it.

## Dependencies

Use Node.js 22. The scripts resolve dependencies automatically in this priority order:

1. Project-local `scratch/nobeamer-video/dependencies/node_modules` (recommended, Git-ignored, requires no `PATH` changes).
2. An npm-installed `remotion` command on `PATH` and its companion `node_modules`.
3. Shared fallback `${XDG_DATA_HOME:-$HOME/.local/share}/nobeamer-video/dependencies/node_modules`.

The required packages and versions are listed in [package.json](../scripts/package.json). When dependencies are missing, the agent can install them automatically into `scratch/nobeamer-video/dependencies`:

```sh
skill_dir="$PWD/.agents/skills/marp-video-direction"
mkdir -p scratch/nobeamer-video/dependencies
cp "$skill_dir/scripts/package.json" scratch/nobeamer-video/dependencies/
npm install --omit=dev --prefix scratch/nobeamer-video/dependencies
```

To only run `inspect` and `check`, add `--omit=optional` to `npm install`. It skips Remotion and its companions.

The project's `nobeamer.css` and `nb_img/` take precedence. When the skill runs from the nobeamer source checkout, it can also use that checkout's theme files. [Remotion packages](https://www.remotion.dev/docs/brownfield)

## Inspect (Decompose Deck)

```sh
node "$skill_dir/scripts/video.mjs" inspect examples/bhaskara.marp.md --out scratch/nobeamer-video/bhaskara/elements.yaml
```

Generates a YAML (or `--format json`) inventory of every slide (`index`, `id`, `numericId`, `title`, `classes`) and every identified element (`id`, `kind`, `parent`, `children`, `defaultEffect`, `text`):
- `bg-image`: Marp background `figure` (`sN-bg-1`, initially visible). Local SVG backgrounds also expose `svg-part` children (`sN-bg-1-<id>` or `sN-bg-1-part-1`). The scene uses the original CSS background until its recipe targets a part.
- `heading`: `h1`–`h6` outside blockquotes (`sN-heading-1`)
- `paragraph`: body paragraphs (`sN-p-1`)
- `caption`: paragraphs with `[](#cap)` (`sN-caption-1`)
- `formula`: standalone display math (`sN-formula-1`)
- `math-resolution` and child `formula-row`s (`sN-math-1`, `sN-math-1-row-1`, ...). Rows include MathJax alignment rows, paragraphs, and list items. MathJax rows keep their existing numbers in mixed blocks.
- `list` and child `list-item`s (`sN-list-1`, `sN-list-1-item-1`, ...)
- `table`, child `table-row`s (`sN-table-1-row-1`), and header or data `table-cell`s (`sN-table-1-row-1-cell-1`).
- `code`: `pre` or `.code-scroll` (`sN-code-1`)
- `card` and child `card-tag`, `postit`, `alert`, `success`, `dark-block`, `quote` (`sN-card-1`, `sN-card-1-tag`, `sN-postit-1`, ...)
- `svg` and child `svg-part` (`sN-svg-1`, `sN-svg-1-<id>`, `sN-svg-1-part-1`, ...): both inline `<svg>` and local `.svg` images (`![alt](diagram.svg)`) are automatically inlined (with prefixed `<defs>` IDs) and decomposed into animatable named/structural parts. SVGs with more than `40` unnamed visual nodes only register named parts (or only the parent `svg` if none are named).
- `image`: inline/standalone raster images excluding `![split]()` (`sN-image-1`)

A child with its own `reveal` appears once both its animation and the visibility of its ancestors allow it. If the child has no `reveal`, it follows its parent until it receives a `hide`.

Inline diagrams use the dimensions Marp emits for the image, the same column width limit, and the image's original filters. Marp interprets a bare percentage such as `90%` as a background size in `![bg ...]` but drops it from a foreground image.

## Check

```sh
node "$skill_dir/scripts/video.mjs" check scratch/nobeamer-video/bhaskara/bhaskara.video.yaml
```

Validates the YAML timeline, slide names, element IDs, cues, action parameters, and assets without writing files or launching a browser.

## Preview (Always inspect in Studio)

After `check` passes, always launch Remotion Studio (`preview`) so the composition can be inspected live. Author the recipe in `scratch/nobeamer-video/<job>/<deck>.video.yaml` (with `source: ../../../deck.marp.md` for a deck at the project root) and run:

```sh
node "$skill_dir/scripts/video.mjs" preview scratch/nobeamer-video/bhaskara/bhaskara.video.yaml
```

Open the URL printed in the terminal and select **MarpVideo**. Saving the recipe, deck, theme, or a local asset updates the preview. If the recipe becomes invalid, the terminal reports the error and Studio keeps the latest valid version. Use `--port` to preview different jobs simultaneously. [Remotion Studio documentation](https://www.remotion.dev/docs/cli/studio)

## YAML Timeline Reference

### Root & Scene fields

| Field | Purpose |
| --- | --- |
| `source` | Relative path to `.marp.md` deck. |
| `narration` | Optional relative path to audio file (`null` if silent). |
| `fps` | Frame rate (default `30`). |
| `participants` | Optional ID map with a display name, camera-on portrait, and camera-off avatar per participant. |
| `scenes[].slide` | Marp heading ID or numeric slide ID. |
| `scenes[].duration` / `end` | Required (mutually exclusive). Scenes are contiguous from `"00:00.000"`, so `start` is optional. |
| `scenes[].initialVisibility` | `hidden` (default: content starts hidden) or `visible`. |
| `scenes[].transition` | Optional outgoing transition: `stage`, `morph`, `sheet`, `wipe`, `dissolve`, `none`, or `{ kind, duration }`. |
| `scenes[].cues` | Optional map `cueId: "MM:SS.mmm"` (or `"+MM:SS.mmm"`), adding markers in Studio. |
| `scenes[].customTargets` | Optional map `customId: "CSS selector"`. Use it for elements outside the catalog. Selectors that match an already cataloged element act as aliases. |
| `scenes[].actions` | List of timeline actions. |
| `scenes[].calls` | Optional list of video-call appearances within a slide scene. |

### Photo scenes

A scene with `image` instead of `slide` fills the frame with a photo that is not in the deck, such as an opening slideshow.

| Field | Purpose |
| --- | --- |
| `scenes[].image` | Path to the photo, relative to the recipe and inside the project. Replaces `slide`. |
| `scenes[].focus` | Optional `[x, y]` in percent (default `[50, 50]`): the point kept in view by the crop and approached by the push-in. |

`start`, `end`, `duration`, `transition`, `cues`, and `actions` work as in slide scenes; `initialVisibility` and `customTargets` do not apply. The only target ID is `photo`, visible from the start. Without camera actions, the photo pushes in slowly to `1.1x` and keeps moving during the outgoing transition. Any `zoom`, `pan`, or `resetView` in the scene replaces that motion.

### Video-call appearances

Use a call in a slide scene to shrink the shared slide and show two participant cards beside it. The slide keeps its own animations and returns to full frame before the call ends. Keep the entrance and exit on the same slide for a continuous zoom.

<!-- math-verified: at 30 fps the example scene is 240 frames, the call is [30,180), Jori starts at 30, Laomedeia at 90, and the optional clip offset is 8 frames. -->
```yaml
source: ../../../deck.marp.md
participants:
  jori:
    name: Jori
    portrait: assets/jori-portrait.jpg
    avatar: assets/jori-cat.png
  laomedeia:
    name: Laomedeia
    portrait: assets/laomedeia-portrait.jpg
    avatar: assets/laomedeia-magical-girl.png
scenes:
  - slide: cover-slide
    initialVisibility: visible
    duration: "00:08.000"
    cues:
      check-in: "+00:01.000"
      reply: "+00:03.000"
      back-to-slide: "+00:06.000"
    calls:
      - from: check-in
        to: back-to-slide
        participants: [jori, laomedeia]
        changes:
          - at: check-in
            speaker: jori
            cameraOff: [jori, laomedeia]
          - at: reply
            speaker: laomedeia
            cameraOff: [jori]
        # Add clips only for selected moments after previewing.
        # clips:
        #   - participant: laomedeia
        #     file: assets/laomedeia-reply.webm
        #     from: reply
        #     to: "+00:04.500"
        #     offset: "00:00.250"
```

| Field | Behavior |
| --- | --- |
| `participants.<id>` | Each entry has a `name`, a camera-on `portrait`, and a camera-off `avatar`. Image and clip paths are relative to the recipe and must resolve inside the deck project. |
| `calls[].from` / `to` | Boundaries include the zoom in both directions. Use scene cue IDs or quoted absolute or scene-relative times. Calls on the same slide have disjoint intervals. |
| `calls[].participants` | Two distinct IDs from the root map, in display order. |
| `calls[].changes[]` | `at` takes a cue ID or time. `speaker` sets the highlighted card and `null` clears it. `cameraOff` replaces the list of cards that show profile icons, and `[]` turns both cameras on. Omitted fields retain their current state. A call starts with both cameras on and no speaker highlighted, unless a change at `from` sets them. |
| `calls[].clips[]` | Optional `participant`, `file`, `from`, `to`, and source `offset` (default `"00:00.000"`). Supply a browser-compatible clip long enough to cover the scheduled interval after the offset. Its audio is muted. Camera-off status shows the profile icon, and a camera-on card outside the clip interval shows the portrait. |

### Action Families & Defaults

| `type` | Parameters & Defaults | Behavior |
| --- | --- | --- |
| `reveal` | `target` (`str \| str[]`), `at`/`on`, `effect` (default `auto`), `duration` (see table below), `easing` (see table below), `stagger` (`0`) | Reveals element(s) with nobeamer preset or chosen animation. |
| `hide` | `target` (`str \| str[]`), `at`/`on`, `effect` (default `fade`, never `auto`), `duration` (`0.45`), `easing` (`smooth`), `stagger` (`0`) | Plays any reveal effect in reverse to hide element(s). |
| `zoom` | `target` (`str \| str[]`), `at`/`on`, `scale` (`1.45` or `auto` clamped `1.12`–`2.4`), `padding` (`48`), `duration` (`0.6`), `easing` (`smooth`) | Smoothly zooms camera onto the union bounding box of target(s), clamped inside slide bounds. |
| `pan` | `x` (`0`–`100`), `y` (`0`–`100`), `scale` (optional, keeps current), `at`/`on`, `duration` (`0.6`), `easing` (`smooth`) | Moves camera viewport to percentage coordinates, clamped inside slide bounds. |
| `resetView` | `at`/`on`, `duration` (`0.6`), `easing` (`smooth`) | Returns camera to wide framing (`scale: 1`). |
| `highlight` | `target` (`str \| str[]`), `at`/`on`, `kind` (default `auto`: `lift` for `card`, `underline` elsewhere), `color` (optional CSS), `duration` (`1.8`), `persist` (`false`), `stagger` (`0`) | Draws animated emphasis or brings cards forward (`lift`). |
| `clearHighlight` | `target` (optional `str \| str[]`), `at`/`on`, `duration` (`0.3`), `stagger` (`0`) | Fades out persistent (or active) highlights; omit `target` to clear all. |
| `spotlight` | `target` (`str \| str[]`), `at`/`on`, `dim` (`0.32`, range `0`–`0.95`), `padding` (`14`), `radius` (`12`), `softness` (`3` px blur), `duration` (`0.45`) | Renders a Z-layered radial backdrop behind opaque HTML surfaces (`card`, `postit`, `alert`, `success`, `dark-block`, `quote`, `code`, `image`, or `lift`-highlighted elements) so there is no 2D cutout mask, and falls back to a soft feathered light beam for SVG parts and table rows. |
| `clearSpotlight` | `at`/`on`, `duration` (`0.4`) | Restores full slide brightness. |
| `transform` | `target` (`str \| str[]`), `at`/`on`, `dx` (`0`), `dy` (`0`), `scale` (`1`), `rotate` (`0` deg), `duration` (`0.5`), `easing` (`smooth`), `stagger` (`0`) | Translates, scales, or rotates element(s) cleanly alongside reveals. |
| `resetTransform` | `target` (`str \| str[]`), `at`/`on`, `duration` (`0.5`), `easing` (`smooth`), `stagger` (`0`) | Returns element(s) to original layout position. |

Use quoted `"MM:SS.mmm"` for video-wide timestamps or `"+MM:SS.mmm"` relative to scene start.

### Reveal & Hide Effects

| `effect` | Visual motion | Default duration | Default `easing` | Best-fit elements |
| --- | --- | --- | --- | --- |
| `fade` | Opacity `0 → 1` in place | `0.6s` (`hide`: `0.45s`) | `smooth` | Captions, table rows, SVG containers, clean `hide` |
| `rise` | Slides up `38px` while fading in | `0.6s` | `smooth` | Paragraphs, list items, body text |
| `drop` | Drops from `-44px` above with subtle scale settle | `0.58s` | `spring` | Punchy callouts, final post-its, takeaways |
| `zoom-in` | Scales `0.84 → 1` while clearing `6px` blur | `0.52s` | `smooth` | Focal paragraphs, dark blocks, standalone graphics |
| `pop` | Scales `0.74 → 1.05 → 1` with fade | `0.6s` | `linear` | SVG diagram nodes, `card-tag` badges, icons |
| `type` | Types grapheme-by-grapheme with blinking blue caret | `0.72s` | `linear` | Slide headings (`h1`–`h6`) |
| `write` | HTML text: letter-by-letter across wrapped lines with soft ink feather (no caret); MathJax/SVG: left-to-right vector clip sweep | `0.45s` | `linear` | Handwritten `Caveat` subtitles (`section.lead h2`), formulas, `formula-row`s |
| `recess-write` | Vertical cutout opens from center over stationary `paper.jpg` with depth shading, followed by letter-by-letter handwritten ink reveal (no caret) | `1.45s` | `linear` | Handwritten paper `quote` blockquotes |
| `draw` | Traces SVG strokes (`pathLength="1"`) and fades fill in near completion | `0.65s` | `smooth` | SVG arrows, connectors, outlines (`svg-part`) |
| `from-left` | Slides in from off-screen left with paper lift, slight tilt, and shadow | `0.68s` | `snappy` | Left post-its (`#i`, `#a`, `#s`), list items |
| `from-right` | Slides in from off-screen right with paper lift, slight tilt, and shadow | `0.68s` | `snappy` | Right post-its (`#i-r`, `#a-r`, `#s-r`), `kbd` |
| `paper-open` | Hinges open from top edge (`perspective(900px) rotateX(-72deg → 0)`) | `0.58s` | `smooth` | `#card` index cards, centered post-its (`#-c`), `.math-resolution` |
| `unroll` | Unclips top-to-bottom while settling `-12px → 0` | `0.52s` | `smooth` | `list` containers, `table` containers |
| `power` | Unclips top-to-bottom while brightening `0.35 → 1` | `0.66s` | `smooth` | `code` / `.code-scroll` blocks, `#d` dark blocks |
| `split-settle` | Starts `bg-image` visible at `100%` full-screen (`scale: 1.04`) and closes to its Marp left/right split | `0.9s` | `snappy` | Cover or post-`stage`/`sheet`/`wipe`/`dissolve` split `bg-image` panels |

`easing` options: `smooth` (cubic in-out), `snappy` (fast-out ease), `spring` (Remotion spring physics), and `linear`.

### Highlight Kinds

| `kind` | Visual mark | Default color | Notes |
| --- | --- | --- | --- |
| `underline` | Organic curved pen stroke beneath target | `#d69500` | Great for slide headings and key phrases |
| `outline` | Rounded-corner box traced around target | `#0784ba` | Clean frame for cards, formulas, and table rows |
| `circle` | Hand-drawn elliptical loop around target | `#d69500` | Ideal for final results, post-its, and focal numbers |
| `bracket` | Curved vertical bracket along left edge | `#0784ba` | Subtle emphasis for list items and table rows |
| `marker` | Translucent highlighter sweep (`mix-blend-mode: multiply`) | `rgba(250, 204, 21, 0.42)` | Best on light slides; **avoid on dark `invert` slides** |
| `pulse` | Rhythmic scale bump (`+6%`) + soft glow | `rgba(214, 149, 0, 0.55)` | Calls attention to cards or buttons |
| `glow` | Soft animated `drop-shadow` halo | `#f59e0b` | Works well on `invert` slides, code blocks, and dark SVG nodes |
| `lift` | Brings target to foreground center (`1.25x`–`1.55x`) over other elements with 3D parallax `drop-shadow` + Z-layered radial backdrop | `rgb(18 28 38 / 0.42)` | Default highlight for `card` elements; automatically includes soft radial dimming (`dim: 0.25`) even without a separate `spotlight` |

### Interaction Rules & Pitfalls

- **Transition clearance**: wait `"+00:00.350"`–`"+00:00.600"` after an incoming `stage` or `morph` transition (or `"+00:00.200"`–`"+00:00.400"` after `sheet`) before revealing the first heading. Never `zoom`, `spotlight`, or `highlight` an element before its `reveal`.
- **`morph` vs. `split-settle`**: if the outgoing transition from the previous scene is `morph`, the side photo already morphs into place — do **not** attach `split-settle` to the incoming scene's `bg-image`.
- **Parent/child reveal rule**: content elements start `hidden` (`bg-image` starts visible). For `math-resolution`, `table`, and `svg`, reveal the parent container first, then reveal child items individually or via `stagger`. If a parent is revealed and its children have no own `reveal`, all children appear with the parent; if any child has its own `reveal`, it waits for its own timestamp.
- **Smooth `spotlight` morphing**: two consecutive `spotlight` actions glide their cutout smoothly only when both specify the **same number of targets** (e.g. `target: s2-card-1` → `target: s2-card-2`).
- **Pre-transition artifact cleanup**: active or `persist: true` highlights, spotlights, and typing carets automatically fade out right before an outgoing slide transition so they never linger into the next scene or disappear abruptly.

### When to use `lift` vs. `zoom`

Prefer bringing cards/surfaces to the viewer (`lift`) over moving the camera (`zoom`) whenever an item is self-contained and already legible. Reserve `zoom`/`pan` for dense or connected areas that need magnification or spatial context:

| Element / Goal | Recommended Emphasis |
| --- | --- |
| `#card` cards and `#i` / `#a` / `#s` post-its | `highlight` (`lift` default on cards, or explicit `kind: lift`) |
| Sequential tour across 2–4 cards | `lift` (keeps camera steady; avoids `zoom` → `resetView` shake) |
| Complex SVG diagrams / connected node | `zoom` + `spotlight` or `glow` |
| Dense `math-resolution` / small `formula-row` step | `zoom` (`scale: auto`) |
| Long code block, wide table, or fine image detail | `zoom` + `pan` |
| Multi-element spatial pairing (`target: [a, b]`) | `zoom` |
| Already-legible headline, phrase, or final number | `underline`, `circle`, `bracket`, or `marker` |

## Transitions

The video ignores the deck's `transition` directive and CSS animations, using its own transitions:

| Kind | Default duration | Motion |
| --- | --- | --- |
| `stage` | `1.1s` | Keeps the workspace `--ground` gradient stationary while side photos and content glide smoothly off and new elements enter on the same surface. |
| `morph` | `1.1s` | A side photo moves and resizes smoothly into its place on the next slide. |
| `sheet` | `0.7s` | The next slide slides in over the current one like a sheet of paper, while the current one recedes. |
| `wipe` | `0.6s` | A blue edge sweeps across and uncovers the next slide. |
| `dissolve` | `0.4s` | The next slide fades in. |
| `none` | `0s` | Straight cut. |

Without a `transition` setting, the renderer uses `morph` when both slides have a side photo that fills its panel, and `stage` otherwise. Into or out of a photo scene, the default is a `0.6s` `dissolve`.

## Export (Explicit request only)

Never generate `.mp4` files automatically or during tests. Run `render` only when the user explicitly requests an MP4 export:

```sh
node "$skill_dir/scripts/video.mjs" render scratch/nobeamer-video/bhaskara/bhaskara.video.yaml --output "$HOME/Videos/bhaskara.mp4"
```

Export uses Chrome or Chromium already available on `PATH`, or `--browser-executable /path/to/chrome`.
