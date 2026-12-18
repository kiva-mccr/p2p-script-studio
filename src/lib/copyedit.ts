// Copy edits from another video (AS-7, mock-up agreed by the user, 2026-12-08): the Edit window lists the script's
// other edited videos and copies the parts ticked (crop, speed, sound, direction, cut) onto this one. A picture does
// the same from the script's other edited pictures (AS-7b, Kiva's picks 2026-12-16): its turn and crop.
import { getContext, setContext } from 'svelte';
import { badges, readEdit, roundSpeed, timeText, type ClipEdit } from './clipedit';
import { readFileRef } from './script';
import { isVideo } from './filekinds';

export type Source = { path: string; row: number; edit: ClipEdit };
export type Part = 'turn' | 'crop' | 'speed' | 'sound' | 'direction' | 'cut';

// A file's kind for copying: videos copy from videos, pictures from pictures (Kiva's pick, 2026-12-16).
export const kindOf = (path: string): 'video' | 'picture' => (isVideo(path) ? 'video' : 'picture');

// Every edited video or picture on the rows' Files lines, in the script's order, with its row's number (from 1). The
// Edit window keeps those of its own kind (`kindOf`): a picture's crop is placed on it as turned, so it would land
// elsewhere on a video.
export function editedFiles(rows: { files: string[] }[]): Source[] {
  const out: Source[] = [];
  rows.forEach(({ files }, i) => {
    for (const line of files) {
      const edit = readEdit(line);
      const path = readFileRef(line).target;
      if (!edit || !badges(edit).length) continue;
      out.push({ path, row: i + 1, edit });
    }
  });
  return out;
}

// What the source changed, each with its value as the tick box shows it. The cut starts unticked: its times belong
// to that file.
const TURNED = { 1: 'right', 2: 'upside down', 3: 'left' } as const;
export function partsOf(e: ClipEdit): { part: Part; label: string; value: string; ticked: boolean }[] {
  const out: { part: Part; label: string; value: string; ticked: boolean }[] = [];
  if (e.turn) out.push({ part: 'turn', label: 'Turn', value: TURNED[e.turn], ticked: true });
  if (e.crop) out.push({ part: 'crop', label: 'Crop', value: e.crop.kind === 'flat' ? 'flattened' : 'rectangle', ticked: true });
  if (e.fit) out.push({ part: 'speed', label: 'Speed', value: 'fits its row', ticked: true });
  else if (e.speed !== 1) out.push({ part: 'speed', label: 'Speed', value: `${roundSpeed(e.speed)}×`, ticked: true });
  if (e.muted) out.push({ part: 'sound', label: 'Sound', value: 'muted', ticked: true });
  if (e.reversed) out.push({ part: 'direction', label: 'Direction', value: 'reversed', ticked: true });
  if (e.from !== undefined || e.to !== undefined)
    out.push({ part: 'cut', label: 'Cut', value: `${timeText(e.from ?? 0)} to ${e.to === undefined ? 'the end' : timeText(e.to)}`, ticked: false });
  return out;
}

// This edit with the ticked parts taken from the source. A cut is kept inside this file's length (`raw`, 0 if not
// known yet), and dropped if nothing of it is left.
export function copyParts(into: ClipEdit, from: ClipEdit, parts: Part[], raw = 0): ClipEdit {
  const e: ClipEdit = structuredClone(into);
  if (parts.includes('turn')) e.turn = from.turn;
  if (parts.includes('crop')) e.crop = from.crop && structuredClone(from.crop);
  if (parts.includes('speed')) [e.speed, e.fit] = [from.speed, from.fit];
  if (parts.includes('sound')) e.muted = from.muted;
  if (parts.includes('direction')) e.reversed = from.reversed;
  if (parts.includes('cut')) {
    let [a, b] = [from.from, from.to];
    if (raw && a !== undefined && a >= raw) a = b = undefined;
    if (raw && b !== undefined && b > raw) b = undefined;
    [e.from, e.to] = [a, b];
  }
  return e;
}

// "Copied crop, speed and sound from drone.mp4."
export function copiedText(labels: string[], name: string): string {
  const l = labels.map((s) => s.toLowerCase());
  const list = l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0];
  return `Copied ${list} from ${name}.`;
}

// Write hands the script's edited files to every Edit window below it.
const KEY = Symbol('edited files');
export const shareEdited = (list: () => Source[]) => setContext(KEY, list);
export const sharedEdited = (): (() => Source[]) => getContext<() => Source[]>(KEY) ?? (() => []);
