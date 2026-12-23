// DR-3b: is this video see-through? A WebM can carry how solid each point is beside its colours (Sketch's Save clip
// makes one from drawn frames). A clip on top that is see-through lies over the picture with no black box and no
// white edge, in the timeline's preview and in the video (lib/reel.ts asks for itself). Read from the file's start
// (lib/frames.ts `clearVideo`), once per address.
import { clearVideo } from './frames';

const known = new Map<string, Promise<boolean>>();

/** Whether the video at `url` (a blob: address from the folder) named `name` is see-through. Only a .webm is read. */
export function seeThrough(url: string, name: string): Promise<boolean> {
  if (!/\.webm$/i.test(name)) return Promise.resolve(false);
  let answer = known.get(url);
  if (!answer) {
    if (known.size >= 200) known.clear(); // addresses of files long let go
    known.set(url, (answer = read(url).catch(() => false)));
  }
  return answer;
}

async function read(url: string): Promise<boolean> {
  return clearVideo(await (await fetch(url)).blob());
}
