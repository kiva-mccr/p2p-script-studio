// The playing preview's pictures on one canvas, drawn by the graphics card through Pixi.js (PB-11; Kiva's pick,
// 2026-12-09). Before, each shot was the browser's own <img> and <video>, scaled and stacked by the page: a camera
// photo or a 4K video showed rough first and sharp a moment later, and a cut waited on the page's own drawing.
// Here a photo is decoded off the page at the size it is shown, a video's frames are copied from its (unseen)
// element as they come, and a cut is one layer over another on the same canvas, on the frame it is due.
// Where each picture goes is still the page's layout: every picture has a place-holder element in PreviewShot, and
// its box is read from there. Imported only when a preview first shows: the app doesn't carry Pixi.

import 'pixi.js/unsafe-eval'; // the page's policy allows no eval (lib/csp.ts): Pixi's shaders are set up without it
import { Container, ImageSource, Matrix, Mesh, MeshGeometry, RenderTexture, Sprite, Texture, WebGLRenderer } from 'pixi.js';
import { apply, corners, croppedSize, squareToQuad, type ClipEdit, type Crop } from './clipedit';
import { sample } from './sense';
import { sharpens } from './sharpens';
import { budget, pictures, tracer, type Show, type Tracer } from './pictures';
import { raster, rasterFor, stepped, type Early } from './raster';

const GROUND = 0x0b0b0b; // behind a shot's pictures, as the layers' own background was
const BLEND = 33; // ms: a cut is a one-frame blend (PB-3)
// A video loaded or sought while paused is copied again on these of its next 30 frames, counted down (frames 1, 2, 3,
// 5, 9, 17 and 30): early ones in case the first copy found no frame yet, then fewer (AR-1c).
const COPY_ON = new Set([30, 29, 28, 26, 22, 14, 1]);
const GRID = 9; // a cropped video is a mesh of this many squares each way (a flattened one bends between them); at most 100
// corners, so Pixi draws it in the same batch as the rest
const SIZES = 64; // px: a video's smaller copy is as wide as it is shown, rounded up to this, so a resize isn't a new size at every pixel

type Pic = {
  el: Element; layer: number; view: Sprite | Mesh; source: ImageSource;
  width: number; height: number; // the picture's own size (a video's after its crop), px
  video?: HTMLVideoElement | HTMLCanvasElement; crop?: Crop; speed?: number; fresh: boolean; stop?: () => void;
  frame?: [number, number]; // the video's whole frame, px
  small?: HTMLCanvasElement; pen?: CanvasRenderingContext2D | null; // a frame bigger than it is shown, made smaller here first (PB-23)
  photo?: { url: string; path: string; made: number; whole: boolean; busy: boolean; edit?: ClipEdit | null };
};
type Layer = { box: Container; ground: Sprite; z: number; on: boolean; ahead: boolean; since: number };
export type Shown = { id: number; z: number; on: boolean; ahead: boolean; due?: number }; // due: when it was asked for on screen (the picture sensors' cut)
export type Stage = {
  /** The layers now: `on` is on show (it fades in over the ones under it), `ahead` is made ready under the top one. */
  arrange(list: Shown[]): void;
  /** A photo in `el`'s box, decoded at the size shown (or already started, `early`). Resolves once it is there (false:
   * it can't be read). `edit`: its turn and crop (AS-6), drawn into the decoded picture. */
  photo(el: HTMLElement, layer: number, url: string, path: string, early?: Early, edit?: ClipEdit | null): Promise<boolean>;
  /** A video's frames in `el`'s box, as its element plays or is sought (or, played backwards, as its canvas is drawn
   * on: lib/backwards.ts); `crop` as its edit says, `speed` its edit's speed (for the picture sensors). */
  video(el: HTMLElement, layer: number, video: HTMLVideoElement | HTMLCanvasElement, crop?: Crop, speed?: number): void;
  take(el: Element): void;
  destroy(): void;
};

// A video element's or canvas's picture size, px (0 while a video has none yet).
const sizeOf = (v: HTMLVideoElement | HTMLCanvasElement) => (v instanceof HTMLCanvasElement ? [v.width, v.height] : [v.videoWidth, v.videoHeight]);

