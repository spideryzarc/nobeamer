import {basename, extname} from 'node:path';
import {loadPackage} from './dependencies.mjs';
import {easings, effects, highlightKinds, transitionKinds} from './nobeamer-motion.mjs';

export const fps = 30;
export const defaultFps = 30;

const yamlPkg = await loadPackage('yaml');
const YAML = yamlPkg.default ?? yamlPkg;

const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const allowedRootKeys = new Set(['source', 'narration', 'fps', 'scenes']);
const allowedSceneKeys = new Set([
  'slide', 'start', 'end', 'duration', 'initialVisibility', 'transition', 'cues', 'customTargets', 'actions',
]);
const allowedPhotoKeys = new Set(['image', 'focus', 'start', 'end', 'duration', 'transition', 'cues', 'actions']);
const cameraTypes = new Set(['zoom', 'pan', 'resetView']);

const actionSchemas = {
  reveal: ['type', 'target', 'at', 'on', 'effect', 'duration', 'easing', 'stagger'],
  hide: ['type', 'target', 'at', 'on', 'effect', 'duration', 'easing', 'stagger'],
  zoom: ['type', 'target', 'at', 'on', 'scale', 'padding', 'duration', 'easing'],
  pan: ['type', 'x', 'y', 'scale', 'at', 'on', 'duration', 'easing'],
  resetView: ['type', 'at', 'on', 'duration', 'easing'],
  highlight: ['type', 'target', 'at', 'on', 'kind', 'color', 'duration', 'persist', 'stagger'],
  clearHighlight: ['type', 'target', 'at', 'on', 'duration', 'stagger'],
  spotlight: ['type', 'target', 'at', 'on', 'dim', 'padding', 'radius', 'softness', 'duration'],
  clearSpotlight: ['type', 'at', 'on', 'duration'],
  transform: ['type', 'target', 'at', 'on', 'dx', 'dy', 'scale', 'rotate', 'duration', 'easing', 'stagger'],
  resetTransform: ['type', 'target', 'at', 'on', 'duration', 'easing', 'stagger'],
};

function checkAllowedKeys(obj, allowed, context) {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      throw new Error(`Unknown property "${key}" in ${context}`);
    }
  }
}

function millisecondsAt(time) {
  if (typeof time !== 'string' || !/^\d{2,}:[0-5]\d\.\d{3}$/.test(time)) {
    throw new Error(`Invalid time "${time}". Use MM:SS.mmm, or +MM:SS.mmm inside a scene to count from its start.`);
  }
  const [minutes, seconds, milliseconds] = time.split(/[:.]/).map(Number);
  return (minutes * 60 + seconds) * 1000 + milliseconds;
}

// math-verified: 02:03.125 at 30 fps = 3694; 00:02.000 = 60; 00:16.000 = 480.
const frameAt = (milliseconds, videoFps) => Math.round(milliseconds * videoFps / 1000);

