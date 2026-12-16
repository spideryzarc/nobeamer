---
name: marp-video-direction
description: Author declarative .marp.mdx video direction from a nobeamer Marp deck. Use for timing, element reveals, transitions, optional narration cues, and reviewing or exporting the resulting Remotion composition.
---

# Direct a video from a Marp deck

1. Read the original `.marp.md` directly, along with any supplied narration or timed transcript. Keep the deck's wording, language, formulas, images, and theme in the original. Author the video direction yourself. Use the renderer to interpret and validate the direction you write.
2. Create or edit `scratch/nobeamer-video/<job>/<deck>.marp.mdx` in the deck project. Before writing, check that existing directories and file symlinks resolve inside the project. Ensure the project's existing ignore rules cover the recipe and edit `.gitignore` only when needed and when its target is inside the project. Set `Deck source` to the original deck, relative to the recipe. For a deck at the project root, use `../../../deck.marp.md`.
3. Write contiguous scenes from time zero. Identify each slide by its Marp heading ID or numeric slide ID. Give each target a CSS selector that resolves to one element on its slide. Sequence the events to support the explanation, revealing formulas, calculation rows, cards, and labels independently. Let `Reveal` use the theme preset unless the scene calls for an override. The renderer picks the slide transition. After a `morph`, time the next title to enter as the panel moves away.
4. Write times as `MM:SS.mmm`. Give a silent scene a `duration` and time its events from the scene start with a leading `+`, so a change to one scene leaves the others intact. When the user supplies audio, use absolute times, reference it in `Deck narration` and use `Cue` to name verified moments in the track. If only an untimed script is available, report proposed timings as provisional. For a silent video, omit the narration attribute and report the timings as provisional. Use the pacing of the on-screen content.
5. Run the script in `check` mode after each edit and correct the invalid targets and times it reports. Then run preview mode and look at the important beats in Studio. Save future edits in the recipe. Keep the recipe and all automatically generated files inside the deck project. Use render mode only when the user requests an export and provides a destination. Use a destination outside the project only if the user explicitly chooses it.

## Recipe format

```mdx
<Deck source="../../../deck.marp.md">
  <Scene slide="example-slide" duration="00:05.000">
    <Target id="detail" selector="blockquote" />
    <Cue id="detail-in" at="+00:01.000" />
    <Reveal target="detail" on="detail-in" />
  </Scene>
</Deck>
```

A scene takes exactly one of `duration` or `end`. Its `start` is optional and must match the end of the previous scene. `Reveal`, `Accent`, `Focus`, and `ResetView` take either `at` or `on`. `Accent` accepts `kind="underline"` or `"outline"`. `Transition` accepts `kind="sheet"`, `"morph"`, `"wipe"`, `"dissolve"`, or `"none"` and belongs to the outgoing scene. Without one, the renderer uses `morph` when a side photo can move between the two slides and `sheet` otherwise, so add the tag only to override that. The video has its own animations: ignore the deck's `transition` directive and the theme's CSS animations. A reveal can override its default with `type`, `write`, `from-left`, `from-right`, `paper-open`, `unroll`, `power`, `rise`, `pop`, or `fade`. For calculation rows, use individual MathJax SVG groups when present. Keep the recipe declarative with string attributes.

## Check, preview and export

Run [scripts/video.mjs](scripts/video.mjs) from the deck project. `check` validates the recipe, deck, selectors, and assets without Remotion, a browser, or generated files. Before preview or render, run `command -v remotion`. If the command, another npm dependency, or the export browser is missing, point the user to [Dependencies](references/usage.md#dependencies) and let them install or activate what they need. Keep package and browser installation in the user's hands.

```sh
skill_dir="/absolute/path/to/marp-video-direction"
node "$skill_dir/scripts/video.mjs" check scratch/nobeamer-video/job/deck.marp.mdx
node "$skill_dir/scripts/video.mjs" preview scratch/nobeamer-video/job/deck.marp.mdx
node "$skill_dir/scripts/video.mjs" render scratch/nobeamer-video/job/deck.marp.mdx --output /chosen/path/video.mp4
```
