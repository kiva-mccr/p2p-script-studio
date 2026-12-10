// The script list's published videos (YT-1): video.md of each published script, read after the list shows, a few at
// a time. One more small file per published script, and never part of the list's first paint.

import { eachAtOnce } from './atonce';
import { findScript } from './folder';
import { readVideo, type Video } from './published';

export type ListVideo = { dir: FileSystemDirectoryHandle; video: Video };

export class ListVideos {
  found = $state.raw<Record<string, ListVideo>>({}); // by the script's folder name
  #root: FileSystemDirectoryHandle;
  #round = 0;

  constructor(root: FileSystemDirectoryHandle) {
    this.#root = root;
  }

  // Reads the page of every published script named (again each time: it is small, and someone may have changed it).
  // One that can't be read keeps what was shown.
  async read(names: string[]) {
    const round = ++this.#round;
    await eachAtOnce(names, async (name) => {
      try {
        const dir = await findScript(this.#root, [name]);
        const video = dir && (await readVideo(dir));
        if (dir && video && round === this.#round) this.found = { ...this.found, [name]: { dir, video } };
      } catch {
        // Mid-sync: read next time.
      }
    }, 4);
  }
}
