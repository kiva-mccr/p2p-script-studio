import { expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dbName } from '../../src/appname';
import { diff } from '../../src/lib/changes';

// The made-up example's script (docs/example), which most tests open as "Episode 03".
export const EXAMPLE = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');

// The real folder picker can't be clicked in a test, so it is swapped for a folder in the browser's private
// storage (a real folder handle: it can be remembered and reopened like a OneDrive one). `files` maps paths inside
// the folder to their text; text starting "base64:" is written as the bytes it stands for.
export async function fakeFolder(page: Page, files: Record<string, string> = {}) {
  await rememberByName(page);
  await countRounds(page);
  await page.addInitScript((files) => {
    (window as unknown as { showDirectoryPicker: (options?: { id?: string }) => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker =
      async (options?: { id?: string }) => {
        const root = await navigator.storage.getDirectory();
        // The folder on this computer (LF-1) is another folder of the browser's private storage.
        if (options?.id === 'local') return root.getDirectoryHandle(sessionStorage.getItem('test-pick-local') || 'On this computer', { create: true });
        const folder = await root.getDirectoryHandle('Video Scripts', { create: true });
        for (const [path, text] of Object.entries(files)) {
          const parts = path.split('/');
          let dir = folder;
          for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create: true });
          const writable = await (await dir.getFileHandle(parts.at(-1)!, { create: true })).createWritable();
          await writable.write(text.startsWith('base64:') ? Uint8Array.from(atob(text.slice(7)), (c) => c.charCodeAt(0)) : text);
          await writable.close();
        }
        return folder;
      };
  }, files);
}

// The Chromium used for tests crashes when it reads a folder handle back out of IndexedDB (real Chrome and Edge do
// not). So in tests the stored folder is its name in sessionStorage, which a reload keeps, and reading it back
// finds that folder again in private storage.
async function rememberByName(page: Page) {
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      if (value instanceof FileSystemDirectoryHandle) {
        // The team's folder under 'test-folder', this computer's (LF-1, key 'local') under 'test-local'.
        const id = key === 'local' ? 'test-local' : 'test-folder';
        (key === 'local' ? localStorage : sessionStorage).setItem(id, value.name);
        value = id;
      }
      return put.call(this, value, key);
    };
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (key: IDBValidKey) {
      const request = get.call(this, key);
      if (key !== 'folder' && key !== 'local') return request;
      const fake = { result: undefined as unknown, error: null, onsuccess: null as null | (() => void), onerror: null };
      request.addEventListener('success', async () => {
        const name = request.result === undefined ? null : key === 'local' ? localStorage.getItem('test-local') : sessionStorage.getItem('test-folder');
        fake.result = name ? await (await navigator.storage.getDirectory()).getDirectoryHandle(name) : undefined;
        fake.onsuccess?.();
      });
      return fake as unknown as IDBRequest;
    };
  });
}

// Every round of the check (PF-15, PF-16) lists the news folder first, or finds it isn't there yet (nobody saved;
// another lookup of the drive's missing .studio counts then too, so a round may be counted early):
// `window.checkRounds` counts those, so a test waits for the rounds it needs (`checkRounds`) instead of a fixed time. A
// test's own listFiles of a news folder counts too.
async function countRounds(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { checkRounds: number };
    w.checkRounds = 0;
    const D = FileSystemDirectoryHandle.prototype as unknown as Record<string, (this: FileSystemDirectoryHandle) => unknown>;
    for (const name of ['keys', 'entries', 'values']) {
      const orig = D[name];
      D[name] = function () {
        if (this.name === 'news') w.checkRounds++;
        return orig.call(this);
      };
    }
    const find = FileSystemDirectoryHandle.prototype.getDirectoryHandle;
    FileSystemDirectoryHandle.prototype.getDirectoryHandle = function (name: string, options?: FileSystemGetDirectoryOptions) {
      const found = find.call(this, name, options);
      // Not there: the news folder, or the drive's whole .studio (nothing saved yet).
      if (name === 'news' || (name === '.studio' && this.name === 'Video Scripts')) found.catch(() => w.checkRounds++);
      return found;
    };
  });
}

// The rounds of the check started so far.
export const rounds = (page: Page) => page.evaluate(() => (window as unknown as { checkRounds: number }).checkRounds);

// Waits until `n` more rounds of the check have started. Two (the default) means a whole round ran after this call:
// what a file written before it can do, it has done. In place of "a 5 s check" as a fixed wait.
export async function checkRounds(page: Page, n = 2, timeout = 20000) {
  const from = await rounds(page);
  await expect.poll(() => rounds(page), { timeout, message: `${n} rounds of the check` }).toBeGreaterThanOrEqual(from + n);
}

