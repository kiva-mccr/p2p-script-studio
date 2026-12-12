// A folder on this computer's disk with the part of the File System Access API the app's functions use (the same
// part as lib/memfolder.ts), so build.test.ts can write the big example's .studio/ through them in Node.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const fail = (name: string, message: string) => new DOMException(message, name);

class DiskFile {
  readonly kind = 'file';
  constructor(readonly path: string) {}
  get name() { return basename(this.path); }
  async getFile() {
    return new File([readFileSync(this.path)], this.name, { lastModified: statSync(this.path).mtimeMs });
  }
  // As in the browser, the file starts empty unless keepExistingData (KP-22: a shorter text written over a longer one
  // kept the longer one's end, and the Shorter cut branch held row 19 twice).
  async createWritable(options?: { keepExistingData?: boolean }) {
    let data = options?.keepExistingData && existsSync(this.path) ? new Uint8Array(readFileSync(this.path)) : new Uint8Array();
    let at = 0;
    const path = this.path;
    return {
      async write(chunk: unknown) {
        const bytes = typeof chunk === 'string' ? new TextEncoder().encode(chunk)
          : chunk instanceof Blob ? new Uint8Array(await chunk.arrayBuffer())
          : chunk instanceof ArrayBuffer ? new Uint8Array(chunk)
          : ArrayBuffer.isView(chunk) ? new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength)
          : null;
        if (!bytes) throw new Error('diskFolder: write() with an object is not supported');
        const next = new Uint8Array(Math.max(data.length, at + bytes.length));
        next.set(data);
        next.set(bytes, at);
        data = next;
        at += bytes.length;
      },
      async seek(to: number) { at = to; },
      async truncate(size: number) { data = data.slice(0, size); at = Math.min(at, size); },
      async close() { writeFileSync(path, data); },
      async abort() {},
    };
  }
  async queryPermission() { return 'granted'; }
  async requestPermission() { return 'granted'; }
  async isSameEntry(other: { path?: string }) { return other.path === this.path; }
}

class DiskDir {
  readonly kind = 'directory';
  constructor(readonly path: string) {}
  get name() { return basename(this.path); }
  async getDirectoryHandle(name: string, options: { create?: boolean } = {}) {
    const path = join(this.path, name);
    if (existsSync(path)) {
      if (!statSync(path).isDirectory()) throw fail('TypeMismatchError', `${name} is a file`);
    } else if (options.create) mkdirSync(path);
    else throw fail('NotFoundError', `${name} not found`);
    return new DiskDir(path);
  }
  async getFileHandle(name: string, options: { create?: boolean } = {}) {
    const path = join(this.path, name);
    if (existsSync(path)) {
      if (statSync(path).isDirectory()) throw fail('TypeMismatchError', `${name} is a folder`);
    } else if (options.create) writeFileSync(path, new Uint8Array());
    else throw fail('NotFoundError', `${name} not found`);
    return new DiskFile(path);
  }
  async removeEntry(name: string, options: { recursive?: boolean } = {}) {
    const path = join(this.path, name);
    if (!existsSync(path)) throw fail('NotFoundError', `${name} not found`);
    rmSync(path, { recursive: !!options.recursive });
  }
  async *entries(): AsyncGenerator<[string, DiskDir | DiskFile]> {
    for (const name of readdirSync(this.path)) {
      const path = join(this.path, name);
      yield [name, statSync(path).isDirectory() ? new DiskDir(path) : new DiskFile(path)];
    }
  }
  async *keys() { for await (const [name] of this.entries()) yield name; }
  async *values() { for await (const [, handle] of this.entries()) yield handle; }
  [Symbol.asyncIterator]() { return this.entries(); }
  async queryPermission() { return 'granted'; }
  async requestPermission() { return 'granted'; }
  async isSameEntry(other: { path?: string }) { return other.path === this.path; }
  async resolve() { return null; }
}

export const diskFolder = (path: string) => new DiskDir(path) as unknown as FileSystemDirectoryHandle;
