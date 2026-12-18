// No duplicate files (AS-4, the user, 2026-12-04: "if two files are the EXACT same aside from maybe meta data they
// shouldn't be added at all"): the file already in a folder that is the same as one being added. Same bytes, or for
// JPEG and PNG the same picture with only its metadata different (EXIF, XMP, comments, text chunks, the time).
import { typeOf } from './filekinds';
import { fileOf, listing } from './read';

const PIECE = 4 * 1024 * 1024;
const NEAR = 1024 * 1024; // metadata can differ by this much (EXIF thumbnails, XMP)

type Picture = 'jpeg' | 'png';
const ext = (name: string) => name.slice(name.lastIndexOf('.') + 1).toLowerCase();
function picture(name: string): Picture | null {
  const type = typeOf(name);
  return type === 'image/jpeg' ? 'jpeg' : type === 'image/png' ? 'png' : null;
}

// A JPEG without its APP1 to APP15 and COM segments (EXIF, XMP, ICC, comments); everything from the scan on is kept.
export function jpegPicture(b: Uint8Array): Uint8Array | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  const kept: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xda) {
      kept.push(b.subarray(i));
      return join(kept);
    }
    const length = (b[i + 2] << 8) | b[i + 3];
    const end = i + 2 + length;
    if (end > b.length) return null;
    if (!((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe)) kept.push(b.subarray(i, end));
    i = end;
  }
  return null;
}

const PNG_SKIP = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);

// A PNG without its text, EXIF and time chunks.
export function pngPicture(b: Uint8Array): Uint8Array | null {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (sig.some((x, i) => b[i] !== x)) return null;
  const kept: Uint8Array[] = [b.subarray(0, 8)];
  let i = 8;
  while (i + 12 <= b.length) {
    const length = ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
    const type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
    const end = i + 12 + length;
    if (end > b.length) return null;
    if (!PNG_SKIP.has(type)) kept.push(b.subarray(i, end));
    i = end;
    if (type === 'IEND') return join(kept);
  }
  return null;
}

function join(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) out.set(p, (at += p.length) - p.length);
  return out;
}

const equal = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);

async function sameBytes(a: Blob, b: Blob): Promise<boolean> {
  if (a.size !== b.size) return false;
  for (let at = 0; at < a.size; at += PIECE) {
    const [x, y] = await Promise.all([a.slice(at, at + PIECE).arrayBuffer(), b.slice(at, at + PIECE).arrayBuffer()]);
    if (!equal(new Uint8Array(x), new Uint8Array(y))) return false;
  }
  return true;
}

async function pictureOf(kind: Picture, file: Blob): Promise<Uint8Array | null> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return kind === 'jpeg' ? jpegPicture(bytes) : pngPicture(bytes);
}

// The name of a file directly in `folder` that is the same as `file`, or null. Only files of the same kind and a
// close size are read, so a folder of big videos costs one listing.
export async function findSame(folder: FileSystemDirectoryHandle, file: File): Promise<string | null> {
  const kind = picture(file.name);
  const e = ext(file.name);
  let mine: Uint8Array | null | undefined;
  for (const entry of await listing(folder)) {
    if (entry.kind !== 'file' || entry.name.endsWith('.crswap')) continue;
    const near = kind && picture(entry.name) === kind;
    if (!near && ext(entry.name) !== e) continue;
    const other = await fileOf(entry as FileSystemFileHandle).catch(() => null);
    if (!other || (other.size !== file.size && !(near && Math.abs(other.size - file.size) <= NEAR))) continue;
    if (other.size === file.size && (await sameBytes(other, file))) return entry.name;
    if (!near) continue;
    mine ??= await pictureOf(kind!, file);
    if (!mine) continue;
    const theirs = await pictureOf(kind!, other);
    if (theirs && equal(mine, theirs)) return entry.name;
  }
  return null;
}