// Waits until nothing has been read from any folder for `ms` (`sensors.filesRead()`, always counted): what opening a
// script or the list reads is done. In place of "opening is done" as a fixed wait.
export async function readsDone(page: Page, ms = 500, timeout = 15000) {
  const done = await page.evaluate(
    async ([ms, timeout]) => {
      const reads = () => (window as unknown as { sensors: { filesRead(): number } }).sensors.filesRead();
      const end = performance.now() + timeout;
      let last = reads();
      let since = performance.now();
      while (performance.now() < end) {
        await new Promise((r) => setTimeout(r, 50));
        if (reads() !== last) [last, since] = [reads(), performance.now()];
        else if (performance.now() - since >= ms) return true;
      }
      return false;
    },
    [ms, timeout] as const,
  );
  expect(done, `no file read for ${ms} ms`).toBe(true);
}

// Waits until the page holds still: its scroll place, its height and the rows still drawn as stand-ins (`.far-row`)
// unchanged for `frames` frames in a row. After a scroll, before a place on the page is measured.
export async function still(page: Page, frames = 20, timeout = 10000) {
  const held = await page.evaluate(
    ([frames, timeout]) => new Promise<boolean>((resolve) => {
      const look = () => `${scrollY} ${document.documentElement.scrollHeight} ${document.querySelectorAll('.far-row').length}`;
      const end = performance.now() + timeout;
      let last = look();
      let same = 0;
      const frame = () => {
        const now = look();
        same = now === last ? same + 1 : 0;
        last = now;
        if (same >= frames) resolve(true);
        else if (performance.now() > end) resolve(false);
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }),
    [frames, timeout] as const,
  );
  expect(held, `the page held still for ${frames} frames`).toBe(true);
}

// What this browser keeps in IndexedDB (lib/versioncache.ts's `browserStore`, `dbName(name)`): the number of entries,
// or with `key`, the length of the list kept under it (0 if none).
export async function keptCount(page: Page, name: string, key?: string): Promise<number> {
  return page.evaluate(([db, key]) => new Promise<number>((resolve) => {
    const open = indexedDB.open(db);
    open.onsuccess = () => {
      if (!open.result.objectStoreNames.contains('versions')) return resolve(0);
      const store = open.result.transaction('versions').objectStore('versions');
      const got = key === null ? store.count() : store.get(key);
      got.onsuccess = () => resolve(key === null ? got.result : ((got.result as unknown[] | undefined)?.length ?? 0));
    };
  }), [dbName(name), key ?? null] as const);
}

// Goes through the first-time screen: name, then Choose folder.
export async function setUp(page: Page, hash = '', files: Record<string, string> = {}) {
  await fakeFolder(page, files);
  await page.goto('./' + hash);
  await page.getByLabel('Your name').fill('Sam');
  await page.getByRole('button', { name: 'Choose folder' }).click();
}

// Reads or writes a file in the stand-in folder, as another person's OneDrive would.
export async function readFile(page: Page, path: string): Promise<string> {
  return page.evaluate(async (path) => {
    let dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('Video Scripts');
    const parts = path.split('/');
    for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
    // While the app is saving the file, a read can fail (NotReadableError), and while the save closes the name is
    // briefly gone (NotFoundError): find the file again and try a moment later.
    for (let tries = 0; ; tries++) {
      try {
        return await (await (await dir.getFileHandle(parts.at(-1)!)).getFile()).text();
      } catch (e) {
        if (tries >= 40) throw e;
        await new Promise((r) => setTimeout(r, 50));
      }
    }
  }, path);
}

// Every JSON file in a folder of the stand-in folder, as parsed objects, in file-name order. A file the app is still
// writing is listed but empty (or half written, or briefly gone): this waits up to 3 s for each to be whole, then
// leaves out any that still isn't, so a count checked with expect.poll only passes once the files are complete.
export async function readJsonFiles<T = any>(page: Page, path: string): Promise<T[]> {
  return page.evaluate(async (path) => {
    let dir: FileSystemDirectoryHandle;
    try {
      dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('Video Scripts');
      for (const part of path.split('/')) dir = await dir.getDirectoryHandle(part);
    } catch {
      return [];
    }
    const read = async (name: string) => {
      try {
        return JSON.parse(await (await (await dir.getFileHandle(name)).getFile()).text());
      } catch {
        return undefined;
      }
    };
    const names: string[] = [];
    for await (const name of dir.keys()) if (name.endsWith('.json')) names.push(name);
    names.sort();
    let found: unknown[] = [];
    for (let tries = 0; tries < 60; tries++) {
      found = await Promise.all(names.map(read));
      if (found.every((f) => f !== undefined)) break;
      await new Promise((r) => setTimeout(r, 50));
    }
    return found.filter((f) => f !== undefined);
  }, path) as Promise<T[]>;
}

// Writes a file into the stand-in folder. In a script's folder it also drops a note in the news folder (PF-15), as
// someone else's app would; `outside` (Notepad, Explorer) leaves none, so only the full look finds it.
export async function writeFile(page: Page, path: string, text: string, { outside = false } = {}) {
  await page.evaluate(
    async ([path, text, outside]) => {
      const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Video Scripts');
      const write = async (path: string, text: string) => {
        let dir = root;
        const parts = path.split('/');
        for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create: true });
        const writable = await (await dir.getFileHandle(parts.at(-1)!, { create: true })).createWritable();
        await writable.write(text);
        await writable.close();
      };
      await write(path, text);
      const script = path.split('/')[0];
      if (outside || !path.includes('/') || script.startsWith('.')) return;
      const id = Math.random().toString(36).slice(2, 8).padEnd(6, '0');
      await write(`.studio/news/${new Date().toISOString().replace(/[-:.]/g, '')}_${id}_${script}.json`, '{"v":1}\n');
    },
    [path, text, outside] as const,
  );
}

