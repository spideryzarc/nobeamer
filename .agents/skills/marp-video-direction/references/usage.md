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
node "$skill_dir/scripts/video.mjs" inspect bhaskara.marp.md --out scratch/nobeamer-video/bhaskara/elements.yaml
```

Generates a YAML (or `--format json`) inventory of every slide (`index`, `id`, `numericId`, `title`, `classes`) and every identified element (`id`, `kind`, `parent`, `children`, `defaultEffect`, `text`):
- `bg-image`: split background `figure` (`sN-bg-1`, initially visible)
- `heading`: `h1`–`h6` outside blockquotes (`sN-heading-1`)
- `paragraph`: body paragraphs (`sN-p-1`)
- `caption`: paragraphs with `[](#cap)` (`sN-caption-1`)
- `formula`: standalone display math (`sN-formula-1`)
- `math-resolution` and child `formula-row`s (`sN-math-1`, `sN-math-1-row-1`, ...)
- `list` and child `list-item`s (`sN-list-1`, `sN-list-1-item-1`, ...)
- `table` and child `table-row`s (`sN-table-1`, `sN-table-1-row-1`, ...)
- `code`: `pre` or `.code-scroll` (`sN-code-1`)
- `card` and child `card-tag`, `postit`, `alert`, `success`, `dark-block`, `quote` (`sN-card-1`, `sN-card-1-tag`, `sN-postit-1`, ...)
- `image`: inline/standalone images excluding `![split]()` (`sN-image-1`)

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
| `scenes[].slide` | Marp heading ID or numeric slide ID. |
| `scenes[].duration` / `end` | Required (mutually exclusive). Scenes are contiguous from `00:00.000`, so `start` is optional. |
| `scenes[].initialVisibility` | `hidden` (default: content starts hidden) or `visible`. |
| `scenes[].transition` | Optional outgoing transition: `sheet`, `morph`, `wipe`, `dissolve`, `none`, or `{ kind, duration }`. |
| `scenes[].cues` | Optional map `cueId: "MM:SS.mmm"` (or `"+MM:SS.mmm"`), adding markers in Studio. |
| `scenes[].customTargets` | Optional escape-hatch map `customId: "CSS selector"` for sub-elements not in `elements.yaml`. |
| `scenes[].actions` | List of timeline actions. |

### Action Families

| `type` | Parameters | Behavior |
| --- | --- | --- |
| `reveal` | `target` (`str \| str[]`), `at`/`on`, `effect` (`auto \| fade \| rise \| drop \| zoom-in \| write \| pop \| type \| from-left \| from-right \| unroll \| power \| paper-open \| split-settle`), `duration`, `easing` (`smooth \| snappy \| spring \| linear`), `stagger` | Reveals element(s) with nobeamer or chosen animation (`split-settle` animates split `bg-image` panels from 100% full-screen to their target left/right split). |
| `hide` | `target` (`str \| str[]`), `at`/`on`, `effect` (default `fade`), `duration`, `easing`, `stagger` | Animates element(s) back to hidden. |
| `zoom` | `target` (`str \| str[]`), `at`/`on`, `scale` (number or `auto`), `padding`, `duration`, `easing` | Smoothly zooms camera onto the bounding box of target(s), clamped inside slide bounds. |
| `pan` | `x` (0–100), `y` (0–100), `scale` (optional), `at`/`on`, `duration`, `easing` | Moves camera viewport to percentage coordinates, clamped inside slide bounds. |
| `resetView` | `at`/`on`, `duration`, `easing` | Returns camera to wide framing (`scale: 1`). |
| `highlight` | `target` (`str \| str[]`), `at`/`on`, `kind` (`underline \| outline \| circle \| bracket \| marker \| pulse \| glow`), `color`, `duration`, `persist`, `stagger` | Draws animated emphasis or pulses/glows element(s). |
| `clearHighlight` | `target` (optional `str \| str[]`), `at`/`on`, `duration`, `stagger` | Fades out persistent (or active) highlights. |
| `spotlight` | `target` (`str \| str[]`), `at`/`on`, `dim` (0–0.95), `padding`, `radius`, `softness` (blur px, default `3`), `duration` | Dims the rest of the slide with feathered cutouts that morph smoothly across consecutive spotlights. |
| `clearSpotlight` | `at`/`on`, `duration` | Restores full slide brightness. |
| `transform` | `target` (`str \| str[]`), `at`/`on`, `dx`, `dy`, `scale`, `rotate`, `duration`, `easing`, `stagger` | Translates, scales, or rotates element(s). |
| `resetTransform` | `target` (`str \| str[]`), `at`/`on`, `duration`, `easing`, `stagger` | Returns element(s) to original layout position. |

Use `MM:SS.mmm` for video-wide timestamps or `+MM:SS.mmm` relative to scene start.

## Transitions

The video ignores the deck's `transition` directive and CSS animations, using its own transitions:

| Kind | Motion |
| --- | --- |
| `sheet` | The next slide slides in over the current one like a sheet of paper, while the current one recedes. |
| `morph` | A side photo moves and resizes into its place on the next slide. |
| `wipe` | A blue edge sweeps across and uncovers the next slide. |
| `dissolve` | The next slide fades in. |
| `none` | Straight cut. |

Without a `transition` setting, the renderer uses `morph` when at least one of the two slides has a side photo that fills its panel, and `sheet` otherwise.

## Export (Explicit request only)

Never generate `.mp4` files automatically or during tests. Run `render` only when the user explicitly requests an MP4 export:

```sh
node "$skill_dir/scripts/video.mjs" render scratch/nobeamer-video/bhaskara/bhaskara.video.yaml --output "$HOME/Videos/bhaskara.mp4"
```

Export uses Chrome or Chromium already available on `PATH`, or `--browser-executable /path/to/chrome`.
