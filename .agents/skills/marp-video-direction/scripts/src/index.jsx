import React, {useLayoutEffect, useRef} from 'react';
import {
  Composition,
  Easing,
  Html5Audio,
  Img,
  interpolate,
  Marker,
  OffthreadVideo,
  registerRoot,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from 'remotion';
import '@fontsource/josefin-sans/400.css';
import '@fontsource/josefin-sans/500.css';
import '@fontsource/josefin-sans/600.css';
import '@fontsource/josefin-sans/700.css';
import '@fontsource/caveat/400.css';
import '@fontsource/caveat/700.css';
import '@fontsource/cousine/400.css';
import '@fontsource/cousine/700.css';
import {browser as marpBrowser} from '@marp-team/marp-core/browser';
import deck from './prepared.json';

const widePose = {tx: 0, ty: 0, scale: 1};
const cover = {position: 'absolute', inset: 0};
const assetUrl = staticFile('deck-assets');
const withAssets = (text) => text.replaceAll('__MARPV_ASSETS__', assetUrl);
const svgNs = 'http://www.w3.org/2000/svg';
const themeFonts = [
  '400 16px "Josefin Sans"',
  '500 16px "Josefin Sans"',
  '600 16px "Josefin Sans"',
  '700 16px "Josefin Sans"',
  '400 16px "Caveat"',
  '700 16px "Caveat"',
  '400 16px "Cousine"',
  '700 16px "Cousine"',
];

function progress(frame, start, duration, easing = Easing.out(Easing.cubic)) {
  return interpolate(frame, [start, start + Math.max(1, duration)], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing,
  });
}

function motionProgress(frame, start, durationFrames, fps, easing = 'smooth') {
  const span = Math.max(1, durationFrames);
  if (frame <= start) return 0;
  if (frame >= start + span) return 1;
  if (easing === 'spring') {
    return spring({
      frame: frame - start,
      fps,
      durationInFrames: span,
      config: {damping: 14, stiffness: 150, mass: 0.85},
    });
  }
  if (easing === 'snappy') return progress(frame, start, span, Easing.bezier(0.22, 1, 0.36, 1));
  if (easing === 'linear') return progress(frame, start, span, Easing.linear);
  return progress(frame, start, span, Easing.inOut(Easing.cubic));
}

const styles = `
  :host { display: block; overflow: hidden; }
  .marpit { position: relative; }
  .marpit > svg { display: block; width: 100%; height: 100%; }
  .marpit *, .marpit *::before, .marpit *::after { animation: none !important; transition: none !important; }
  :host([data-morph-content]) .marpit > svg > foreignObject > section { background: transparent !important; }
  :host([data-morph-content]) section[data-marpit-advanced-background="background"] { opacity: 0 !important; }
  :host([data-stage-content]) .marpit > svg > foreignObject > section:not(.invert):not(.accent):not(.grid):not(.tiles) { background: transparent !important; }
  :host([data-stage-content]) section[data-marpit-advanced-background="background"]:not(.invert):not(.accent):not(.grid):not(.tiles) { background: transparent !important; }
  [data-video-overlay] {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    overflow: visible;
    z-index: 9999;
  }
  [data-video-caret] {
    display: none;
    width: 0.08em;
    height: 0.88em;
    vertical-align: -0.08em;
    margin-left: 0.05em;
    background: var(--tertiary, #0784ba);
    border-radius: 2px;
  }
  [data-el-kind="svg-part"] {
    transform-box: fill-box;
    transform-origin: center;
  }
  .marpit > svg > foreignObject > section { position: relative; }
  [data-video-backdrop] {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 9000;
    opacity: 0;
    visibility: hidden;
  }
`;

const imageLoads = new Map();
function loadImage(file) {
  if (!imageLoads.has(file)) {
    const image = new Image();
    image.src = staticFile(`deck-assets/${file}`);
    imageLoads.set(file, image.decode());
  }
  return imageLoads.get(file);
}

// Marp sizes these elements from a ResizeObserver, a few frames after they enter the page.
async function autoScalingSettled(root, isActive) {
  const scalers = [...root.querySelectorAll('[data-auto-scaling]')]
    .filter((element) => element.getClientRects().length)
    .map((element) => element.shadowRoot?.querySelector('marp-auto-scaling')?.shadowRoot)
    .filter(Boolean);
  const read = () => scalers.map((shadow) => shadow.querySelector('svg')?.getAttribute('viewBox') ?? '');
  let previous = [];
  for (let stable = 0; scalers.length && stable < 3 && isActive();) {
    await new Promise(requestAnimationFrame);
    const current = read();
    stable = current.every((box, index) => box && box === previous[index]) ? stable + 1 : 0;
    previous = current;
  }
}

function typeGlyphs(element) {
  const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (text.nextNode()) nodes.push(text.currentNode);
  const segmenter = new Intl.Segmenter(undefined, {granularity: 'grapheme'});
  const glyphs = [];
  for (const node of nodes) {
    // The wrapper keeps spaces between glyphs inside Marp's auto-scaling container.
    const fragment = document.createElement('span');
    for (const {segment} of segmenter.segment(node.textContent)) {
      if (!segment.trim()) {
        fragment.append(segment);
        continue;
      }
      const glyph = document.createElement('span');
      glyph.textContent = segment;
      glyph.dataset.videoGlyph = '';
      fragment.append(glyph);
      glyphs.push(glyph);
    }
    node.replaceWith(fragment);
  }
  const caret = document.createElement('span');
  caret.dataset.videoCaret = '';
  element.append(caret);
  return {glyphs, caret};
}

const revealSeconds = {
  type: 0.72,
  write: 0.45,
  'recess-write': 1.45,
  'from-left': 0.68,
  'from-right': 0.68,
  'paper-open': 0.58,
  unroll: 0.52,
  power: 0.66,
  drop: 0.58,
  'zoom-in': 0.52,
  'split-settle': 0.9,
  draw: 0.65,
};
const lateralEffect = (effect) => effect === 'from-left' || effect === 'from-right';
const isVectorWrite = (element) => element instanceof SVGElement || element.matches('mjx-container, mjx-container *');

function defaultRevealEasing(effect) {
  if (['pop', 'type', 'write', 'recess-write'].includes(effect)) return 'linear';
  if (lateralEffect(effect) || effect === 'split-settle') return 'snappy';
  if (effect === 'drop') return 'spring';
  return 'smooth';
}

// Chrome paints a row's background behind its cells but skips cells with hidden visibility. Table parts
// therefore hide through opacity, and a row passes its reveal to its cells, so the background never moves.
const restingState = {
  visibility: '', opacity: '', clipPath: '', tx: 0, ty: 0, scale: 1, rotateX: 0, rotateZ: 0, filter: '',
};

function combineReveals(row, cell) {
  const opacity = Number(row.opacity || 1) * Number(cell.opacity || 1);
  return {
    visibility: cell.visibility || row.visibility,
    opacity: opacity < 1 ? String(opacity) : '',
    clipPath: cell.clipPath || row.clipPath,
    tx: row.tx + cell.tx,
    ty: row.ty + cell.ty,
    scale: row.scale * cell.scale,
    rotateX: cell.rotateX || row.rotateX,
    rotateZ: row.rotateZ + cell.rotateZ,
    filter: [row.filter, cell.filter].filter(Boolean).join(' '),
  };
}

function styleCell(cell, state) {
  cell.style.visibility = state.visibility;
  cell.style.opacity = state.opacity;
  cell.style.clipPath = state.clipPath;
  cell.style.translate = (state.tx || state.ty) ? `${state.tx}px ${state.ty}px` : '';
  cell.style.scale = state.scale !== 1 ? String(state.scale) : '';
  cell.style.transformOrigin = state.rotateX ? 'top center' : '';
  cell.style.transform = [
    state.rotateX && `perspective(900px) rotateX(${state.rotateX}deg)`,
    state.rotateZ && `rotate(${state.rotateZ}deg)`,
  ].filter(Boolean).join(' ');
  cell.style.filter = state.filter;
}