// The names of the files in a folder of the stand-in folder (empty if it isn't there).
export async function listFiles(page: Page, path: string): Promise<string[]> {
  return page.evaluate(async (path) => {
    try {
      let dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('Video Scripts');
      for (const part of path.split('/')) dir = await dir.getDirectoryHandle(part);
      const names: string[] = [];
      // A file being written shows as "name.crswap" until it is closed, then is gone: never list it.
      for await (const name of dir.keys()) if (!name.endsWith('.crswap')) names.push(name);
      return names.sort();
    } catch {
      return [];
    }
  }, path);
}

// Someone else's save (FX-2): a change file from `before` to `after` in a script's `.studio/changes/`, as their
// app would write it: its path and text, for `setUp`'s files.
export function changeFile(scriptDir: string, who: string, before: string, after: string, at = new Date()): [string, string] {
  const id = Math.random().toString(36).slice(2, 8).padEnd(6, 'a');
  const name = `${at.toISOString().replace(/[-:.]/g, '')}_${id}_${who.toLowerCase()}.json`;
  return [`${scriptDir}/.studio/changes/${name}`, JSON.stringify({ v: 1, id, who, when: at.toISOString(), delta: diff(before, after) }) + '\n'];
}

// The same, written into the folder of a page already open.
export async function writeChange(page: Page, scriptDir: string, who: string, before: string, after: string, at = new Date()) {
  const [path, text] = changeFile(scriptDir, who, before, after, at);
  await writeFile(page, path, text);
}

// A real webm, recorded from a canvas in the test's browser, `ms` long.
// `halves`: its left half red and its right half blue, steady (to see a crop); else one colour that changes.
export async function webm(page: Page, ms = 600, halves = false, width = 64, height = 36): Promise<string> {
  await page.goto('about:blank');
  return page.evaluate(async ([ms, halves, width, height]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const ctx = canvas.getContext('2d')!;
    const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: 'video/webm' });
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const timer = setInterval(() => {
      ctx.fillStyle = halves ? '#d00000' : `hsl(${Date.now() % 360} 60% 50%)`;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#0000d0';
      if (halves) ctx.fillRect(width / 2, Date.now() % 2, width / 2, height); // a pixel's change, so every frame is a new one
    }, 40);
    recorder.start();
    await new Promise((resolve) => setTimeout(resolve, ms));
    recorder.stop();
    await new Promise((resolve) => (recorder.onstop = resolve));
    clearInterval(timer);
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    return 'base64:' + btoa(String.fromCharCode(...bytes));
  }, [ms, halves, width, height] as const);
}

