import {createHash} from 'node:crypto';
import {mkdir, readFile, realpath, rename, writeFile} from 'node:fs/promises';
import {dirname, extname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {decomposeSlide, extractBackgroundUrl} from './decompose.mjs';
import {loadPackage} from './dependencies.mjs';
import {readDirection} from './direction.mjs';
import {backgroundPanel, chooseTransition, themeEffect} from './nobeamer-motion.mjs';
import {isWithin} from './project-paths.mjs';

const [{Marp}, {load}] = await Promise.all(['@marp-team/marp-core', 'cheerio'].map(loadPackage));
const themeDirectory = fileURLToPath(new URL('../../../..', import.meta.url));
const assetToken = '__MARPV_ASSETS__';
const isRemoteOrFragment = (url) => /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(url);
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function inlineBackground($, figure, svg) {
  const style = figure.attr('style') ?? '';
  const size = style.match(/(?:^|;)\s*background-size\s*:\s*([^;]+)/i)?.[1].trim() ?? 'cover';
  const [, , viewWidth, viewHeight] = (svg.attr('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  const dimension = (name) => Number(svg.attr(name)?.match(/^(\d+(?:\.\d+)?)(?:px)?$/)?.[1]);
  const width = dimension('width') || viewWidth;
  const height = dimension('height') || viewHeight;
  if (!width || !height) return;
  if (!svg.attr('viewBox')) svg.attr('viewBox', `0 0 ${width} ${height}`);

  const ratio = width / height;
  const [specifiedWidth, specifiedHeight = 'auto'] = size.split(/\s+/);
  const viewportWidth = size === 'contain' ? `min(100cqw, calc(100cqh * ${ratio}))`
    : size === 'cover' ? `max(100cqw, calc(100cqh * ${ratio}))`
    : specifiedWidth === 'auto' && specifiedHeight === 'auto' ? `${width}px` : specifiedWidth;
  // An absolute, size-contained wrapper matches Marp's centered background without changing the flex panel.
  const wrapper = $('<div data-video-svg-background></div>').attr('style',
    'position:absolute;inset:0;display:grid;place-items:center;container-type:size;overflow:hidden;');
  const baseStyle = svg.attr('style') ?? '';
  svg.attr('style', `${baseStyle};position:absolute;display:block;width:${viewportWidth};height:${specifiedHeight};aspect-ratio:${width}/${height};`);
  figure.append(wrapper.append(svg));
}

async function inlineExternalSvgs($, slideSvg, slideIndex, markdownDir, project, track) {
  const section = slideSvg.find('section[data-marpit-advanced-background="content"]').first();
  const rootSection = section.length ? section : slideSvg.find('section').first();
  let svgCounter = 0;

  const images = rootSection.find('img[src]').toArray();
  const backgrounds = slideSvg.find('section[data-marpit-advanced-background="background"] figure').toArray();
  for (const node of [...images, ...backgrounds]) {
    const image = $(node);
    const isBackground = image.is('figure');
    if (image.attr('alt') === 'split') continue;
    const src = isBackground ? extractBackgroundUrl(image.attr('style')) : image.attr('src');
    if (!src || isRemoteOrFragment(src)) continue;
    const rawPath = src.split(/[?#]/)[0];
    if (extname(rawPath).toLowerCase() !== '.svg') continue;

    const svgPath = resolve(markdownDir, decodeURIComponent(rawPath));
    track(svgPath);
    const realSvgPath = await realpath(svgPath);
    if (!isWithin(project, realSvgPath)) {
      throw new Error(`SVG asset outside the project: "${src}"`);
    }

    svgCounter += 1;
    const rawSvg = (await readFile(realSvgPath, 'utf8'))
      .replace(/^\uFEFF/, '')
      .replace(/<\?xml[\s\S]*?\?>/gi, '')
      .replace(/<!DOCTYPE[\s\S]*?>/gi, '');
    const $xml = load(rawSvg, {xmlMode: true});
    const rootSvg = $xml('svg').first();
    if (!rootSvg.length) continue;

    const prefix = `s${slideIndex}-svg${svgCounter}-`;
    const idMap = new Map();
    const resourceSelector = [
      'defs [id]',
      'clipPath[id]',
      'mask[id]',
      'filter[id]',
      'linearGradient[id]',
      'radialGradient[id]',
      'pattern[id]',
      'marker[id]',
      'symbol[id]',
    ].join(', ');

    $xml(resourceSelector).each((_, resNode) => {
      const resEl = $xml(resNode);
      const oldId = resEl.attr('id');
      if (!oldId || idMap.has(oldId)) return;
      const newId = `${prefix}${oldId}`;
      idMap.set(oldId, newId);
      resEl.attr('id', newId);
    });

    if (idMap.size) {
      const replaceUrls = (value) => {
        let updated = value;
        for (const [oldId, newId] of idMap) {
          updated = updated.replace(
            new RegExp(`url\\(\\s*(['"]?)#${escapeRegex(oldId)}\\1\\s*\\)`, 'g'),
            `url(#${newId})`,
          );
        }
        return updated;
      };

      for (const elNode of $xml('*').toArray()) {
        const el = $xml(elNode);
        for (const [attr, val] of Object.entries(elNode.attribs ?? {})) {
          if (typeof val !== 'string') continue;
          if ((attr === 'href' || attr === 'xlink:href') && val.startsWith('#')) {
            const targetId = val.slice(1);
            if (idMap.has(targetId)) el.attr(attr, `#${idMap.get(targetId)}`);
          } else if (val.includes('url(')) {
            el.attr(attr, replaceUrls(val));
          }
        }
      }
      $xml('style').each((_, styleNode) => {
        const styleEl = $xml(styleNode);
        styleEl.text(replaceUrls(styleEl.text()));
      });
    }

    rootSvg.attr('data-svg-source', src);
    if (isBackground) {
      inlineBackground($, image, rootSvg);
      continue;
    }

    const imgClass = image.attr('class');
    if (imgClass) {
      rootSvg.attr('class', [rootSvg.attr('class'), imgClass].filter(Boolean).join(' '));
    }
    const imgWidth = image.attr('width');
    if (imgWidth) rootSvg.attr('width', imgWidth);
    const imgHeight = image.attr('height');
    if (imgHeight) rootSvg.attr('height', imgHeight);
    const style = image.attr('style') ?? '';
    const imgStyle = 'display:block;margin:0 auto;max-width:100%;box-sizing:content-box;';
    const hasWidth = imgWidth || /(?:^|;)\s*width\s*:/i.test(style);
    const hasHeight = imgHeight || /(?:^|;)\s*height\s*:/i.test(style);
    const sizeStyle = hasHeight ? (hasWidth ? '' : 'width:auto;') : 'height:auto;';
    const mergedStyle = [imgStyle, sizeStyle, rootSvg.attr('style'), style].filter(Boolean).join(';');
    rootSvg.attr('style', mergedStyle);
    const alt = image.attr('alt');
    if (alt && !rootSvg.attr('aria-label')) {
      rootSvg.attr('aria-label', alt);
    }
    image.replaceWith(rootSvg);
  }
}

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
  for (const [idx, el] of $('.marpit > svg').toArray().entries()) {
    const svg = $(el);
    const [, , width, height] = (svg.attr('viewBox') ?? '').split(/\s+/).map(Number);
    if (!width || !height) throw new Error(`Slide ${idx + 1} has an invalid viewBox`);
    size ??= {width, height};
    if (width !== size.width || height !== size.height) throw new Error('All scenes must share slide dimensions');
    await inlineExternalSvgs($, svg, idx + 1, dirname(markdown), project, track);
    const info = decomposeSlide($, svg, idx + 1);
    const panel = backgroundPanel(svg);
    slides.push({...info, panel, svg});
  }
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

// Same layers Marp builds for a full-bleed ![bg](photo), so the theme and the camera treat it like a slide.
function photoSlide({width, height}, asset, [x, y]) {
  const layer = (kind, content) => `<foreignObject width="${width}" height="${height}">` +
    `<section data-marpit-advanced-background="${kind}">${content}</section></foreignObject>`;
  const figure = `<figure data-el-id="photo" data-el-kind="bg-image" ` +
    `style="background-image:url('${asset}');background-position:${x}% ${y}%;"></figure>`;
  return `<svg data-marpit-svg="" viewBox="0 0 ${width} ${height}">` +
    layer('background', '<div data-marpit-advanced-background-container="true" ' +
      `data-marpit-advanced-background-direction="horizontal">${figure}</div>`) +
    `${layer('content', '')}</svg>`;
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
    if (scene.photo) {
      const assets = new Set(themeAssets);
      const filename = await copyAsset(scene.photo.image, dirname(directionPath));
      assets.add(filename);
      for (const action of scene.actions) {
        const unknown = (action.targets ?? (action.target ? [action.target] : [])).find((id) => id !== 'photo');
        if (unknown) throw new Error(`Unknown target "${unknown}" on photo "${scene.slide}". Available IDs: photo`);
      }
      scenes.push({
        start: scene.start,
        end: scene.end,
        slide: scene.slide,
        photo: true,
        initialVisibility: scene.initialVisibility,
        transition: scene.transition,
        elements: [{id: 'photo', kind: 'bg-image', parent: null}],
        actions: scene.actions.map((action) => ({
          ...action,
          ...(action.type === 'reveal' && action.effect === 'auto' ? {effect: 'fade'} : {}),
          ...(action.type === 'highlight' && action.kind === 'auto' ? {kind: 'underline'} : {}),
        })),
        markers: scene.markers,
        panel: null,
        markup: `<div class="marpit">${photoSlide(size, `${assetToken}/${filename}`, scene.photo.focus)}</div>`,
        assets: [...assets],
      });
      continue;
    }
    const matching = slides.filter((s) => s.id === scene.slide || s.numericId === scene.slide);
    if (matching.length !== 1) throw new Error(`Slide must match exactly once: "${scene.slide}"`);
    const matched = matching[0];
    const slide = matched.svg.clone();

    const sceneElements = matched.elements.map((entry) => ({...entry}));
    const elementMap = new Map(sceneElements.map((entry) => [entry.id, entry]));
    const aliases = new Map();

    for (const [id, selector] of scene.customTargets) {
      if (elementMap.has(id)) {
        throw new Error(`Custom target "${id}" collides with an existing element ID on "${scene.slide}"`);
      }
      const target = slide.find('section').find(selector);
      if (target.length !== 1) {
        throw new Error(`Custom target "${id}" must match once on "${scene.slide}": ${selector}`);
      }
      if (target.attr('data-el-id')) {
        aliases.set(id, {id: target.attr('data-el-id'), defaultEffect: themeEffect(target)});
        continue;
      }
      target.attr('data-el-id', id);
      target.attr('data-el-kind', 'custom');
      const customEntry = {
        id, kind: 'custom', parent: null, children: [], defaultEffect: themeEffect(target), text: id,
      };
      sceneElements.push(customEntry);
      elementMap.set(id, customEntry);
    }

    // Custom selectors can introduce additional ancestors, including between two cataloged elements.
    slide.find('[data-el-id]').each((_, node) => {
      const element = $(node);
      const entry = elementMap.get(element.attr('data-el-id'));
      if (entry) entry.parent = element.parent().closest('[data-el-id]').attr('data-el-id') ?? null;
    });

    const available = () => [...elementMap.keys(), ...aliases.keys()].join(', ');
    const resolveTarget = (id) => aliases.get(id)?.id ?? id;
    const targets = new Set();
    const actions = scene.actions.map((original) => {
      const action = {...original};
      if (action.target) action.target = resolveTarget(action.target);
      if (action.targets) action.targets = action.targets.map(resolveTarget);
      const refs = action.targets ?? (action.target ? [action.target] : []);
      for (const ref of refs) {
        if (!elementMap.has(ref)) {
          throw new Error(`Unknown target "${ref}" on slide "${scene.slide}". Available IDs: ${available()}`);
        }
        targets.add(ref);
      }
      if (action.type === 'reveal' && action.effect === 'auto') {
        action.effect = aliases.get(original.target)?.defaultEffect ?? elementMap.get(action.target).defaultEffect;
      }
      if (action.type === 'highlight' && action.kind === 'auto') {
        action.kind = elementMap.get(action.target)?.kind === 'card' ? 'lift' : 'underline';
      }
      return action;
    });

    let hasAnimatedBackground = false;
    slide.find('[data-video-svg-background]').each((_, node) => {
      const wrapper = $(node);
      const hasTarget = wrapper.find('[data-el-id]').toArray().some((el) => targets.has($(el).attr('data-el-id')));
      if (!hasTarget) {
        wrapper.remove();
        return;
      }
      const figure = wrapper.parent();
      figure.attr('style', `${figure.attr('style')};position:relative;background-image:none;`);
      hasAnimatedBackground = true;
    });

    const assets = new Set(themeAssets);
    for (const node of slide.find('[src], [style]').toArray()) {
      const element = $(node);
      const src = element.attr('src');
      if (src) element.attr('src', await linkAsset(src, dirname(markdown), assets));
      const style = element.attr('style');
      if (style?.includes('url(')) element.attr('style', await linkCss(style, dirname(markdown), assets));
    }

    const recipeDir = dirname(directionPath);
    const calls = [];
    for (const {ids, clips, ...call} of scene.calls) {
      const participants = [];
      for (const id of ids) {
        const profile = direction.participants.get(id);
        const portrait = await copyAsset(profile.portrait, recipeDir);
        const avatar = await copyAsset(profile.avatar, recipeDir);
        assets.add(portrait);
        assets.add(avatar);
        participants.push({...profile, portrait, avatar});
      }
      const linkedClips = [];
      for (const {file, ...clip} of clips) linkedClips.push({...clip, asset: await copyAsset(file, recipeDir)});
      calls.push({...call, participants, clips: linkedClips});
    }

    scenes.push({
      start: scene.start,
      end: scene.end,
      slide: scene.slide,
      initialVisibility: scene.initialVisibility,
      transition: scene.transition,
      elements: sceneElements.map(({id, kind, parent}) => ({id, kind, parent})),
      actions,
      ...(calls.length ? {calls} : {}),
      markers: scene.markers,
      panel: hasAnimatedBackground ? null : backgroundPanel(slide),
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