function computeRevealState(element, effect, amount, typeInfo, travel, easingUsed, drawNodes) {
  const state = {
    visibility: amount === 0 ? 'hidden' : 'inherit',
    opacity: '',
    clipPath: '',
    tx: 0,
    ty: 0,
    scale: 1,
    rotateX: 0,
    rotateZ: 0,
    filter: '',
  };

  if (effect === 'type' && typeInfo) {
    const {glyphs, caret} = typeInfo;
    const clamped = Math.min(1, Math.max(0, amount));
    const visibleCount = clamped === 0 ? 0 : Math.floor(glyphs.length * clamped);
    glyphs.forEach((glyph, index) => {
      glyph.style.visibility = index < visibleCount ? 'inherit' : 'hidden';
      glyph.style.opacity = '';
    });
    if (clamped > 0 && clamped < 0.999 && visibleCount > 0) {
      glyphs[visibleCount - 1].after(caret);
      caret.style.display = 'inline-block';
    } else {
      caret.style.display = 'none';
    }
    return state;
  }

  if (effect === 'write' && typeInfo) {
    const {glyphs, caret} = typeInfo;
    caret.style.display = 'none';
    const clamped = Math.min(1, Math.max(0, amount));
    const feather = 2.5;
    const cursor = clamped * (glyphs.length + feather);
    glyphs.forEach((glyph, index) => {
      if (clamped >= 1) {
        glyph.style.visibility = 'inherit';
        glyph.style.opacity = '';
        return;
      }
      const g = Math.min(1, Math.max(0, (cursor - index) / feather));
      glyph.style.visibility = g > 0 ? 'inherit' : 'hidden';
      glyph.style.opacity = g >= 1 ? '' : g.toFixed(3);
    });
    return state;
  }

  if (effect === 'recess-write') {
    const clamped = Math.min(1, Math.max(0, amount));
    const openRaw = Math.min(1, clamped / 0.36);
    const open = Easing.out(Easing.cubic)(openRaw);
    const insetY = 50 * (1 - open);
    state.clipPath = open < 0.999 ? `inset(${insetY.toFixed(2)}% 0 ${insetY.toFixed(2)}% 0)` : '';
    if (open < 0.995) {
      state.filter = `brightness(${(1 - 0.14 * (1 - open)).toFixed(3)})`;
    }
    if (typeInfo) {
      const {glyphs, caret} = typeInfo;
      caret.style.display = 'none';
      const writeRaw = Math.min(1, Math.max(0, (clamped - 0.26) / 0.74));
      const feather = 3.0;
      const cursor = writeRaw * (glyphs.length + feather);
      glyphs.forEach((glyph, index) => {
        if (writeRaw <= 0) {
          glyph.style.visibility = 'hidden';
          glyph.style.opacity = '';
          return;
        }
        if (writeRaw >= 1) {
          glyph.style.visibility = 'inherit';
          glyph.style.opacity = '';
          return;
        }
        const g = Math.min(1, Math.max(0, (cursor - index) / feather));
        glyph.style.visibility = g > 0 ? 'inherit' : 'hidden';
        glyph.style.opacity = g >= 1 ? '' : g.toFixed(3);
      });
    }
    return state;
  }

  if (effect === 'draw' && drawNodes?.length) {
    const clamped = Math.min(1, Math.max(0, amount));
    for (const item of drawNodes) {
      const {node, origDashArray, origDashOffset, origFillOpacity, hasFill} = item;
      if (clamped >= 1) {
        node.style.strokeDasharray = origDashArray;
        node.style.strokeDashoffset = origDashOffset;
        node.style.fillOpacity = origFillOpacity;
      } else {
        node.style.strokeDasharray = '1';
        node.style.strokeDashoffset = String((1 - clamped).toFixed(4));
        if (hasFill) {
          node.style.fillOpacity = String(Math.min(1, Math.max(0, (clamped - 0.55) / 0.45)).toFixed(3));
        }
      }
    }
    return state;
  }

  if (amount === 0) return state;
  const remaining = 1 - amount;
  const nonNegRemaining = Math.max(0, remaining);
  const clampedOpacity = Math.min(1, Math.max(0, amount));

  switch (effect) {
    case 'write':
      state.clipPath = nonNegRemaining ? `inset(0 ${100 * nonNegRemaining}% 0 0) fill-box` : '';
      break;
    case 'from-left':
    case 'from-right': {
      const direction = effect === 'from-left' ? -1 : 1;
      const lift = Math.max(0, Math.sin(Math.PI * Math.min(1, amount)));
      if (Math.abs(remaining) > 0.001) {
        state.tx = direction * (travel ?? 40) * remaining;
        state.ty = -6 * lift;
        state.rotateZ = direction * -2.2 * lift;
      }
      if (element.hasAttribute('data-video-paper') && lift > 0 && nonNegRemaining) {
        state.filter = `drop-shadow(${-direction * 5 * lift}px ${8 * lift}px 7px rgb(35 40 38 / 0.20))`;
      }
      break;
    }
    case 'paper-open':
      if (Math.abs(remaining) > 0.001) {
        state.rotateX = -72 * remaining;
        if (nonNegRemaining > 0.02) {
          state.filter = `brightness(${(1 - 0.14 * nonNegRemaining).toFixed(3)})`;
        }
      }
      break;
    case 'unroll':
      state.clipPath = nonNegRemaining ? `inset(0 0 ${100 * nonNegRemaining}% 0)` : '';
      if (Math.abs(remaining) > 0.001) state.ty = -12 * remaining;
      break;
    case 'power':
      state.clipPath = nonNegRemaining ? `inset(0 0 ${100 * nonNegRemaining}% 0)` : '';
      if (nonNegRemaining) state.filter = `brightness(${1 - 0.65 * nonNegRemaining})`;
      break;
    case 'rise':
      state.ty = 38 * remaining;
      state.opacity = String(clampedOpacity);
      break;
    case 'drop':
      state.ty = -44 * remaining;
      state.scale = 1 + 0.04 * nonNegRemaining;
      state.opacity = String(Math.min(1, clampedOpacity * 1.4));
      break;
    case 'zoom-in':
      state.scale = interpolate(amount, [0, 1], [0.84, 1]);
      state.opacity = String(Math.min(1, clampedOpacity * 1.25));
      if (nonNegRemaining > 0.02) {
        state.filter = `blur(${(6 * nonNegRemaining).toFixed(2)}px)`;
      }
      break;
    case 'pop':
      state.scale = easingUsed === 'spring'
        ? interpolate(amount, [0, 1], [0.74, 1])
        : interpolate(amount, [0, 0.72, 1], [0.74, 1.05, 1]);
      state.opacity = String(clampedOpacity);
      break;
    default:
      state.opacity = String(clampedOpacity);
  }
  return state;
}

function measure(element, viewport) {
  const box = element.getBoundingClientRect();
  const canvas = viewport.getBoundingClientRect();
  const width = viewport.clientWidth || deck.width;
  const height = viewport.clientHeight || deck.height;
  if (!canvas.width || !canvas.height) {
    return {x: 0, y: 0, w: 0, h: 0};
  }
  return {
    x: (box.left - canvas.left) * width / canvas.width,
    y: (box.top - canvas.top) * height / canvas.height,
    w: box.width * width / canvas.width,
    h: box.height * height / canvas.height,
  };
}

function unionBoxes(elements, viewport) {
  const boxes = elements.map((el) => measure(el, viewport));
  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.w));
  const maxY = Math.max(...boxes.map((b) => b.y + b.h));
  return {x: minX, y: minY, w: maxX - minX, h: maxY - minY};
}

function clampedPose(cx, cy, scale, W, H) {
  const tx = Math.min(0, Math.max(W - W * scale, W / 2 - cx * scale));
  const ty = Math.min(0, Math.max(H - H * scale, H / 2 - cy * scale));
  return {tx, ty, scale};
}

