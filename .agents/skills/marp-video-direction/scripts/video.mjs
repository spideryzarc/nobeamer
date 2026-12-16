import {spawn} from 'node:child_process';
import {constants} from 'node:fs';
import {copyFile, lstat, mkdir, mkdtemp, open, realpath, writeFile} from 'node:fs/promises';
import {basename, dirname, extname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {findCommand, getDependencies, loadPackage} from './dependencies.mjs';
import {isWithin} from './project-paths.mjs';

const scripts = fileURLToPath(new URL('.', import.meta.url));
const isDirectionFile = (path) => Boolean(path && /\.video\.ya?ml$/i.test(path));

const usage = `Usage:
  node video.mjs inspect <deck.marp.md> [--out <elements.yaml>] [--format yaml|json]
  node video.mjs check scratch/nobeamer-video/<job>/<deck>.video.yaml
  node video.mjs preview scratch/nobeamer-video/<job>/<deck>.video.yaml [--port 3000]
  node video.mjs render scratch/nobeamer-video/<job>/<deck>.video.yaml --output <file.mp4>
preview and render accept --browser-executable <path>. inspect and check need neither Remotion nor a browser.`;

async function run() {
  const {positionals: [mode, entry, extra], values} = parseArgs({
    allowPositionals: true,
    options: {
      help: {type: 'boolean', short: 'h'},
      out: {type: 'string'},
      format: {type: 'string'},
      output: {type: 'string'},
      port: {type: 'string'},
      'browser-executable': {type: 'string'},
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }

  if (mode === 'inspect') {
    if (!entry?.endsWith('.marp.md') || extra || values.output || values.port || values['browser-executable']) {
      throw new Error(usage);
    }
    const format = values.format ?? 'yaml';
    if (!['yaml', 'json'].includes(format)) {
      throw new Error('Format must be "yaml" or "json"');
    }
    await getDependencies({remotion: false});
    const [{inspectDeck}, yamlPkg] = await Promise.all([
      import('./prepare.mjs'),
      loadPackage('yaml'),
    ]);
    const YAML = yamlPkg.default ?? yamlPkg;
    const project = await realpath(process.cwd());
    const markdownPath = resolve(entry);
    const manifest = await inspectDeck({markdownPath, project});
    const serialized = format === 'json'
      ? `${JSON.stringify(manifest, null, 2)}\n`
      : YAML.stringify(manifest);

    if (values.out) {
      const outPath = resolve(values.out);
      const outDir = dirname(outPath);
      await mkdir(outDir, {recursive: true});
      const realOutDir = await realpath(outDir);
      if (!isWithin(project, realOutDir)) {
        throw new Error('Keep inspected output inside the deck project');
      }
      await writeFile(resolve(realOutDir, basename(outPath)), serialized, 'utf8');
      console.log(`Wrote ${values.out}`);
    } else {
      process.stdout.write(serialized);
    }
    return;
  }

  if (!['check', 'preview', 'render'].includes(mode) || !isDirectionFile(entry) || extra ||
      values.out || values.format ||
      (mode === 'render' ? !values.output || values.port : values.output) ||
      (mode === 'check' && (values.port || values['browser-executable']))) {
    throw new Error(usage);
  }

  const {cli, modules} = await getDependencies({remotion: mode !== 'check'});
  const [{prepareDeck}, {preview}] = await Promise.all(
    ['./prepare.mjs', './preview.mjs'].map((module) => import(module)),
  );

  let browser = values['browser-executable'] ? resolve(values['browser-executable']) : null;
  if (mode === 'render' && !browser) {
    for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome-headless-shell']) {
      browser = await findCommand(name);
      if (browser) break;
    }
    if (!browser) throw new Error('Render requires an installed Chrome or Chromium. Pass --browser-executable /path/to/browser.');
  }

  const requestedDirection = resolve(entry);
  const requestedJob = dirname(requestedDirection);
  const jobsDir = dirname(requestedJob);
  const scratch = dirname(jobsDir);
  if (basename(jobsDir) !== 'nobeamer-video' || basename(scratch) !== 'scratch') {
    throw new Error('Place the direction file in scratch/nobeamer-video/<job>/ in the deck project');
  }
  const project = await realpath(dirname(scratch));
  const jobDir = await realpath(requestedJob);
  const directionPath = await realpath(requestedDirection);
  if (!isWithin(project, jobDir) || dirname(directionPath) !== jobDir) {
    throw new Error('Keep the video job and its direction file inside the deck project');
  }

  if (mode === 'check') {
    const {scenes, frames, fps, deck} = await prepareDeck({directionPath, project});
    const seconds = frames / fps;
    const clock = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${(seconds % 60).toFixed(3).padStart(6, '0')}`;
    console.log(`Valid: ${scenes} scenes, ${clock}, from ${deck}`);
    return;
  }

  let output;
  if (mode === 'render') {
    output = resolve(values.output);
    if (extname(output).toLowerCase() !== '.mp4') throw new Error('Choose a destination ending in .mp4');
    try {
      await lstat(output);
      throw new Error(`Output already exists: ${output}`);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }

  const buildRoot = resolve(jobDir, 'build');
  await mkdir(buildRoot, {recursive: true});
  if (await realpath(buildRoot) !== buildRoot) throw new Error('The job build directory must be a local directory');
  const build = await mkdtemp(resolve(buildRoot, `${mode}-`));
  const job = {directionPath, project, build};
  const temp = resolve(build, 'tmp');
  await Promise.all([mkdir(resolve(build, 'src')), mkdir(temp)]);
  await writeFile(resolve(build, 'package.json'), JSON.stringify({name: 'nobeamer-preview', private: true}));
  const composition = resolve(build, 'src/index.jsx');
  await copyFile(resolve(scripts, 'src/index.jsx'), composition);

  const options = [
    `--config=${resolve(scripts, 'remotion.config.js')}`,
    `--public-dir=${resolve(build, 'public')}`,
  ];
  if (browser) options.push(`--browser-executable=${browser}`);
  async function runRemotion(args) {
    // A short alias keeps Chrome's Unix socket path within its length limit on Linux.
    const tempHandle = process.platform === 'linux' ? await open(temp) : null;
    const childTemp = tempHandle ? `/proc/${process.pid}/fd/${tempHandle.fd}` : temp;
    try {
      await new Promise((fulfill, reject) => {
        const child = spawn(cli, [...args, ...options], {
          cwd: build,
          env: {
            ...process.env,
            NOBEAMER_VIDEO_MODULES: modules,
            TMPDIR: childTemp,
            TMP: childTemp,
            TEMP: childTemp,
            XDG_CACHE_HOME: resolve(build, 'cache'),
            XDG_CONFIG_HOME: resolve(build, 'config'),
          },
          stdio: 'inherit',
        });
        const interrupt = () => child.kill('SIGINT');
        const terminate = () => child.kill('SIGTERM');
        process.once('SIGINT', interrupt);
        process.once('SIGTERM', terminate);
        child.once('error', reject);
        child.once('close', (code, signal) => {
          process.removeListener('SIGINT', interrupt);
          process.removeListener('SIGTERM', terminate);
          if (mode === 'preview' && (signal || code === 130 || code === 143)) fulfill();
          else if (code === 0) fulfill();
          else reject(new Error(`Remotion exited with ${signal ?? code}`));
        });
      });
    } finally {
      await tempHandle?.close();
    }
  }

  if (mode === 'preview') {
    const args = ['studio', composition, '--no-open'];
    if (values.port) args.push(`--port=${values.port}`);
    await preview(job, () => runRemotion(args));
  } else {
    await prepareDeck(job);
    const video = resolve(build, 'render.mp4');
    await runRemotion(['render', composition, 'MarpVideo', video]);
    await copyFile(video, output, constants.COPYFILE_EXCL);
    console.log(`Exported ${output}`);
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
