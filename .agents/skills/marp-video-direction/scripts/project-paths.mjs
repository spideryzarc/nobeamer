import {isAbsolute, relative, sep} from 'node:path';

export function isWithin(directory, path) {
  const local = relative(directory, path);
  return local !== '..' && !local.startsWith(`..${sep}`) && !isAbsolute(local);
}