function highlightEnvelope(action, clearFrame, clearDuration, frame, fps) {
  if (frame < action.frame) return null;
  const elapsed = frame - action.frame;
  const traceFrames = Math.max(1, Math.round(fps * 0.4));
  const fadeFrames = Math.max(1, Math.round(fps * (clearFrame !== null ? clearDuration : 0.32)));
  const fadeStart = clearFrame !== null
    ? clearFrame - action.frame
    : (action.persist ? Infinity : Math.max(traceFrames, Math.round(fps * action.duration) - fadeFrames));

  const trace = progress(elapsed, 0, traceFrames);
  const fade = Number.isFinite(fadeStart) ? progress(elapsed, fadeStart, fadeFrames) : 0;
  const opacity = 1 - fade;
  if (opacity <= 0) return null;
  return {elapsed, trace, opacity};
}

function drawOverlayHighlight(node, box, action, envelope) {
  if (!envelope) {
    node.style.opacity = '0';
    return;
  }
  const {x, y, w, h} = box;
  const {trace, opacity} = envelope;
  if (action.kind === 'marker') {
    node.setAttribute('x', String(x - 4));
    node.setAttribute('y', String(y - 2));
    node.setAttribute('width', String(Math.max(0, (w + 8) * trace)));
    node.setAttribute('height', String(Math.max(0, h + 4)));
    node.style.opacity = String(opacity);
    return;
  }

  let d;
  if (action.kind === 'outline') {
    const p = 8;
    const r = 10;
    const left = x - p;
    const top = y - p;
    const right = x + w + p;
    const bottom = y + h + p;
    d = `M ${left + r} ${top} H ${right - r} A ${r} ${r} 0 0 1 ${right} ${top + r} V ${bottom - r} A ${r} ${r} 0 0 1 ${right - r} ${bottom} H ${left + r} A ${r} ${r} 0 0 1 ${left} ${bottom - r} V ${top + r} A ${r} ${r} 0 0 1 ${left + r} ${top} Z`;
  } else if (action.kind === 'circle') {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const rx = w / 2 + 18;
    const ry = h / 2 + 12;
    d = `M ${cx - rx * 0.92} ${cy - ry * 0.28} C ${cx - rx * 0.9} ${cy - ry * 1.12}, ${cx + rx * 0.98} ${cy - ry * 1.05}, ${cx + rx} ${cy + ry * 0.05} C ${cx + rx * 0.98} ${cy + ry * 1.08}, ${cx - rx * 0.96} ${cy + ry * 1.02}, ${cx - rx * 0.95} ${cy - ry * 0.12}`;
  } else if (action.kind === 'bracket') {
    d = `M ${x - 10} ${y - 2} Q ${x - 18} ${y + h / 2} ${x - 10} ${y + h + 2}`;
  } else {
    d = `M ${x} ${y + h + 8} Q ${x + w * 0.35} ${y + h + 2} ${x + w * 0.7} ${y + h + 6} T ${x + w} ${y + h + 5}`;
  }
  node.setAttribute('d', d);
  node.style.strokeDashoffset = String(1 - trace);
  node.style.opacity = String(opacity);
}

