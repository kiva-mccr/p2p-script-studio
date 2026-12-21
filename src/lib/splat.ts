// Drawing a Gaussian splat (GS-1) with Spark (MIT, World Labs) on three.js. Imported only with `import()` when a
// splat is shown, so neither is in the app's start-up download (`npm run size`). The camera's view is
// lib/splatview.ts; a stage draws one splat on one canvas, and `splatStill` makes a picture of a view.

import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { PackedSplats, SparkRenderer, SplatMesh } from '@sparkjsdev/spark';
import { eye, firstView, FOV, upOf, type SplatView, type Vec3 } from './splatview';
import { madeOnce, stampOf } from './madepics';

// A splat file read and unpacked once and kept while it's shown (a big one takes seconds), by its blob URL. Never
// drawn itself: each stage draws a copy (`load`).
type Kept = { splats: Promise<PackedSplats>; users: number };
const kept = new Map<string, Kept>();

function take(url: string, name: string): Promise<PackedSplats> {
  let k = kept.get(url);
  if (!k) {
    const splats = (async () => {
      const bytes = await (await fetch(url)).arrayBuffer();
      const p = new PackedSplats({ fileBytes: bytes, fileName: name });
      await p.initialized;
      return p;
    })();
    k = { splats, users: 0 };
    kept.set(url, k);
    splats.catch(() => kept.get(url) === k && kept.delete(url)); // a failed read is tried again next time
  }
  k.users++;
  return k.splats;
}

// Freed half a minute after its last stage lets go: the tile, the timeline's block and an export each draw it in turn,
// and a big file unpacked again for each took seconds.
const LINGER = 30_000;
function give(url: string) {
  const k = kept.get(url);
  if (!k || --k.users > 0) return;
  setTimeout(() => {
    if (kept.get(url) !== k || k.users > 0) return;
    kept.delete(url);
    void k.splats.then((p) => p.dispose(), () => {});
  }, LINGER);
}

