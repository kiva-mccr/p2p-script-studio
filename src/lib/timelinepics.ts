import { assetFile } from './folder';
import { makePreview, revokePreview, type Preview } from './preview';
import { thumbKey } from './thumbs';

// The timeline's pictures (split out of Timeline.svelte, CU-2), read from the script's folder while it is open:
// `urls`, the files themselves, for the playing preview; then `small`, what the blocks show, made as Assets'
// thumbnails are (PF-19, PF-21): a photo's small copy, a video's still from its start (#205). Handed over as they come.
// Returns the clean-up, which stops the reading and frees every URL made.
export function readPictures(
  dir: FileSystemDirectoryHandle,
  list: string[],
  show: { urls: (urls: Record<string, string>) => void; small: (small: Record<string, string>) => void },
): () => void {
  let gone = false;
  const made: string[] = [];
  const previews: Preview[] = [];
  (async () => {
    const next: Record<string, string> = {};
    const files: [string, File][] = [];
    for (const path of list) {
      const file = await assetFile(dir, path);
      if (gone) return;
      if (!file) continue;
      made.push((next[path] = URL.createObjectURL(file)));
      files.push([path, file]);
      show.urls({ ...next }); // each as it comes: the preview needn't wait for every file over a slow drive
    }
    const smalls: Record<string, string> = {};
    for (const [path, file] of files) {
      const preview = await makePreview(file, path, thumbKey(dir.name, path));
      if (gone) return revokePreview(preview);
      if (preview?.kind === 'video') {
        URL.revokeObjectURL(preview.url); // only the still is used here
        previews.push(preview);
        smalls[path] = preview.still;
      } else if (preview?.kind === 'image') {
        previews.push(preview);
        smalls[path] = preview.url;
      } else {
        revokePreview(preview);
        continue;
      }
      show.small({ ...smalls });
    }
  })();
  return () => {
    gone = true;
    made.forEach((u) => URL.revokeObjectURL(u));
    previews.forEach(revokePreview);
  };
}