// math-verified: at 30 fps the lateral entrance and paper opening use 20 and 17 frames.
function Slide({scene, frame, morphContent, stageContent = false, stageExit = 0, stageEnter = 1, offset = 0}) {
  const host = useRef(null);
  const layer = useRef(null);
  const updateMotion = useRef(null);
  const {fps} = useVideoConfig();
  const {delayRender, continueRender, cancelRender} = useDelayRender();

  useLayoutEffect(() => {
    const root = host.current.shadowRoot ?? host.current.attachShadow({mode: 'open'});
    root.innerHTML = `<style>${withAssets(deck.stylesheet)}${styles}</style>${withAssets(scene.markup)}`;

    // Record IDs attached to elements marpBrowser may replace or wrap (e.g. <pre>, <!--fit--> headings).
    const trackedNodes = [...root.querySelectorAll('[data-el-id]')].map((el) => ({
      parent: el.parentElement,
      index: el.parentElement ? [...el.parentElement.children].indexOf(el) : -1,
      id: el.dataset.elId,
      kind: el.dataset.elKind,
    }));

    const marp = marpBrowser(root);

    for (const item of trackedNodes) {
      if (!root.querySelector(`[data-el-id="${CSS.escape(item.id)}"]`) && item.parent && item.index >= 0) {
        const replacement = item.parent.children[item.index];
        if (replacement) {
          replacement.dataset.elId = item.id;
          if (item.kind) replacement.dataset.elKind = item.kind;
        }
      }
    }

    const viewport = root.querySelector('.marpit');
    const targets = new Map([...root.querySelectorAll('[data-el-id]')].map((el) => [el.dataset.elId, el]));
    const originalFilters = new Map([...targets].map(([id, el]) => [id, el.style.filter]));

    const overlay = document.createElementNS(svgNs, 'svg');
    overlay.setAttribute('data-video-overlay', '');
    overlay.setAttribute('viewBox', `0 0 ${deck.width} ${deck.height}`);

    const defs = document.createElementNS(svgNs, 'defs');
    const blurId = `spotlight-blur-${scene.start}`;
    const blurFilter = document.createElementNS(svgNs, 'filter');
    blurFilter.setAttribute('id', blurId);
    blurFilter.setAttribute('x', '-30%');
    blurFilter.setAttribute('y', '-30%');
    blurFilter.setAttribute('width', '160%');
    blurFilter.setAttribute('height', '160%');
    const blurEffect = document.createElementNS(svgNs, 'feGaussianBlur');
    blurEffect.setAttribute('stdDeviation', '3');
    blurFilter.append(blurEffect);
    defs.append(blurFilter);

    const maskId = `spotlight-mask-${scene.start}`;
    const mask = document.createElementNS(svgNs, 'mask');
    mask.setAttribute('id', maskId);
    const maskBg = document.createElementNS(svgNs, 'rect');
    maskBg.setAttribute('x', '0');
    maskBg.setAttribute('y', '0');
    maskBg.setAttribute('width', '100%');
    maskBg.setAttribute('height', '100%');
    maskBg.setAttribute('fill', 'white');
    const maskGroup = document.createElementNS(svgNs, 'g');
    maskGroup.setAttribute('filter', `url(#${blurId})`);
    mask.append(maskBg, maskGroup);
    defs.append(mask);
    overlay.append(defs);

    const spotlightRect = document.createElementNS(svgNs, 'rect');
    spotlightRect.setAttribute('x', '0');
    spotlightRect.setAttribute('y', '0');
    spotlightRect.setAttribute('width', '100%');
    spotlightRect.setAttribute('height', '100%');
    spotlightRect.setAttribute('fill', 'rgb(18 22 26)');
    spotlightRect.setAttribute('mask', `url(#${maskId})`);
    spotlightRect.style.opacity = '0';
    overlay.append(spotlightRect);

    const highlights = new Map();
    const defaultStroke = {
      underline: '#d69500',
      outline: '#0784ba',
      circle: '#d69500',
      bracket: '#0784ba',
    };
    const defaultStrokeWidth = {
      underline: '4.5',
      outline: '3.5',
      circle: '4',
      bracket: '5',
    };

    for (const action of scene.actions.filter(({type}) => type === 'highlight')) {
      if (!['underline', 'outline', 'circle', 'bracket', 'marker'].includes(action.kind)) continue;
      if (action.kind === 'marker') {
        const rect = document.createElementNS(svgNs, 'rect');
        rect.setAttribute('rx', '5');
        rect.setAttribute('fill', action.color ?? 'rgba(250, 204, 21, 0.42)');
        rect.style.mixBlendMode = 'multiply';
        rect.style.opacity = '0';
        overlay.append(rect);
        highlights.set(action, rect);
      } else {
        const path = document.createElementNS(svgNs, 'path');
        path.setAttribute('pathLength', '1');
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', action.color ?? defaultStroke[action.kind]);
        path.setAttribute('stroke-width', defaultStrokeWidth[action.kind]);
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('stroke-linejoin', 'round');
        path.style.strokeDasharray = '1';
        path.style.opacity = '0';
        overlay.append(path);
        highlights.set(action, path);
      }
    }
    viewport.append(overlay);

    const glyphs = new Map();
    for (const action of scene.actions) {
      if ((action.type === 'reveal' || action.type === 'hide') &&
          (action.effect === 'type' || action.effect === 'write' || action.effect === 'recess-write') &&
          !glyphs.has(action.target)) {
        const targetEl = targets.get(action.target);
        if (targetEl && (action.effect === 'type' || !isVectorWrite(targetEl))) {
          glyphs.set(action.target, typeGlyphs(targetEl));
        }
      }
    }

    const drawMeta = new Map();
    const geomSel = 'path, line, polyline, polygon, rect, circle, ellipse';
    for (const action of scene.actions) {
      if ((action.type === 'reveal' || action.type === 'hide') && action.effect === 'draw' && !drawMeta.has(action.target)) {
        const targetEl = targets.get(action.target);
        if (!targetEl) continue;
        const nodes = targetEl.matches(geomSel) ? [targetEl] : [...targetEl.querySelectorAll(geomSel)];
        drawMeta.set(action.target, nodes.map((node) => {
          const origDashArray = node.style.strokeDasharray;
          const origDashOffset = node.style.strokeDashoffset;
          const origFillOpacity = node.style.fillOpacity;
          const fillAttr = (node.getAttribute('fill') ?? '').trim().toLowerCase();
          const styleFill = (node.style.fill ?? '').trim().toLowerCase();
          const hasFill = fillAttr !== 'none' && styleFill !== 'none';
          node.setAttribute('pathLength', '1');
          return {node, origDashArray, origDashOffset, origFillOpacity, hasFill};
        }));
      }
    }

    const splitMeta = new Map();
    for (const [id, el] of targets) {
      if (el.dataset.elKind !== 'bg-image') continue;
      const bgSection = el.closest('section[data-marpit-advanced-background="background"][data-marpit-advanced-background-split]');
      if (!bgSection) continue;
      const rawSplit = bgSection.style.getPropertyValue('--marpit-advanced-background-split');
      const targetPercent = Number.parseFloat(rawSplit) || 50;
      splitMeta.set(id, {
        section: bgSection,
        container: bgSection.querySelector('div[data-marpit-advanced-background-container]'),
        side: bgSection.getAttribute('data-marpit-advanced-background-split'),
        targetPercent,
      });
    }

    const contentSection = root.querySelector('section[data-marpit-advanced-background="content"]') ?? root.querySelector('section');
    const bgSection = root.querySelector('section[data-marpit-advanced-background="background"]');
    const pseudoSection = root.querySelector('section[data-marpit-advanced-background="pseudo"]');
    const bgContainer = bgSection?.querySelector('div[data-marpit-advanced-background-container]');
    const bgSide = bgSection?.getAttribute('data-marpit-advanced-background-split');
    const isSpecialBg = Boolean(contentSection?.matches('.invert, .accent, .grid, .tiles'));

    let contentOffsetX = 0;
    const contentFo = contentSection?.closest('foreignObject');
    if (contentSection && contentFo && (bgSide === 'left' || bgSide === 'right')) {
      const origFoWidth = contentFo.getAttribute('width');
      const origFoX = contentFo.getAttribute('x');
      if (origFoWidth && origFoWidth !== String(deck.width)) {
        contentFo.setAttribute('x', '0');
        contentFo.setAttribute('width', String(deck.width));
        contentSection.style.width = origFoWidth;
        if (origFoX) {
          contentSection.style.marginLeft = origFoX;
          contentOffsetX = origFoX.endsWith('%')
            ? (Number.parseFloat(origFoX) / 100) * deck.width
            : (Number.parseFloat(origFoX) || 0);
        }
      }
    }

    let backdrop = null;
    if (contentSection) {
      backdrop = document.createElement('div');
      backdrop.setAttribute('data-video-backdrop', '');
      contentSection.append(backdrop);
    }

    const origPositions = new Map();
    for (const [id, el] of targets) {
      if (!(el instanceof SVGElement)) {
        origPositions.set(id, {
          inline: el.style.position,
          isStatic: getComputedStyle(el).position === 'static',
        });
      }
    }

    layer.current = {
      viewport, overlay, targets, originalFilters, highlights, maskGroup, blurEffect, spotlightRect, glyphs,
      travel: new Map(), splitMeta, drawMeta, restBoxes: new Map(),
      contentSection, bgSection, pseudoSection, bgContainer, bgSide, isSpecialBg,
      contentOffsetX, backdrop, origPositions,
    };

    const handle = delayRender(`Loading slide "${scene.slide}"`);
    let active = true;
    viewport.getBoundingClientRect();
    Promise.all([
      ...scene.assets.map(loadImage),
      ...[...root.querySelectorAll('img[src]:not([src=""])')].filter((img) => img.getClientRects().length)
        .map((img) => img.decode()),
      ...themeFonts.map((font) => document.fonts.load(font)),
      document.fonts.ready,
    ]).then(() => autoScalingSettled(root, () => active)).then(() => {
      if (active) {
        updateMotion.current?.(true);
        continueRender(handle);
      }
    }).catch((error) => {
      if (active) cancelRender(error);
    });
    return () => {
      active = false;
      marp.cleanup();
      continueRender(handle);
    };
  }, [scene, delayRender, continueRender, cancelRender]);

  function applyMotion(refresh = false) {
    const {
      viewport, overlay, targets, originalFilters, highlights, maskGroup, blurEffect, spotlightRect, glyphs,
      travel, splitMeta, drawMeta, restBoxes,
      contentSection, bgSection, pseudoSection, bgContainer, bgSide, isSpecialBg,
      contentOffsetX, backdrop, origPositions,
    } = layer.current;
    const elementMeta = new Map((scene.elements ?? []).map((entry) => [entry.id, entry]));
    const revealedIds = new Set(scene.actions.filter((a) => a.type === 'reveal').map((a) => a.target));
    const elevatableKinds = new Set(['card', 'postit', 'alert', 'success', 'dark-block', 'quote', 'code', 'image']);
    const liftedIds = new Set();
    let liftBackdropDim = 0;

    const sceneFrames = Math.max(1, scene.end - scene.start);
    const hasOutgoingTransition = Boolean(scene.transition);
    const cleanupFrames = Math.min(
      Math.max(1, Math.round(fps * 0.35)),
      Math.max(1, Math.floor(sceneFrames / 4)),
    );
    const cleanupPad = Math.min(Math.round(fps * 0.1), Math.max(0, Math.floor(sceneFrames / 8)));
    const cleanupEnd = Math.max(1, sceneFrames - 1 - cleanupPad);
    const cleanupStart = Math.max(0, cleanupEnd - cleanupFrames);
    const artifactExitAlpha = stageExit > 0
      ? 0
      : hasOutgoingTransition
        ? (frame >= cleanupEnd ? 0 : 1 - progress(frame, cleanupStart, Math.max(1, cleanupEnd - cleanupStart), Easing.inOut(Easing.cubic)))
        : 1;

    const clearHighlights = scene.actions.filter((a) => a.type === 'clearHighlight');
    const highlightEnvelopes = new Map();
    for (const action of scene.actions) {
      if (action.type !== 'highlight') continue;
      const clearAction = clearHighlights.find(
        (c) => c.frame >= action.frame && (c.target === null || c.target === action.target),
      );
      const rawEnv = highlightEnvelope(action, clearAction?.frame ?? null, clearAction?.duration ?? 0.3, frame, fps);
      const env = rawEnv && rawEnv.opacity * artifactExitAlpha > 0.001
        ? {...rawEnv, opacity: rawEnv.opacity * artifactExitAlpha}
        : null;
      highlightEnvelopes.set(action, env);
    }

    // 1. Visibility (reveal/hide), transforms, and element-level highlights (pulse/glow)
    const rowReveals = new Map();
    for (const [id, element] of targets) {
      const meta = elementMeta.get(id) ?? {id, kind: 'custom', parent: null};
      const initiallyVisible = scene.initialVisibility === 'visible' || meta.kind === 'bg-image';
      const visActions = scene.actions.filter((a) => (a.type === 'reveal' || a.type === 'hide') && a.target === id);
      const splitInfo = splitMeta.get(id);
      const startsFullScreenSplit = Boolean(
        splitInfo && visActions[0]?.type === 'reveal' && visActions[0]?.effect === 'split-settle',
      );

      // A child without a reveal follows its parent until an explicit hide, including through nested rows.
      const followsParent = meta.parent && !revealedIds.has(id);
      let visAmount = startsFullScreenSplit ? 0 : (initiallyVisible || followsParent ? 1 : 0);
      let visEffect = startsFullScreenSplit ? 'split-settle' : 'fade';
      let easingUsed = 'smooth';

      for (const action of visActions) {
        if (frame < action.frame) break;
        if (action.type === 'reveal') {
          visEffect = action.effect;
          easingUsed = action.easing ?? defaultRevealEasing(visEffect);
          if (lateralEffect(visEffect) && (refresh || !travel.has(id))) {
            element.style.translate = '';
            if (element.matches('blockquote')) {
              const section = element.closest('section');
              const {x, w} = measure(element, section);
              const distance = visEffect === 'from-left' ? x + w : section.clientWidth - x;
              travel.set(id, Math.max(0, distance) + 12);
            } else {
              const width = element.offsetWidth ?? measure(element, viewport).w;
              travel.set(id, Math.max(28, Number.isFinite(width) ? width : 120));
            }
          }
          const durationFrames = Math.max(1, Math.round(fps * (action.duration ?? revealSeconds[visEffect] ?? 0.6)));
          visAmount = motionProgress(frame, action.frame, durationFrames, fps, easingUsed);
        } else {
          visEffect = action.effect;
          easingUsed = action.easing ?? 'smooth';
          const durationFrames = Math.max(1, Math.round(fps * (action.duration ?? 0.45)));
          visAmount = 1 - motionProgress(frame, action.frame, durationFrames, fps, easingUsed);
        }
      }

      let revealState;
      if (splitInfo && visEffect === 'split-settle') {
        const clampedSplit = Math.min(1, Math.max(0, visAmount));
        const pct = Math.min(100, Math.max(5, interpolate(visAmount, [0, 1], [100, splitInfo.targetPercent])));
        splitInfo.section.style.setProperty('--marpit-advanced-background-split', `${pct}%`);
        const lift = Math.sin(Math.PI * clampedSplit);
        if (splitInfo.container) {
          const edgeShadowX = splitInfo.side === 'right' ? -10 : 10;
          splitInfo.container.style.boxShadow = lift > 0.01
            ? `${edgeShadowX}px 0 32px rgb(32 68 88 / ${(0.34 * lift).toFixed(3)})`
            : '';
        }
        revealState = {
          visibility: 'inherit',
          opacity: '',
          clipPath: '',
          tx: 0,
          ty: 0,
          scale: interpolate(clampedSplit, [0, 1], [1.04, 1]),
          rotateX: 0,
          rotateZ: 0,
          filter: '',
        };
      } else {
        if (splitInfo) {
          splitInfo.section.style.setProperty('--marpit-advanced-background-split', `${splitInfo.targetPercent}%`);
          if (splitInfo.container) splitInfo.container.style.boxShadow = '';
        }
        revealState = computeRevealState(
          element, visEffect, visAmount, glyphs.get(id), travel.get(id), easingUsed, drawMeta.get(id),
        );
      }

      if (element.matches('tr, td, th')) {
        if (visAmount === 0) revealState = {...restingState, opacity: '0'};
        if (element.matches('tr')) {
          rowReveals.set(element, revealState);
          for (const cell of element.cells) {
            if (!targets.has(cell.dataset.elId)) styleCell(cell, revealState);
          }
          revealState = {...restingState, visibility: revealState.visibility};
        } else if (rowReveals.has(element.parentElement)) {
          revealState = combineReveals(rowReveals.get(element.parentElement), revealState);
        }
      }

      // Accumulate transform / resetTransform
      const pose = scene.actions.reduce((acc, action) => {
        if (frame < action.frame || !['transform', 'resetTransform'].includes(action.type) || action.target !== id) {
          return acc;
        }
        const goal = action.type === 'transform'
          ? {dx: action.dx, dy: action.dy, scale: action.scale, rotate: action.rotate}
          : {dx: 0, dy: 0, scale: 1, rotate: 0};
        const t = motionProgress(
          frame, action.frame, Math.round(fps * action.duration), fps, action.easing ?? 'smooth',
        );
        return {
          dx: interpolate(t, [0, 1], [acc.dx, goal.dx]),
          dy: interpolate(t, [0, 1], [acc.dy, goal.dy]),
          scale: interpolate(t, [0, 1], [acc.scale, goal.scale]),
          rotate: interpolate(t, [0, 1], [acc.rotate, goal.rotate]),
        };
      }, {dx: 0, dy: 0, scale: 1, rotate: 0});

      // Accumulate pulse / glow / lift highlights on this element
      let pulseScale = 1;
      let liftTx = 0;
      let liftTy = 0;
      let liftRotX = 0;
      let liftRotY = 0;
      let isLifted = false;
      const highlightFilters = [];
      for (const action of scene.actions) {
        if (action.type !== 'highlight' || action.target !== id) continue;
        if (!['pulse', 'glow', 'lift'].includes(action.kind)) continue;
        const env = highlightEnvelopes.get(action);
        if (!env) continue;
        if (action.kind === 'pulse') {
          const wave = Math.sin((env.elapsed / fps) * Math.PI * 3.5);
          pulseScale *= 1 + 0.06 * Math.abs(wave) * env.opacity;
          const color = action.color ?? 'rgba(214, 149, 0, 0.55)';
          highlightFilters.push(`drop-shadow(0 0 ${10 * env.opacity}px ${color})`);
        } else if (action.kind === 'lift') {
          if (refresh || !restBoxes.has(id)) {
            const prevContentTx = contentSection?.style.translate ?? '';
            const prevTx = element.style.translate;
            const prevScale = element.style.scale;
            const prevTransform = element.style.transform;
            if (contentSection) contentSection.style.translate = '';
            element.style.translate = '';
            element.style.scale = '';
            element.style.transform = '';
            restBoxes.set(id, measure(element, viewport));
            if (contentSection) contentSection.style.translate = prevContentTx;
            element.style.translate = prevTx;
            element.style.scale = prevScale;
            element.style.transform = prevTransform;
          }
          const elev = env.trace * env.opacity;
          if (elev > 0.001) {
            isLifted = true;
            liftedIds.add(id);
            if (contentSection?.contains(element)) {
              liftBackdropDim = Math.max(liftBackdropDim, 0.25 * elev);
            }
            const W = viewport.clientWidth || deck.width;
            const H = viewport.clientHeight || deck.height;
            const box = restBoxes.get(id);
            const marginX = 56;
            const marginY = 48;
            const maxFitScale = Math.min(
              (W - 2 * marginX) / Math.max(1, box.w),
              (H - 2 * marginY) / Math.max(1, box.h),
            );
            const targetScale = Math.min(1.55, Math.max(1.04, maxFitScale));
            pulseScale *= interpolate(elev, [0, 1], [1, targetScale]);
            const scaledW = box.w * targetScale;
            const scaledH = box.h * targetScale;
            const restCx = box.x + box.w / 2;
            const restCy = box.y + box.h / 2;
            const desiredCx = restCx + (W / 2 - restCx) * 0.9;
            const desiredCy = restCy + (H / 2 - restCy) * 0.9;
            const minCx = Math.min(W / 2, scaledW / 2 + marginX);
            const maxCx = Math.max(W / 2, W - scaledW / 2 - marginX);
            const minCy = Math.min(H / 2, scaledH / 2 + marginY);
            const maxCy = Math.max(H / 2, H - scaledH / 2 - marginY);
            const clampedCx = Math.min(maxCx, Math.max(minCx, desiredCx));
            const clampedCy = Math.min(maxCy, Math.max(minCy, desiredCy));
            liftTx += (clampedCx - restCx) * elev;
            liftTy += (clampedCy - restCy) * elev;
            const wave = Math.sin((env.elapsed / fps) * Math.PI * 1.4);
            liftRotX += 2.5 * elev;
            liftRotY += 2.2 * wave * elev;
            const sx = (18 - 10 * wave) * elev;
            const sy = (38 + 8 * elev) * elev;
            const blur = 22 + 34 * elev;
            const alpha = 0.42 * elev;
            highlightFilters.push(
              `drop-shadow(${sx.toFixed(1)}px ${sy.toFixed(1)}px ${blur.toFixed(1)}px rgb(18 28 38 / ${alpha.toFixed(3)}))`,
              `drop-shadow(0 ${(10 * elev).toFixed(1)}px ${(18 * elev).toFixed(1)}px rgb(15 23 42 / ${(0.22 * elev).toFixed(3)}))`,
            );
          }
        } else {
          const color = action.color ?? '#f59e0b';
          highlightFilters.push(`drop-shadow(0 0 ${14 * env.opacity}px ${color})`);
        }
      }

      const totalTx = revealState.tx + pose.dx + liftTx;
      const totalTy = revealState.ty + pose.dy + liftTy;
      const totalScale = revealState.scale * pose.scale * pulseScale;
      const totalRotateZ = revealState.rotateZ + pose.rotate;

      element.style.visibility = revealState.visibility;
      element.style.opacity = revealState.visibility === 'hidden' ? '0' : revealState.opacity;
      element.style.clipPath = revealState.clipPath;
      element.style.translate = (totalTx || totalTy) ? `${totalTx}px ${totalTy}px` : '';
      element.style.scale = totalScale !== 1 ? String(totalScale) : '';
      element.style.zIndex = isLifted ? '9998' : '';

      const transformParts = [];
      if (revealState.rotateX) {
        element.style.transformOrigin = 'top center';
        transformParts.push(`perspective(900px) rotateX(${revealState.rotateX}deg)`);
      } else if (liftRotX || liftRotY) {
        element.style.transformOrigin = 'center';
        transformParts.push(`perspective(900px) rotateX(${liftRotX.toFixed(2)}deg) rotateY(${liftRotY.toFixed(2)}deg)`);
      } else {
        element.style.transformOrigin = '';
      }
      if (totalRotateZ) transformParts.push(`rotate(${totalRotateZ}deg)`);
      element.style.transform = transformParts.join(' ');

      const originalFilter = originalFilters.get(id);
      const motionFilters = [revealState.filter, ...highlightFilters].filter(Boolean);
      element.style.filter = motionFilters.length
        ? [originalFilter === 'none' ? '' : originalFilter, ...motionFilters].filter(Boolean).join(' ')
        : originalFilter;
    }

    for (const {caret} of glyphs.values()) {
      if (artifactExitAlpha <= 0) {
        caret.style.display = 'none';
        caret.style.opacity = '';
      } else if (artifactExitAlpha < 1) {
        caret.style.opacity = String(artifactExitAlpha);
      } else {
        caret.style.opacity = '';
      }
    }

    // 2. Overlay SVG highlights (underline, outline, circle, bracket, marker)
    for (const [action, node] of highlights) {
      const targetEl = targets.get(action.target);
      if (!targetEl) continue;
      drawOverlayHighlight(node, measure(targetEl, viewport), action, highlightEnvelopes.get(action));
    }

    // 3. Real Z-layered backdrop for elevatable surfaces; soft light beam fallback otherwise
    const W = viewport.clientWidth || deck.width;
    const H = viewport.clientHeight || deck.height;
    const spotState = scene.actions.reduce((acc, action) => {
      if (frame < action.frame || !['spotlight', 'clearSpotlight'].includes(action.type)) return acc;
      const t = progress(frame, action.frame, Math.round(fps * action.duration), Easing.inOut(Easing.cubic));
      if (action.type === 'spotlight') {
        const nextBoxes = action.targets
          .map((id) => targets.get(id))
          .filter(Boolean)
          .map((el) => measure(el, viewport));
        const canMorph = acc.dim > 0.02 && acc.boxes.length === nextBoxes.length && nextBoxes.length > 0;
        const boxes = canMorph
          ? nextBoxes.map((nb, i) => ({
              x: interpolate(t, [0, 1], [acc.boxes[i].x, nb.x]),
              y: interpolate(t, [0, 1], [acc.boxes[i].y, nb.y]),
              w: interpolate(t, [0, 1], [acc.boxes[i].w, nb.w]),
              h: interpolate(t, [0, 1], [acc.boxes[i].h, nb.h]),
            }))
          : nextBoxes;
        return {
          dim: interpolate(t, [0, 1], [acc.dim, action.dim]),
          boxes,
          targets: action.targets,
          padding: canMorph ? interpolate(t, [0, 1], [acc.padding, action.padding]) : action.padding,
          radius: canMorph ? interpolate(t, [0, 1], [acc.radius, action.radius]) : action.radius,
          softness: canMorph ? interpolate(t, [0, 1], [acc.softness, action.softness ?? 3]) : (action.softness ?? 3),
        };
      }
      return {
        ...acc,
        dim: interpolate(t, [0, 1], [acc.dim, 0]),
      };
    }, {dim: 0, boxes: [], targets: [], padding: 14, radius: 12, softness: 3});

    spotState.dim *= artifactExitAlpha;

    const useLayerBackdrop = Boolean(
      backdrop &&
      spotState.dim > 0.001 &&
      spotState.targets.length > 0 &&
      spotState.targets.every((id) => {
        const el = targets.get(id);
        if (!el || el instanceof SVGElement || !contentSection?.contains(el)) return false;
        const kind = elementMeta.get(id)?.kind;
        return liftedIds.has(id) || elevatableKinds.has(kind);
      }),
    );

    const elevatedSpotIds = useLayerBackdrop ? new Set(spotState.targets) : new Set();
    for (const [id, el] of targets) {
      if (el instanceof SVGElement) continue;
      const lifted = liftedIds.has(id);
      const spotElevated = elevatedSpotIds.has(id);
      const posInfo = origPositions.get(id);
      if (lifted || spotElevated) {
        el.style.zIndex = lifted ? '9998' : '9500';
        if (posInfo?.isStatic) el.style.position = 'relative';
      } else {
        el.style.zIndex = '';
        if (posInfo) el.style.position = posInfo.inline;
      }
    }

    const standaloneLiftBackdrop = Boolean(
      backdrop && !useLayerBackdrop && spotState.dim <= 0.001 && liftBackdropDim > 0.001,
    );

    const hasElevatedOverlay = liftedIds.size > 0 || useLayerBackdrop || standaloneLiftBackdrop;
    if (contentSection) {
      contentSection.style.overflow = hasElevatedOverlay ? 'visible' : '';
    }

    while (maskGroup.firstChild) maskGroup.firstChild.remove();
    if (useLayerBackdrop || standaloneLiftBackdrop) {
      spotlightRect.style.opacity = '0';
      const focalBoxes = (useLayerBackdrop && spotState.boxes.length)
        ? spotState.boxes
        : [...liftedIds].map((id) => targets.get(id)).filter(Boolean).map((el) => measure(el, viewport));
      let cx = W / 2;
      let cy = H / 2;
      if (focalBoxes.length) {
        const minX = Math.min(...focalBoxes.map((b) => b.x));
        const minY = Math.min(...focalBoxes.map((b) => b.y));
        const maxX = Math.max(...focalBoxes.map((b) => b.x + b.w));
        const maxY = Math.max(...focalBoxes.map((b) => b.y + b.h));
        cx = (minX + maxX) / 2;
        cy = (minY + maxY) / 2;
      }
      const effectiveDim = useLayerBackdrop ? Math.max(spotState.dim, liftBackdropDim) : liftBackdropDim;
      const offsetX = contentOffsetX * (W / deck.width);
      backdrop.style.left = `${-offsetX}px`;
      backdrop.style.top = '0px';
      backdrop.style.right = 'auto';
      backdrop.style.bottom = 'auto';
      backdrop.style.width = `${W}px`;
      backdrop.style.height = `${H}px`;
      backdrop.style.visibility = 'visible';
      backdrop.style.opacity = String(effectiveDim);
      backdrop.style.background = `radial-gradient(circle at ${cx.toFixed(1)}px ${cy.toFixed(1)}px, rgb(18 24 32 / 0.55) 0%, rgb(15 20 28 / 0.88) 65%, rgb(12 16 24 / 1) 100%)`;
      if (pseudoSection) {
        pseudoSection.style.opacity = String(Math.max(0.15, 1 - effectiveDim * 0.85));
      }
    } else {
      if (backdrop) {
        backdrop.style.visibility = 'hidden';
        backdrop.style.opacity = '0';
      }
      if (pseudoSection) {
        pseudoSection.style.opacity = '';
      }
      spotlightRect.style.opacity = String(spotState.dim);
      blurEffect.setAttribute('stdDeviation', String(Math.max(12, spotState.softness * 3.5)));
      if (spotState.dim > 0) {
        for (const {x, y, w, h} of spotState.boxes) {
          const cutout = document.createElementNS(svgNs, 'rect');
          cutout.setAttribute('x', String(x - spotState.padding));
          cutout.setAttribute('y', String(y - spotState.padding));
          cutout.setAttribute('width', String(Math.max(0, w + 2 * spotState.padding)));
          cutout.setAttribute('height', String(Math.max(0, h + 2 * spotState.padding)));
          cutout.setAttribute('rx', String(spotState.radius));
          cutout.setAttribute('ry', String(spotState.radius));
          cutout.setAttribute('fill', 'black');
          maskGroup.append(cutout);
        }
      }
    }

    // 4. Clamped Cinema Camera (zoom / pan / resetView)
    const camera = scene.actions.reduce((pose, action) => {
      if (frame < action.frame || !['zoom', 'pan', 'resetView'].includes(action.type)) return pose;
      let end = widePose;
      if (action.type === 'zoom') {
        const els = action.targets.map((id) => targets.get(id)).filter(Boolean);
        if (els.length) {
          const {x, y, w, h} = unionBoxes(els, viewport);
          let targetScale = action.scale;
          if (targetScale === 'auto') {
            const availW = Math.max(1, W - 2 * action.padding);
            const availH = Math.max(1, H - 2 * action.padding);
            targetScale = Math.min(2.4, Math.max(1.12, Math.min(availW / Math.max(1, w), availH / Math.max(1, h))));
          }
          end = clampedPose(x + w / 2, y + h / 2, targetScale, W, H);
        }
      } else if (action.type === 'pan') {
        const scale = action.scale ?? pose.scale;
        end = clampedPose((action.x / 100) * W, (action.y / 100) * H, scale, W, H);
      }
      const amount = motionProgress(
        frame, action.frame, Math.round(fps * action.duration), fps, action.easing ?? 'smooth',
      );
      return {
        tx: interpolate(amount, [0, 1], [pose.tx, end.tx]),
        ty: interpolate(amount, [0, 1], [pose.ty, end.ty]),
        scale: interpolate(amount, [0, 1], [pose.scale, end.scale]),
      };
    }, widePose);

    viewport.style.transformOrigin = '0 0';
    viewport.style.transform = `translate(${camera.tx}px, ${camera.ty}px) scale(${camera.scale})`;

    // 5. Fixed-workspace stage transition (elements & side photo glide while --ground stays fixed)
    const hasSplitSettle = scene.actions.some((a) => a.type === 'reveal' && a.effect === 'split-settle');
    if (stageExit > 0) {
      if (bgContainer && bgSide) {
        bgContainer.style.translate = `${(bgSide === 'right' ? 100 : -100) * stageExit}% 0`;
        bgContainer.style.opacity = String(1 - 0.35 * stageExit);
      } else if (bgSection) {
        bgSection.style.opacity = String(1 - stageExit);
      }
      if (contentSection) {
        if (!isSpecialBg) {
          const dx = bgSide === 'left' ? 56 * stageExit : bgSide === 'right' ? -56 * stageExit : -48 * stageExit;
          contentSection.style.translate = `${dx}px 0`;
        } else {
          contentSection.style.translate = '';
        }
        contentSection.style.opacity = String(1 - stageExit);
      }
      overlay.style.opacity = String(1 - stageExit);
      if (!isSpecialBg) {
        const dx = bgSide === 'left' ? 56 * stageExit : bgSide === 'right' ? -56 * stageExit : -48 * stageExit;
        overlay.style.translate = `${dx}px 0`;
      } else {
        overlay.style.translate = '';
      }
    } else if (stageEnter < 1) {
      if (bgContainer && bgSide) {
        if (hasSplitSettle) {
          bgContainer.style.translate = '';
          bgContainer.style.opacity = String(stageEnter);
        } else {
          bgContainer.style.translate = `${(bgSide === 'right' ? 100 : -100) * (1 - stageEnter)}% 0`;
          bgContainer.style.opacity = String(0.35 + 0.65 * stageEnter);
        }
      } else if (bgSection) {
        bgSection.style.opacity = String(stageEnter);
      }
      if (contentSection) {
        if (!isSpecialBg) {
          const dx = bgSide === 'right' ? -40 * (1 - stageEnter) : 40 * (1 - stageEnter);
          contentSection.style.translate = `${dx}px 0`;
        } else {
          contentSection.style.translate = '';
        }
        contentSection.style.opacity = String(stageEnter);
      }
      overlay.style.opacity = String(stageEnter);
      if (!isSpecialBg) {
        const dx = bgSide === 'right' ? -40 * (1 - stageEnter) : 40 * (1 - stageEnter);
        overlay.style.translate = `${dx}px 0`;
      } else {
        overlay.style.translate = '';
      }
    } else {
      if (contentSection) {
        contentSection.style.translate = '';
        contentSection.style.opacity = '';
      }
      overlay.style.opacity = '';
      overlay.style.translate = '';
      if (bgContainer) {
        bgContainer.style.translate = '';
        bgContainer.style.opacity = '';
      }
      if (bgSection) {
        bgSection.style.opacity = '';
      }
    }
  }

  useLayoutEffect(() => {
    updateMotion.current = applyMotion;
    applyMotion();
  });

  return <div ref={host} data-slide={scene.slide}
    data-morph-content={morphContent ? '' : undefined}
    data-stage-content={stageContent ? '' : undefined}
    style={offset ? {...cover, translate: `${offset}px 0`} : cover} />;
}