// One splat drawn on one canvas, from one view at a time. Spark sorts the splats for each viewpoint in a worker, and
// only finishes loading while frames are drawn, so the stage draws every frame while it lives.
export class SplatStage {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 16 / 9, 0.01, 1000);
  private spark: SparkRenderer;
  private mesh: SplatMesh | null = null;
  private url = '';
  private view: SplatView | null = null;
  private gone = false;
  /** The view it opens with when none is kept, once loaded. */
  first: SplatView | null = null;

  private dirty = true;
  private updating: Promise<unknown> | null = null; // Spark's update under way
  private reach: number | null = null; // the splats' spread

  // `kept`: the picture stays on the canvas after it's shown, to be copied (a still, the preview's stage).
  // `onDrawn`: called after a frame that changed what's on the canvas (the preview's stage copies it then).
  // `live`: drawn every frame (a stage on screen). A picture's stage (a still, the video's) draws only in `settled`:
  // drawn every frame besides, its pictures queued up on the graphics card (all of a page's canvases share it), and
  // Spark's sort, which reads back from it, waited behind them: up to 20 s a frame in software rendering (GS-3).
  constructor(canvas: HTMLCanvasElement, kept = false, private onDrawn?: () => void, private live = true) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: kept, alpha: false });
    this.renderer.setClearColor(0x000000, 1);
    this.spark = new SparkRenderer({ renderer: this.renderer, onDirty: () => (this.dirty = true) });
    this.scene.add(this.spark);
    if (live) this.renderer.setAnimationLoop(() => this.draw());
    canvas.addEventListener('webglcontextlost', () => (this.lost = true));
  }
  /** The graphics card took the canvas's context back (a reset, too many canvases): it draws nothing more. */
  lost = false;

  /** Loads the splat at `url` (a blob URL of the file, named `name` for its kind). Throws if it can't be read. */
  async load(url: string, name: string): Promise<void> {
    const read = await take(url, name);
    if (this.gone) return give(url);
    // Its own copy for this canvas: what's on the graphics card belongs to one WebGL context (shared, a second
    // canvas drew nothing). The unpacked splats themselves are shared. Its colour by direction (`extra`, a real capture's
    // spherical harmonics) gets an `extra` of its own: Spark keeps each stage's textures in it, and a stage let go
    // disposed them for every other stage, which then drew black (Kiva's own capture, 2026-12-19).
    let mesh: SplatMesh;
    try {
      const splats = new PackedSplats({ packedArray: read.packedArray!, numSplats: read.numSplats, extra: { sh1: read.extra.sh1, sh2: read.extra.sh2, sh3: read.extra.sh3 }, splatEncoding: read.splatEncoding });
      mesh = new SplatMesh({ packedSplats: splats });
      await mesh.initialized;
    } catch (e) {
      give(url); // never kept for a stage that couldn't use it
      throw e;
    }
    if (this.gone) return (mesh.packedSplats?.dispose(), mesh.dispose(), give(url));
    this.drop();
    this.mesh = mesh;
    this.url = url;
    this.scene.add(mesh);
    const box = mesh.getBoundingBox(true);
    const c = box.getCenter(box.min.clone());
    const size = box.getSize(box.max.clone());
    this.reach = size.length();
    this.first = firstView([c.x, c.y, c.z] as Vec3, size.length() / 2);
  }

  /** Sizes the drawing to `width` × `height` pixels. */
  size(width: number, height: number) {
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  /** Looks from this view (none: the first view). */
  look(view: SplatView | null) {
    this.view = view;
    const v = view ?? this.first;
    if (!v) return;
    this.camera.position.set(...eye(v));
    this.camera.up.set(...upOf(v));
    this.camera.lookAt(...v.at);
    // Near and far follow the distance, so a tiny splat seen close and a whole room seen from afar are both drawn.
    this.camera.near = v.away / 1000;
    this.camera.far = v.away * 1000 + (this.reach ?? 0);
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private draw() {
    if (this.gone) return;
    this.renderer.render(this.scene, this.camera);
    if (!this.dirty) return;
    this.dirty = false;
    this.onDrawn?.();
  }

  /** Draws the view once all its splats are in and sorted for it, so a picture taken now is whole. Spark does that
   * over a few frames in a worker; a picture taken after the first `update` alone was black one time in three. */
  async settled(): Promise<void> {
    this.look(this.view);
    const until = performance.now() + 15000;
    for (let round = 0; ; round++) {
      // An update that never ends is cut off at the same time, so it can't hold up the pictures queued; the next
      // round waits for it rather than start a second beside it (Spark's pool of buffers ran dry: review, GS-3).
      this.updating ??= this.spark.update({ scene: this.scene, camera: this.camera }).catch(() => {}).finally(() => (this.updating = null));
      let timer = 0;
      await Promise.race([this.updating, new Promise((go) => (timer = window.setTimeout(go, until - performance.now())))]);
      clearTimeout(timer);
      if (this.live) this.draw();
      const s = this.spark;
      // In and sorted: some splats drawn (Spark may draw fewer than the file holds), none being sorted, twice over.
      if ((round > 0 && s.activeSplats > 0 && !s.sorting && !s.sortDirty) || performance.now() > until || this.gone || this.lost) break;
      // A stage on screen waits a frame; a picture's stage a moment by the clock: a hidden tab has no frames, and the
      // video must go on being made there (review, GS-3).
      await new Promise((go) => (this.live ? requestAnimationFrame(go) : setTimeout(go, 8)));
    }
    this.renderer.render(this.scene, this.camera);
  }

  private drop() {
    if (!this.mesh) return;
    this.scene.remove(this.mesh);
    this.mesh.packedSplats?.dispose();
    this.mesh.dispose();
    give(this.url);
    this.mesh = null;
  }

  destroy() {
    this.gone = true;
    this.renderer.setAnimationLoop(null);
    this.drop();
    this.spark.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

// Pictures are made one at a time, each on a stage of its own that is thrown away after: a stage drawing a second
// splat after the first was let go sometimes never sorted it (Spark's update stalled, and every picture queued
// behind it waited for ever), and a WebGL context each, kept, would soon run out.
let line: Promise<unknown> = Promise.resolve();

/** A picture (PNG) of the splat at `url` from `view` (none: its first view), `width` × `height` pixels. One not
 * begun when `stop` aborts is never drawn (a tile scrolled past). */
export function splatStill(url: string, name: string, view: SplatView | null, width: number, height: number, stop?: AbortSignal): Promise<Blob> {
  const run = line.then(async () => {
    stop?.throwIfAborted();
    const canvas = document.createElement('canvas');
    const stage = new SplatStage(canvas, true, undefined, false);
    try {
      await stage.load(url, name);
      stage.size(width, height);
      stage.look(view);
      await stage.settled();
      if (stage.lost) throw new Error('The graphics card took the picture back');
      return await new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/png'));
    } finally {
      stage.destroy();
    }
  });
  line = run.catch(() => {});
  return run;
}

/** A splat's start view for an asset browser's tile (AS-38b), 640 × 360, made once and shared (lib/madepics.ts);
 * `thumb` is its `thumbKey`. null when it can't be drawn. */
export function splatThumb(file: File, name: string, thumb: string): Promise<string | null> {
  return madeOnce(`splat tile:${thumb}@${stampOf(file)}`, async () => {
    const url = URL.createObjectURL(file);
    try {
      return URL.createObjectURL(await splatStill(url, name, null, 640, 360));
    } catch {
      return null;
    } finally {
      URL.revokeObjectURL(url);
    }
  }, (still) => void (still && URL.revokeObjectURL(still)));
}
