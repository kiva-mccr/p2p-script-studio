import { extFor } from './filekinds';
import { two } from './time';
// The name of a picture pasted into a row (#304): "pasted 2026-11-18 21-14.png", local time. The extension comes
// from the picture's type (a screen grab is image/png; lib/filekinds.ts), else from its own name.

export function pastedName(file: { name: string; type: string }, at: Date): string {
  const dot = file.name.lastIndexOf('.');
  const ext = extFor(file.type) ?? (dot > 0 ? file.name.slice(dot).toLowerCase() : '.png');
  return `pasted ${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())} ${two(at.getHours())}-${two(at.getMinutes())}${ext}`;
}
