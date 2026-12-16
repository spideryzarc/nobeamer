import {watchFile, unwatchFile} from 'node:fs';
import {prepareDeck} from './prepare.mjs';

export async function preview(job, startStudio) {
  const tracked = new Set();
  let building = false;
  let pending = false;

  function watch(path) {
    if (tracked.has(path)) return;
    tracked.add(path);
    watchFile(path, {interval: 250}, (current, previous) => {
      if (current.mtimeMs !== previous.mtimeMs || current.size !== previous.size) void rebuild();
    });
  }

  async function rebuild(first = false) {
    pending = true;
    if (building) return;
    building = true;
    try {
      while (pending) {
        pending = false;
        const inputs = new Set();
        try {
          await prepareDeck(job, (path) => {
            inputs.add(path);
            watch(path);
          });
          for (const path of tracked) {
            if (inputs.has(path)) continue;
            unwatchFile(path);
            tracked.delete(path);
          }
        } catch (error) {
          if (first) throw error;
          console.error(`Preview kept the last valid version. ${error.message}`);
        }
      }
    } finally {
      building = false;
    }
  }

  try {
    await rebuild(true);
    await startStudio();
  } finally {
    pending = false;
    for (const path of tracked) unwatchFile(path);
  }
}
