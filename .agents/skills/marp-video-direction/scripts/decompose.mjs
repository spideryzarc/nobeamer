import {themeEffect} from './nobeamer-motion.mjs';

const svgVisualTags = new Set([
  'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'image', 'use',
]);
const svgStrokeTags = new Set(['path', 'line', 'polyline', 'polygon', 'circle', 'ellipse', 'rect']);
const svgMaxParts = 40;

const slugify = (text = '') =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28);

function svgLabel(el) {
  return (
    el.attr('data-name') ||
    el.attr('inkscape:label') ||
    el.attr('id') ||
    el.attr('aria-label') ||
    ''
  ).trim();
}

function isStrokeOnlyNode($, el) {
  const tag = el.prop('tagName')?.toLowerCase();
  if (!svgStrokeTags.has(tag)) return false;
  const fill = (el.attr('fill') ?? '').trim().toLowerCase();
  const styleFill = (el.attr('style') ?? '').match(/(?:^|;)\s*fill\s*:\s*([^;]+)/i)?.[1]?.trim().toLowerCase();
  return fill === 'none' || styleFill === 'none' || tag === 'line' || tag === 'polyline';
}

function svgPartDefaultEffect($, el) {
  const tag = el.prop('tagName')?.toLowerCase();
  if (tag === 'text') return 'fade';
  if (isStrokeOnlyNode($, el)) return 'draw';
  if (tag === 'g') {
    const shapes = el.find([...svgStrokeTags].join(',')).toArray();
    if (shapes.length && shapes.every((node) => isStrokeOnlyNode($, $(node)))) return 'draw';
  }
  return 'pop';
}

function truncate(text, max = 90) {
  const normalized = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!normalized) return '';
  return normalized.length > max ? `${normalized.slice(0, max - 1)}…` : normalized;
}

function readableText($, el, max = 90) {
  const clone = el.clone();
  clone.find('mjx-container').replaceWith(' [math] ');
  return truncate(clone.text(), max);
}

function firstNonEmptyLine(text, max = 80) {
  const line = (text ?? '').split('\n').map((l) => l.trim()).find(Boolean) ?? '';
  return truncate(line, max);
}

export function extractBackgroundUrl(style = '') {
  const match = style.match(/background-image\s*:\s*url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/i);
  return (match?.[1] ?? match?.[2] ?? match?.[3] ?? '').trim();
}