function assertFiniteNumber(value, name, context, {min, max, exclusiveMin} = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${context}: "${name}" must be a finite number`);
  }
  if (exclusiveMin !== undefined && value <= exclusiveMin) {
    throw new Error(`${context}: "${name}" must be greater than ${exclusiveMin}`);
  }
  if (min !== undefined && value < min) {
    throw new Error(`${context}: "${name}" must be >= ${min}`);
  }
  if (max !== undefined && value > max) {
    throw new Error(`${context}: "${name}" must be <= ${max}`);
  }
}

// Scene boundaries stay in milliseconds, so rounding to frames never accumulates across scenes.
function sceneRange({slide, start, end, duration}, previousEnd, videoFps) {
  if (slide === undefined || slide === null || String(slide).trim() === '') {
    throw new Error('Each scene requires a "slide" identifier');
  }
  if (Boolean(end) === Boolean(duration)) {
    throw new Error(`Slide "${slide}" requires exactly one of "end" or "duration"`);
  }
  const from = start ? millisecondsAt(start) : previousEnd;
  const to = end ? millisecondsAt(end) : from + millisecondsAt(duration);
  if (from !== previousEnd || frameAt(to, videoFps) <= frameAt(from, videoFps)) {
    throw new Error(`Slide "${slide}" must start where the previous scene ends, from 00:00.000, and end later than it starts`);
  }
  return [from, to];
}

function parseTransition(transition, slide) {
  if (transition === undefined || transition === null) return undefined;
  if (typeof transition === 'string') {
    if (!transitionKinds.includes(transition)) {
      throw new Error(`Slide "${slide}": invalid transition kind "${transition}". Expected one of ${transitionKinds.join(', ')}`);
    }
    return {kind: transition};
  }
  if (!isPlainObject(transition)) {
    throw new Error(`Slide "${slide}": transition must be a string or an object { kind, duration }`);
  }
  checkAllowedKeys(transition, new Set(['kind', 'duration']), `transition on slide "${slide}"`);
  if (!transitionKinds.includes(transition.kind)) {
    throw new Error(`Slide "${slide}": invalid transition kind "${transition.kind}". Expected one of ${transitionKinds.join(', ')}`);
  }
  if (transition.duration !== undefined) {
    assertFiniteNumber(transition.duration, 'duration', `transition on slide "${slide}"`, {exclusiveMin: 0});
  }
  return {kind: transition.kind, ...(transition.duration !== undefined ? {duration: transition.duration} : {})};
}

function normalizeTargetList(target, context, {required = true} = {}) {
  if (target === undefined || target === null) {
    if (required) throw new Error(`${context}: "target" is required`);
    return [];
  }
  const list = Array.isArray(target) ? target : [target];
  if (!list.length || list.some((item) => typeof item !== 'string' || !item.trim())) {
    throw new Error(`${context}: "target" must be a non-empty string or array of non-empty strings`);
  }
  return list;
}

function resolveActionMilliseconds(action, cues, sceneFrom, context) {
  const hasAt = action.at !== undefined && action.at !== null;
  const hasOn = action.on !== undefined && action.on !== null;
  if (hasAt === hasOn) {
    throw new Error(`${context}: requires exactly one of "at" or "on"`);
  }
  let timeSpec = action.at;
  if (hasOn) {
    if (typeof action.on !== 'string' || !cues.has(action.on)) {
      throw new Error(`${context}: unknown cue "${action.on}"`);
    }
    timeSpec = cues.get(action.on);
  }
  if (typeof timeSpec !== 'string') {
    throw new Error(`${context}: time must be a string in MM:SS.mmm or +MM:SS.mmm`);
  }
  return timeSpec.startsWith('+') ? sceneFrom + millisecondsAt(timeSpec.slice(1)) : millisecondsAt(timeSpec);
}

function parseAction(action, idx, {slide, cues, from, start, end, videoFps}) {
  const context = `Slide "${slide}" action #${idx + 1} (${action?.type ?? 'unknown'})`;
  if (!isPlainObject(action)) throw new Error(`${context}: action must be an object`);
  const {type} = action;
  if (!type || !Object.hasOwn(actionSchemas, type)) {
    throw new Error(`Slide "${slide}" action #${idx + 1}: unknown action type "${type}"`);
  }
  checkAllowedKeys(action, new Set(actionSchemas[type]), context);

  const baseMs = resolveActionMilliseconds(action, cues, from, context);
  const baseFrame = frameAt(baseMs, videoFps);
  if (baseFrame < start || baseFrame >= end) {
    throw new Error(`${context}: timestamp falls outside slide "${slide}"`);
  }

  if (action.duration !== undefined) {
    assertFiniteNumber(action.duration, 'duration', context, {exclusiveMin: 0});
  }
  if (action.easing !== undefined && !easings.includes(action.easing)) {
    throw new Error(`${context}: unknown easing "${action.easing}". Expected one of ${easings.join(', ')}`);
  }
  if (action.stagger !== undefined) {
    assertFiniteNumber(action.stagger, 'stagger', context, {min: 0});
  }
  const staggerMs = (action.stagger ?? 0) * 1000;
  const easingField = action.easing !== undefined ? {easing: action.easing} : {};

  const expandPerTarget = (targets, makePayload) => targets.map((target, itemIdx) => {
    const itemMs = baseMs + itemIdx * staggerMs;
    const itemFrame = frameAt(itemMs, videoFps);
    if (itemFrame < start || itemFrame >= end) {
      throw new Error(`${context}: staggered target "${target}" falls outside slide "${slide}"`);
    }
    return {type, frame: itemFrame - start, order: idx, subOrder: itemIdx, target, ...makePayload(target)};
  });

  switch (type) {
    case 'reveal': {
      const targets = normalizeTargetList(action.target, context);
      const effect = action.effect ?? 'auto';
      if (!effects.includes(effect)) {
        throw new Error(`${context}: unknown reveal effect "${effect}"`);
      }
      return expandPerTarget(targets, () => ({
        effect,
        ...(action.duration !== undefined ? {duration: action.duration} : {}),
        ...easingField,
      }));
    }
    case 'hide': {
      const targets = normalizeTargetList(action.target, context);
      const effect = action.effect ?? 'fade';
      if (!effects.includes(effect) || effect === 'auto') {
        throw new Error(`${context}: invalid hide effect "${effect}"`);
      }
      return expandPerTarget(targets, () => ({
        effect,
        ...(action.duration !== undefined ? {duration: action.duration} : {}),
        ...easingField,
      }));
    }
    case 'zoom': {
      const targets = normalizeTargetList(action.target, context);
      const scale = action.scale ?? 1.45;
      if (scale !== 'auto') {
        assertFiniteNumber(scale, 'scale', context, {exclusiveMin: 0});
      }
      const padding = action.padding ?? 48;
      assertFiniteNumber(padding, 'padding', context, {min: 0});
      return [{
        type, frame: baseFrame - start, order: idx, subOrder: 0,
        targets, scale, padding, duration: action.duration ?? 0.6,
        ...easingField,
      }];
    }
    case 'pan': {
      assertFiniteNumber(action.x, 'x', context, {min: 0, max: 100});
      assertFiniteNumber(action.y, 'y', context, {min: 0, max: 100});
      if (action.scale !== undefined) {
        assertFiniteNumber(action.scale, 'scale', context, {exclusiveMin: 0});
      }
      return [{
        type, frame: baseFrame - start, order: idx, subOrder: 0,
        x: action.x, y: action.y,
        ...(action.scale !== undefined ? {scale: action.scale} : {}),
        duration: action.duration ?? 0.6,
        ...easingField,
      }];
    }
    case 'resetView': {
      return [{
        type, frame: baseFrame - start, order: idx, subOrder: 0,
        duration: action.duration ?? 0.6,
        ...easingField,
      }];
    }
    case 'highlight': {
      const targets = normalizeTargetList(action.target, context);
      const kind = action.kind ?? 'auto';
      if (!highlightKinds.includes(kind)) {
        throw new Error(`${context}: unknown highlight kind "${kind}"`);
      }
      if (action.color !== undefined && (typeof action.color !== 'string' || !action.color.trim())) {
        throw new Error(`${context}: "color" must be a non-empty CSS color string`);
      }
      if (action.persist !== undefined && typeof action.persist !== 'boolean') {
        throw new Error(`${context}: "persist" must be a boolean`);
      }
      return expandPerTarget(targets, () => ({
        kind,
        ...(action.color ? {color: action.color} : {}),
        duration: action.duration ?? 1.8,
        persist: action.persist ?? false,
      }));
    }
    case 'clearHighlight': {
      const targets = normalizeTargetList(action.target, context, {required: false});
      if (!targets.length) {
        return [{
          type, frame: baseFrame - start, order: idx, subOrder: 0,
          target: null, duration: action.duration ?? 0.3,
        }];
      }
      return expandPerTarget(targets, () => ({duration: action.duration ?? 0.3}));
    }
    case 'spotlight': {
      const targets = normalizeTargetList(action.target, context);
      const dim = action.dim ?? 0.32;
      assertFiniteNumber(dim, 'dim', context, {exclusiveMin: 0, max: 0.95});
      const padding = action.padding ?? 14;
      assertFiniteNumber(padding, 'padding', context, {min: 0});
      const radius = action.radius ?? 12;
      assertFiniteNumber(radius, 'radius', context, {min: 0});
      const softness = action.softness ?? 3;
      assertFiniteNumber(softness, 'softness', context, {min: 0});
      return [{
        type, frame: baseFrame - start, order: idx, subOrder: 0,
        targets, dim, padding, radius, softness, duration: action.duration ?? 0.45,
      }];
    }
    case 'clearSpotlight': {
      return [{
        type, frame: baseFrame - start, order: idx, subOrder: 0,
        duration: action.duration ?? 0.4,
      }];
    }
    case 'transform': {
      const targets = normalizeTargetList(action.target, context);
      const dx = action.dx ?? 0;
      const dy = action.dy ?? 0;
      const scale = action.scale ?? 1;
      const rotate = action.rotate ?? 0;
      assertFiniteNumber(dx, 'dx', context);
      assertFiniteNumber(dy, 'dy', context);
      assertFiniteNumber(scale, 'scale', context, {exclusiveMin: 0});
      assertFiniteNumber(rotate, 'rotate', context);
      return expandPerTarget(targets, () => ({
        dx, dy, scale, rotate, duration: action.duration ?? 0.5, ...easingField,
      }));
    }
    case 'resetTransform': {
      const targets = normalizeTargetList(action.target, context);
      return expandPerTarget(targets, () => ({duration: action.duration ?? 0.5, ...easingField}));
    }
  }
}