// The size a video's frame goes to the graphics card at (PB-23): its own, or, shown smaller (`scale` under 1: screen
// pixels to the frame's), as wide as it is shown, rounded up to SIZES. The picture is always as sharp as the screen can
// show it. Only the preview: the export reads the files themselves (lib/video.ts), every frame at its real size.
// A frame shown only a little smaller goes whole (`WORTH`): made smaller, it would be scaled and then handed over
// nearly as big. A box with no size yet gets the smallest.
const WORTH = 0.75;
function handed(vw: number, vh: number, scale: number): [number, number] {
  const w = Math.ceil((vw * scale) / SIZES) * SIZES || SIZES;
  return w <= vw * WORTH ? [w, Math.max(1, Math.round((w * vh) / vw))] : [vw, vh];
}
// How much more of the frame a flattened picture's longest edge needs than its size says (croppedSize goes by the
// average of two opposite edges): 1 for a rectangle.
function stretch(crop: Crop | undefined): number {
  if (!crop) return 1;
  const [a, b, c, d] = corners(crop);
  const len = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const most = (m: number, n: number) => (2 * Math.max(m, n)) / (m + n || 1);
  return Math.max(1, most(len(a, b), len(d, c)), most(len(a, d), len(b, c)));
}

// A cropped picture's shape: a unit square of GRID × GRID squares, each corner looking up its place in the frame.
function cropShape(crop: Crop): MeshGeometry {
  const m = squareToQuad(corners(crop));
  const n = GRID + 1;
  const positions = new Float32Array(n * n * 2), uvs = new Float32Array(n * n * 2), indices = new Uint32Array(GRID * GRID * 6);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 2;
      [positions[i], positions[i + 1]] = [x / GRID, y / GRID];
      [uvs[i], uvs[i + 1]] = apply(m, x / GRID, y / GRID);
    }
  }
  for (let y = 0, i = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const a = y * n + x, b = a + 1, c = a + n, d = c + 1;
      indices.set([a, b, c, b, d, c], i);
      i += 6;
    }
  }
  return new MeshGeometry({ positions, uvs, indices });
}

// A renderer started ahead by `warm` (AR-10l), taken by the next stage: starting one (its WebGL context and shaders)
// took 110-280 ms when the timeline unfolded, and slowed the first shot's decoding beside it.
let warmed: Promise<WebGLRenderer | null> | null = null;
function start(): Promise<WebGLRenderer | null> {
  const renderer = new WebGLRenderer();
  return renderer.init({ backgroundAlpha: 0, antialias: false, width: 1, height: 1, resolution: devicePixelRatio || 1, autoDensity: false })
    .then(() => renderer, () => null);
}
/** Starts the next stage's renderer now, in a quiet moment, so a preview showing later doesn't wait for it. */
export function warm(): void {
  warmed ??= start();
}
/** Gives back a renderer started ahead and not taken (the script was left): it would keep the page it was started on. */
export function cool(): void {
  const ahead = warmed;
  warmed = null;
  void ahead?.then((r) => {
    const lose = r?.gl?.getExtension('WEBGL_lose_context');
    r?.destroy(true);
    if (!r?.gl?.isContextLost()) lose?.loseContext(); // destroy may have given it back already ("context already lost")
  });
}

