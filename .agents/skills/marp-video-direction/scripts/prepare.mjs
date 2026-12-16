import {createHash} from 'node:crypto';
import {mkdir, readFile, realpath, rename, writeFile} from 'node:fs/promises';
import {dirname, extname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {decomposeSlide} from './decompose.mjs';
import {loadPackage} from './dependencies.mjs';
import {readDirection} from './direction.mjs';
import {backgroundPanel, chooseTransition, themeEffect} from './nobeamer-motion.mjs';
import {isWithin} from './project-paths.mjs';

const [{Marp}, {load}] = await Promise.all(['@marp-team/marp-core', 'cheerio'].map(loadPackage));
const themeDirectory = fileURLToPath(new URL('../../../..', import.meta.url));
const assetToken = '__MARPV_ASSETS__';

export async function compileDeck({markdownPath, project}, track = () => {}) {
  track(markdownPath);
  const markdown = await realpath(markdownPath);
  if (!isWithin(project, markdown)) throw new Error('Deck source is outside the project');
  const localTheme = resolve(project, 'nobeamer.css');
  track(localTheme);
  let theme = localTheme;
  let themeCss;
  try {
    if (!isWithin(project, await realpath(localTheme))) throw new Error('Theme is outside the project');
    themeCss = await readFile(localTheme, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    theme = resolve(themeDirectory, 'nobeamer.css');
    try {
      themeCss = await readFile(theme, 'utf8');
    } catch (fallbackError) {
      if (fallbackError.code !== 'ENOENT') throw fallbackError;
      throw new Error('Place nobeamer.css and nb_img in the deck project to use the nobeamer theme');
    }
  }
  const marp = new Marp({inlineSVG: true, html: true, math: 'mathjax', emoji: {shortcode: true, unicode: false}});
  marp.themeSet.add(themeCss);
  const {html, css} = marp.render(await readFile(markdown, 'utf8'));
  const $ = load(html, null, false);

  let size;
  const slides = [];
  $('.marpit > svg').each((idx, el) => {
    const svg = $(el);
    const [, , width, height] = (svg.attr('viewBox') ?? '').split(/\s+/).map(Number);
    if (!width || !height) throw new Error(`Slide ${idx + 1} has an invalid viewBox`);
    size ??= {width, height};
    if (width !== size.width || height !== size.height) throw new Error('All scenes must share slide dimensions');
    const info = decomposeSlide($, svg, idx + 1);
    const panel = backgroundPanel(svg);
    slides.push({...info, panel, svg});
  });
  if (!slides.length) throw new Error('No slides found in deck');
  return {$, css, theme, themeCss, markdown, size, slides};
}

export async function inspectDeck({markdownPath, project}) {
  const {markdown, size, slides} = await compileDeck({markdownPath, project});
  return {
    deck: relative(project, markdown),
    size,
    slides: slides.map(({index, id, numericId, title, classes, elements}) => ({
      index, id, numericId, title, classes, elements,
    })),
  };
}

// Without a build directory, every input is validated and nothing is written.
export async function prepareDeck({directionPath, project, build}, track = () => {}) {
  track(directionPath);
  const direction = readDirection(await readFile(directionPath, 'utf8'));
  const markdownPath = resolve(dirname(directionPath), direction.source);
  const {$, css, theme, themeCss, markdown, size, slides} = await compileDeck({markdownPath, project}, track);

  const assetsDir = build && resolve(build, 'public/deck-assets');
  if (build) await mkdir(assetsDir, {recursive: true});

  const copied = new Map();
  async function copyAsset(value, from) {
    const path = resolve(from, decodeURIComponent(value));
    track(path);
    const source = await realpath(path);
    if (!isWithin(project, source) && !(theme !== localThemePath(project) && from === dirname(theme) && isWithin(themeDirectory, source))) {
      throw new Error(`Asset outside the project: "${value}"`);
    }
    if (!copied.has(source)) {
      const data = await readFile(source);
      const filename = createHash('sha256').update(data).digest('hex') + extname(source);
      if (build) await writeFile(resolve(assetsDir, filename), data);
      copied.set(source, filename);
    }
    return copied.get(source);
  }

  async function linkAsset(url, from, assets) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(url)) return url;
    const filename = await copyAsset(url, from);
    assets.add(filename);
    return `${assetToken}/${filename}`;
  }

  async function linkCss(cssText, from, assets) {
    const urls = [...cssText.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi)];
    let result = cssText;
    for (const match of urls) {
      const value = (match[1] ?? match[2] ?? match[3]).trim();
      if (!value) continue;
      const linked = await linkAsset(value, from, assets);
      if (linked !== value) result = result.replace(match[0], `url("${linked}")`);
    }
    return result;
  }

  const themeAssets = new Set();
  const cssWithoutRemoteFonts = css.replace(/@import url\(['"]https:\/\/fonts\.googleapis\.com[^'"]+['"]\);/, '');
  const stylesheet = await linkCss(cssWithoutRemoteFonts, dirname(theme), themeAssets);

  const scenes = [];
  for (const scene of direction.scenes) {
    const matching = slides.filter((s) => s.id === scene.slide || s.numericId === scene.slide);
    if (matching.length !== 1) throw new Error(`Slide must match exactly once: "${scene.slide}"`);
    const matched = matching[0];
    const slide = matched.svg.clone();

    const sceneElements = matched.elements.map((entry) => ({...entry}));
    const elementMap = new Map(sceneElements.map((entry) => [entry.id, entry]));

    for (const [id, selector] of scene.customTargets) {
      if (elementMap.has(id)) {
        throw new Error(`Custom target "${id}" collides with an existing element ID on "${scene.slide}"`);
      }
      const target = slide.find('section').find(selector);
      if (target.length !== 1) {
        throw new Error(`Custom target "${id}" must match once on "${scene.slide}": ${selector}`);
      }
      if (target.attr('data-el-id')) {
        throw new Error(`Custom target "${id}" already has ID "${target.attr('data-el-id')}" on "${scene.slide}"`);
      }
      target.attr('data-el-id', id);
      target.attr('data-el-kind', 'custom');
      const customEntry = {
        id, kind: 'custom', parent: null, children: [], defaultEffect: themeEffect(target), text: id,
      };
      sceneElements.push(customEntry);
      elementMap.set(id, customEntry);
    }

    const available = () => [...elementMap.keys()].join(', ');
    for (const action of scene.actions) {
      const refs = action.targets ?? (action.target ? [action.target] : []);
      for (const ref of refs) {
        if (!elementMap.has(ref)) {
          throw new Error(`Unknown target "${ref}" on slide "${scene.slide}". Available IDs: ${available()}`);
        }
      }
    }

    const assets = new Set(themeAssets);
    for (const node of slide.find('[src], [style]').toArray()) {
      const element = $(node);
      const src = element.attr('src');
      if (src) element.attr('src', await linkAsset(src, dirname(markdown), assets));
      const style = element.attr('style');
      if (style?.includes('url(')) element.attr('style', await linkCss(style, dirname(markdown), assets));
    }

    const actions = scene.actions.map((action) => (
      action.type === 'reveal' && action.effect === 'auto'
        ? {...action, effect: elementMap.get(action.target).defaultEffect}
        : action
    ));

    scenes.push({
      start: scene.start,
      end: scene.end,
      slide: scene.slide,
      initialVisibility: scene.initialVisibility,
      transition: scene.transition,
      elements: sceneElements.map(({id, kind, parent}) => ({id, kind, parent})),
      actions,
      markers: scene.markers,
      panel: backgroundPanel(slide),
      markup: `<div class="marpit">${$.html(slide)}</div>`,
      assets: [...assets],
    });
  }

  const audio = direction.narration ? await copyAsset(direction.narration, dirname(directionPath)) : null;
  for (const [index, scene] of scenes.entries()) {
    const next = scenes[index + 1];
    if (next) scene.transition = chooseTransition(scene, next);
  }

  const summary = {
    scenes: scenes.length,
    frames: scenes.at(-1).end,
    fps: direction.fps,
    deck: relative(project, markdown),
  };
  if (!build) return summary;

  const manifest = resolve(build, 'src/prepared.json');
  const temporary = `${manifest}.${process.pid}.tmp`;
  const ground = themeCss.match(/--ground:\s*([^;]+);/)?.[1];
  await writeFile(temporary, JSON.stringify({fps: direction.fps, ...size, audio, stylesheet, ground, scenes}));
  await rename(temporary, manifest);
  console.log(`Prepared ${summary.scenes} scenes from ${summary.deck}`);
  return summary;
}

function localThemePath(project) {
  return resolve(project, 'nobeamer.css');
}
