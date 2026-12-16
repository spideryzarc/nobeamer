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

function progress(frame, start, duration, easing = Easing.out(Easing.cubic)) {
  return interpolate(frame, [start, start + duration], [0, 1], {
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
  [data-video-accent] { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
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

function applyReveal(element, effect, amount, glyphs, travel) {
  element.style.visibility = amount === 0 ? 'hidden' : '';
  if (effect === 'type') {
    const visible = Math.floor(glyphs.length * amount);
    glyphs.forEach((glyph, index) => {
      glyph.style.visibility = index < visible ? '' : 'hidden';
    });
    return;
  }
  const remaining = 1 - amount;
  switch (effect) {
    case 'write':
      element.style.clipPath = remaining ? `inset(0 ${100 * remaining}% 0 0) fill-box` : '';
      break;
    case 'from-left':
    case 'from-right': {
      const direction = effect === 'from-left' ? -1 : 1;
      const lift = Math.sin(Math.PI * amount);
      element.style.translate = remaining ? `${direction * travel * remaining}px ${-6 * lift}px` : '';
      if (element.hasAttribute('data-video-paper')) {
        element.style.filter = lift > 0 && remaining
          ? `drop-shadow(${-direction * 5 * lift}px ${8 * lift}px 7px rgb(35 40 38 / 0.20))` : '';
      }
      break;
    }
    case 'paper-open': {
      element.style.transformOrigin = 'top center';
      element.style.transform = remaining ? `perspective(900px) rotateX(${-68 * remaining}deg)` : '';
      break;
    }
    case 'unroll':
      element.style.clipPath = remaining ? `inset(0 0 ${100 * remaining}% 0)` : '';
      element.style.translate = remaining ? `0 ${-12 * remaining}px` : '';
      break;
    case 'power':
      element.style.clipPath = remaining ? `inset(0 0 ${100 * remaining}% 0)` : '';
      element.style.filter = remaining ? `brightness(${1 - 0.65 * remaining})` : '';
      break;
    case 'rise':
      element.style.translate = `0 ${38 * remaining}px`;
      element.style.opacity = String(amount);
      break;
    case 'pop':
      element.style.scale = String(interpolate(amount, [0, 0.76, 1], [0.77, 1.06, 1]));
      element.style.opacity = String(amount);
      break;
    default:
      element.style.opacity = String(amount);
  }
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

function drawAccent(path, box, kind, elapsed, fps) {
  const {x, y, w, h} = box;
  const trace = progress(elapsed, 0, Math.round(fps * 0.45));
  const fade = progress(elapsed, Math.round(fps * 1.35), Math.round(fps * 0.32));
  const d = kind === 'outline'
    ? `M ${x - 7} ${y - 7} H ${x + w + 7} V ${y + h + 7} H ${x - 7} Z`
    : `M ${x} ${y + h + 7} Q ${x + w / 2} ${y + h + 2} ${x + w} ${y + h + 7}`;
  path.setAttribute('d', d);
  path.style.strokeDashoffset = String(1 - trace);
  path.style.opacity = String(1 - fade);
}

const revealSeconds = {
  type: 0.72, write: 0.45, 'from-left': 0.68, 'from-right': 0.68, 'paper-open': 0.58, unroll: 0.52, power: 0.66,
};
const lateralEffect = (effect) => effect === 'from-left' || effect === 'from-right';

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
    // Shrinks wide code and fits `<!--fit-->` headings. It replaces <pre>, so it runs before targets are collected.
    const marp = marpBrowser(root);
    const viewport = root.querySelector('.marpit');
    const targets = new Map([...root.querySelectorAll('[data-video-target]')].map((el) => [el.dataset.videoTarget, el]));
    const namespace = 'http://www.w3.org/2000/svg';
    const overlay = document.createElementNS(namespace, 'svg');
    overlay.setAttribute('data-video-accent', '');
    const accents = new Map();
    for (const action of scene.actions.filter(({tag}) => tag === 'Accent')) {
      const path = document.createElementNS(namespace, 'path');
      path.setAttribute('pathLength', '1');
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', action.kind === 'outline' ? '#0784ba' : '#d69500');
      path.setAttribute('stroke-width', action.kind === 'outline' ? '3' : '5');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      path.style.strokeDasharray = '1';
      overlay.append(path);
      accents.set(action, path);
    }
    viewport.append(overlay);
    const glyphs = new Map(scene.actions.filter(({effect}) => effect === 'type')
      .map(({target}) => [target, typeGlyphs(targets.get(target))]));
    layer.current = {viewport, targets, accents, glyphs, travel: new Map()};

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
    const {viewport, targets, accents, glyphs, travel} = layer.current;
    for (const action of scene.actions) {
      if (action.tag === 'Reveal') {
        const element = targets.get(action.target);
        if (lateralEffect(action.effect) && (refresh || !travel.has(action.target))) {
          element.style.translate = '';
          if (element.matches('blockquote')) {
            const section = element.closest('section');
            const {x, w} = measure(element, section);
            // math-verified: a box at x=40 with width=200 in a 900px section travels 252px from the left or 872px from the right, including the 12px shadow margin.
            const distance = action.effect === 'from-left' ? x + w : section.clientWidth - x;
            travel.set(action.target, Math.max(0, distance) + 12);
          } else {
            travel.set(action.target, Math.max(28, element.offsetWidth));
          }
        }
        const duration = Math.max(1, Math.round(fps * (revealSeconds[action.effect] ?? 0.6)));
        const linear = ['pop', 'type'].includes(action.effect);
        const easing = linear ? Easing.linear :
          lateralEffect(action.effect) ? Easing.bezier(0.26, 0.64, 0.35, 1) : undefined;
        const amount = progress(frame, action.frame, duration, easing);
        applyReveal(element, action.effect, amount, glyphs.get(action.target), travel.get(action.target));
      }
    }

    // Use actual element boxes so marks stay with the original Marp layout when scrubbing.
    for (const [action, path] of accents) {
      if (frame < action.frame) {
        path.style.opacity = '0';
      } else {
        drawAccent(path, measure(targets.get(action.target), viewport), action.kind, frame - action.frame, fps);
      }
    }

    // Camera directions from earlier scripts still work on the live slide.
    const camera = scene.actions.reduce((pose, action) => {
      if (frame < action.frame || !['Focus', 'ResetView'].includes(action.tag)) return pose;
      let end = wide;
      if (action.tag === 'Focus') {
        const {x, y, w, h} = measure(targets.get(action.target), viewport);
        end = {x: 100 * (x + w / 2) / viewport.clientWidth,
               y: 100 * (y + h / 2) / viewport.clientHeight, scale: 1.45};
      }
      const amount = progress(frame, action.frame, Math.round(fps * 0.6), Easing.inOut(Easing.cubic));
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
  const wipe = previous?.transition === 'wipe';
  const morph = previous?.transition === 'morph';
  const sheet = previous?.transition === 'sheet';
  // math-verified: at 30 fps morph, sheet, wipe and dissolve use 28, 21, 18 and 12 frames.
  const transitionSeconds = morph ? 0.94 : sheet ? 0.7 : wipe ? 0.6 : 0.4;
  const duration = Math.min(scene.end - scene.start, Math.round(fps * transitionSeconds));
  const transitioning = previous?.transition && frame < duration;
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
