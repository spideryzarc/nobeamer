import assert from 'node:assert/strict';
import {chmod, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {getDependencies} from '../dependencies.mjs';

const testDir = dirname(fileURLToPath(import.meta.url));
const skillRoot = resolve(testDir, '../..');
const repoRoot = resolve(skillRoot, '../../..');

let depsAvailable = true;
try {
  await getDependencies({remotion: false, project: repoRoot});
  const {loadPackage} = await import('../dependencies.mjs');
  await Promise.all(['yaml', '@marp-team/marp-core', 'cheerio'].map(loadPackage));
} catch {
  depsAvailable = false;
}

const skipReason = depsAvailable
  ? false
  : 'npm dependencies (yaml, @marp-team/marp-core, cheerio) are not installed';

test('nobeamer-motion.mjs exports animation catalogs and normalizes transitions', async () => {
  const {effects, highlightKinds, easings, transitionKinds, chooseTransition} = await import('../nobeamer-motion.mjs');
  assert.ok(effects.includes('paper-open'));
  assert.ok(effects.includes('recess-write'));
  assert.ok(effects.includes('drop'));
  assert.ok(effects.includes('zoom-in'));
  assert.ok(effects.includes('split-settle'));
  assert.ok(effects.includes('draw'));
  assert.deepEqual(highlightKinds, ['auto', 'underline', 'outline', 'circle', 'bracket', 'marker', 'pulse', 'glow', 'lift']);
  assert.deepEqual(easings, ['smooth', 'snappy', 'spring', 'linear']);
  assert.ok(transitionKinds.includes('stage'));
  assert.ok(transitionKinds.includes('morph'));
  assert.deepEqual(
    chooseTransition({slide: 'a', transition: {kind: 'wipe', duration: 0.9}, panel: null}, {slide: 'b', panel: null}),
    {kind: 'wipe', duration: 0.9},
  );
  assert.equal(
    chooseTransition({slide: 'a', transition: {kind: 'none'}, panel: null}, {slide: 'b', panel: null}),
    undefined,
  );
  assert.deepEqual(
    chooseTransition(
      {slide: 'a', transition: undefined, panel: {side: 'left', bounds: [0, 50], image: 'url(x)'}},
      {slide: 'b', panel: {side: null}},
    ),
    {kind: 'stage', duration: 1.1},
  );
  assert.deepEqual(
    chooseTransition(
      {slide: 'a', transition: undefined, panel: {side: 'left', bounds: [0, 50], image: 'url(x)'}},
      {slide: 'b', panel: {side: 'right', bounds: [60, 100], image: 'url(y)'}},
    ),
    {kind: 'morph', duration: 1.1},
  );
});

test('dependencies.mjs prefers project scratch/nobeamer-video/dependencies', async () => {
  const {execFile} = await import('node:child_process');
  const {promisify} = await import('node:util');
  const execFileAsync = promisify(execFile);
  const tempProject = await mkdtemp(resolve(repoRoot, 'scratch/.test-deps-'));
  try {
    const modulesDir = resolve(tempProject, 'scratch/nobeamer-video/dependencies/node_modules');
    const binDir = resolve(modulesDir, '.bin');
    await mkdir(binDir, {recursive: true});
    const fakeBin = resolve(binDir, 'remotion');
    await writeFile(fakeBin, '#!/bin/sh\nexit 0\n');
    await chmod(fakeBin, 0o755);

    const depUrl = new URL('../dependencies.mjs', import.meta.url).href;
    const {stdout} = await execFileAsync(process.execPath, [
      '--input-type=module',
      '-e',
      `import {getDependencies} from ${JSON.stringify(depUrl)}; const res = await getDependencies({remotion: true, project: ${JSON.stringify(tempProject)}}); console.log(JSON.stringify({cli: res.cli, modules: res.modules}));`,
    ]);
    const parsed = JSON.parse(stdout.trim());
    assert.equal(parsed.cli, fakeBin);
    assert.equal(parsed.modules, modulesDir);
  } finally {
    await rm(tempProject, {recursive: true, force: true});
  }
});

test('direction.mjs parses valid YAML timeline with all 5 animation families and stagger', {skip: skipReason}, async () => {
  const {readDirection} = await import('../direction.mjs');
  const yaml = `
source: ../../../examples/bhaskara.marp.md
fps: 30
scenes:
  - slide: the-quadratic-formula
    duration: "00:05.000"
    transition:
      kind: morph
      duration: 0.8
    cues:
      intro: "+00:00.500"
    actions:
      - type: reveal
        target: [s1-heading-1, s1-heading-2]
        on: intro
        effect: drop
        easing: spring
        stagger: 0.5
      - type: hide
        target: s1-heading-2
        at: "+00:03.500"
        effect: zoom-in
        easing: snappy
  - slide: example-calculation
    duration: "00:08.000"
    initialVisibility: hidden
    actions:
      - type: reveal
        target: s5-math-1
        at: "+00:00.200"
      - type: reveal
        target: [s5-math-1-row-1, s5-math-1-row-2, s5-math-1-row-3]
        at: "+00:01.000"
        effect: write
        stagger: 1.0
      - type: zoom
        target: [s5-math-1-row-1, s5-math-1-row-2]
        at: "+00:01.000"
        scale: auto
        padding: 40
      - type: pan
        x: 55
        y: 45
        scale: 1.3
        at: "+00:02.500"
      - type: highlight
        target: s5-math-1-row-3
        at: "+00:03.500"
        kind: circle
        color: "#fde047"
        persist: true
      - type: highlight
        target: s5-math-1-row-2
        at: "+00:03.800"
        kind: bracket
      - type: clearHighlight
        target: s5-math-1-row-3
        at: "+00:06.000"
      - type: spotlight
        target: s5-success-1
        at: "+00:04.500"
        dim: 0.6
        softness: 4
      - type: clearSpotlight
        at: "+00:06.500"
      - type: transform
        target: s5-success-1
        at: "+00:04.500"
        dx: 12
        dy: -8
        scale: 1.05
        rotate: -2
      - type: resetTransform
        target: s5-success-1
        at: "+00:06.500"
      - type: resetView
        at: "+00:07.000"
`;
  const parsed = readDirection(yaml);
  assert.equal(parsed.fps, 30);
  assert.equal(parsed.scenes.length, 2);
  assert.equal(parsed.scenes[0].initialVisibility, 'hidden');
  assert.deepEqual(parsed.scenes[0].transition, {kind: 'morph', duration: 0.8});
  assert.equal(parsed.scenes[0].actions[0].target, 's1-heading-1');
  assert.equal(parsed.scenes[0].actions[0].easing, 'spring');
  assert.equal(parsed.scenes[0].actions[0].frame, 15);
  assert.equal(parsed.scenes[0].actions[1].target, 's1-heading-2');
  assert.equal(parsed.scenes[0].actions[1].frame, 30);
  assert.equal(parsed.scenes[1].actions.filter((a) => a.type === 'reveal').length, 4);
  assert.equal(parsed.scenes[1].actions.find((a) => a.type === 'zoom').targets.length, 2);
  assert.equal(parsed.scenes[1].actions.find((a) => a.type === 'spotlight').softness, 4);
});

test('direction.mjs rejects invalid schemas, actions, cues, easings, and transitions', {skip: skipReason}, async () => {
  const {readDirection} = await import('../direction.mjs');
  assert.throws(() => readDirection('source: deck.marp.md\nscenes:\n  - slide: "1"\n    duration: "00:03.000"\n    actions:\n      - type: unknownAnim\n        target: a\n        at: "+00:01.000"'), /unknown action type/);
  assert.throws(() => readDirection('source: deck.marp.md\nscenes:\n  - slide: "1"\n    duration: "00:03.000"\n    actions:\n      - type: highlight\n        target: a\n        at: "+00:01.000"\n        kind: rainbow'), /unknown highlight kind/);
  assert.throws(() => readDirection('source: deck.marp.md\nscenes:\n  - slide: "1"\n    duration: "00:03.000"\n    actions:\n      - type: reveal\n        target: a\n        at: "+00:01.000"\n        easing: bounce'), /unknown easing/);
  assert.throws(() => readDirection('source: deck.marp.md\nscenes:\n  - slide: "1"\n    duration: "00:03.000"\n    transition: sheet'), /following scene/);
  assert.throws(() => readDirection('source: deck.marp.md\nscenes:\n  - slide: "1"\n    duration: "00:03.000"\n    cues:\n      late: "+00:03.500"'), /outside slide/);
});

test('call recipes resolve scene-relative changes and assets and reject invalid windows', {skip: skipReason}, async () => {
  const [{readDirection}, {prepareDeck}] = await Promise.all([import('../direction.mjs'), import('../prepare.mjs')]);
  const tempJob = await mkdtemp(resolve(repoRoot, 'scratch/.test-calls-'));
  const yaml = `
source: ../../examples/dispersion.marp.md
participants:
  jori: {name: Jori, portrait: ./portrait.png, avatar: ./avatar.png}
  laomedeia: {name: Laomedeia, portrait: ./portrait.png, avatar: ./avatar.png}
scenes:
  - slide: 1
    duration: "00:10.000"
  - slide: 4
    duration: "00:08.000"
    cues:
      check-in: "00:11.000"
      reply: "+00:03.000"
    calls:
      - from: check-in
        to: "+00:06.000"
        participants: [jori, laomedeia]
        changes:
          - {at: check-in, speaker: jori, cameraOff: [jori, laomedeia]}
          - {at: reply, speaker: laomedeia, cameraOff: [jori]}
          - {at: "+00:04.500", speaker: null}
        clips:
          - {participant: laomedeia, file: ./reply.webm, from: reply, to: "+00:04.500", offset: "00:00.250"}
`;
  try {
    const parsed = readDirection(yaml);
    const [call] = parsed.scenes[1].calls;
    // math-verified: at 30 fps timestamps relative to scene 2 give call [30,180), clip [90,135), and offset 8.
    assert.deepEqual([call.start, call.end], [30, 180]);
    assert.deepEqual(call.changes.map(({speaker}) => speaker), ['jori', 'laomedeia', null]);
    assert.deepEqual(call.clips.map(({start, end, trimBefore}) => [start, end, trimBefore]), [[90, 135, 8]]);
    assert.throws(() => readDirection(yaml.replace('[jori, laomedeia]', '[jori, jori]')), /two distinct participant IDs/);
    assert.throws(() => readDirection(yaml.replace('speaker: jori', 'speaker: unknown')), /unknown speaker/);
    assert.throws(() => readDirection(yaml.replace('to: "+00:06.000"', 'to: "+00:02.000"')), /falls outside the call/);
    assert.throws(() => readDirection(yaml.replace('slide: 4', 'image: test.jpg')), /Unknown property "calls" in photo scene/);
    assert.throws(() => readDirection(yaml + '          - {participant: laomedeia, file: ./another.webm, from: reply, to: "+00:04.500"}\n'),
      /overlapping clips/);

    const directionPath = resolve(tempJob, 'test.video.yaml');
    const avatarPath = resolve(repoRoot, '.agents/skills/marp-video-direction/assets/avatars/jori.png');
    await Promise.all([
      writeFile(directionPath, yaml),
      writeFile(resolve(tempJob, 'portrait.png'), await readFile(avatarPath)),
      writeFile(resolve(tempJob, 'avatar.png'), 'avatar fixture'),
      writeFile(resolve(tempJob, 'reply.webm'), 'clip fixture'),
      mkdir(resolve(tempJob, 'src')),
    ]);
    const tracked = new Set();
    await prepareDeck({directionPath, project: repoRoot, build: tempJob}, asset => tracked.add(asset));
    const {scenes, audio} = JSON.parse(await readFile(resolve(tempJob, 'src/prepared.json'), 'utf8'));
    assert.equal(scenes[0].calls, undefined);
    assert.equal(audio, null);
    const prepared = scenes[1].calls[0];
    assert.ok(scenes[1].assets.includes(prepared.participants[0].portrait));
    assert.ok(scenes[1].assets.includes(prepared.participants[0].avatar));
    assert.ok(!scenes[1].assets.includes(prepared.clips[0].asset));
    assert.ok(tracked.has(resolve(tempJob, 'reply.webm')));
    const linkedClip = resolve(tempJob, 'public/deck-assets', prepared.clips[0].asset);
    assert.equal(await readFile(linkedClip, 'utf8'), 'clip fixture');
  } finally {
    await rm(tempJob, {recursive: true, force: true});
  }
});

test('inspectDeck decomposes bhaskara.marp.md and demo.marp.md into semantic IDs', {skip: skipReason}, async () => {
  const {inspectDeck} = await import('../prepare.mjs');
  const bhaskara = await inspectDeck({
    markdownPath: resolve(repoRoot, 'examples/bhaskara.marp.md'),
    project: repoRoot,
  });
  assert.equal(bhaskara.slides.length, 7);
  const slide1 = bhaskara.slides[0];
  assert.equal(slide1.elements.find((e) => e.id === 's1-bg-1')?.defaultEffect, 'split-settle');
  assert.equal(slide1.elements.find((e) => e.id === 's1-heading-2')?.defaultEffect, 'write');

  const slide2 = bhaskara.slides[1];
  assert.equal(slide2.id, 'the-formula');
  assert.ok(slide2.elements.some((e) => e.id === 's2-bg-1' && e.kind === 'bg-image'));
  assert.ok(slide2.elements.some((e) => e.id === 's2-heading-1' && e.kind === 'heading'));
  assert.ok(slide2.elements.some((e) => e.id === 's2-formula-1' && e.kind === 'formula'));
  assert.ok(slide2.elements.some((e) => e.id === 's2-postit-1' && e.kind === 'postit'));

  const slide4 = bhaskara.slides[3];
  const mathItem = slide4.elements.find((e) => e.id === 's4-list-1-item-1');
  assert.equal(mathItem?.text, '[math]');

  const slide5 = bhaskara.slides[4];
  assert.equal(slide5.id, 'example-calculation');
  const math = slide5.elements.find((e) => e.kind === 'math-resolution');
  assert.ok(math);
  assert.equal(math.children.length, 3);
  assert.deepEqual(math.children, ['s5-math-1-row-1', 's5-math-1-row-2', 's5-math-1-row-3']);
  assert.ok(slide5.elements.some((e) => e.kind === 'success'));

  const demo = await inspectDeck({
    markdownPath: resolve(repoRoot, 'examples/demo.marp.md'),
    project: repoRoot,
  });
  const allKinds = new Set(demo.slides.flatMap((s) => s.elements.map((e) => e.kind)));
  for (const expected of ['bg-image', 'heading', 'paragraph', 'card', 'card-tag', 'list', 'list-item', 'table', 'table-row', 'caption', 'code', 'postit', 'alert', 'success', 'dark-block']) {
    assert.ok(allKinds.has(expected), `Expected kind "${expected}" in demo.marp.md`);
  }
  const allTexts = demo.slides.flatMap((s) => s.elements.map((e) => e.text));
  assert.ok(!allTexts.some((t) => t === 'split'), 'split marker must not be registered');
});

test('quote blockquotes default to recess-write without data-video-paper', {skip: skipReason}, async () => {
  const {inspectDeck, prepareDeck} = await import('../prepare.mjs');
  const tempJob = await mkdtemp(resolve(repoRoot, 'scratch/.test-quote-recess-'));
  try {
    const deckFile = resolve(tempJob, 'deck.marp.md');
    await writeFile(deckFile, `---
marp: true
theme: nobeamer
---

# Quote Slide

> Handwritten note behind the gradient.
`);
    const manifest = await inspectDeck({markdownPath: deckFile, project: repoRoot});
    const quoteEl = manifest.slides[0].elements.find((e) => e.kind === 'quote');
    assert.ok(quoteEl);
    assert.equal(quoteEl.defaultEffect, 'recess-write');

    const yamlFile = resolve(tempJob, 'deck.video.yaml');
    await writeFile(yamlFile, `
source: ./deck.marp.md
scenes:
  - slide: quote-slide
    duration: "00:04.000"
    actions:
      - type: reveal
        target: ${quoteEl.id}
        at: "+00:00.500"
`);
    const buildDir = resolve(tempJob, 'build');
    await mkdir(resolve(buildDir, 'src'), {recursive: true});
    await prepareDeck({directionPath: yamlFile, project: repoRoot, build: buildDir});
    const prepared = JSON.parse(await readFile(resolve(buildDir, 'src/prepared.json'), 'utf8'));
    assert.equal(prepared.scenes[0].actions[0].effect, 'recess-write');
    assert.doesNotMatch(prepared.scenes[0].markup, /data-el-kind="quote"[^>]*data-video-paper|data-video-paper[^>]*data-el-kind="quote"/);
  } finally {
    await rm(tempJob, {recursive: true, force: true});
  }
});

test('photo scenes open the video with images from outside the deck', {skip: skipReason}, async () => {
  const {readDirection} = await import('../direction.mjs');
  const {prepareDeck} = await import('../prepare.mjs');
  const photo = (extra) => `source: deck.marp.md\nscenes:\n  - image: a.jpg\n    duration: "00:03.000"\n${extra}`;
  assert.throws(() => readDirection(photo('    slide: "1"')), /Unknown property "slide" in photo scene/);
  assert.throws(() => readDirection(photo('    focus: [50, 120]')), /"focus" must be <= 100/);

  const tempJob = await mkdtemp(resolve(repoRoot, 'scratch/.test-photo-'));
  try {
    const recipe = resolve(tempJob, 'intro.video.yaml');
    const scenes = (target) => `
source: ../../examples/bhaskara.marp.md
scenes:
  - image: ../../examples/images/light_desk.jpg
    focus: [70, 40]
    duration: "00:03.000"
  - image: ../../examples/images/parabola_arch.png
    duration: "00:02.000"
    transition: wipe
    actions:
      - type: zoom
        target: ${target}
        at: "+00:00.500"
  - slide: the-quadratic-formula
    duration: "00:03.000"
`;
    await writeFile(recipe, scenes('photo'));
    const build = resolve(tempJob, 'build');
    await mkdir(resolve(build, 'src'), {recursive: true});
    await prepareDeck({directionPath: recipe, project: repoRoot, build});
    const {scenes: [first, second, slide]} = JSON.parse(await readFile(resolve(build, 'src/prepared.json'), 'utf8'));
    assert.deepEqual(first.transition, {kind: 'dissolve', duration: 0.6});
    // math-verified: a 3 s scene plus 1 s of overlap gives a 4 s push-in.
    assert.deepEqual(first.actions, [
      {type: 'pan', frame: 0, x: 70, y: 40, scale: 1.1, duration: 4, easing: 'linear'},
    ]);
    assert.match(first.markup, /data-el-id="photo"[^>]*background-position:70% 40%/);
    assert.deepEqual(second.actions.map(({type}) => type), ['zoom'], 'own camera replaces the push-in');
    assert.equal(second.transition.kind, 'wipe');
    assert.equal(slide.photo, undefined);

    await writeFile(recipe, scenes('s1-heading-1'));
    await assert.rejects(prepareDeck({directionPath: recipe, project: repoRoot}), /Unknown target "s1-heading-1" on photo/);
  } finally {
    await rm(tempJob, {recursive: true, force: true});
  }
});

test('prepareDeck validates YAML recipe against decomposed IDs without rendering', {skip: skipReason}, async () => {
  const {prepareDeck} = await import('../prepare.mjs');
  const tempJob = await mkdtemp(resolve(repoRoot, 'scratch/.test-job-'));
  try {
    const validFile = resolve(tempJob, 'bhaskara.video.yaml');
    await writeFile(validFile, `
source: ../../examples/bhaskara.marp.md
scenes:
  - slide: the-quadratic-formula
    duration: "00:03.000"
    actions:
      - type: reveal
        target: [s1-heading-1, s1-heading-2]
        at: "+00:00.200"
        stagger: 0.4
  - slide: example-calculation
    duration: "00:05.000"
    actions:
      - type: reveal
        target: s5-math-1
        at: "+00:00.200"
      - type: reveal
        target: [s5-math-1-row-1, s5-math-1-row-2, s5-math-1-row-3]
        at: "+00:00.800"
        stagger: 0.8
      - type: zoom
        target: s5-math-1-row-2
        at: "+00:01.600"
        scale: auto
      - type: highlight
        target: s5-math-1-row-3
        at: "+00:02.400"
        kind: glow
      - type: spotlight
        target: s5-success-1
        at: "+00:03.200"
      - type: transform
        target: s5-success-1
        at: "+00:03.200"
        dy: -10
      - type: resetView
        at: "+00:04.200"
`);
    const buildDir = resolve(tempJob, 'build');
    await mkdir(resolve(buildDir, 'src'), {recursive: true});
    const summary = await prepareDeck({directionPath: validFile, project: repoRoot, build: buildDir});
    assert.equal(summary.scenes, 2);
    assert.equal(summary.frames, 240);
    const prepared = JSON.parse(await readFile(resolve(buildDir, 'src/prepared.json'), 'utf8'));
    assert.match(prepared.scenes[0].panel?.image ?? '', /^url\("__MARPV_ASSETS__\//);

    const badFile = resolve(tempJob, 'bad.video.yaml');
    await writeFile(badFile, `
source: ../../examples/bhaskara.marp.md
scenes:
  - slide: the-quadratic-formula
    duration: "00:02.000"
    actions:
      - type: reveal
        target: s1-nonexistent-99
        at: "+00:00.200"
`);
    await assert.rejects(
      () => prepareDeck({directionPath: badFile, project: repoRoot}),
      /Unknown target "s1-nonexistent-99"/,
    );
  } finally {
    await rm(tempJob, {recursive: true, force: true});
  }
});

test('prepareDeck and inspectDeck inline external SVGs, prefix defs IDs, and decompose svg-parts', {skip: skipReason}, async () => {
  const {inspectDeck, prepareDeck} = await import('../prepare.mjs');
  const tempJob = await mkdtemp(resolve(repoRoot, 'scratch/.test-svg-'));
  try {
    const svgFile = resolve(tempJob, 'diagram.svg');
    await writeFile(svgFile, `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200">
  <defs>
    <marker id="tip" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
      <polygon points="0 0, 8 3, 0 6" fill="#0784ba" />
    </marker>
  </defs>
  <g id="node-a">
    <rect x="10" y="50" width="100" height="60" rx="8" fill="#fffdf6" stroke="#204458" />
    <text x="60" y="85">Alpha</text>
  </g>
  <path id="link-ab" d="M 110 80 L 240 80" fill="none" stroke="#0784ba" marker-end="url(#tip)" />
  <g id="node-b">
    <rect x="250" y="50" width="100" height="60" rx="8" fill="#204458" />
    <text x="300" y="85">Beta</text>
  </g>
</svg>`);
    const deckFile = resolve(tempJob, 'deck.marp.md');
    await writeFile(deckFile, `---
marp: true
theme: nobeamer
---

# Diagram Slide

![Architecture](./diagram.svg)
`);
    const manifest = await inspectDeck({markdownPath: deckFile, project: repoRoot});
    const slide = manifest.slides[0];
    const svgEl = slide.elements.find((e) => e.kind === 'svg');
    assert.ok(svgEl);
    assert.deepEqual(svgEl.children, ['s1-svg-1-node-a', 's1-svg-1-link-ab', 's1-svg-1-node-b']);
    assert.equal(slide.elements.find((e) => e.id === 's1-svg-1-node-a')?.defaultEffect, 'pop');
    assert.equal(slide.elements.find((e) => e.id === 's1-svg-1-link-ab')?.defaultEffect, 'draw');

    const yamlFile = resolve(tempJob, 'deck.video.yaml');
    await writeFile(yamlFile, `
source: ./deck.marp.md
scenes:
  - slide: diagram-slide
    duration: "00:04.000"
    actions:
      - type: reveal
        target: s1-svg-1
        at: "+00:00.100"
      - type: reveal
        target: s1-svg-1-node-a
        at: "+00:00.400"
      - type: reveal
        target: s1-svg-1-link-ab
        at: "+00:01.000"
      - type: reveal
        target: s1-svg-1-node-b
        at: "+00:01.800"
`);
    const buildDir = resolve(tempJob, 'build');
    await mkdir(resolve(buildDir, 'src'), {recursive: true});
    await prepareDeck({directionPath: yamlFile, project: repoRoot, build: buildDir});
    const prepared = JSON.parse(await readFile(resolve(buildDir, 'src/prepared.json'), 'utf8'));
    const markup = prepared.scenes[0].markup;
    assert.match(markup, /id="s1-svg1-tip"/);
    assert.match(markup, /url\(#s1-svg1-tip\)/);
    assert.match(markup, /data-el-id="s1-svg-1-link-ab"/);
  } finally {
    await rm(tempJob, {recursive: true, force: true});
  }
});

test('dispersion scenes expose formula steps, table cells, and SVG background parts', {skip: skipReason}, async () => {
  const {inspectDeck, prepareDeck} = await import('../prepare.mjs');
  const tempJob = await mkdtemp(resolve(repoRoot, 'scratch/.test-dispersion-'));
  try {
    const markdownPath = resolve(repoRoot, 'examples/dispersion.marp.md');
    const {slides} = await inspectDeck({markdownPath, project: repoRoot});
    for (const index of [4, 7]) {
      const part = slides[index - 1].elements.find(({kind}) => kind === 'svg-part');
      assert.equal(part?.parent, `s${index}-bg-1`);
    }
    const byId = new Map(slides[9].elements.map((entry) => [entry.id, entry]));
    assert.equal(byId.get('s10-math-1').children.length, 3);
    assert.equal(byId.get('s10-math-1-row-1').parent, 's10-math-1');
    assert.equal(byId.get('s10-table-1-row-1-cell-1').parent, 's10-table-1-row-1');
    assert.ok(slides[19].elements.some(({id}) => id === 's20-math-1-row-1'));

    const directionPath = resolve(tempJob, 'test.video.yaml');
    await writeFile(directionPath, `
source: ../../examples/dispersion.marp.md
scenes:
  - slide: 4
    duration: "00:02.000"
    actions:
      - type: reveal
        target: s4-bg-1-part-1
        at: "+00:00.200"
  - slide: 4
    duration: "00:02.000"
  - slide: 10
    duration: "00:02.000"
    customTargets:
      header: "table thead th:first-child"
      step: ".math-resolution > p:first-child"
    actions:
      - type: reveal
        target: [header, step]
        at: "+00:00.200"
`);
    await mkdir(resolve(tempJob, 'src'));
    await prepareDeck({directionPath, project: repoRoot, build: tempJob});
    const {scenes} = JSON.parse(await readFile(resolve(tempJob, 'src/prepared.json'), 'utf8'));
    assert.match(scenes[0].markup, /background-image:none/);
    assert.match(scenes[0].markup, /data-video-svg-background/);
    assert.match(scenes[0].markup, /data-el-id="s4-bg-1-part-1"/);
    assert.doesNotMatch(scenes[1].markup, /data-video-svg-background/);
    assert.deepEqual(scenes[2].actions.map(({target}) => target), ['s10-table-1-row-1-cell-1', 's10-math-1-row-1']);
  } finally {
    await rm(tempJob, {recursive: true, force: true});
  }
});

test('prepareDeck resolves default highlight kind to lift on card elements and underline elsewhere', {skip: skipReason}, async () => {
  const {inspectDeck, prepareDeck} = await import('../prepare.mjs');
  const tempJob = await mkdtemp(resolve(repoRoot, 'scratch/.test-card-hl-'));
  try {
    const deckFile = resolve(tempJob, 'deck.marp.md');
    await writeFile(deckFile, `---
marp: true
theme: nobeamer
---

# Card Highlight Defaults

> [01](#card)
> ### Motion Card
> Default card highlight test.
`);
    const manifest = await inspectDeck({markdownPath: deckFile, project: repoRoot});
    const slide = manifest.slides[0];
    const heading = slide.elements.find((e) => e.kind === 'heading');
    const card = slide.elements.find((e) => e.kind === 'card');
    assert.ok(heading && card);

    const yamlFile = resolve(tempJob, 'deck.video.yaml');
    await writeFile(yamlFile, `
source: ./deck.marp.md
scenes:
  - slide: card-highlight-defaults
    duration: "00:05.000"
    actions:
      - type: reveal
        target: ${heading.id}
        at: "+00:00.200"
      - type: highlight
        target: ${heading.id}
        at: "+00:01.000"
      - type: reveal
        target: ${card.id}
        at: "+00:01.800"
      - type: highlight
        target: ${card.id}
        at: "+00:02.600"
`);
    const buildDir = resolve(tempJob, 'build');
    await mkdir(resolve(buildDir, 'src'), {recursive: true});
    await prepareDeck({directionPath: yamlFile, project: repoRoot, build: buildDir});
    const prepared = JSON.parse(await readFile(resolve(buildDir, 'src/prepared.json'), 'utf8'));
    const actions = prepared.scenes[0].actions.filter((a) => a.type === 'highlight');
    assert.equal(actions.length, 2);
    assert.equal(actions[0].target, heading.id);
    assert.equal(actions[0].kind, 'underline');
    assert.equal(actions[1].target, card.id);
    assert.equal(actions[1].kind, 'lift');
  } finally {
    await rm(tempJob, {recursive: true, force: true});
  }
});
