export const effects = [
  'auto', 'fade', 'rise', 'write', 'pop', 'type', 'from-left', 'from-right', 'unroll', 'power', 'paper-open',
];

export function themeEffect(element) {
  const tag = element.prop('tagName')?.toLowerCase();
  if (element.is('mjx-container, mjx-container *')) return 'write';
  if (/^(?:marp-)?h[1-6]$/.test(tag)) return 'type';
  if (element.is('table')) return 'unroll';
  if (element.is('.math-resolution')) return 'paper-open';
  if (element.is('pre, .code-scroll, pre > code:only-child')) return 'power';
  if (element.is('a[href^="#card"]:not(:empty)')) {
    return element.closest('blockquote').find('a[href="#card-r"]').length ? 'from-left' : 'from-right';
  }
  if (tag === 'blockquote') {
    const markers = element.find('a[href]').toArray().map((link) => link.attribs.href);
    const postit = markers.find((marker) => /^#[ias](?:-[lcr])?$/.test(marker));
    if (postit) {
      if (postit.endsWith('-c')) return 'paper-open';
      return postit.endsWith('-r') ? 'from-right' : 'from-left';
    }
    if (markers.some((marker) => /^#card(?:-[cr])?$/.test(marker))) return 'paper-open';
    if (markers.some((marker) => /^#d(?:-[lcr])?$/.test(marker))) return 'power';
    return 'from-left';
  }
  if (element.is('kbd')) return 'from-right';
  if (element.is('ul, ol')) return 'unroll';
  return 'rise';
}

export function backgroundPanel(slide) {
  if (slide.find('section.invert, section.accent, section.grid, section.tiles').length) return null;
  const background = slide.find('section[data-marpit-advanced-background="background"]');
  if (!background.length) return {side: null};
  const side = background.attr('data-marpit-advanced-background-split');
  const percent = background.attr('style')?.match(/--marpit-advanced-background-split:\s*([\d.]+)%/)?.[1];
  const figure = background.find('figure');
  const style = figure.attr('style') ?? '';
  const image = style.match(/background-image\s*:\s*(url\([^)]*\))/)?.[1];
  const fit = style.match(/background-size\s*:\s*([^;]+)/)?.[1].trim();
  const customCrop = (fit && fit !== 'cover') || /background-position\s*:/.test(style);
  if (!['left', 'right'].includes(side) || !percent || figure.length !== 1 || !image ||
      customCrop || figure.find('figcaption').length) return null;

  // math-verified: left 50% gives [0,50]; right 40% gives [60,100].
  const size = Number(percent);
  const bounds = side === 'left' ? [0, size] : [100 - size, 100];
  return {side, bounds, image};
}

// A movable side photo carries the eye to the next slide. Otherwise the next slide arrives as a sheet of paper.
export function chooseTransition({slide, transition, panel}, next) {
  if (transition === 'none' || (!transition && slide === next.slide)) return undefined;
  if (transition && transition !== 'morph') return transition;
  return panel && next.panel && (panel.image || next.panel.image) ? 'morph' : 'sheet';
}
