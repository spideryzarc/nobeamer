export const effects = [
  'auto', 'fade', 'rise', 'write', 'recess-write', 'pop', 'type', 'from-left', 'from-right', 'unroll', 'power', 'paper-open', 'drop', 'zoom-in', 'split-settle', 'draw',
];

export const highlightKinds = ['auto', 'underline', 'outline', 'circle', 'bracket', 'marker', 'pulse', 'glow', 'lift'];

export const easings = ['smooth', 'snappy', 'spring', 'linear'];

export const transitionKinds = ['stage', 'morph', 'sheet', 'wipe', 'dissolve', 'none'];

// math-verified: at 30 fps stage, morph, sheet, wipe and dissolve use 33, 33, 21, 18 and 12 frames.
export const defaultTransitionSeconds = {
  stage: 1.1,
  morph: 1.1,
  sheet: 0.7,
  wipe: 0.6,
  dissolve: 0.4,
};

export function themeEffect(element) {
  const tag = element.prop('tagName')?.toLowerCase();
  if (tag === 'figure') {
    return element.closest('section[data-marpit-advanced-background-split]').length ? 'split-settle' : 'fade';
  }
  if (tag === 'h2' && element.closest('section.lead').length) return 'write';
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
    return 'recess-write';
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

function normalizeTransition(transition) {
  if (!transition) return {kind: undefined, duration: undefined};
  if (typeof transition === 'string') return {kind: transition, duration: undefined};
  return {kind: transition.kind, duration: transition.duration};
}

// A movable side photo carries the eye between two photo slides; otherwise keep the workspace stationary with stage.
export function chooseTransition({slide, transition, panel, photo}, next) {
  const {kind, duration} = normalizeTransition(transition);
  if (kind === 'none' || (!kind && slide === next.slide)) return undefined;
  if (!kind && (photo || next.photo)) return {kind: 'dissolve', duration: 0.6};
  if (kind && kind !== 'morph') {
    return {kind, duration: duration ?? defaultTransitionSeconds[kind]};
  }
  const canMorph = kind === 'morph'
    ? Boolean(panel && next.panel && (panel.image || next.panel.image))
    : Boolean(panel?.image && next.panel?.image);
  const resolvedKind = canMorph ? 'morph' : 'stage';
  return {kind: resolvedKind, duration: duration ?? defaultTransitionSeconds[resolvedKind]};
}
