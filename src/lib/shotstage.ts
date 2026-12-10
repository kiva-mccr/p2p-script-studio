// The playing preview's pictures on one canvas, drawn by the graphics card through Pixi.js (PB-11; Kiva's pick,
// 2026-12-09). Before, each shot was the browser's own <img> and <video>, scaled and stacked by the page: a camera
// photo or a 4K video showed rough first and sharp a moment later, and a cut waited on the page's own drawing.
// Here a photo is decoded off the page at the size it is shown, a video's frames are copied from its (unseen)
// element as they come, and a cut is one layer over another on the same canvas, on the frame it is due.
// Where each picture goes is still the page's layout: every picture has a place-holder element in PreviewShot, and
// its box is read from there. Imported only when a preview first shows: the app doesn't carry Pixi.

import 'pixi.js/unsafe-eval'; // the page's policy allows no eval (lib/csp.ts): Pixi's shaders are set up without it
import { Container, ImageSource, Matrix, Mesh, MeshGeometry, RenderTexture, Sprite, Texture, WebGLRenderer } from 'pixi.js';
import { apply, corners, croppedSize, squareToQuad, type Crop } from './clipedit';
import { sample } from './sense';
import { pictures, tracer, type Show, type Tracer } from './pictures';
import { raster, rasterFor, stepped, type Early } from './raster';

const GROUND = 0x0b0b0b; // behind a shot's pictures, as the layers' own background was
const BLEND = 33; // ms: a cut is a one-frame blend (PB-3)
const GRID = 9; // a cropped video is a mesh of this many squares each way (a flattened one bends between them); at most 100
// corners, so Pixi draws it in the same batch as the rest

type Pic = {
  el: Element; layer: number; view: Sprite | Mesh; source: ImageSource;
  width: number; height: number; // the picture's own size (a video's after its crop), px
  video?: HTMLVideoElement | HTMLCanvasElement; crop?: Crop; speed?: number; fresh: boolean; stop?: () => void;
  photo?: { url: string; path: string; made: number; whole: boolean; busy: boolean };
};
type Layer = { box: Container; ground: Sprite; z: number; on: boolean; ahead: boolean; since: number };
export type Shown = { id: number; z: number; on: boolean; ahead: boolean; due?: number }; // due: when it was asked for on screen (the picture sensors' cut)
export type Stage = {
  /** The layers now: `on` is on show (it fades in over the ones under it), `ahead` is made ready under the top one. */
  arrange(list: Shown[]): void;
  /** A photo in `el`'s box, decoded at the size shown (or already started, `early`). Resolves once it is there (false:
   * it can't be read). */
  photo(el: HTMLElement, layer: number, url: string, path: string, early?: Early): Promise<boolean>;
  /** A video's frames in `el`'s box, as its element plays or is sought (or, played backwards, as its canvas is drawn
   * on: lib/backwards.ts); `crop` as its edit says, `speed` its edit's speed (for the picture sensors). */
  video(el: HTMLElement, layer: number, video: HTMLVideoElement | HTMLCanvasElement, crop?: Crop, speed?: number): void;
  take(el: Element): void;
  destroy(): void;
};