function clipAgainstPanel(side, left, right) {
  if (side === 'left') return `inset(0 0 0 ${right}%)`;
  if (side === 'right') return `inset(0 ${100 - left}% 0 0)`;
  return undefined;
}

function MovingPanel({from, to, left, right, amount}) {
  const corner = 28 * Math.sin(Math.PI * amount);
  const image = (panel, opacity) => panel.image && <div style={{
    ...cover, opacity, backgroundImage: withAssets(panel.image),
    backgroundSize: 'cover', backgroundPosition: 'center',
  }} />;
  return <div data-background-morph style={{
    position: 'absolute', top: 0, bottom: 0, left: `${left}%`, right: `${100 - right}%`,
    overflow: 'hidden', borderRadius: corner, background: '#204458',
    boxShadow: `0 12px 30px rgb(32 68 88 / ${0.23 * Math.sin(Math.PI * amount)})`,
  }}>
    {image(from, 1)}
    {image(to, from.image ? progress(amount, 0.24, 0.52, Easing.inOut(Easing.cubic)) : 1)}
  </div>;
}

function CallLayout({calls, frame, fps, children}) {
  const call = calls.find(({start, end}) => frame >= start && frame < end);
  let amount = 0;
  let speaker;
  let cameraOff = [];
  if (call) {
    const lastFrame = call.end - 1;
    const zoomFrames = Math.max(1, Math.min(Math.round(fps * 0.52), Math.floor((lastFrame - call.start) / 2)));
    const enter = progress(frame, call.start, zoomFrames, Easing.out(Easing.cubic));
    const exit = 1 - progress(frame, lastFrame - zoomFrames, zoomFrames, Easing.inOut(Easing.cubic));
    amount = Math.min(enter, exit);
    for (const change of call.changes) {
      if (change.frame > frame) break;
      if (change.speaker !== undefined) speaker = change.speaker;
      if (change.cameraOff !== undefined) cameraOff = change.cameraOff;
    }
  }
  // math-verified: the slide's settled right edge is at 80.5% and the card rail starts at 82.5%.
  const scale = 1 - 0.21 * amount;
  const railWidth = deck.width * 0.16;
  const cardHeight = Math.min(railWidth * 0.7, deck.height * 0.38);
  const corner = Math.min(deck.height * 0.018, railWidth * 0.07);
  const nameSize = Math.min(deck.height * 0.02, railWidth * 0.09);
  const cardOpacity = interpolate(amount, [0.78, 1], [0, 1], {extrapolateLeft: 'clamp'});
  const mediaStyle = {...cover, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 38%'};
  return <div style={{...cover, overflow: 'hidden', background: deck.ground}}>
    <div style={{...cover, background: '#10141b', opacity: amount}} />
    <div data-call-slide style={{
      ...cover, overflow: 'hidden', borderRadius: corner * amount, transformOrigin: 'top left',
      transform: amount ? `translate(${deck.width * 0.015 * amount}px, ${deck.height * (1 - scale) / 2}px) scale(${scale})` : undefined,
    }}>
      {children}
    </div>
    {call && <aside data-call-cards style={{
      position: 'absolute', right: '1.5%', top: '50%', width: railWidth, opacity: cardOpacity,
      transform: `translate(${(1 - cardOpacity) * corner}px, -50%)`,
      display: 'grid', gap: corner * 0.7, font: `600 ${nameSize}px "Josefin Sans", sans-serif`, color: '#f1f5f8',
    }}>
      {call.participants.map(({id, name, portrait, avatar}) => {
        const off = cameraOff.includes(id);
        const clip = !off && call.clips.find(entry =>
          entry.participant === id && frame >= entry.start && frame < entry.end);
        const speaking = speaker === id;
        return <div key={id} data-call-participant={id} data-camera={off ? 'off' : 'on'}
          data-speaking={speaking} style={{
            position: 'relative', height: cardHeight, overflow: 'hidden', borderRadius: corner,
            background: '#242d3b', boxShadow: `inset 0 0 0 1px #4b5c69`,
          }}>
          {off ? <Img src={staticFile(`deck-assets/${avatar}`)} style={{
            position: 'absolute', width: cardHeight * 0.55, height: cardHeight * 0.55, left: '50%', top: '43%',
            transform: 'translate(-50%, -50%)', borderRadius: '50%', objectFit: 'cover',
          }} /> : clip ? (
            <Sequence key={clip.start} from={clip.start} durationInFrames={clip.end - clip.start} layout="none"
              showInTimeline={false}>
              <OffthreadVideo muted src={staticFile(`deck-assets/${clip.asset}`)}
                trimBefore={clip.trimBefore} style={mediaStyle} />
            </Sequence>
          ) : <Img src={staticFile(`deck-assets/${portrait}`)} style={mediaStyle} />}
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0, padding: corner * 0.65,
            display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: corner * 0.25,
            alignItems: 'baseline', background: off ? '#242d3b' : 'linear-gradient(transparent, #10141beb)',
          }}>
            <span>{name}</span>
            {off && <small style={{fontSize: '0.75em', color: '#d2dbe6'}}>Câmera desligada</small>}
          </div>
          {speaking && <div style={{...cover, border: `${Math.max(1, deck.height * 0.003)}px solid #c8f393`, borderRadius: corner}} />}
        </div>;
      })}
    </aside>}
  </div>;
}

