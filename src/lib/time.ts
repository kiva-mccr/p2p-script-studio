// Times and bytes as text, one of each (CR-8 part 4). Small enough that a library would add more than it removes.

// A size as people say it, the one way everywhere (SM-4): 180 KB, 2.4 MB, 1.8 GB (1,024 bytes a KB); nothing is 0 KB.
export function sizeText(bytes: number): string {
  if (bytes < 1024 * 1024) return `${bytes > 0 ? Math.max(1, Math.round(bytes / 1024)) : 0} KB`;
  const mb = bytes / (1024 * 1024);
  if (mb < 1024) return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
  return `${(mb / 1024).toFixed(1)} GB`;
}

// Two digits: 7 → "07".
export const two = (n: number): string => String(n).padStart(2, '0');

// Seconds as a clock: "0:42", "12:05", "1:02:03" past an hour; "" when there's no time to show.
export function clock(seconds: number): string {
  if (!Number.isFinite(seconds)) return '';
  const s = Math.max(0, Math.round(seconds));
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}

// A subtitle file's time: "00:01:02,345" (.srt, `mark` ",") or "00:01:02.345" (.vtt and Final Cut's captions, ".").
export function stamp(seconds: number, mark: ',' | '.'): string {
  const ms = Math.max(0, Math.round(seconds * 1000));
  return `${two(Math.floor(ms / 3600000))}:${two(Math.floor(ms / 60000) % 60)}:${two(Math.floor(ms / 1000) % 60)}${mark}${String(ms % 1000).padStart(3, '0')}`;
}

// Bytes as lowercase hex: a digest's fingerprint.
export const hex = (bytes: ArrayBuffer | Uint8Array): string =>
  Array.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
