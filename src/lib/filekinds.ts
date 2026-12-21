// What kind of file a name is (FT-1): the one list every screen asks, in place of the seven it had. A file whose name
// says nothing this list knows (no extension, or one not here) is looked at inside by file-type (`inside`).

export type FileKind = 'image' | 'tif' | 'video' | 'audio' | 'pdf' | 'text' | 'word' | 'slides' | 'page' | 'splat';

type Entry = {
  kind?: FileKind; // the preview it gets; none: only a chip
  type?: string; // its type (a pasted picture's name comes from it; a file that `opens` is opened in a tab with it)
  opens?: true; // opened in a tab (it can't run as a page there, lib/openfile.ts); else downloaded
  name?: string; // on its chip: "PowerPoint"; else the extension in capitals
  turns?: true; // a picture its Edit window can turn and crop (a GIF moves; an SVG is drawn)
  clip?: true; // a video the timeline plays as a clip
};

const LIST: Record<string, Entry> = {
  jpg: { kind: 'image', type: 'image/jpeg', opens: true, turns: true },
  jpeg: { kind: 'image', type: 'image/jpeg', opens: true, turns: true },
  jfif: { kind: 'image', type: 'image/jpeg', opens: true, turns: true },
  png: { kind: 'image', type: 'image/png', opens: true, turns: true },
  webp: { kind: 'image', type: 'image/webp', opens: true, turns: true },
  avif: { kind: 'image', type: 'image/avif', opens: true, turns: true },
  bmp: { kind: 'image', type: 'image/bmp', opens: true, turns: true },
  gif: { kind: 'image', type: 'image/gif', opens: true },
  svg: { kind: 'image', type: 'image/svg+xml' },
  tif: { kind: 'tif', type: 'image/tiff' },
  tiff: { kind: 'tif', type: 'image/tiff' },
  mp4: { kind: 'video', type: 'video/mp4', opens: true, clip: true },
  webm: { kind: 'video', type: 'video/webm', opens: true, clip: true },
  mov: { kind: 'video', type: 'video/quicktime', opens: true, clip: true },
  m4v: { kind: 'video', type: 'video/mp4', opens: true, clip: true },
  ogv: { kind: 'video', type: 'video/ogg', opens: true },
  mp3: { kind: 'audio', type: 'audio/mpeg', opens: true },
  wav: { kind: 'audio', type: 'audio/wav', opens: true },
  m4a: { kind: 'audio', type: 'audio/mp4', opens: true },
  ogg: { kind: 'audio', type: 'audio/ogg', opens: true },
  oga: { kind: 'audio', type: 'audio/ogg', opens: true },
  opus: { kind: 'audio', type: 'audio/ogg', opens: true },
  aac: { kind: 'audio', type: 'audio/aac', opens: true },
  flac: { kind: 'audio', type: 'audio/flac', opens: true },
  pdf: { kind: 'pdf', type: 'application/pdf', opens: true },
  txt: { kind: 'text', type: 'text/plain', opens: true, name: 'Text' },
  md: { kind: 'text', type: 'text/markdown', opens: true, name: 'Markdown' },
  markdown: { kind: 'text', type: 'text/markdown', name: 'Markdown' },
  csv: { kind: 'text', type: 'text/csv', opens: true, name: 'CSV' },
  docx: { kind: 'word', name: 'Word' },
  doc: { name: 'Word' },
  ppt: { name: 'PowerPoint' },
  pptx: { kind: 'slides', name: 'PowerPoint' }, // slide 1 drawn in the locked box (AS-38b, lib/boxpicture.ts)
  key: { kind: 'slides', name: 'Keynote' }, // the picture of slide 1 Keynote saves inside it (lib/boxpicture.ts)
  xls: { name: 'Excel' },
  xlsx: { name: 'Excel' },
  zip: { name: 'Zip' },
  // A web page (AS-38b): drawn in the locked box with its scripts taken out; never opened in a tab (it would run).
  html: { kind: 'page', name: 'Web page' },
  htm: { kind: 'page', name: 'Web page' },
  psd: { kind: 'tif', name: 'Photoshop' },
  ai: { kind: 'pdf', name: 'Illustrator' }, // saved with a PDF inside it ("Create PDF Compatible File", on by default)
  // AS-38c: a picture no browser shows itself gets a small copy made, as a TIFF does (lib/madecopy.ts).
  heic: { kind: 'tif', name: 'HEIC photo' },
  heif: { kind: 'tif', name: 'HEIC photo' },
  // Gaussian splats (GS-1): drawn by Spark from a view kept on the row (lib/splat.ts). Never opened in a tab.
  spz: { kind: 'splat', name: '3D splat' },
  sog: { kind: 'splat', name: '3D splat' },
  ply: { kind: 'splat', name: '3D splat' },
  splat: { kind: 'splat', name: '3D splat' },
  ksplat: { kind: 'splat', name: '3D splat' },
};

const extOf = (name: string) => /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase() ?? '';
const entry = (name: string): Entry | undefined => LIST[extOf(name)];

/** The preview a file gets by its name, or null. */
export const fileKind = (name: string): FileKind | null => entry(name)?.kind ?? null;
/** A picture the browser shows as it is (not a TIFF). */
export const isPicture = (name: string) => fileKind(name) === 'image';
/** A picture its Edit window can turn and crop. */
export const turns = (name: string) => !!entry(name)?.turns;
/** A Gaussian splat (GS-1): the timeline shows it as its kept view draws it. */
export const isSplat = (name: string) => fileKind(name) === 'splat';
/** A video the timeline plays (an .ogv only previews). */
export const isVideo = (name: string) => !!entry(name)?.clip;
/** Its type when it opens in a tab (text as plain text, so it is never run), or null when it downloads. */
export function opensAs(name: string): string | null {
  const e = entry(name);
  return !e?.opens ? null : e.kind === 'text' ? 'text/plain;charset=utf-8' : e.type!;
}
/** The kind named on a chip with no preview: "PowerPoint", "Excel", else the extension, else "File". */
export function kindName(name: string): string {
  const ext = extOf(name);
  return entry(name)?.name ?? (ext ? ext.toUpperCase() : 'File');
}
/** The extension for a type ("image/jpeg" → ".jpg"), or undefined. */
export function extFor(type: string): string | undefined {
  const ext = Object.keys(LIST).find((e) => LIST[e].type === type);
  return ext && `.${ext}`;
}
/** Its type by its name ("leaf.jfif" → "image/jpeg"), or undefined. */
export const typeOf = (name: string) => entry(name)?.type;
/** Whether the name says nothing the list knows (no extension, or one not here), so only its bytes can tell. */
export const unnamed = (name: string) => !entry(name);

/** What a file is from inside it (file-type reads at most its first 4,100 bytes), or undefined when it can't be told
 * or read. file-type is fetched only when first needed. */
export async function inside(file: Blob): Promise<{ ext: string; mime: string } | undefined> {
  try {
    const { fileTypeFromBuffer } = await import('file-type');
    return await fileTypeFromBuffer(await file.slice(0, 4100).arrayBuffer());
  } catch {
    return undefined;
  }
}
