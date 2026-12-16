import {constants} from 'node:fs';
import {access, realpath, stat} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {basename, delimiter, dirname, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const guide = fileURLToPath(new URL('../references/usage.md', import.meta.url));

export async function findCommand(name) {
  for (const directory of (process.env.PATH ?? '').split(delimiter).filter(Boolean)) {
    const command = resolve(directory, name);
    try {
      await access(command, constants.X_OK);
      return command;
    } catch (error) {
      if (!['ENOENT', 'ENOTDIR'].includes(error.code)) throw error;
    }
  }
  return null;
}

async function isExecutable(path) {
  try {
    await access(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

async function isDirectory(path) {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

const sharedInstall = resolve(
  process.env.XDG_DATA_HOME || resolve(homedir(), '.local/share'),
  'nobeamer-video/dependencies/node_modules',
);

let runtime;
export function getDependencies({remotion = true, project = process.cwd()} = {}) {
  runtime ??= discoverDependencies(remotion, project);
  return runtime;
}

async function discoverDependencies(remotion, project) {
  const scratchModules = resolve(project, 'scratch/nobeamer-video/dependencies/node_modules');
  const scratchBin = resolve(scratchModules, '.bin/remotion');
  if (await isExecutable(scratchBin)) {
    return {cli: scratchBin, modules: scratchModules, require: createRequire(resolve(scratchModules, 'index.js'))};
  }
  if (!remotion && await isDirectory(scratchModules)) {
    return {cli: null, modules: scratchModules, require: createRequire(resolve(scratchModules, 'index.js'))};
  }

  const cli = await findCommand('remotion');
  if (cli) {
    const entry = await realpath(cli);
    const modules = dirname(dirname(dirname(entry)));
    if (basename(modules) !== 'node_modules' || basename(dirname(entry)) !== 'cli' ||
        basename(dirname(dirname(entry))) !== '@remotion') {
      throw new Error(`Use the Remotion executable supplied by npm. See Dependencies in ${guide}`);
    }
    return {cli, modules, require: createRequire(entry)};
  }

  const sharedBin = resolve(sharedInstall, '.bin/remotion');
  if (await isExecutable(sharedBin)) {
    return {cli: sharedBin, modules: sharedInstall, require: createRequire(resolve(sharedInstall, 'index.js'))};
  }
  if (!remotion) {
    return {cli: null, modules: sharedInstall, require: createRequire(resolve(sharedInstall, 'index.js'))};
  }

  throw new Error(
    `Remotion is missing. Install dependencies in scratch/nobeamer-video/dependencies or add remotion to PATH. See Dependencies in ${guide}`,
  );
}

export async function loadPackage(name) {
  const {require} = await getDependencies();
  let entry;
  try {
    entry = require.resolve(name);
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    throw new Error(`Missing dependency ${name} in ${(await getDependencies()).modules}. See Dependencies in ${guide}`);
  }
  return import(pathToFileURL(entry).href);
}
