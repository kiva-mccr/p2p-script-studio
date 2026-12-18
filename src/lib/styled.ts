// A save that only changed how the video looks (HI-5, lib/styled.md): a video's edit, a row's storyboard timeline,
// or the script's video settings. History draws such a save as a tick and titles it by what it did.

import { corners, NO_EDIT, sourceCrop, type ClipEdit, type Crop } from './clipedit';
import { fieldText, ROW_PARTS } from './fields';
import { setFileOption } from './fileline';
import { frontValue, type Row, type Script } from './script';
import { shown as read } from './shown';
import { isVideo } from './filekinds';

// `said` is what each row's change is called, `rows` the numbers of the rows styled, `settings` what a changed
// setting is called.
export type Styled = { said: string[]; rows: number[]; settings: string[] };

// The front matter's lines that are style (the video's shape, the text over the preview, which clips on top are in
// front) or change with who saves.
const LOOKS = ['shape', 'preview text', 'layers'];
const PASSED = [...LOOKS, 'authors'];
const WORDS = ROW_PARTS.filter((p) => p !== 'files' && p !== 'timeline');

// A row's Files lines (read through lib/shown.ts), each also as it reads without a video's edit.
const lines = (row: Row) => read(row).files.map((f) => ({ ...f, bare: setFileOption(f.line, 'edit', null) }));
// A row's own files without their edits; those added only for the timeline are style.
const shown = (row: Row) => lines(row).filter((f) => !f.timeline).map((f) => f.bare).join('\n');
const forTimeline = (row: Row) => lines(row).filter((f) => f.timeline).map((f) => f.bare).join('\n');
const rest = (front: string | null) => (front ?? '').split('\n').filter((l) => !PASSED.some((k) => l.startsWith(k + ':'))).join('\n');

// Two crops on the same part of the file, their corners in any order (none: the whole picture, as a turn alone is).
const WHOLE: Crop = { kind: 'rect', x: 0, y: 0, w: 1, h: 1 };
function samePart(a: Crop = WHOLE, b: Crop = WHOLE): boolean {
  const key = (c: Crop) => corners(c).map(([x, y]) => `${x.toFixed(4)} ${y.toFixed(4)}`).sort().join(',');
  return key(a) === key(b);
}

// What changed between two edits of one video (or picture, AS-6), in the words of History's title.
function edits(a: ClipEdit, b: ClipEdit): string[] {
  const said: string[] = [];
  if (a.from !== b.from || a.to !== b.to) said.push('Cut');
  if (!!a.fit !== !!b.fit) said.push(b.fit ? 'Fitted to its row' : 'Unfitted');
  else if (!b.fit && a.speed !== b.speed) said.push(b.speed > a.speed ? 'Sped up' : 'Slowed down');
  if (a.muted !== b.muted) said.push(b.muted ? 'Muted' : 'Unmuted');
  if (a.reversed !== b.reversed) said.push('Reversed');
  if ((a.turn ?? 0) !== (b.turn ?? 0)) said.push('Turned');
  // A turn turns the crop's numbers with it (AS-6): the crop changed only if it covers another part of the file.
  if (!samePart(sourceCrop(a), sourceCrop(b))) said.push(b.crop ? 'Cropped' : 'Uncropped');
  return said;
}

// What a row's change is called, or '' when nothing of its style changed. The rows read the same but for style.
function rowSaid(old: Row, row: Row, n: number): string {
  const was = new Map(lines(old).map((f) => [f.bare, f]));
  let pictures = 0, videos = 0; // the files whose edit changed: a picture's turn or crop (AS-6), or a video's edit
  const video = lines(row).flatMap((f) => {
    const before = was.get(f.bare);
    if (before === undefined || before.line === f.line) return [];
    if (isVideo(f.ref.target)) videos++;
    else pictures++;
    return edits(before.edit ?? NO_EDIT, f.edit ?? NO_EDIT);
  });
  const what = pictures && !videos ? 'picture' : 'video';
  const timeline = old.timeline !== row.timeline || forTimeline(old) !== forTimeline(row);
  if (timeline) return video.length ? `Styled row ${n}` : `Changed the timeline of row ${n}`;
  if (!video.length) return old.files.join('\n') === row.files.join('\n') ? '' : `Edited the ${what} in row ${n}`;
  return `${video.length === 1 ? video[0] : 'Edited'} the ${what} in row ${n}`;
}

// What a save styled, or null when it changed anything else (words, a file, a row added, moved or removed, a
// section) or nothing at all. `above`: the rows over a stretch of a script (lib/rowspan.ts), which number its rows.
export function styled(before: Script, after: Script, above = 0): Styled | null {
  if (before.blocks.length !== after.blocks.length || rest(before.front) !== rest(after.front)) return null;
  const out: Styled = { said: [], rows: [], settings: [] };
  let n = above;
  for (const [i, b] of after.blocks.entries()) {
    const a = before.blocks[i];
    if (a.type === 'section' || b.type === 'section') {
      if (a.type !== 'section' || b.type !== 'section' || a.title !== b.title || a.note !== b.note) return null;
      continue;
    }
    n++;
    if (a.id !== b.id || WORDS.some((p) => fieldText(a, p) !== fieldText(b, p)) || shown(a) !== shown(b)) return null;
    const said = rowSaid(a, b, n);
    if (said) (out.said.push(said), out.rows.push(n));
  }
  if (frontValue(before.front, 'shape') !== frontValue(after.front, 'shape')) out.settings.push(`Changed the shape to ${frontValue(after.front, 'shape') === 'upright' ? 'upright' : 'wide'}`);
  if (frontValue(before.front, 'preview text') !== frontValue(after.front, 'preview text')) out.settings.push('Changed the text over the preview');
  if (frontValue(before.front, 'layers') !== frontValue(after.front, 'layers')) out.settings.push('Changed which clips on top show in front');
  return out.said.length || out.settings.length ? out : null;
}