function Scene({scene, previous}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const transition = previous?.transition;
  const kind = typeof transition === 'string' ? transition : transition?.kind;
  const stage = kind === 'stage';
  const wipe = kind === 'wipe';
  const morph = kind === 'morph';
  const sheet = kind === 'sheet';
  // math-verified: at 30 fps stage, morph, sheet, wipe and dissolve use 33, 33, 21, 18 and 12 frames.
  const defaultSeconds = (stage || morph) ? 1.1 : sheet ? 0.7 : wipe ? 0.6 : 0.4;
  const transitionSeconds = typeof transition === 'object' && transition?.duration ? transition.duration : defaultSeconds;
  const duration = Math.min(scene.end - scene.start, Math.round(fps * transitionSeconds));
  const transitioning = Boolean(kind) && frame < duration;
  const amount = transitioning ? progress(frame, 0, Math.max(1, duration - 1),
    sheet ? Easing.bezier(0.5, 0.05, 0.15, 1) : Easing.inOut(Easing.cubic)) : 1;
  const movingPanel = morph && transitioning;
  const staging = stage && transitioning;
  let outgoingStyle = cover;
  let incomingStyle = cover;
  let outgoingOffset = 0;
  let incomingOffset = 0;
  let stageExit = 0;
  let stageEnter = 1;
  let panel;
  if (staging) {
    stageExit = progress(frame, 0, Math.max(1, Math.round(duration * 0.62)), Easing.inOut(Easing.cubic));
    stageEnter = progress(frame, Math.round(duration * 0.30), Math.max(1, Math.round(duration * 0.68)), Easing.out(Easing.cubic));
  } else if (movingPanel) {
    const from = previous.panel;
    const to = scene.panel;
    const atEdge = (side) => side === 'left' ? [0, 0] : [100, 100];
    const start = from.bounds ?? atEdge(to.side);
    const end = to.bounds ?? atEdge(from.side);
    const left = interpolate(amount, [0, 1], [start[0], end[0]]);
    const right = interpolate(amount, [0, 1], [start[1], end[1]]);
    outgoingStyle = {
      ...cover, opacity: 1 - progress(frame, 0, Math.max(1, Math.round(duration * 0.47))),
      clipPath: clipAgainstPanel(from.side, left, right),
    };
    incomingStyle = {...cover, clipPath: clipAgainstPanel(to.side, left, right)};
    outgoingOffset = (from.side === 'left' ? 26 : -26) * amount;
    incomingOffset = (to.side === 'right' ? -38 : 38) * (1 - amount);
    panel = <MovingPanel from={from} to={to} left={left} right={right} amount={amount} />;
  } else if (sheet && transitioning) {
    // The current page recedes while the next one slides over it, casting a shadow from its leading edge.
    outgoingStyle = {...cover, translate: `${-22 * amount}% 0`, filter: `brightness(${1 - 0.14 * amount})`};
    incomingStyle = {...cover, translate: `${100 * (1 - amount)}% 0`,
      boxShadow: `-14px 0 34px rgb(35 40 38 / ${0.34 * (1 - amount)})`};
  } else if (transitioning) {
    incomingStyle = wipe
      ? {...cover, clipPath: `inset(0 ${100 * (1 - amount)}% 0 0)`}
      : {...cover, opacity: amount};
  }
  const slide = <div style={{...cover, overflow: 'hidden', background: deck.ground}}>
    {panel}
    {transitioning && <div style={outgoingStyle}>
      <Slide scene={previous} frame={previous.end - previous.start - 1 + (previous.photo ? frame : 0)}
        morphContent={movingPanel} stageContent={staging} stageExit={stageExit} offset={outgoingOffset} />
    </div>}
    <div style={incomingStyle}>
      <Slide scene={scene} frame={frame}
        morphContent={movingPanel} stageContent={staging} stageEnter={stageEnter} offset={incomingOffset} />
    </div>
    {wipe && transitioning && <div style={{
      position: 'absolute', top: 0, bottom: 0, left: `${amount * 100}%`,
      width: 8, background: '#0784ba', opacity: Math.sin(Math.PI * amount),
    }} />}
  </div>;
  return scene.calls ? <CallLayout calls={scene.calls} frame={frame} fps={fps}>{slide}</CallLayout> : slide;
}

function Video() {
  return <>
    <div style={cover}>
      {deck.audio && <Html5Audio name="Narração" src={staticFile(`deck-assets/${deck.audio}`)} />}
      {deck.scenes.map((scene, index) => (
        <Sequence key={scene.start} name={scene.slide} from={scene.start} durationInFrames={scene.end - scene.start}>
          {scene.markers?.map(({id, frame}) => <Marker key={id} from={frame} name={id} />)}
          <Scene scene={scene} previous={deck.scenes[index - 1]} />
        </Sequence>
      ))}
    </div>
  </>;
}

registerRoot(() => <Composition id="MarpVideo" component={Video} fps={deck.fps}
  width={deck.width} height={deck.height} durationInFrames={deck.scenes.at(-1).end} />);
