import {constants} from 'node:fs';
import {access, realpath} from 'node:fs/promises';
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

// The location the guide installs to. Only `check` reads it without the command on PATH.
const guideInstall = resolve(process.env.XDG_DATA_HOME || resolve(homedir(), '.local/share'),
  'nobeamer-video/dependencies/node_modules');

let runtime;
export function getDependencies({remotion = true} = {}) {
  runtime ??= discoverDependencies(remotion);
  return runtime;
}

async function discoverDependencies(remotion) {
  const cli = await findCommand('remotion');
  if (!cli && !remotion) {
    return {cli: null, modules: guideInstall, require: createRequire(resolve(guideInstall, 'index.js'))};
  }
  if (!cli) throw new Error(`The remotion command is missing from PATH. See Dependencies in ${guide}`);
  const entry = await realpath(cli);
  const modules = dirname(dirname(dirname(entry)));
  if (basename(modules) !== 'node_modules' || basename(dirname(entry)) !== 'cli' ||
      basename(dirname(dirname(entry))) !== '@remotion') {
    throw new Error(`Use the Remotion executable supplied by npm. See Dependencies in ${guide}`);
  }
  return {cli, modules, require: createRequire(entry)};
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
