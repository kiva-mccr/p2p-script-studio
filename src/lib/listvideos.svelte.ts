// The script list's published videos (YT-1): video.md of each script that is published, or may be from one of its
// branches, read after the list shows, a few at a time. One more small file per such script, and never part of the
// list's first paint.

import { eachAtOnce } from './atonce';
import { listBranches } from './branches';
import { findScript } from './folder';
import { readVideo, type Video } from './published';

// `line`: the name of the open branch the video was published from (YT-1c), '' when it was script.md or isn't out.
export type ListVideo = { dir: FileSystemDirectoryHandle; video: Video; line: string };

export class ListVideos {
  found = $state.raw<Record<string, ListVideo>>({}); // by the script's folder name
  #root: FileSystemDirectoryHandle;
  #round = 0;

  constructor(root: FileSystemDirectoryHandle) {
    this.#root = root;
  }

  // Reads the page of every script named (again each time: it is small, and someone may have changed it).
  // One that can't be read keeps what was shown.
  async read(names: string[]) {
    const round = ++this.#round;
    await eachAtOnce(names, async (name) => {
      try {
        const dir = await findScript(this.#root, [name]);
        const video = dir && (await readVideo(dir));
        if (!dir || !video) return;
        const from = video.published && video.branch ? (await listBranches(dir)).find((b) => b.id === video.branch && !b.closed) : undefined;
        if (round === this.#round) this.found = { ...this.found, [name]: { dir, video, line: from?.name ?? '' } };
      } catch {
        // Mid-sync: read next time.
      }
    }, 4);
  }
}
