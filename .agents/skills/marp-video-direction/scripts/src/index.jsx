import React, {useLayoutEffect, useRef} from 'react';
import {
  Composition,
  Easing,
  Html5Audio,
  interpolate,
  Marker,
  registerRoot,
  Sequence,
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

const wide = {x: 50, y: 50, scale: 1};
const cover = {position: 'absolute', inset: 0};
const assetUrl = staticFile('deck-assets');
const withAssets = (text) => text.replaceAll('__MARPV_ASSETS__', assetUrl);
const svgNs = 'http://www.w3.org/2000/svg';

function progress(frame, start, duration, easing = Easing.out(Easing.cubic)) {
  return interpolate(frame, [start, start + Math.max(1, duration)], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing,
  });
}

const styles = `
  :host { display: block; overflow: hidden; }
  .marpit { position: relative; }
  .marpit > svg { display: block; width: 100%; height: 100%; }
  .marpit *, .marpit *::before, .marpit *::after { animation: none !important; transition: none !important; }
  :host([data-morph-content]) .marpit > svg > foreignObject > section { background: transparent !important; }
  :host([data-morph-content]) section[data-marpit-advanced-background="background"] { opacity: 0 !important; }
  [data-video-overlay] {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    overflow: visible;
    z-index: 9999;
  }
  [data-video-paper] {
    position: relative;
    isolation: isolate;
    box-shadow: var(--shadow-external), 2px 5px 10px rgb(35 40 38 / 0.15);
  }
  [data-video-paper]::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    z-index: -1;
    mix-blend-mode: multiply;
    opacity: 0.20;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='128' height='128'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.63' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3CfeComponentTransfer%3E%3CfeFuncA type='linear' slope='0' intercept='1'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E") repeat;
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
  return glyphs;
}

const revealSeconds = {
  type: 0.72, write: 0.45, 'from-left': 0.68, 'from-right': 0.68, 'paper-open': 0.58, unroll: 0.52, power: 0.66,
};
const lateralEffect = (effect) => effect === 'from-left' || effect === 'from-right';

function revealEasing(effect) {
  if (['pop', 'type'].includes(effect)) return Easing.linear;
  if (lateralEffect(effect)) return Easing.bezier(0.26, 0.64, 0.35, 1);
  return undefined;
}

function computeRevealState(element, effect, amount, glyphs, travel, explicitVisible) {
  const state = {
    visibility: amount === 0 ? 'hidden' : (explicitVisible ? 'visible' : ''),
    opacity: '',
    clipPath: '',
    tx: 0,
    ty: 0,
    scale: 1,
    rotateX: 0,
    filter: '',
  };

  if (effect === 'type' && glyphs) {
    const visibleCount = amount === 0 ? 0 : Math.floor(glyphs.length * amount);
    glyphs.forEach((glyph, index) => {
      glyph.style.visibility = index < visibleCount ? 'inherit' : 'hidden';
    });
    return state;
  }

  if (amount === 0) return state;
  const remaining = 1 - amount;
  switch (effect) {
    case 'write':
      state.clipPath = remaining ? `inset(0 ${100 * remaining}% 0 0) fill-box` : '';
      break;
    case 'from-left':
    case 'from-right': {
      const direction = effect === 'from-left' ? -1 : 1;
      const lift = Math.sin(Math.PI * amount);
      if (remaining) {
        state.tx = direction * (travel ?? 40) * remaining;
        state.ty = -6 * lift;
      }
      if (element.hasAttribute('data-video-paper') && lift > 0 && remaining) {
        state.filter = `drop-shadow(${-direction * 5 * lift}px ${8 * lift}px 7px rgb(35 40 38 / 0.20))`;
      }
      break;
    }
    case 'paper-open':
      if (remaining) state.rotateX = -68 * remaining;
      break;
    case 'unroll':
      state.clipPath = remaining ? `inset(0 0 ${100 * remaining}% 0)` : '';
      if (remaining) state.ty = -12 * remaining;
      break;
    case 'power':
      state.clipPath = remaining ? `inset(0 0 ${100 * remaining}% 0)` : '';
      if (remaining) state.filter = `brightness(${1 - 0.65 * remaining})`;
      break;
    case 'rise':
      state.ty = 38 * remaining;
      state.opacity = String(amount);
      break;
    case 'pop':
      state.scale = interpolate(amount, [0, 0.76, 1], [0.77, 1.06, 1]);
      state.opacity = String(amount);
      break;
    default:
      state.opacity = String(amount);
  }
  return state;
}

function measure(element, viewport) {
  const box = element.getBoundingClientRect();
  const canvas = viewport.getBoundingClientRect();
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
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
  const d = action.kind === 'outline'
    ? `M ${x - 7} ${y - 7} H ${x + w + 7} V ${y + h + 7} H ${x - 7} Z`
    : `M ${x} ${y + h + 7} Q ${x + w / 2} ${y + h + 2} ${x + w} ${y + h + 7}`;
  node.setAttribute('d', d);
  node.style.strokeDashoffset = String(1 - trace);
  node.style.opacity = String(opacity);
}

// math-verified: at 30 fps the lateral entrance and paper opening use 20 and 17 frames.
function Slide({scene, frame, morphContent, offset = 0}) {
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

    const overlay = document.createElementNS(svgNs, 'svg');
    overlay.setAttribute('data-video-overlay', '');

    const defs = document.createElementNS(svgNs, 'defs');
    const maskId = `spotlight-mask-${scene.start}`;
    const mask = document.createElementNS(svgNs, 'mask');
    mask.setAttribute('id', maskId);
    const maskBg = document.createElementNS(svgNs, 'rect');
    maskBg.setAttribute('x', '0');
    maskBg.setAttribute('y', '0');
    maskBg.setAttribute('width', '100%');
    maskBg.setAttribute('height', '100%');
    maskBg.setAttribute('fill', 'white');
    mask.append(maskBg);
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
    for (const action of scene.actions.filter(({type}) => type === 'highlight')) {
      if (!['underline', 'outline', 'marker'].includes(action.kind)) continue;
      if (action.kind === 'marker') {
        const rect = document.createElementNS(svgNs, 'rect');
        rect.setAttribute('rx', '4');
        rect.setAttribute('fill', action.color ?? 'rgba(250, 204, 21, 0.45)');
        rect.style.mixBlendMode = 'multiply';
        rect.style.opacity = '0';
        overlay.append(rect);
        highlights.set(action, rect);
      } else {
        const path = document.createElementNS(svgNs, 'path');
        path.setAttribute('pathLength', '1');
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', action.color ?? (action.kind === 'outline' ? '#0784ba' : '#d69500'));
        path.setAttribute('stroke-width', action.kind === 'outline' ? '3' : '5');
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
      if ((action.type === 'reveal' || action.type === 'hide') && action.effect === 'type' && !glyphs.has(action.target)) {
        const targetEl = targets.get(action.target);
        if (targetEl) glyphs.set(action.target, typeGlyphs(targetEl));
      }
    }

    layer.current = {
      viewport, targets, highlights, mask, maskBg, spotlightRect, glyphs, travel: new Map(),
    };

    const handle = delayRender(`Loading slide "${scene.slide}"`);
    let active = true;
    viewport.getBoundingClientRect();
    Promise.all([
      ...scene.assets.map(loadImage),
      ...[...root.querySelectorAll('img[src]:not([src=""])')].filter((img) => img.getClientRects().length)
        .map((img) => img.decode()),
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
    const {viewport, targets, highlights, mask, maskBg, spotlightRect, glyphs, travel} = layer.current;
    const elementMeta = new Map((scene.elements ?? []).map((entry) => [entry.id, entry]));
    const revealedIds = new Set(scene.actions.filter((a) => a.type === 'reveal').map((a) => a.target));

    const clearHighlights = scene.actions.filter((a) => a.type === 'clearHighlight');
    const highlightEnvelopes = new Map();
    for (const action of scene.actions) {
      if (action.type !== 'highlight') continue;
      const clearAction = clearHighlights.find(
        (c) => c.frame >= action.frame && (c.target === null || c.target === action.target),
      );
      highlightEnvelopes.set(
        action,
        highlightEnvelope(action, clearAction?.frame ?? null, clearAction?.duration ?? 0.3, frame, fps),
      );
    }

    // 1. Visibility (reveal/hide), transforms, and element-level highlights (pulse/glow)
    for (const [id, element] of targets) {
      const meta = elementMeta.get(id) ?? {id, kind: 'custom', parent: null};
      const initiallyVisible = scene.initialVisibility === 'visible' || meta.kind === 'bg-image';
      const visActions = scene.actions.filter((a) => (a.type === 'reveal' || a.type === 'hide') && a.target === id);

      let visAmount = initiallyVisible ? 1 : 0;
      let visEffect = 'fade';
      let explicitVisible = initiallyVisible;

      if (!initiallyVisible && meta.parent && !visActions.length && revealedIds.has(meta.parent)) {
        // Child with no own reveal/hide inherits directly from its revealed parent.
        visAmount = 1;
        explicitVisible = false;
      } else {
        for (const action of visActions) {
          if (frame < action.frame) break;
          if (action.type === 'reveal') {
            visEffect = action.effect;
            if (lateralEffect(visEffect) && (refresh || !travel.has(id))) {
              element.style.translate = '';
              if (element.matches('blockquote')) {
                const section = element.closest('section');
                const {x, w} = measure(element, section);
                const distance = visEffect === 'from-left' ? x + w : section.clientWidth - x;
                travel.set(id, Math.max(0, distance) + 12);
              } else {
                travel.set(id, Math.max(28, element.offsetWidth));
              }
            }
            const duration = Math.max(1, Math.round(fps * (action.duration ?? revealSeconds[visEffect] ?? 0.6)));
            visAmount = progress(frame, action.frame, duration, revealEasing(visEffect));
            explicitVisible = visAmount > 0;
          } else {
            visEffect = action.effect;
            const duration = Math.max(1, Math.round(fps * (action.duration ?? 0.45)));
            visAmount = 1 - progress(frame, action.frame, duration, revealEasing(visEffect));
            explicitVisible = visAmount > 0;
          }
        }
      }

      const revealState = computeRevealState(
        element, visEffect, visAmount, glyphs.get(id), travel.get(id), explicitVisible,
      );

      // Accumulate transform / resetTransform
      const pose = scene.actions.reduce((acc, action) => {
        if (frame < action.frame || !['transform', 'resetTransform'].includes(action.type) || action.target !== id) {
          return acc;
        }
        const goal = action.type === 'transform'
          ? {dx: action.dx, dy: action.dy, scale: action.scale, rotate: action.rotate}
          : {dx: 0, dy: 0, scale: 1, rotate: 0};
        const t = progress(frame, action.frame, Math.round(fps * action.duration), Easing.inOut(Easing.cubic));
        return {
          dx: interpolate(t, [0, 1], [acc.dx, goal.dx]),
          dy: interpolate(t, [0, 1], [acc.dy, goal.dy]),
          scale: interpolate(t, [0, 1], [acc.scale, goal.scale]),
          rotate: interpolate(t, [0, 1], [acc.rotate, goal.rotate]),
        };
      }, {dx: 0, dy: 0, scale: 1, rotate: 0});

      // Accumulate pulse / glow highlights on this element
      let pulseScale = 1;
      let glowFilter = '';
      for (const action of scene.actions) {
        if (action.type !== 'highlight' || action.target !== id) continue;
        if (!['pulse', 'glow'].includes(action.kind)) continue;
        const env = highlightEnvelopes.get(action);
        if (!env) continue;
        if (action.kind === 'pulse') {
          const wave = Math.sin((env.elapsed / fps) * Math.PI * 3.5);
          pulseScale *= 1 + 0.06 * Math.abs(wave) * env.opacity;
          const color = action.color ?? 'rgba(214, 149, 0, 0.55)';
          glowFilter = `drop-shadow(0 0 ${10 * env.opacity}px ${color})`;
        } else {
          const color = action.color ?? '#f59e0b';
          glowFilter = `drop-shadow(0 0 ${14 * env.opacity}px ${color})`;
        }
      }

      const totalTx = revealState.tx + pose.dx;
      const totalTy = revealState.ty + pose.dy;
      const totalScale = revealState.scale * pose.scale * pulseScale;

      element.style.visibility = revealState.visibility;
      element.style.opacity = revealState.opacity;
      element.style.clipPath = revealState.clipPath;
      element.style.translate = (totalTx || totalTy) ? `${totalTx}px ${totalTy}px` : '';
      element.style.scale = totalScale !== 1 ? String(totalScale) : '';

      const transformParts = [];
      if (revealState.rotateX) {
        element.style.transformOrigin = 'top center';
        transformParts.push(`perspective(900px) rotateX(${revealState.rotateX}deg)`);
      } else {
        element.style.transformOrigin = '';
      }
      if (pose.rotate) transformParts.push(`rotate(${pose.rotate}deg)`);
      element.style.transform = transformParts.join(' ');

      element.style.filter = [revealState.filter, glowFilter].filter(Boolean).join(' ');
    }

    // 2. Overlay SVG highlights (underline, outline, marker)
    for (const [action, node] of highlights) {
      const targetEl = targets.get(action.target);
      if (!targetEl) continue;
      drawOverlayHighlight(node, measure(targetEl, viewport), action, highlightEnvelopes.get(action));
    }

    // 3. Spotlight dim mask
    const spotState = scene.actions.reduce((acc, action) => {
      if (frame < action.frame || !['spotlight', 'clearSpotlight'].includes(action.type)) return acc;
      const t = progress(frame, action.frame, Math.round(fps * action.duration), Easing.inOut(Easing.cubic));
      if (action.type === 'spotlight') {
        return {
          dim: interpolate(t, [0, 1], [acc.dim, action.dim]),
          targets: action.targets,
          padding: action.padding,
          radius: action.radius,
        };
      }
      return {
        dim: interpolate(t, [0, 1], [acc.dim, 0]),
        targets: acc.targets,
        padding: acc.padding,
        radius: acc.radius,
      };
    }, {dim: 0, targets: [], padding: 14, radius: 12});

    spotlightRect.style.opacity = String(spotState.dim);
    while (mask.children.length > 1) mask.lastChild.remove();
    if (spotState.dim > 0) {
      for (const targetId of spotState.targets) {
        const el = targets.get(targetId);
        if (!el) continue;
        const {x, y, w, h} = measure(el, viewport);
        const cutout = document.createElementNS(svgNs, 'rect');
        cutout.setAttribute('x', String(x - spotState.padding));
        cutout.setAttribute('y', String(y - spotState.padding));
        cutout.setAttribute('width', String(Math.max(0, w + 2 * spotState.padding)));
        cutout.setAttribute('height', String(Math.max(0, h + 2 * spotState.padding)));
        cutout.setAttribute('rx', String(spotState.radius));
        cutout.setAttribute('ry', String(spotState.radius));
        cutout.setAttribute('fill', 'black');
        mask.append(cutout);
      }
    } else {
      void maskBg;
    }

    // 4. Camera (zoom / pan / resetView)
    const camera = scene.actions.reduce((pose, action) => {
      if (frame < action.frame || !['zoom', 'pan', 'resetView'].includes(action.type)) return pose;
      let end = wide;
      if (action.type === 'zoom') {
        const els = action.targets.map((id) => targets.get(id)).filter(Boolean);
        if (els.length) {
          const {x, y, w, h} = unionBoxes(els, viewport);
          let targetScale = action.scale;
          if (targetScale === 'auto') {
            const availW = Math.max(1, viewport.clientWidth - 2 * action.padding);
            const availH = Math.max(1, viewport.clientHeight - 2 * action.padding);
            targetScale = Math.min(2.5, Math.max(1.1, Math.min(availW / Math.max(1, w), availH / Math.max(1, h))));
          }
          end = {
            x: 100 * (x + w / 2) / viewport.clientWidth,
            y: 100 * (y + h / 2) / viewport.clientHeight,
            scale: targetScale,
          };
        }
      } else if (action.type === 'pan') {
        end = {x: action.x, y: action.y, scale: action.scale ?? pose.scale};
      }
      const amount = progress(frame, action.frame, Math.round(fps * action.duration), Easing.inOut(Easing.cubic));
      return {
        x: interpolate(amount, [0, 1], [pose.x, end.x]),
        y: interpolate(amount, [0, 1], [pose.y, end.y]),
        scale: interpolate(amount, [0, 1], [pose.scale, end.scale]),
      };
    }, wide);

    viewport.style.transformOrigin = `${camera.x}% ${camera.y}%`;
    viewport.style.transform = `scale(${camera.scale})`;
  }

  useLayoutEffect(() => {
    updateMotion.current = applyMotion;
    applyMotion();
  });

  return <div ref={host} data-slide={scene.slide} data-morph-content={morphContent ? '' : undefined}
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

function Scene({scene, previous}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const transition = previous?.transition;
  const kind = typeof transition === 'string' ? transition : transition?.kind;
  const wipe = kind === 'wipe';
  const morph = kind === 'morph';
  const sheet = kind === 'sheet';
  // math-verified: at 30 fps morph, sheet, wipe and dissolve use 28, 21, 18 and 12 frames.
  const defaultSeconds = morph ? 0.94 : sheet ? 0.7 : wipe ? 0.6 : 0.4;
  const transitionSeconds = typeof transition === 'object' && transition?.duration ? transition.duration : defaultSeconds;
  const duration = Math.min(scene.end - scene.start, Math.round(fps * transitionSeconds));
  const transitioning = Boolean(kind) && frame < duration;
  const amount = transitioning ? progress(frame, 0, Math.max(1, duration - 1),
    sheet ? Easing.bezier(0.5, 0.05, 0.15, 1) : Easing.inOut(Easing.cubic)) : 1;
  const movingPanel = morph && transitioning;
  let outgoingStyle = cover;
  let incomingStyle = cover;
  let outgoingOffset = 0;
  let incomingOffset = 0;
  let panel;
  if (movingPanel) {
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
  return <div style={{...cover, overflow: 'hidden', background: deck.ground}}>
    {panel}
    {transitioning && <div style={outgoingStyle}>
      <Slide scene={previous} frame={previous.end - previous.start - 1}
        morphContent={movingPanel} offset={outgoingOffset} />
    </div>}
    <div style={incomingStyle}>
      <Slide scene={scene} frame={frame} morphContent={movingPanel} offset={incomingOffset} />
    </div>
    {wipe && transitioning && <div style={{
      position: 'absolute', top: 0, bottom: 0, left: `${amount * 100}%`,
      width: 8, background: '#0784ba', opacity: Math.sin(Math.PI * amount),
    }} />}
  </div>;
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
