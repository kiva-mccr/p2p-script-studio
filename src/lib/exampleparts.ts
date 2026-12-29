// The example's other two scripts (BX-24, Kiva 2026-12-29: "different smaller examples for different things or parts
// of the tutorial"): "Follow One Raindrop", approved, whose job is the timeline, and "Why Is the Sky Blue?", a
// published upright Short, whose job is finishing. Their words and files are in docs/example/; the History and
// comments are made here, backwards from the text as it is now, through the functions the app saves with.

import { addNote } from './comments';
import type { Save } from './example';
import { addVersion, PUBLISHED, type Version } from './history';
import { writeFile } from './files';
import { parseVideo } from './published';

export const RAINDROP = 'Episode 04 - Follow One Raindrop';
export const SKY = 'Short - Why Is the Sky Blue';

type Saves = (last: string, saves: Save[], what?: string) => { when: string; text: string }[];
const at = (when: string) => new Date(when);
const as = (text: string, status: string) => text.replace(/^status: .*$/m, `status: ${status}`);

// A script's saves as its writer made them, from `last` backwards; the newest is handed back.
async function drafts(dir: FileSystemDirectoryHandle, who: string, last: string, saves: Save[], savesBefore: Saves, what: string): Promise<Version> {
  let v: Version | null = null;
  for (const save of savesBefore(last, saves, what)) v = await addVersion(dir, { parents: v ? [v.id] : [], who, kind: 'edit', text: save.text }, at(save.when));
  return v!;
}

/** The raindrop script's story: words first, then its timeline line by line, sent once and approved. `savesBefore` is
 * example.ts's own, handed in: importing it here would be an import loop. */
export async function fillRaindrop(folder: FileSystemDirectoryHandle, text: string, savesBefore: Saves): Promise<void> {
  const dir = await folder.getDirectoryHandle(RAINDROP, { create: true });
  let v = await drafts(dir, 'Sam', as(text, 'draft'), [
    { when: '2026-12-04T11:10:00Z', undo: [['\n\nTimeline: then placeholder 3 s "End card"', ''], ['- End card with the channel name (to find)', '']] },
    { when: '2026-12-04T10:40:00Z', undo: [['- assets/snow-at-sunset.webm (edit: muted) (timeline)\n\nTimeline: place on top right small: assets/snow-at-sunset.webm from 3.3 s for 1.3 s from "snow" to row end\n', '']] },
    { when: '2026-12-04T10:05:00Z', undo: [['- assets/clouds.webm [@nasa-olympex-broll]\n\nTimeline: place fills: assets/misty-forest.webm then assets/clouds.webm at "air"\n', '']] },
    { when: '2026-12-03T15:30:00Z', cut: '# And down' },
    { when: '2026-12-03T14:50:00Z', undo: [['(edit: 0:00.5 to 0:04.65, muted, reversed)\n\nTimeline: then hold 1 s', '(edit: muted)']] },
    { when: '2026-12-03T14:20:00Z' },
  ], savesBefore, 'raindrop script');
  v = await addVersion(dir, { parents: [v.id], who: 'Sam', kind: 'review', text: as(text, 'in review'), note: 'Sent for review',
    message: 'The cut is rough but the timing is right. Does the snow come in too late?', official: true, series: 'r' }, at('2026-12-04T11:20:00Z'));
  const snow = await addNote(dir, { kind: 'comment', who: 'Leo', row: 'wc11k', field: 'on_screen', quote: 'from "snow" on',
    text: 'It lands right on the word. Leave it.' }, at('2026-12-05T09:05:00Z'));
  await addNote(dir, { kind: 'resolve', who: 'Sam', about: snow.id }, at('2026-12-05T10:00:00Z'));
  await addVersion(dir, { parents: [v.id], who: 'Ana', kind: 'review', text, note: 'Approved', official: true, series: 'ap', was: 'in review' }, at('2026-12-07T09:00:00Z'));
  await writeFile(dir, 'script.md', text);
}

/** The published Short's story: written in a morning, sent, approved the next day, out on the Friday. `video` is its
 * video.md, whose link and date the last entry carries. */
export async function fillSky(folder: FileSystemDirectoryHandle, text: string, video: string, savesBefore: Saves): Promise<void> {
  const dir = await folder.getDirectoryHandle(SKY, { create: true });
  let v = await drafts(dir, 'Kiva', as(text, 'draft'), [{ when: '2026-12-08T11:00:00Z', cut: '# Outro' }, { when: '2026-12-08T10:15:00Z', cut: '# Three beats' },
    { when: '2026-12-08T09:30:00Z' }], savesBefore, 'sky script');
  v = await addVersion(dir, { parents: [v.id], who: 'Kiva', kind: 'review', text: as(text, 'in review'), note: 'Sent for review',
    message: 'Is "scatters" a word a ten-year-old has?', official: true, series: 'r' }, at('2026-12-08T11:10:00Z'));
  const scatters = await addNote(dir, { kind: 'comment', who: 'Ana', row: 'bl4sc', field: 'dialogue', quote: 'scatters',
    text: 'They have it from marbles and from spilling things. Keep it.' }, at('2026-12-09T09:20:00Z'));
  await addNote(dir, { kind: 'resolve', who: 'Kiva', about: scatters.id }, at('2026-12-09T09:45:00Z'));
  v = await addVersion(dir, { parents: [v.id], who: 'Ana', kind: 'review', text: as(text, 'approved'), note: 'Approved', official: true, series: 'ap', was: 'in review' },
    at('2026-12-09T09:30:00Z'));
  await addVersion(dir, { parents: [v.id], who: 'Kiva', kind: 'review', text, note: PUBLISHED, official: true, series: 'p', link: parseVideo(video).link, was: 'approved' },
    at(parseVideo(video).published));
  await writeFile(dir, 'video.md', video);
  await writeFile(dir, 'script.md', text);
}