// A video element's or canvas's picture size, px (0 while a video has none yet).
const sizeOf = (v: HTMLVideoElement | HTMLCanvasElement) => (v instanceof HTMLCanvasElement ? [v.width, v.height] : [v.videoWidth, v.videoHeight]);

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
    lose?.loseContext();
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
  canvas.addEventListener('webglcontextrestored', ask); // the graphics card was taken away and given back: Pixi loads the pictures again

  // Picture sensors (lib/pictures.ts): while they are on, every drawing is drawn once more 16 × 9 px small and read
  // back, and a tracer follows that run of pictures. Off, this is one test a drawing.
  const SMALL = [16, 9];
  let trace: Tracer | null = null, small: RenderTexture | null = null, looking = 0;
  // What is on show: the top layer's pictures. A video should move while its element plays (a reversed one: while
  // MediaPlayer says its clock runs, `data-running` on its canvas).
  function showing(): Show {
    let top: [number, Layer] | undefined;
    for (const entry of layers) if (entry[1].on && (!top || entry[1].z > top[1].z)) top = entry;
    const list = [...pics.values()].filter((p) => p.layer === top?.[0]);
    const clip = list.find((p) => p.video);
    const moving = list.some((p) => (p.video instanceof HTMLCanvasElement ? !!p.video.dataset.running : !!p.video && !p.video.paused && !p.video.ended));
    const kind = !list.length ? 'none' : list.length > 1 ? 'collage' : !clip ? 'photo' : clip.video instanceof HTMLCanvasElement ? 'reversed' : 'video';
    return { kind, moving, ...(clip?.speed === undefined ? {} : { speed: clip.speed }) };
  }
  // The tracer while the sensors are on (made, and asked ten times a second what is on show, from then); none once off.
  function tracing(): Tracer | null {
    if (!pictures.isOn) {
      trace?.end(performance.now());
      clearInterval(looking);
      [trace, looking] = [null, 0];
      return null;
    }
    looking ||= window.setInterval(() => tracing()?.look(performance.now(), showing()), 100);
    return (trace ??= tracer());
  }
  function read(width: number, height: number) {
    const to = tracing();
    if (!to) return;
    const from = performance.now();
    small ??= RenderTexture.create({ width: SMALL[0], height: SMALL[1], resolution: 1 });
    renderer.render({ container: root, target: small, transform: new Matrix().scale(SMALL[0] / width, SMALL[1] / height) });
    const { pixels } = renderer.texture.getPixels(small);
    const t = performance.now();
    to.look(t, showing());
    to.sample(t, pixels, t - from);
  }

  function layerOf(id: number): Layer {
    let layer = layers.get(id);
    if (!layer) {
      const box = new Container(), ground = new Sprite(Texture.WHITE);
      ground.tint = GROUND;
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
    void raster(photo.url, photo.path, stepped(w), stepped(h)).then((made) => {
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
    const width = host.clientWidth, height = host.clientHeight, dpr = devicePixelRatio || 1;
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
    for (const pic of pics.values()) {
      const v = pic.video, [vw, vh] = v ? sizeOf(v) : [0, 0];
      if (v && pic.fresh && vw && (v instanceof HTMLCanvasElement || v.readyState >= 2)) {
        pic.fresh = false;
        if (pic.source.pixelWidth !== vw || pic.source.pixelHeight !== vh) {
          pic.source.resize(vw, vh, 1);
          ({ width: pic.width, height: pic.height } = croppedSize(pic.crop, vw, vh));
        }
        // Copied whole each time, never into the texture as it stands: when the element has no frame to hand over yet
        // (it can say it has, under load), the browser copies nothing and says nothing, the texture has no size, and
        // every later copy into it fails just as quietly (a paused video stayed black). Pixi copies whole when the
        // size it remembers differs, so that is forgotten first.
        renderer.texture.getGlSource(pic.source).width = -1;
        pic.source.update();
      }
      // Fitted inside its place-holder's box, centred, as `object-fit: contain` did.
      const box = pic.el.getBoundingClientRect();
      const k = Math.min(box.width / pic.width, box.height / pic.height) || 0;
      const w = pic.width * k, h = pic.height * k;
      pic.view.position.set(box.left - origin.left + (box.width - w) / 2, box.top - origin.top + (box.height - h) / 2);
      if (pic.view instanceof Mesh) pic.view.scale.set(w, h);
      else pic.view.setSize(w, h);
      if (pic.photo) sharper(pic, box.width * dpr, box.height * dpr);
    }
    renderer.render(root);
    read(width, height);
    // Sensor: the stage's drawing of a cut, the shot's pictures put on the graphics card and drawn (AR-10l).
    if (sensing) sample('preview: draw', Math.round(performance.now() - from), {}, 0);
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
        if (s.on && !l.on) (l.since = now), (cut = true), tracing()?.cut(s.due ?? now);
        [l.z, l.on, l.ahead] = [s.z, s.on, s.ahead];
      }
      ask();
    },
    async photo(el, layer, url, path, early = rasterFor(el, url, path)) {
      const made = await early.image;
      if (!made) return false;
      if (dead || !el.isConnected) return made.image instanceof ImageBitmap ? (made.image.close(), false) : false;
      const source = new ImageSource({ resource: made.image });
      add({ el, layer, view: new Sprite(new Texture({ source })), source, width: made.image.width, height: made.image.height, fresh: false,
        photo: { url, path, made: early.made, whole: made.whole, busy: false } });
      return true;
    },
    video(el, layer, video, crop, speed) {
      // Small in a small preview, so every level between is kept (mipmaps): a 4K frame drawn 220 px wide stays smooth.
      const [w, h] = sizeOf(video).map((x, i) => x || [16, 9][i]);
      const source = new ImageSource({ resource: video, width: w, height: h, resolution: 1, autoGenerateMipmaps: true, mipmapFilter: 'linear' });
      const texture = new Texture({ source });
      const view = crop ? new Mesh({ geometry: cropShape(crop), texture }) : new Sprite(texture);
      const pic: Pic = { el, layer, view, source, crop, speed, video, fresh: true, ...croppedSize(crop, w, h) };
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
      // is copied again each frame for half a second, or until `next` says a frame came.
      const look = () => {
        pic.fresh = true;
        ask();
        if (--left > 0) again = requestAnimationFrame(look);
      };
      const now = () => {
        cancelAnimationFrame(again);
        left = 30;
        look();
      };
      turn = video.requestVideoFrameCallback(next);
      video.addEventListener('loadeddata', now);
      video.addEventListener('seeked', now);
      pic.stop = () => {
        video.cancelVideoFrameCallback(turn);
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
      clearInterval(looking);
      small?.destroy(true);
      cancelAnimationFrame(frame);
      watch.disconnect();
      removeEventListener('resize', ask);
      for (const el of [...pics.keys()]) take(el);
      const lose = renderer.gl?.getExtension('WEBGL_lose_context'); // the context is given back now, not at some later clean-up
      renderer.destroy(true);
      lose?.loseContext();
    },
  };
}
