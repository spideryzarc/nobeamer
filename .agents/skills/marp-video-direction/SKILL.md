---
name: marp-video-direction
description: Author declarative .marp.mdx video direction from a nobeamer Marp deck. Use for timing, element reveals, transitions, optional narration cues, and reviewing or exporting the resulting Remotion composition.
---

# Direct a video from a Marp deck

1. Read the original `.marp.md` directly, along with any supplied narration or timed transcript. Keep the deck's wording, language, formulas, images, and theme in the original. Author the video direction yourself. Use the renderer to interpret and validate the direction you write.
2. Create or edit `scratch/nobeamer-video/<job>/<deck>.marp.mdx` in the deck project. Before writing, check that existing directories and file symlinks resolve inside the project. Ensure the project's existing ignore rules cover the recipe and edit `.gitignore` only when needed and when its target is inside the project. Set `Deck source` to the original deck, relative to the recipe. For a deck at the project root, use `../../../deck.marp.md`.
3. Write contiguous scenes from time zero. Identify each slide by its Marp heading ID or numeric slide ID. Give each target a CSS selector that resolves to one element on its slide. Sequence the events to support the explanation, revealing formulas, calculation rows, cards, and labels independently. Let `Reveal` use the theme preset unless the scene calls for an override. Use `morph` between suitable photo panels and time the next title to enter as the panel moves away.
4. Use absolute times in `MM:SS.mmm`. When the user supplies audio, reference it in `Deck narration` and use `Cue` to name verified moments in the track. If only an untimed script is available, report proposed timings as provisional. For a silent video, omit the narration attribute and use the pacing of the on-screen content.
5. Run the script in preview mode. Correct invalid targets and times in the MDX, then check the important beats in Studio. Save future edits in the recipe. Keep the recipe and all automatically generated files inside the deck project. Use render mode only when the user requests an export and provides a destination. Use a destination outside the project only if the user explicitly chooses it.

## Recipe format

```mdx
<Deck source="../../../deck.marp.md">
  <Scene slide="example-slide" start="00:00.000" end="00:05.000">
    <Target id="detail" selector="blockquote" />
    <Cue id="detail-in" at="00:01.000" />
    <Reveal target="detail" on="detail-in" />
  </Scene>
</Deck>
```

`Reveal`, `Accent`, `Focus`, and `ResetView` take either `at` or `on`. `Accent` accepts `kind="underline"` or `"outline"`. `Transition` accepts `kind="morph"`, `"nobeamer"`, or `"wipe"` and belongs to the outgoing scene. A reveal can override its default with `type`, `write`, `from-left`, `from-right`, `paper-open`, `unroll`, `power`, `rise`, `pop`, or `fade`. For calculation rows, use individual MathJax SVG groups when present. Keep the recipe declarative with string attributes.

## Preview and export

Run [scripts/video.mjs](scripts/video.mjs) from the deck project. Check `command -v remotion` first. If the command, another npm dependency, or the export browser is missing, point the user to [Dependencies](references/usage.md#dependencies) and let them install or activate what they need. Keep package and browser installation in the user's hands.

```sh
skill_dir="/absolute/path/to/marp-video-direction"
node "$skill_dir/scripts/video.mjs" preview scratch/nobeamer-video/job/deck.marp.mdx
node "$skill_dir/scripts/video.mjs" render scratch/nobeamer-video/job/deck.marp.mdx --output /chosen/path/video.mp4
```