// The colour on screen at a place in `box` (fractions of its width and height), from a screenshot: what is really
// drawn there, whatever drew it (the timeline preview's pictures are on a WebGL canvas).
export async function colourAt(page: Page, box: Locator, places: [number, number][]): Promise<[number, number, number][]> {
  // The window as it is, cut to the box: a screenshot of the element itself scrolls it into view first, which moves
  // the timeline's drawer under it.
  const shot = (await page.screenshot({ clip: (await box.boundingBox())! })).toString('base64');
  return page.evaluate(async ([shot, places]) => {
    const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
    const canvas = new OffscreenCanvas(picture.width, picture.height);
    const g = canvas.getContext('2d')!;
    g.drawImage(picture, 0, 0);
    return places.map(([x, y]) => [...g.getImageData(Math.floor(x * picture.width), Math.floor(y * picture.height), 1, 1).data.slice(0, 3)] as [number, number, number]);
  }, [shot, places] as const);
}

// A plain BMP picture, left half green and right half blue, for previews of a given size.
export function bmp(width: number, height: number): Buffer {
  const rowBytes = Math.ceil((width * 3) / 4) * 4;
  const buf = Buffer.alloc(54 + rowBytes * height);
  buf.write('BM', 0);
  buf.writeUInt32LE(buf.length, 2);
  buf.writeUInt32LE(54, 10);
  buf.writeUInt32LE(40, 14);
  buf.writeInt32LE(width, 18);
  buf.writeInt32LE(height, 22);
  buf.writeUInt16LE(1, 26);
  buf.writeUInt16LE(24, 28);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) buf.writeUIntLE(x < width / 2 ? 0x30a050 : 0x2050c0, 54 + y * rowBytes + x * 3, 3);
  return buf;
}

// A browser whose WebCodecs can't decode (RL-1): video frames are then read by seeking a <video>, the fallback.
export async function noWebCodecs(page: Page) {
  await page.addInitScript(() => delete (window as { VideoDecoder?: unknown }).VideoDecoder);
}

// A busy page, made on purpose (PB-7): a video kept off the page (a filmstrip's or an export's copy) gets its sought
// frame only 300 ms after `seeked`. Until then createImageBitmap calls it "not usable", as Chrome does, and a drawImage
// of it draws nothing and is counted in `window.blanks`; `window.framesDrawn` counts the ones drawn for real.
export async function slowFrames(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { blanks: number; framesDrawn: number };
    w.blanks = 0;
    w.framesDrawn = 0;
    const late = new WeakMap<HTMLVideoElement, VideoFrameRequestCallback[]>(); // a video whose frame is on its way
    const away = (v: unknown): v is HTMLVideoElement => v instanceof HTMLVideoElement && !v.isConnected;
    const time = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime')!;
    Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', {
      ...time,
      set(this: HTMLMediaElement, t: number) {
        if (away(this)) {
          const v = this;
          late.set(v, late.get(v) ?? []);
          v.addEventListener('seeked', () => setTimeout(() => {
            const waiting = late.get(v) ?? [];
            late.delete(v);
            for (const call of waiting) call(performance.now(), {} as VideoFrameCallbackMetadata);
          }, 300), { once: true });
        }
        time.set!.call(this, t);
      },
    });
    const ask = HTMLVideoElement.prototype.requestVideoFrameCallback;
    HTMLVideoElement.prototype.requestVideoFrameCallback = function (this: HTMLVideoElement, call: VideoFrameRequestCallback) {
      const waiting = late.get(this);
      if (!waiting) return ask.call(this, call);
      waiting.push(call);
      return 0;
    };
    const bitmap = window.createImageBitmap;
    window.createImageBitmap = function (source: ImageBitmapSource, ...rest: unknown[]) {
      if (away(source) && late.has(source)) return Promise.reject(new DOMException('The video is not usable.', 'InvalidStateError'));
      return (bitmap as (...a: unknown[]) => Promise<ImageBitmap>)(source, ...rest);
    } as typeof createImageBitmap;
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, source: CanvasImageSource, ...rest: number[]) {
      if (away(source)) {
        if (late.has(source)) return void w.blanks++;
        w.framesDrawn++;
      }
      return (draw as (...a: unknown[]) => void).call(this, source, ...rest);
    } as typeof draw;
  });
}

// The example's Take the tour, Start over and Open your scripts folder are in the "Example ▾" tag's menu in the top
// bar (RM-1), where the blue strip's buttons used to be.
export async function exampleMenu(page: Page, item: 'Take the tour' | 'Start over' | 'Open your scripts folder') {
  await page.getByRole('button', { name: /^(Big example|Example)$/ }).click();
  await page.getByRole('menu', { name: 'Example' }).getByRole('menuitem', { name: item }).click();
}

// The "Example ▾" tag itself (RM-1): "Example" or "Big example".
export const exampleTag = (page: Page) => page.locator('.example-tag .tag');
