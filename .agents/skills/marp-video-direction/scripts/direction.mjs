import {loadPackage} from './dependencies.mjs';
import {effects} from './nobeamer-motion.mjs';

export const fps = 30;
const [{unified}, {default: remarkParse}, {default: remarkMdx}] = await Promise.all(
  ['unified', 'remark-parse', 'remark-mdx'].map(loadPackage),
);
const parser = unified().use(remarkParse).use(remarkMdx);

function elements(nodes, allowed) {
  return nodes.map((node) => {
    if (!['mdxJsxFlowElement', 'mdxJsxTextElement'].includes(node.type) || !Object.hasOwn(allowed, node.name)) {
      throw new Error(`Expected ${Object.keys(allowed).join(', ')}${node.position ? ` at line ${node.position.start.line}` : ''}`);
    }
    const props = {};
    for (const attribute of node.attributes) {
      if (attribute.type !== 'mdxJsxAttribute' || typeof attribute.value !== 'string' ||
          !allowed[node.name].includes(attribute.name) || Object.hasOwn(props, attribute.name)) {
        throw new Error(`Invalid attribute on <${node.name}> at line ${node.position.start.line}`);
      }
      props[attribute.name] = attribute.value;
    }
    return {tag: node.name, props, children: node.children};
  });
}

function frameAt(time) {
  if (!/^\d{2,}:[0-5]\d\.\d{3}$/.test(time ?? '')) {
    throw new Error(`Invalid time "${time}". Use MM:SS.mmm.`);
  }
  const [minutes, seconds, milliseconds] = time.split(/[:.]/).map(Number);
  // math-verified: 02:03.125 at 30 fps = 3694; 00:02.000 = 60; 00:16.000 = 480.
  return Math.round((minutes * 60 + seconds + milliseconds / 1000) * fps);
}

const sceneTags = {
  Target: ['id', 'selector'],
  Cue: ['id', 'at'],
  Focus: ['target', 'at', 'on'],
  ResetView: ['at', 'on'],
  Reveal: ['target', 'at', 'on', 'effect'],
  Accent: ['target', 'at', 'on', 'kind'],
  Transition: ['kind'],
};

function named(nodes, tag, property) {
  const entries = new Map();
  for (const {props} of nodes.filter((node) => node.tag === tag)) {
    if (!props.id || !props[property] || entries.has(props.id)) {
      throw new Error(`<${tag}> requires a unique id and a ${property}`);
    }
    entries.set(props.id, props[property]);
  }
  return entries;
}

export function readDirection(markup) {
  const [deck, extra] = elements(parser.parse(markup).children, {Deck: ['source', 'narration']});
  if (!deck?.props.source?.endsWith('.marp.md') || extra) {
    throw new Error('Expected one <Deck source="…marp.md">');
  }
  let previousEnd = 0;
  const scenes = elements(deck.children, {Scene: ['slide', 'start', 'end']}).map(({props, children}) => {
    const {slide} = props;
    const start = frameAt(props.start);
    const end = frameAt(props.end);
    if (!slide || start !== previousEnd || end <= start) {
      throw new Error('Scenes need a slide and contiguous, increasing time ranges starting at 00:00.000');
    }
    previousEnd = end;

    // A single plain-text-free paragraph can contain consecutive self-closing MDX tags.
    const tags = elements(children.flatMap((node) => node.type === 'paragraph' ? node.children : [node])
      .filter((node) => node.type !== 'text' || node.value.trim()), sceneTags);
    if (tags.some((node) => node.children.length)) throw new Error('Scene tags must be empty');

    const targets = named(tags, 'Target', 'selector');
    const cues = named(tags, 'Cue', 'at');
    const markers = [...cues].map(([id, time]) => {
      const frame = frameAt(time);
      if (frame < start || frame >= end) throw new Error(`Cue outside slide "${slide}": ${time}`);
      return {id, frame: frame - start};
    });
    const transitions = tags.filter((node) => node.tag === 'Transition');
    if (transitions.length > 1 || transitions.some((node) => !['nobeamer', 'wipe', 'morph'].includes(node.props.kind))) {
      throw new Error('Use at most one transition per scene, with kind="nobeamer", "wipe" or "morph"');
    }

    const actions = tags.filter(({tag}) => ['Focus', 'ResetView', 'Reveal', 'Accent'].includes(tag))
      .map(({tag, props: {at, on, target, effect = 'auto', kind = 'underline'}}) => {
        if (Boolean(at) === Boolean(on) || (on && !cues.has(on))) {
          throw new Error(`<${tag}> requires exactly one at time or valid on cue`);
        }
        const time = frameAt(on ? cues.get(on) : at);
        if (time < start || time >= end) throw new Error(`<${tag}> falls outside slide "${slide}"`);
        if (tag !== 'ResetView' && !targets.has(target)) throw new Error(`Unknown target "${target}"`);
        if (tag === 'Reveal' && !effects.includes(effect)) {
          throw new Error(`Unknown reveal effect "${effect}"`);
        }
        if (tag === 'Accent' && !['underline', 'outline'].includes(kind)) {
          throw new Error(`Unknown accent kind "${kind}"`);
        }
        return {
          tag, frame: time - start, target,
          ...(tag === 'Reveal' ? {effect} : {}),
          ...(tag === 'Accent' ? {kind} : {}),
        };
      }).sort((a, b) => a.frame - b.frame);
    const reveals = actions.filter(({tag}) => tag === 'Reveal');
    if (new Set(reveals.map(({target}) => target)).size !== reveals.length) {
      throw new Error(`Each target can be revealed once on slide "${slide}"`);
    }
    return {slide, start, end, targets, actions, markers, transition: transitions[0]?.props.kind};
  });
  if (!scenes.length) throw new Error('The deck needs at least one scene');
  if (scenes.at(-1).transition) throw new Error('A transition requires a following scene');
  return {...deck.props, scenes};
}
