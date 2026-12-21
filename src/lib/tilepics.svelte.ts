// What the asset browser's tiles show of their files (AS-37, moved out of Reuse a file so the Assets tab draws the
// same tiles): each picture's thumbnail, made when its tile comes into view; a video's still, length and skim.
import { fileKind, type FileKind } from './filekinds';
import { videoLength } from './frames';
import { makePreview, revokePreview, type Preview } from './preview';
import { nearest, skimOf, type Skim } from './skims';

/** One file as a tile needs it. `key`: one per file among the tiles; `path`: its place in its script (assets/…);
 * `thumb`: its `thumbKey` (lib/thumbs.ts); `read` may fail or give null (a file gone). */
export type TileFile = { key: string; name: string; kind: 'path' | 'link'; path: string; thumb: string; read: () => Promise<File | null> };

const SKIM = 10;

// The kinds a tile draws a picture of (Kiva, 2026-12-21: "all assets should have a thumbnail if possible"): the same in
// the Assets tab and Reuse a file. Anything else shows its kind's icon and name (screens/FileTile.svelte).
const PICTURED: FileKind[] = ['image', 'tif', 'video', 'word', 'pdf', 'slides', 'page', 'splat', 'text'];

export class TilePics {
  /** Each tile's picture (a blob URL), by its key, once made. */
  previews = $state<Record<string, string>>({});
  /** A text file's first lines (AS-38c), drawn on the tile as a little page; a Word file's too when it can't be drawn. */
  lines = $state<Record<string, string[]>>({});
  /** Each video's or sound's length in seconds, once known. */
  lengths = $state<Record<string, number>>({});
  /** The video under the pointer: how far across (0 to 1), and whether its moment is drawn yet. */
  skimming = $state<{ key: string; at: number; drawn: boolean } | null>(null);
  /** Closed with its screen: nothing more is drawn or kept. */
  closed = false;

  // Thumbnails (PF-21): made only when a tile comes into view, from the picture's small copy kept in this browser
  // (lib/thumbs.ts), never the full photo drawn small, and shared with the other views (lib/madepics.ts). Let go on
  // `close`.
  #made = new Map<string, Preview>();
  #asked = new Set<string>();
  // This screen's look-up of each video's file, and the skim it last drew. The skim itself is asked of `skimOf` at each
  // move (KP-28): one kept here outlived its stills once 24 newer videos were skimmed, and drew closed pictures.
  #files = new Map<string, Promise<File | null>>();
  #lastSkim = new Map<string, Skim>();
  #heard = new Set<Skim>(); // the skims this screen hears `changed` from
  #unhear: (() => void)[] = [];

  /** For a tile's element: makes its picture the first time it comes into view. */
  seen(f: TileFile) {
    return (tile: HTMLElement) => {
      const kind = fileKind(f.name);
      if (f.kind !== 'path' || !kind || !PICTURED.includes(kind)) return;
      const key = f.key;
      const watch = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || this.#asked.has(key)) return;
        this.#asked.add(key);
        watch.disconnect();
        void (async () => {
          const file = await f.read().catch(() => null);
          if (kind === 'splat') {
            // A 3D splat (AS-38b): its start view drawn once by Spark, shared, never freed here.
            const still = file && (await (await import('./splat')).splatThumb(file, f.path, f.thumb).catch(() => null));
            if (still && this.#asked.has(key)) this.previews = { ...this.previews, [key]: still };
            return;
          }
          const preview = file && (await makePreview(file, f.path, f.thumb));
          if (preview && 'lines' in preview) {
            if (this.#asked.has(key)) this.lines = { ...this.lines, [key]: preview.lines };
            return;
          }
          if (!preview || !('url' in preview)) {
            // A video the browser can't decode (Apple ProRes): its icon, with its length read from the file's header.
            const seconds = file && kind === 'video' ? await videoLength(file) : null;
            if (seconds && this.#asked.has(key)) this.setLength(key, seconds);
            return;
          }
          // A video shows its still (kept like a picture's copy, PB-9) and its length; its own URL isn't needed.
          const url = preview.kind === 'video' ? preview.still : preview.url;
          if (!this.#asked.has(key)) return revokePreview(preview); // closed meanwhile
          this.#made.set(key, preview);
          this.previews = { ...this.previews, [key]: url };
          if (preview.kind === 'video' && Number.isFinite(preview.duration)) this.setLength(key, preview.duration);
        })();
      });
      watch.observe(tile);
      return () => watch.disconnect();
    };
  }

  setLength(key: string, seconds: number) {
    this.lengths = { ...this.lengths, [key]: seconds };
  }

  // Skimming a video (Kiva's pick B, 2026-12-11): the pointer across its picture shows the moment at that point,
  // from SKIM small stills made in a worker (lib/skims.ts: the one under the pointer first, kept while the app is open,
  // AS-14b), with a thin bar for where it is. Until the moment itself comes, the nearest one that has. Pointer off:
  // the still again. Without WebCodecs it only shows the still.
  skim(f: TileFile, e: PointerEvent) {
    const key = f.key, seconds = this.lengths[key];
    if (!seconds) return;
    const pic = e.currentTarget as HTMLElement, box = pic.getBoundingClientRect();
    const at = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    this.skimming = { key, at, drawn: this.skimming?.key === key && this.skimming.drawn };
    const canvas = pic.querySelector('canvas');
    const draw = (s: Skim) => {
      if (this.skimming?.key !== key || !canvas) return;
      const still = nearest(s, Math.min(SKIM - 1, Math.floor(this.skimming.at * SKIM)));
      if (!still) return;
      canvas.width = Math.round(box.width * devicePixelRatio);
      canvas.height = Math.round(box.height * devicePixelRatio);
      // Cropped to fill, as the still's object-fit: cover.
      const scale = Math.max(canvas.width / still.width, canvas.height / still.height), w = still.width * scale, h = still.height * scale;
      canvas.getContext('2d')?.drawImage(still, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      this.skimming.drawn = true;
    };
    if (this.#lastSkim.get(key)?.failed) return; // no stills from this video: the still alone, until the screen opens again
    let file = this.#files.get(key);
    if (!file) this.#files.set(key, (file = f.read().catch(() => null)));
    const width = Math.min(480, Math.round(box.width * devicePixelRatio)), first = Math.min(SKIM - 1, Math.floor(at * SKIM));
    void file.then((file) => {
      if (!file || this.closed) return;
      const s = skimOf(`${key}:${file.size}:${file.lastModified}`, file, seconds, SKIM, width, first);
      this.#lastSkim.set(key, s);
      if (!this.#heard.has(s)) {
        // Each still as it comes is drawn if the pointer is still on this video, until the screen closes.
        this.#heard.add(s);
        const redraw = () => draw(s);
        s.changed.add(redraw);
        this.#unhear.push(() => s.changed.delete(redraw));
      }
      draw(s);
    });
  }

  /** The pointer left a video's picture. */
  leave(key: string) {
    if (this.skimming?.key === key) this.skimming = null;
  }

  /** The screen closed: its pictures are let go. The stills themselves stay kept (lib/skims.ts). */
  close() {
    this.#made.forEach(revokePreview);
    this.#made.clear();
    this.#asked.clear();
    this.#files.clear();
    this.#lastSkim.clear();
    this.#heard.clear();
    this.closed = true;
    this.#unhear.forEach((stop) => stop());
    this.#unhear.length = 0;
  }
}