function classifyBlockquote(el) {
  const markers = el.find('a[href]').toArray().map((link) => link.attribs?.href ?? '');
  if (markers.some((m) => /^#card(?:-[cr])?$/.test(m))) return 'card';
  if (markers.some((m) => /^#i(?:-[lcr])?$/.test(m))) return 'postit';
  if (markers.some((m) => /^#a(?:-[lcr])?$/.test(m))) return 'alert';
  if (markers.some((m) => /^#s(?:-[lcr])?$/.test(m))) return 'success';
  if (markers.some((m) => /^#d(?:-[lcr])?$/.test(m))) return 'dark-block';
  return 'quote';
}

function meaningfulChildren($, el) {
  return el.contents().toArray().filter((node) => {
    if (node.type === 'text') return Boolean(node.data?.trim());
    if (node.type !== 'tag') return false;
    const tag = node.tagName?.toLowerCase();
    if (tag === 'br') return false;
    if (tag === 'img' && $(node).attr('alt') === 'split') return false;
    return true;
  });
}

function isSplitOnly($, el) {
  const nodes = el.contents().toArray();
  const hasSplit = nodes.some((n) => n.type === 'tag' && n.tagName?.toLowerCase() === 'img' && $(n).attr('alt') === 'split');
  return hasSplit && meaningfulChildren($, el).length === 0;
}

export function decomposeSlide($, slideSvg, slideIndex) {
  const contentSection = slideSvg.find('section[data-marpit-advanced-background="content"]').first();
  const section = contentSection.length ? contentSection : slideSvg.find('section').first();
  const numericId = section.attr('id') || String(slideIndex);

  const firstHeading = section.find('h1, h2, h3, h4, h5, h6').filter((_, node) =>
    $(node).closest('blockquote').length === 0,
  ).first();
  const id = firstHeading.attr('id') || numericId;
  const title = firstHeading.text().replace(/\s+/g, ' ').trim();
  const classes = (section.attr('class') || '').split(/\s+/).filter(Boolean);

  // Paper texture marker for nobeamer floating cards and math blocks (excluding dark blocks and recessed quotes).
  slideSvg.find('blockquote, .math-resolution, a[href^="#card"]:not(:empty)').each((_, node) => {
    const element = $(node);
    if (element.is('blockquote') && classifyBlockquote(element) === 'quote') return;
    if (!element.find('a[href="#d"], a[href="#d-l"], a[href="#d-c"], a[href="#d-r"]').length) {
      element.attr('data-video-paper', '');
    }
  });

  const elements = [];
  const byId = new Map();
  const counters = new Map();

  function nextNumber(kind) {
    const next = (counters.get(kind) ?? 0) + 1;
    counters.set(kind, next);
    return next;
  }

  function register(el, kind, {parent = null, customId, text = '', defaultEffect} = {}) {
    const elementId = customId ?? `s${slideIndex}-${kind}-${nextNumber(kind)}`;
    el.attr('data-el-id', elementId);
    el.attr('data-el-kind', kind);
    const entry = {
      id: elementId,
      kind,
      parent,
      children: [],
      defaultEffect: defaultEffect ?? themeEffect(el),
      text,
    };
    elements.push(entry);
    byId.set(elementId, entry);
    if (parent && byId.has(parent)) {
      byId.get(parent).children.push(elementId);
    }
    return entry;
  }

  slideSvg.find('section[data-marpit-advanced-background="background"] figure').each((_, node) => {
    const figure = $(node);
    const url = extractBackgroundUrl(figure.attr('style'));
    const entry = register(figure, 'bg-image', {
      customId: `s${slideIndex}-bg-${nextNumber('bg-image')}`,
      text: url || 'background',
    });
    const svg = figure.find('[data-video-svg-background] > svg').first();
    if (svg.length) registerSvgParts(svg, entry);
  });

  function registerSvg(svgEl) {
    const num = nextNumber('svg');
    const svgTitle = svgEl.attr('aria-label') || svgEl.children('title').first().text() || svgEl.attr('data-svg-source');
    const svgEntry = register(svgEl, 'svg', {
      customId: `s${slideIndex}-svg-${num}`,
      defaultEffect: 'fade',
      text: truncate(svgTitle || `SVG diagram ${num}`),
    });
    registerSvgParts(svgEl, svgEntry);
  }

  function registerSvgParts(svgEl, svgEntry) {
    const visualChildren = (parentEl) =>
      parentEl.children().toArray().filter((n) => svgVisualTags.has(n.tagName?.toLowerCase()));

    let topParts = visualChildren(svgEl);
    if (topParts.length === 1 && topParts[0].tagName?.toLowerCase() === 'g') {
      const inner = visualChildren($(topParts[0]));
      if (inner.length > 1) topParts = inner;
    }

    function collectParts(nodes) {
      const collected = [];
      for (const node of nodes) {
        const nodeEl = $(node);
        const nodeTag = node.tagName?.toLowerCase();
        if (!svgVisualTags.has(nodeTag)) continue;
        if (nodeTag === 'g' && !svgLabel(nodeEl)) {
          const nested = visualChildren(nodeEl);
          if (nested.length && nested.some((c) => Boolean(svgLabel($(c))))) {
            collected.push(...collectParts(nested));
            continue;
          }
        }
        collected.push(node);
      }
      return collected;
    }

    let parts = collectParts(topParts);
    if (parts.length > svgMaxParts) {
      const named = parts.filter((n) => Boolean(svgLabel($(n))));
      parts = named.length > 0 && named.length <= svgMaxParts ? named : [];
    }

    const usedIds = new Set();
    let partCounter = 1;
    for (const partNode of parts) {
      const partEl = $(partNode);
      const label = svgLabel(partEl);
      const slug = slugify(label);
      let partId = slug ? `${svgEntry.id}-${slug}` : '';
      while (!partId || usedIds.has(partId)) partId = `${svgEntry.id}-part-${partCounter++}`;
      usedIds.add(partId);

      const textNodes = partEl.is('text')
        ? [partEl.text()]
        : partEl.find('text').toArray().map((t) => $(t).text());
      const joinedText = truncate(textNodes.map((t) => t.trim()).filter(Boolean).join(' '), 70);
      const partText = joinedText || label || partNode.tagName?.toLowerCase() || 'part';

      register(partEl, 'svg-part', {
        parent: svgEntry.id,
        customId: partId,
        defaultEffect: svgPartDefaultEffect($, partEl),
        text: partText,
      });
    }
  }

  function walkChildren(container) {
    for (const node of container.children().toArray()) {
      const el = $(node);
      const tag = node.tagName?.toLowerCase();
      if (!tag) continue;

      if (/^h[1-6]$/.test(tag)) {
        register(el, 'heading', {
          customId: `s${slideIndex}-heading-${nextNumber('heading')}`,
          text: readableText($, el),
        });
        continue;
      }

      if (tag === 'div' && el.hasClass('math-resolution')) {
        const mathRows = el.find('g[data-mml-node="mtr"]').toArray();
        const rowNumbers = new Map(mathRows.map((node, index) => [node, index + 1]));
        let nextRow = mathRows.length + 1;
        const rows = el.find('g[data-mml-node="mtr"], p, li').toArray().filter((node) => {
          if (rowNumbers.has(node)) return true;
          const block = $(node);
          if (block.closest('mjx-container').length || block.find('g[data-mml-node="mtr"]').length) return false;
          if (block.is('p') && block.closest('li').length) return false;
          return meaningfulChildren($, block).length > 0;
        });
        const entry = register(el, 'math-resolution', {
          customId: `s${slideIndex}-math-${nextNumber('math-resolution')}`,
          text: `${rows.length} formula row${rows.length === 1 ? '' : 's'}`,
        });
        rows.forEach((rowNode) => {
          const rowEl = $(rowNode);
          const row = rowNumbers.get(rowNode) ?? nextRow++;
          register(rowEl, 'formula-row', {
            parent: entry.id,
            customId: `${entry.id}-row-${row}`,
            defaultEffect: 'write',
            text: readableText($, rowEl) || `Row ${row}`,
          });
        });
        continue;
      }

      if ((tag === 'div' && el.hasClass('code-scroll')) || tag === 'pre') {
        register(el, 'code', {
          customId: `s${slideIndex}-code-${nextNumber('code')}`,
          text: firstNonEmptyLine(el.text(), 80),
        });
        continue;
      }

      if (tag === 'blockquote') {
        const kind = classifyBlockquote(el);
        const entry = register(el, kind, {
          customId: `s${slideIndex}-${kind}-${nextNumber(kind)}`,
          text: readableText($, el),
        });
        if (kind === 'card') {
          const tagEl = el.find('a[href^="#card"]:not(:empty)').first();
          if (tagEl.length) {
            register(tagEl, 'card-tag', {
              parent: entry.id,
              customId: `${entry.id}-tag`,
              text: readableText($, tagEl, 40),
            });
          }
        }
        continue;
      }

      if (tag === 'ul' || tag === 'ol') {
        const items = el.children('li').toArray();
        const entry = register(el, 'list', {
          customId: `s${slideIndex}-list-${nextNumber('list')}`,
          text: `${items.length} item${items.length === 1 ? '' : 's'}`,
        });
        items.forEach((liNode, liIdx) => {
          const liEl = $(liNode);
          register(liEl, 'list-item', {
            parent: entry.id,
            customId: `${entry.id}-item-${liIdx + 1}`,
            defaultEffect: 'rise',
            text: readableText($, liEl),
          });
        });
        continue;
      }

      if (tag === 'table') {
        const rows = el.children('thead, tbody, tfoot').children('tr').toArray();
        const entry = register(el, 'table', {
          customId: `s${slideIndex}-table-${nextNumber('table')}`,
          text: `${rows.length} row${rows.length === 1 ? '' : 's'}`,
        });
        rows.forEach((trNode, trIdx) => {
          const trEl = $(trNode);
          const row = register(trEl, 'table-row', {
            parent: entry.id,
            customId: `${entry.id}-row-${trIdx + 1}`,
            defaultEffect: 'fade',
            text: readableText($, trEl),
          });
          trEl.children('th, td').each((cellIndex, cellNode) => {
            const cell = $(cellNode);
            register(cell, 'table-cell', {
              parent: row.id,
              customId: `${row.id}-cell-${cellIndex + 1}`,
              defaultEffect: 'fade',
              text: readableText($, cell),
            });
          });
        });
        continue;
      }

      if (tag === 'svg') {
        registerSvg(el);
        continue;
      }

      if (tag === 'p') {
        if (isSplitOnly($, el)) continue;
        if (el.find('a[href="#cap"]').length) {
          register(el, 'caption', {
            customId: `s${slideIndex}-caption-${nextNumber('caption')}`,
            text: readableText($, el),
          });
          continue;
        }
        const meaningful = meaningfulChildren($, el);
        if (meaningful.length === 1 && meaningful[0].type === 'tag') {
          const only = $(meaningful[0]);
          const onlyTag = meaningful[0].tagName?.toLowerCase();
          if (onlyTag === 'mjx-container' && only.attr('display') === 'true') {
            const num = nextNumber('formula');
            register(only, 'formula', {
              customId: `s${slideIndex}-formula-${num}`,
              defaultEffect: 'write',
              text: `Display formula ${num}`,
            });
            continue;
          }
          if (onlyTag === 'svg') {
            registerSvg(only);
            continue;
          }
          if (onlyTag === 'img' && only.attr('alt') !== 'split') {
            register(only, 'image', {
              customId: `s${slideIndex}-image-${nextNumber('image')}`,
              text: truncate(only.attr('alt') || only.attr('src') || 'image'),
            });
            continue;
          }
        }
        if (el.text().trim() || el.find('mjx-container, img, svg').length) {
          register(el, 'paragraph', {
            customId: `s${slideIndex}-p-${nextNumber('paragraph')}`,
            text: readableText($, el) || 'paragraph',
          });
        }
        continue;
      }

      if (tag === 'img' && el.attr('alt') !== 'split') {
        register(el, 'image', {
          customId: `s${slideIndex}-image-${nextNumber('image')}`,
          text: truncate(el.attr('alt') || el.attr('src') || 'image'),
        });
        continue;
      }

      if (tag === 'div') {
        walkChildren(el);
      }
    }
  }

  walkChildren(section);

  return {index: slideIndex, id, numericId, title, classes, elements};
}
