# Marp-to-video workflow

Marp renders the original deck with the nobeamer theme. The renderer interprets the agent-authored `.marp.mdx` recipe and animates the indicated HTML and SVG elements.

## Dependencies

Use Node.js 22. The script looks for an npm-installed `remotion` command on `PATH` and loads the other dependencies from the same npm environment. Check with `command -v remotion`. The required packages and versions are listed in [package.json](../scripts/package.json).

If the command or its companion packages are missing, the **user** can install the declared dependencies outside the deck repository. From the nobeamer checkout:

```sh
skill_dir="$PWD/.agents/skills/marp-video-direction"
deps="${XDG_DATA_HOME:-$HOME/.local/share}/nobeamer-video/dependencies"
mkdir -p "$deps"
cp "$skill_dir/scripts/package.json" "$skill_dir/scripts/package-lock.json" "$deps/"
npm ci --omit=dev --prefix "$deps"
export PATH="$deps/node_modules/.bin:$PATH"
command -v remotion
```

To only check recipes, add `--omit=optional` to `npm ci`. It skips Remotion and its companions. `check` uses the environment of the `remotion` command when it is on `PATH`, and otherwise looks in the directory above, so it needs no `PATH` change.

To reuse an existing npm installation, add its `node_modules/.bin` directory to `PATH`. The project's `nobeamer.css` and `nb_img/` take precedence. When the skill runs from the nobeamer source checkout, it can also use that checkout's theme files. [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/) · [Remotion packages](https://www.remotion.dev/docs/brownfield)

## Check

```sh
node "$skill_dir/scripts/video.mjs" check scratch/nobeamer-video/bhaskara/bhaskara.marp.mdx
```

The command reports the first invalid tag, time, slide, selector, or missing asset, or else the number of scenes and the total length. It writes nothing. It does not show how the video looks, so use the preview for that.

## Preview

Ask the agent to read the original deck and write a recipe in `scratch/nobeamer-video/<job>/<deck>.marp.mdx`. For a deck at the project root, use `../../../deck.marp.md` as the recipe's source. Keep `scratch/` ignored by Git. From the deck project, run the script in the skill folder using its absolute path:

```sh
node "$skill_dir/scripts/video.mjs" preview scratch/nobeamer-video/bhaskara/bhaskara.marp.mdx
```

The command uses the local Bhaskara recipe as an example. In a clean checkout, the agent authors a recipe from the deck. Each session keeps its generated files, caches, and temporary files in its own `build/` directory beside the recipe. Keep the recipe to resume editing, and regenerate the build files as needed.

Open the URL printed in the terminal and select **MarpVideo**. Saving the recipe, deck, theme, or a local asset updates the preview. If the recipe becomes invalid, the terminal reports the error and Studio keeps the latest valid version. Use `--port` to preview different jobs simultaneously. [Remotion Studio documentation](https://www.remotion.dev/docs/cli/studio)

## Recipe tags

| Tag | Purpose |
| --- | --- |
| `Deck` | Sets the `source` deck and optional `narration`. Both paths are relative to the recipe. |
| `Scene` | Sets the slide heading ID or numeric ID, plus a `duration` or an `end`. Scenes are contiguous and start at zero, so `start` is optional. |
| `Target` | Associates a recipe `id` with a CSS `selector` that matches one element on the slide. |
| `Cue` | Names a time inside the scene and adds a marker in Studio. |
| `Reveal` | Plays the element's nobeamer preset. Supply `effect` to override it. |
| `Accent` | Draws a temporary `underline` or `outline` around an element. |
| `Focus`, `ResetView` | Zoom to an element or return to the original framing. |
| `Transition` | Overrides the transition into the following scene with `sheet`, `morph`, `wipe`, `dissolve`, or `none`. |

Use `MM:SS.mmm` for times. Actions and cues accept a time counted from the start of the video (`00:12.500`) or, with a leading `+`, from the start of their scene (`+00:01.500`). With `duration` and `+` times, you can lengthen, insert, or remove a scene without retiming the rest:

```mdx
<Scene slide="example-slide" duration="00:05.000">
  <Target id="detail" selector="blockquote" />
  <Reveal target="detail" at="+00:01.000" />
</Scene>
```

Actions also accept a named cue through `on`. Use verified cue times with recorded audio. For individual calculation lines, target separate MathJax SVG groups such as `.math-resolution [data-mml-node="mtr"]`. Use local media for reproducible previews.

Titles type in and formulas reveal from left to right. Side-attached notes enter with the paper, text, and shadow moving together. Cards, centered notes, and calculation blocks open from the top. Lists and tables reveal from top to bottom, and code brightens on entry. Set a tag as a separate target to time its entrance independently of its card.

## Transitions

The video has its own transitions. It ignores the deck's `transition` directive, which belongs to the HTML presentation, and turns off the theme's CSS animations.

| Kind | Motion |
| --- | --- |
| `sheet` | The next slide slides in over the current one like a sheet of paper, while the current one recedes. |
| `morph` | A side photo moves and resizes into its place on the next slide. |
| `wipe` | A blue edge sweeps across and uncovers the next slide. |
| `dissolve` | The next slide fades in. |
| `none` | Straight cut. |

Without a `Transition` tag, the renderer uses `morph` when at least one of the two slides has a side photo that fills its panel, and `sheet` otherwise. Photos with a set size or `fit`, and `invert`, `accent`, `grid`, or `tiles` slides, cannot morph, so they use `sheet` even when the recipe asks for `morph`. Consecutive scenes of the same slide continue without a transition.

## Export

Give the script the same recipe and choose an MP4 path in an existing directory. An explicit `--output` may point outside the deck project. The render is prepared inside `build/`, then the finished MP4 is copied to the chosen destination.

```sh
node "$skill_dir/scripts/video.mjs" render scratch/nobeamer-video/bhaskara/bhaskara.marp.mdx --output "$HOME/Videos/bhaskara.mp4"
```

Export uses Chrome or Chromium already available on `PATH`. To use a browser installed elsewhere, pass `--browser-executable /path/to/chrome`. Install or make a browser available before exporting.