// A photo scene fills the frame with an image that is not in the deck.
function parsePhoto({image, focus = [50, 50]}, sceneIdx) {
  const context = `Photo scene #${sceneIdx + 1}`;
  if (typeof image !== 'string' || !image.trim()) throw new Error(`${context}: "image" must be a file path`);
  if (!Array.isArray(focus) || focus.length !== 2) {
    throw new Error(`${context}: "focus" must be [x, y] in percent`);
  }
  for (const value of focus) assertFiniteNumber(value, 'focus', context, {min: 0, max: 100});
  return {image, focus};
}

export function readDirection(markup) {
  let doc;
  try {
    doc = YAML.parse(markup);
  } catch (error) {
    throw new Error(`Invalid YAML direction file: ${error.message}`);
  }
  if (!isPlainObject(doc)) throw new Error('Direction file must be a YAML mapping at the root');
  checkAllowedKeys(doc, allowedRootKeys, 'direction root');

  if (typeof doc.source !== 'string' || !doc.source.endsWith('.marp.md')) {
    throw new Error('Expected "source" pointing to a .marp.md deck');
  }
  if (doc.narration !== undefined && doc.narration !== null && typeof doc.narration !== 'string') {
    throw new Error('"narration" must be a file path string or null');
  }
  const videoFps = doc.fps ?? defaultFps;
  if (!Number.isInteger(videoFps) || videoFps <= 0) {
    throw new Error('"fps" must be a positive integer');
  }
  if (!Array.isArray(doc.scenes) || !doc.scenes.length) {
    throw new Error('The deck needs a non-empty "scenes" list');
  }

  let previousEnd = 0;
  const scenes = doc.scenes.map((rawScene, sceneIdx) => {
    if (!isPlainObject(rawScene)) {
      throw new Error(`Scene #${sceneIdx + 1} must be a YAML mapping`);
    }
    const photo = rawScene.image === undefined ? null : parsePhoto(rawScene, sceneIdx);
    checkAllowedKeys(rawScene, photo ? allowedPhotoKeys : allowedSceneKeys,
      `${photo ? 'photo ' : ''}scene #${sceneIdx + 1}`);
    const slide = photo
      ? basename(photo.image, extname(photo.image))
      : rawScene.slide === undefined || rawScene.slide === null ? '' : String(rawScene.slide);
    const [from, to] = sceneRange({...rawScene, slide}, previousEnd, videoFps);
    const start = frameAt(from, videoFps);
    const end = frameAt(to, videoFps);
    previousEnd = to;

    const initialVisibility = rawScene.initialVisibility ?? 'hidden';
    if (!['hidden', 'visible'].includes(initialVisibility)) {
      throw new Error(`Slide "${slide}": initialVisibility must be "hidden" or "visible"`);
    }

    const transition = parseTransition(rawScene.transition, slide);

    const cues = new Map();
    const markers = [];
    if (rawScene.cues !== undefined) {
      if (!isPlainObject(rawScene.cues)) {
        throw new Error(`Slide "${slide}": "cues" must be a mapping of cueId -> time`);
      }
      for (const [id, timeSpec] of Object.entries(rawScene.cues)) {
        if (typeof timeSpec !== 'string') {
          throw new Error(`Slide "${slide}": cue "${id}" time must be a string`);
        }
        const ms = timeSpec.startsWith('+') ? from + millisecondsAt(timeSpec.slice(1)) : millisecondsAt(timeSpec);
        const frame = frameAt(ms, videoFps);
        if (frame < start || frame >= end) {
          throw new Error(`Cue "${id}" outside slide "${slide}": ${timeSpec}`);
        }
        cues.set(id, timeSpec);
        markers.push({id, frame: frame - start});
      }
    }

    const customTargets = new Map();
    if (rawScene.customTargets !== undefined) {
      if (!isPlainObject(rawScene.customTargets)) {
        throw new Error(`Slide "${slide}": "customTargets" must be a mapping of id -> CSS selector`);
      }
      for (const [id, selector] of Object.entries(rawScene.customTargets)) {
        if (!id || typeof selector !== 'string' || !selector.trim()) {
          throw new Error(`Slide "${slide}": customTarget "${id}" requires a non-empty CSS selector`);
        }
        customTargets.set(id, selector);
      }
    }

    const rawActions = rawScene.actions ?? [];
    if (!Array.isArray(rawActions)) {
      throw new Error(`Slide "${slide}": "actions" must be a list`);
    }
    const actions = rawActions
      .flatMap((action, idx) => parseAction(action, idx, {slide, cues, from, start, end, videoFps}))
      .sort((a, b) => (a.frame - b.frame) || (a.order - b.order) || (a.subOrder - b.subOrder))
      .map(({order, subOrder, ...rest}) => rest);

    // The slow push-in outlasts the scene, so it keeps moving while the next one dissolves in.
    if (photo && !actions.some(({type}) => cameraTypes.has(type))) {
      actions.unshift({
        type: 'pan', frame: 0, x: photo.focus[0], y: photo.focus[1], scale: 1.1,
        duration: (end - start) / videoFps + 1, easing: 'linear',
      });
    }

    return {slide, photo, start, end, initialVisibility, transition, customTargets, actions, markers};
  });

  if (scenes.at(-1).transition) {
    throw new Error('A transition requires a following scene');
  }
  return {source: doc.source, narration: doc.narration ?? null, fps: videoFps, scenes};
}