/** The stage in `host` (its canvas fills it), or null when this browser has no WebGL to draw with. */
export async function makeStage(host: HTMLElement): Promise<Stage | null> {
  const ahead = warmed;
  warmed = null;
  const made = await (ahead ?? start());
  if (!made) return null;
  const renderer = made;
  const canvas = renderer.canvas as HTMLCanvasElement;
  canvas.className = 'stage';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const root = new Container({ sortableChildren: true });
  const layers = new Map<number, Layer>();
  const pics = new Map<Element, Pic>();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // no blend then
  let dead = false, asked = false, frame = 0, cut = false; // cut: a layer came on show, its first drawing is sensed
  let boost = 1; // DR-2: over 1 while a copy of the picture is being taken, bigger than it is shown
  let sized: [number, number, number] = [0, 0, 0]; // the canvas's width and height (CSS px) and the screen's pixels per px

  // Drawn once after whatever asked (several in one go make one drawing), before the browser's next frame.
  const ask = () => {
    if (asked || dead) return;
    asked = true;
    queueMicrotask(draw);
  };
  const watch = new ResizeObserver(ask);
  watch.observe(host);
  addEventListener('resize', ask); // the screen's zoom, or a move to another screen
  canvas.addEventListener('webglcontextrestored', ask);
  // DR-2 (lib/framegrab.ts): the canvas keeps no picture after it is shown, so whoever copies it asks for a drawing
  // first (`redraw`) and copies in the same go. `sharpen` first draws it `wide` px wide whatever size it is shown at
  // (a docked preview is 220 px): the screen's pixels are counted `boost` times over, so photos are decoded again and
  // videos' frames handed over at that size, as for a bigger preview. It waits for the photos (3 s at most), and what
  // it returns puts the size back.
  canvas.addEventListener('redraw', () => draw());
  sharpens.set(canvas, async (wide) => {
    boost = Math.max(1, wide / ((host.clientWidth || wide) * (devicePixelRatio || 1)));
    draw();
    for (const until = performance.now() + 3000; [...pics.values()].some((p) => p.photo?.busy) && performance.now() < until; ) await new Promise((soon) => setTimeout(soon, 30));
    return () => ((boost = 1), ask());
  });
  canvas.addEventListener('webglcontextlost', () => (pending.length = spare.length = 0)); // the picture sensors' buffers went with it // the graphics card was taken away and given back: Pixi loads the pictures again

  // Picture sensors (lib/pictures.ts): while they are on, every drawing is drawn once more 16 × 9 px small and read
  // back, and a tracer follows that run of pictures. Off, this is one test a drawing.
  // PB-17c: the cells are asked for and fetched a frame or two later, once the graphics card has them (WebGL 2's
  // pixel buffer and fence). Read at once, the page waited for the card to finish the whole frame: 28 to 40 ms a
  // drawing on a 4K clip on Kiva's computer, which slowed what was being measured.
  const SMALL = [16, 9], BYTES = SMALL[0] * SMALL[1] * 4, WAITING = 4; // at most this many readings on their way
  type Part = { el: Element; cells: number[]; show: Show };
  type Asked = { t: number; from: number; cost: number; show: Show; parts: Part[]; buffer: WebGLBuffer; sync: WebGLSync };
  let trace: Tracer | null = null, small: RenderTexture | null = null, looking = 0, fetching = 0;
  const partTraces = new Map<Element, Tracer>(), pending: Asked[] = [], spare: WebGLBuffer[] = [], when = budget();
  // What is on show: the top layer's pictures. A video should move while its element plays (a reversed one: while
  // MediaPlayer says its clock runs, `data-running` on its canvas).
  const moves = (p: Pic) => (p.video instanceof HTMLCanvasElement ? !!p.video.dataset.running : !!p.video && !p.video.paused && !p.video.ended);
  function onShow(): Pic[] {
    let top: [number, Layer] | undefined;
    for (const entry of layers) if (entry[1].on && (!top || entry[1].z > top[1].z)) top = entry;
    return [...pics.values()].filter((p) => p.layer === top?.[0]);
  }
  function showing(list = onShow()): Show {
    const clip = list.find((p) => p.video);
    const kind = !list.length ? 'none' : list.length > 1 ? 'collage' : !clip ? 'photo' : clip.video instanceof HTMLCanvasElement ? 'reversed' : 'video';
    return { kind, moving: list.some(moves), ...(clip?.speed === undefined ? {} : { speed: clip.speed }) };
  }
  // A collage's videos, each with the cells its place-holder covers: one that stalls beside one that plays is told apart.
  function partsOf(list: Pic[], origin: DOMRect): Part[] {
    if (list.length < 2) return [];
    return list.flatMap((p) => {
      if (!p.video) return [];
      const place = [...(p.el.parentElement?.children ?? [])].indexOf(p.el) + 1; // its place in the row's Files, not the order the videos came ready in
      const box = p.el.getBoundingClientRect(), cells: number[] = [];
      for (let y = 0; y < SMALL[1]; y++) {
        for (let x = 0; x < SMALL[0]; x++) {
          const cx = origin.left + ((x + 0.5) / SMALL[0]) * origin.width, cy = origin.top + ((y + 0.5) / SMALL[1]) * origin.height;
          // The small picture's rows come top first: Pixi draws into a texture upside down for WebGL (pictures.spec.ts's
          // collage holds it).
          if (cx > box.left && cx < box.right && cy > box.top && cy < box.bottom) cells.push(y * SMALL[0] + x);
        }
      }
      return [{ el: p.el, cells, show: { kind: 'collage', moving: moves(p), part: place, ...(p.speed === undefined ? {} : { speed: p.speed }) } }];
    });
  }
  function lookParts(t: number, parts: Part[]) {
    for (const [el, tr] of partTraces) if (!parts.some((p) => p.el === el)) tr.end(t), partTraces.delete(el);
    for (const p of parts) {
      if (!partTraces.has(p.el)) partTraces.set(p.el, tracer(undefined, true));
      partTraces.get(p.el)!.look(t, p.show);
    }
  }
  // The tracer while the sensors are on (made, and asked ten times a second what is on show, from then); none once off.
  function tracing(): Tracer | null {
    if (!pictures.isOn) {
      const t = performance.now();
      trace?.end(t);
      lookParts(t, []);
      clearInterval(looking);
      [trace, looking] = [null, 0];
      return null;
    }
    looking ||= window.setInterval(() => {
      const list = onShow(), t = performance.now();
      tracing()?.look(t, showing(list));
      if (trace) lookParts(t, partsOf(list, host.getBoundingClientRect()));
    }, 100);
    return (trace ??= tracer());
  }
  function given(a: Pick<Asked, 't' | 'show' | 'parts'>, pixels: Uint8Array | Uint8ClampedArray, cost: number, lag: number) {
    const to = tracing();
    if (!to) return;
    when.cost(cost);
    to.look(a.t, a.show);
    to.sample(a.t, pixels, cost, lag);
    lookParts(a.t, a.parts);
    for (const p of a.parts) {
      const own = new Uint8Array(p.cells.length * 4);
      p.cells.forEach((c, i) => own.set(pixels.subarray(c * 4, c * 4 + 4), i * 4));
      partTraces.get(p.el)!.sample(a.t, own, cost, lag);
    }
  }
  // The readings the graphics card has finished are fetched, oldest first; looked at again next frame while any wait.
  function fetch() {
    fetching = 0;
    const gl = renderer.gl as WebGL2RenderingContext;
    while (pending.length && !dead) {
      const a = pending[0], from = performance.now();
      const state = gl.clientWaitSync(a.sync, 0, 0);
      if (state === gl.TIMEOUT_EXPIRED) break;
      pending.shift();
      gl.deleteSync(a.sync);
      spare.push(a.buffer);
      if (state === gl.WAIT_FAILED) continue;
      const pixels = new Uint8Array(BYTES);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, a.buffer);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, pixels);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      const now = performance.now();
      given(a, pixels, a.cost + now - from, now - a.t);
    }
    if (pending.length && !dead) fetching = requestAnimationFrame(fetch);
  }
  function read(width: number, height: number) {
    if (!tracing()) return;
    const from = performance.now();
    // PB-17d: a drawing goes unread while readings are dear (budget) or the card is behind; the pace counts them.
    if (!when.due(from) || (renderer.context.webGLVersion === 2 && pending.length >= WAITING)) {
      trace?.unread();
      for (const tr of partTraces.values()) tr.unread();
      return;
    }
    const list = onShow();
    const about = { t: from, show: showing(list), parts: partsOf(list, host.getBoundingClientRect()) };
    const later = renderer.context.webGLVersion === 2;
    small ??= RenderTexture.create({ width: SMALL[0], height: SMALL[1], resolution: 1 });
    renderer.render({ container: root, target: small, transform: new Matrix().scale(SMALL[0] / width, SMALL[1] / height) });
    if (!later) {
      // WebGL 1 has no way to wait: read at once, as before.
      const { pixels } = renderer.texture.getPixels(small);
      const t = performance.now();
      return given(about, pixels, t - from, t - from);
    }
    const gl = renderer.gl as WebGL2RenderingContext;
    renderer.renderTarget.adaptor.bindFramebuffer(renderer.renderTarget.getGpuRenderTarget(renderer.renderTarget.getRenderTarget(small)).resolveTargetFramebuffer);
    const buffer = spare.pop() ?? gl.createBuffer()!;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, BYTES, gl.STREAM_READ);
    gl.readPixels(0, 0, SMALL[0], SMALL[1], gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!;
    gl.flush();
    pending.push({ ...about, from, cost: performance.now() - from, buffer, sync });
    fetching ||= requestAnimationFrame(fetch);
  }

  function layerOf(id: number): Layer {
    let layer = layers.get(id);
    if (!layer) {
      // Its pictures in their places' order (step 3: places can overlap), whatever order they were decoded in.
      const box = new Container({ sortableChildren: true }), ground = new Sprite(Texture.WHITE);
      ground.tint = GROUND;
      ground.zIndex = -1;
      box.addChild(ground);
      box.visible = false;
      root.addChild(box);
      layers.set(id, (layer = { box, ground, z: 0, on: false, ahead: false, since: 0 }));
    }
    return layer;
  }

  function add(pic: Pic) {
    take(pic.el);
    pics.set(pic.el, pic);
    pic.view.zIndex = pic.el.parentElement ? [...pic.el.parentElement.children].indexOf(pic.el) : 0;
    layerOf(pic.layer).box.addChild(pic.view);
    (pic.el as HTMLElement).dataset.drawn = `${Math.round(pic.source.pixelWidth)}x${Math.round(pic.source.pixelHeight)}`;
    ask();
  }
  function take(el: Element) {
    const pic = pics.get(el);
    if (!pic) return;
    pics.delete(el);
    pic.stop?.();
    const texture = pic.view.texture, image = pic.source.resource;
    pic.view.texture = Texture.EMPTY; // let go first: Pixi warns of a texture destroyed while a mesh's shader holds it
    pic.view.destroy();
    texture.destroy(true);
    if (image instanceof ImageBitmap) image.close();
    ask();
  }

  // A photo's box grew past what it was decoded for (the big preview pulled larger): decoded again, then swapped in.
  function sharper(pic: Pic, w: number, h: number) {
    const photo = pic.photo!;
    const want = Math.max(stepped(w), stepped(h));
    if (photo.busy || photo.whole || want <= photo.made) return;
    photo.busy = true;
    void raster(photo.url, photo.path, stepped(w), stepped(h), photo.edit).then((made) => {
      photo.busy = false;
      if (!made) return;
      if (dead || pics.get(pic.el) !== pic) return made.image instanceof ImageBitmap ? made.image.close() : undefined;
      const old = pic.view.texture, image = pic.source.resource;
      pic.source = new ImageSource({ resource: made.image });
      pic.view.texture = new Texture({ source: pic.source });
      [pic.width, pic.height, photo.made, photo.whole] = [made.image.width, made.image.height, want, made.whole];
      old.destroy(true);
      if (image instanceof ImageBitmap) image.close();
      (pic.el as HTMLElement).dataset.drawn = `${made.image.width}x${made.image.height}`;
      ask();
    });
  }

  function draw() {
    asked = false;
    if (dead) return;
    const width = host.clientWidth, height = host.clientHeight, dpr = (devicePixelRatio || 1) * boost;
    if (!width || !height) return;
    const from = performance.now(), sensing = cut;
    cut = false;
    if (width !== sized[0] || height !== sized[1] || dpr !== sized[2]) renderer.resize(...(sized = [width, height, dpr]));
    const now = performance.now();
    let top = -1, fading = false, mix = 1;
    for (const l of layers.values()) if (l.on) top = Math.max(top, l.z);
    for (const l of layers.values()) {
      // On show: half there on its first frame, whole on the next (the one-frame blend). Made ready ahead: drawn under
      // the shot on show, so its pictures are already on the graphics card at its cut.
      const alpha = l.on ? (still ? 1 : Math.min(1, (now - l.since + BLEND / 2) / BLEND)) : l.ahead && l.z < top ? 1 : 0;
      if (l.on && alpha < 1) [fading, mix] = [true, alpha];
      l.box.alpha = alpha;
      l.box.visible = alpha > 0;
      l.box.zIndex = l.z;
      l.ground.setSize(width, height);
    }
    const origin = host.getBoundingClientRect();
    let px = 0; // the pixels handed to the graphics card in this drawing (videos' frames)
    for (const pic of pics.values()) {
      const v = pic.video, [vw, vh] = v ? sizeOf(v) : [0, 0];
      if (v && vw && (pic.frame?.[0] !== vw || pic.frame[1] !== vh)) {
        pic.frame = [vw, vh];
        ({ width: pic.width, height: pic.height } = croppedSize(pic.crop, vw, vh));
      }
      // Fitted inside its place-holder's box, centred, as `object-fit: contain` did.
      const box = pic.el.getBoundingClientRect();
      const k = Math.min(box.width / pic.width, box.height / pic.height) || 0;
      // PB-23: a frame bigger than it is shown is made smaller first (the browser's own scaling, on a 2D canvas), and
      // that goes to the graphics card. Whole, a 4K frame and its smaller copies were handed over on every frame:
      // 89 ms each where the graphics card is the processor (9 pictures a second; 21 ms this way), as on Kiva's work PC.
      const [tw, th] = v && vw ? (pic.small ? handed(vw, vh, k * dpr * stretch(pic.crop)) : [vw, vh]) : [0, 0];
      if (tw && (pic.source.pixelWidth !== tw || pic.source.pixelHeight !== th)) pic.fresh = true; // shown bigger or smaller: copied again at that size
      // A layer already gone (its shot cut away, its place-holder not yet taken) is never drawn again: no copy (AR-1c).
      if (v && pic.fresh && vw && layers.has(pic.layer) && (v instanceof HTMLCanvasElement || v.readyState >= 2)) {
        pic.fresh = false;
        let from: HTMLVideoElement | HTMLCanvasElement = v;
        if (tw < vw) {
          const small = pic.small!;
          if (small.width !== tw || small.height !== th) [small.width, small.height] = [tw, th];
          pic.pen ??= small.getContext('2d', { alpha: false });
          if (!pic.pen) pic.small = undefined; // no 2D canvas to be had: whole from now on, as before
          else {
            pic.pen.imageSmoothingQuality = 'medium'; // set again: a canvas forgets it when its size changes
            pic.pen.drawImage(v, 0, 0, tw, th);
            from = small;
          }
        }
        const [sw, sh] = from === v ? [vw, vh] : [tw, th];
        if (pic.source.resource !== from) pic.source.resource = from;
        if (pic.source.pixelWidth !== sw || pic.source.pixelHeight !== sh) {
          pic.source.resize(sw, sh, 1);
          (pic.el as HTMLElement).dataset.drawn = `${sw}x${sh}`;
        }
        // Copied whole each time, never into the texture as it stands: when the element has no frame to hand over yet
        // (it can say it has, under load), the browser copies nothing and says nothing, the texture has no size, and
        // every later copy into it fails just as quietly (a paused video stayed black). Pixi copies whole when the
        // size it remembers differs, so that is forgotten first.
        renderer.texture.getGlSource(pic.source).width = -1;
        pic.source.update();
        px += sw * sh;
      }
      const w = pic.width * k, h = pic.height * k;
      pic.view.position.set(box.left - origin.left + (box.width - w) / 2, box.top - origin.top + (box.height - h) / 2);
      if (pic.view instanceof Mesh) pic.view.scale.set(w, h);
      else pic.view.setSize(w, h);
      if (pic.photo) sharper(pic, box.width * dpr, box.height * dpr);
    }
    renderer.render(root);
    read(width, height);
    // Sensor: the stage's drawing of a cut, the shot's pictures put on the graphics card and drawn (AR-10l).
    if (sensing) sample('preview: draw', Math.round(performance.now() - from), { px }, 0);
    if (canvas.dataset.mix !== String(mix)) canvas.dataset.mix = String(mix); // how far the newest shot is blended in (tests read it)
    if (fading) frame = requestAnimationFrame(ask);
  }

  return {
    arrange(list) {
      const now = performance.now();
      for (const [id, l] of layers) {
        if (list.some((s) => s.id === id)) continue;
        l.box.removeFromParent(); // its pictures are taken one by one, as their place-holders go
        layers.delete(id);
      }
      for (const s of list) {
        const l = layerOf(s.id);
        if (s.on && !l.on) (l.since = now), (cut = true), when.cut(now), tracing()?.cut(s.due ?? now, now);
        [l.z, l.on, l.ahead] = [s.z, s.on, s.ahead];
      }
      ask();
    },
    async photo(el, layer, url, path, early, edit) {
      early ??= rasterFor(el, url, path, edit);
      const made = await early.image;
      if (!made) return false;
      if (dead || !el.isConnected) return made.image instanceof ImageBitmap ? (made.image.close(), false) : false;
      const source = new ImageSource({ resource: made.image });
      add({ el, layer, view: new Sprite(new Texture({ source })), source, width: made.image.width, height: made.image.height, fresh: false,
        photo: { url, path, made: early.made, whole: made.whole, busy: false, edit } });
      return true;
    },
    video(el, layer, video, crop, speed) {
      // Small in a small preview, so every level between is kept (mipmaps): a 4K frame drawn 220 px wide stays smooth.
      // Its texture starts as the small canvas, not the video: Pixi hands a new texture's picture over as it is first
      // drawn, which for the video itself was one whole frame at every cut (PB-23).
      const [w, h] = sizeOf(video).map((x, i) => x || [16, 9][i]);
      const small = Object.assign(document.createElement('canvas'), { width: 16, height: 9 });
      const source = new ImageSource({ resource: small, resolution: 1, autoGenerateMipmaps: true, mipmapFilter: 'linear' });
      const texture = new Texture({ source, dynamic: true }); // dynamic: its sprite follows a change of size (PB-23), which Pixi otherwise leaves as first drawn
      const view = crop ? new Mesh({ geometry: cropShape(crop), texture }) : new Sprite(texture);
      const pic: Pic = { el, layer, view, source, crop, speed, video, small, fresh: true, ...croppedSize(crop, w, h) };
      if (video instanceof HTMLCanvasElement) {
        // Played backwards: MediaPlayer says when it has drawn a frame on the canvas.
        const drew = () => ((pic.fresh = true), ask());
        video.addEventListener('frame', drew);
        pic.stop = () => video.removeEventListener('frame', drew);
        return add(pic);
      }
      // Each new frame the element has (playing, or after a seek while paused) is copied to the canvas.
      let turn = 0, again = 0, left = 0;
      const next = () => {
        pic.fresh = true;
        left = 0; // a frame really came: no need to keep looking
        ask();
        turn = video.requestVideoFrameCallback(next);
      };
      // Loaded, or sought while paused: the element says so before it always has the frame to hand over (seen under
      // load: a paused video stayed black on the canvas), and an unseen, paused one isn't sure to call `next`. So it
      // is copied again for half a second, or until `next` says a frame came: on frames 1, 2, 3, 5, 9, 17 and 30
      // (AR-1c: on all 30, a click on a video's row in Review copied its whole frame 30 times, about 300 ms slowed 4×).
      const look = () => {
        if (COPY_ON.has(left)) {
          pic.fresh = true;
          ask();
        }
        if (--left > 0) again = requestAnimationFrame(look);
      };
      const now = () => {
        cancelAnimationFrame(again);
        left = 30;
        look();
      };
      const play = () => {
        video.cancelVideoFrameCallback(turn);
        turn = video.requestVideoFrameCallback(next);
      };
      turn = video.requestVideoFrameCallback(next);
      video.addEventListener('loadeddata', now);
      video.addEventListener('seeked', now);
      video.addEventListener('play', play);
      pic.stop = () => {
        video.cancelVideoFrameCallback(turn);
        video.removeEventListener('play', play);
        cancelAnimationFrame(again);
        video.removeEventListener('loadeddata', now);
        video.removeEventListener('seeked', now);
      };
      now();
      add(pic);
    },
    take,
    destroy() {
      dead = true;
      trace?.end(performance.now());
      lookParts(performance.now(), []);
      clearInterval(looking);
      cancelAnimationFrame(fetching);
      small?.destroy(true);
      cancelAnimationFrame(frame);
      watch.disconnect();
      removeEventListener('resize', ask);
      for (const el of [...pics.keys()]) take(el);
      const lose = renderer.gl?.getExtension('WEBGL_lose_context'); // the context is given back now, not at some later clean-up
      renderer.destroy(true);
      if (!renderer.gl?.isContextLost()) lose?.loseContext(); // destroy may have given it back already ("context already lost")
    },
  };
}
