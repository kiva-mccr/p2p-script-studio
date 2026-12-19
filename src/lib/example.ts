// The example to try (AP-33): a copy of the made-up script in docs/example/, kept in the browser's private storage
// as a folder of its own, so every part of the app works on it and nothing reaches the shared folder. The sealed app
// (SE-10) has no private storage (Chrome gives a file opened from the computer none): its example is a folder of the
// app's own in IndexedDB (lib/memfolder.ts), never one on the computer (the user, 2026-11-19).

import { fileOf, listing } from './read';
import { dbName } from '../appname';
import { addNote, listNotes, threads } from './comments';
import { parseVersion, type Row } from './script';
import { newId, writeBackNote } from './backnotes';
import { writeEditing } from './editing';
import { addVersion, ARCHIVED, type Version } from './history';
import { creditData, savePerson, type Credit } from './people';
import { writePlan } from './planning';
import { memFolder } from './memfolder';
import { keep, recall } from './remember';
import { writeFile } from './files';
import { saveVersion } from './wiki';

export const SCRIPT = 'Episode 03 - How Photosynthesis Works';
const TEMPLATE = 'Template - Science explainer';
const NAME = 'Example'; // the folder's name, shown in the top bar ("Example / How Photosynthesis Works")
const BEFORE = 'Example before start over'; // the copy kept for Undo
const FOLDED = 'studio.example-folded';

const files = import.meta.glob(['../../docs/example/*/script.md', '../../docs/example/*/plan.md'], { query: '?raw', import: 'default', eager: true });
// The drawings and other made-up files (one of each kind the app previews, an old photo no row uses for AS-3, and a
// 6 s clip that runs on past row 1's take, SB-20), and the voice-over takes (AU-1).
const assets = import.meta.glob(['../../docs/example/*/assets/*', '../../docs/example/*/voice/*', '!../../docs/example/wiki/**'], { query: '?url', import: 'default', eager: true });
// The team's wiki (AP-69): three pages (one in a folder, titled with characters a file name can't hold, AP-73), a
// picture, two sources and a calculator, in the folder's wiki/.
const wikiFiles = import.meta.glob('../../docs/example/wiki/**/*', { query: '?raw', import: 'default', eager: true });
const raw = (script: string, name: string) => Object.entries(files).find(([path]) => path.endsWith(`/${script}/${name}`))![1] as string;

// The folder's people (AP-31): made-up contacts at example.org, and what each did on the episode.
const PEOPLE = [
  { name: 'Kiva', role: 'Writer and narrator', email: 'kiva@example.org' },
  { name: 'Sam', role: 'Writer', email: 'sam@example.org' },
  { name: 'Ana', role: 'Science reviewer', email: 'ana@example.org' },
  { name: 'Leo', role: 'Teacher reviewer', email: 'leo@example.org' },
  { name: 'Maya', role: 'Animator', email: 'maya@example.org' },
  { name: 'Jordan', role: 'Camera', email: 'jordan@example.org' },
];

// A script's text with these credits in its front matter, on one line of JSON as the app writes them.
const credited = (text: string, credits: Credit[]) =>
  text.replace(/^(authors: .*\n)/m, `$1credits: ${JSON.stringify(credits.map(creditData))}\n`);

// Whether the offer on the first-time screen is folded to one line (remembered by this browser).
export function exampleFolded(): boolean {
  return recall(FOLDED) === 'yes';
}

export function foldExample(folded: boolean): void {
  keep(FOLDED, folded ? 'yes' : '');
}

let sealedHome: Promise<FileSystemDirectoryHandle> | null = null;
const home = () => (__SEALED__ ? (sealedHome ??= memFolder(dbName('example'))) : navigator.storage.getDirectory());

// The example folder, made the first time; later visits get it back as they left it.
export async function openExample(): Promise<FileSystemDirectoryHandle> {
  const root = await home();
  try {
    return await root.getDirectoryHandle(NAME);
  } catch {
    return fill(await root.getDirectoryHandle(NAME, { create: true }));
  }
}

// Puts the example back as new. The old copy is kept until the next start over, so `undo` can bring it back.
export async function startOver(): Promise<Restarted> {
  return startOverIn(await home(), NAME, BEFORE, async (root) => fill(await root.getDirectoryHandle(NAME, { create: true })));
}

export type Restarted = { folder: FileSystemDirectoryHandle; undo: () => Promise<FileSystemDirectoryHandle> };

// Start over, for either example: `name` is copied to `before` (the copy Undo brings back), then made again by `make`.
export async function startOverIn(root: FileSystemDirectoryHandle, name: string, before: string, make: (root: FileSystemDirectoryHandle) => Promise<FileSystemDirectoryHandle>): Promise<Restarted> {
  await root.removeEntry(before, { recursive: true }).catch(() => {});
  await copy(await root.getDirectoryHandle(name), await root.getDirectoryHandle(before, { create: true }));
  await removeWhenFree(root, name);
  const folder = await make(root);
  return {
    folder,
    async undo() {
      await removeWhenFree(root, name);
      const back = await root.getDirectoryHandle(name, { create: true });
      await copy(await root.getDirectoryHandle(before), back);
      return back;
    },
  };
}

// Sam's changes after Ana sent the script back (AP-47), in the order Sam saved them (one History entry each, BX-15a):
// a slower zoom in row 3 with its picture credited to a source (AP-8), the photosynthesis equation and a second speaker
// in row 4 (#221) with its picture cropped, the real leaf Ana asked for in row 1, to film by Jordan alone (#213), then
// the next morning the storyboard timeline's lines (a cut on a word, a hold, a collage, clips on top, a placeholder),
// which change only how the video looks. docs/example keeps the text as first sent for review, which many tests read;
// the example opens on this one. Dialogue is unchanged, so no take is Outdated.
const SAMS: { when: string; edits: [string, string][] }[] = [
  { when: '2026-11-10T15:12:00Z', edits: [
    ['Animated zoom: leaf to cell to chloroplast.', 'Slow animated zoom: leaf to cell to chloroplast, a few seconds on *each*.'],
    ['- assets/cell-micrograph.tif\n', '- assets/cell-micrograph.tif [@plant-cell-atlas]\n'],
  ] },
  { when: '2026-11-10T15:31:00Z', edits: [
    ['labelled **C₆H₁₂O₆**.', 'labelled **C₆H₁₂O₆**, then the whole recipe: $6\\,\\mathrm{CO_2} + 6\\,\\mathrm{H_2O} \\rightarrow \\mathrm{C_6H_{12}O_6} + 6\\,\\mathrm{O_2}$ [@wiki/Style guide#Chemical formulas]'],
    ['## 4 <!-- id: b6n0w -->\nDialogue:', '## 4 <!-- id: b6n0w -->\nSpeaker: Ana\n\nDialogue:'],
    ['- assets/glucose-model.png\n', '- assets/glucose-model.png (edit: crop 10% 8% 80% 84%)\n'],
  ] },
  { when: '2026-11-10T15:47:00Z', edits: [
    ['- assets/leaf-push-in.mp4\n\nTimeline: clip runs\n', '- assets/leaf-push-in.mp4\n- A real leaf in sunlight (to film: Jordan)\n\nTimeline: cuts at "running", clip runs\n'],
  ] },
  { when: '2026-11-11T08:52:00Z', edits: [
    ['- assets/music-bed.mp3\n', '- assets/music-bed.mp3\n\nTimeline: then hold 2 s\n'],
    ['- assets/cell-micrograph.tif [@plant-cell-atlas]\n', '- assets/cell-micrograph.tif [@plant-cell-atlas]\n- assets/zoom-sketch.svg (timeline)\n- assets/leaf-closeup.jpg (timeline)\n- assets/chloroplast.svg (timeline)\n\n'
      + 'Timeline: layout big and small, place shares: assets/zoom-sketch.svg, place shares: assets/leaf-closeup.jpg then assets/chloroplast.svg at "chlorophyll"\n'],
    ['- assets/glucose-notes.docx\n', '- assets/glucose-notes.docx\n- assets/leaf-push-in.mp4 (edit: from 0:01, muted) (timeline)\n- assets/icons-ingredients.svg (timeline)\n\n'
      + 'Timeline: place on top right small: assets/leaf-push-in.mp4 from 0.5 s for 3 s stops, place on top at 50% 8% size 40%: assets/icons-ingredients.svg from 0.9 s for 2 s from "sugar" to "grow", then placeholder 3 s "Time-lapse of a seedling growing"\n'],
    // The clips on top as layers, front first (AS-29b): the leaf clip in front of the icons it overlaps.
    ['\n---\n\n# Intro', '\nlayers: [top right small, at 50% 8% size 40%]\n---\n\n# Intro'],
  ] },
];

// Edits `text` by each [from, to]; throws when one no longer finds its text.
export function edited(text: string, edits: [string, string][], what = 'script'): string {
  for (const [from, to] of edits) {
    if (!text.includes(from)) throw new Error(`The example's ${what} no longer has "${from.trim()}"`);
    text = text.replace(from, to);
  }
  return text;
}

// Sam's version: every one of Sam's saves made, in order.
export function samsVersion(text: string): string {
  return SAMS.reduce((t, s) => edited(t, s.edits), text);
}

// Sam's saves, oldest first: when each was made and its text, from `text`, the script as sent back.
export function samsSaves(text: string): { when: string; text: string }[] {
  return SAMS.map((s) => ({ when: s.when, text: (text = edited(text, s.edits)) }));
}

// How Kiva wrote the script before sending it (BX-15a, the user's ask 2026-12-18: "how they would during a real script
// building process"), newest save first: each takes out what that save put in (`undo`, or `cut` all from a heading on),
// so every save before is the text as sent less what wasn't written yet. Each dot in History changes rows of its own;
// a save on the rows the dot before changed folds into it ("2 saves"), as real ones do.
const KIVAS: Save[] = [
  // The Monday after: the park shot to film and row 5's source, then the send.
  { when: '2026-11-09T14:20:00Z', undo: [['- Park b-roll of a deep breath (to film: Jordan, Leo)\n', ''], [' [@how-leaves-make-food]', '']] },
  // Saturday: the clip for row 1 and the micrograph for row 3, after a better word in row 2.
  { when: '2026-11-07T09:58:00Z', undo: [['- assets/leaf-push-in.mp4\n\nTimeline: clip runs\n', ''], ['- assets/cell-micrograph.tif\n', '']] },
  { when: '2026-11-07T09:40:00Z', undo: [['three simple ingredients', 'three ingredients']] },
  // Friday morning: rows 1 and 2, row 3 over two saves, row 4 over three, then row 5.
  { when: '2026-11-06T10:48:00Z', cut: '# Wrap-up' },
  { when: '2026-11-06T10:36:00Z', undo: [['- assets/glucose-model.png\n- assets/glucose-notes.docx\n', '- Sugar molecule picture (to find)\n']] },
  { when: '2026-11-06T10:29:00Z', undo: [['A glucose molecule builds on screen, labelled **C₆H₁₂O₆**.', 'A sugar molecule builds on screen.']] },
  { when: '2026-11-06T10:22:00Z', cut: '## 4 <!-- id: b6n0w -->' },
  { when: '2026-11-06T10:15:00Z', undo: [['\n\nThey are packed with chlorophyll, the green that makes leaves look green.', '']] },
  { when: '2026-11-06T10:09:00Z', cut: '# Inside the leaf' },
  { when: '2026-11-06T10:02:00Z' },
];

// Kiva's saves, oldest first: when each was made and its text, from `last`, the text of the newest.
export const kivasSaves = (last: string) => savesBefore(last, KIVAS, 'first draft');

// A save that put something in (BX-15): `undo` takes it out again, or `cut` takes out everything from a heading on.
export type Save = { when: string; undo?: [string, string][]; cut?: string };

// The saves that led to `last`, oldest first, from `saves`, newest first: each one's text is the one after it with
// what that one put in taken out. Also used by the big example's History (scripts/bigexample/build.test.ts).
export function savesBefore(last: string, saves: Save[], what = 'script'): { when: string; text: string }[] {
  const out: { when: string; text: string }[] = [];
  let text = last;
  for (const save of saves) {
    out.unshift({ when: save.when, text });
    if (save.undo) text = edited(text, save.undo, what);
    if (save.cut) {
      if (!text.includes(save.cut)) throw new Error(`The example's ${what} no longer has "${save.cut}"`);
      text = text.slice(0, text.indexOf(save.cut)).trimEnd() + '\n';
    }
  }
  return out;
}

// The script, its files, takes and plan, the folder's people with their contacts and the script's credits, a History
// with a send back and a second send (so Review has a count and What's changed), comments of each kind (one with a
// file, one resolved, one on hold, a suggestion with a reason), two flags (one "Needs a source"), a wiki major version, Ana's last visit and a template, so every tab and the top bar have
// something to show. Made relative to `now` where it ages: the top bar names someone who was here only up to 7 days back.
async function fill(folder: FileSystemDirectoryHandle, now = new Date()): Promise<FileSystemDirectoryHandle> {
  const dir = await folder.getDirectoryHandle(SCRIPT, { create: true });
  const blobs = new Map<string, Blob>();
  for (const [path, url] of Object.entries(assets)) {
    const [sub, name] = path.split('/').slice(-2);
    const blob = await (await fetch(url as string)).blob();
    blobs.set(name, blob);
    await writeFile(await dir.getDirectoryHandle(sub, { create: true }), name, blob);
  }
  for (const [path, text] of Object.entries(wikiFiles)) {
    const parts = path.split('/docs/example/wiki/')[1].split('/');
    let at = await folder.getDirectoryHandle('wiki', { create: true });
    for (const part of parts.slice(0, -1)) at = await at.getDirectoryHandle(part, { create: true });
    await writeFile(at, parts.at(-1)!, text as string);
  }
  // Ana saved the Style guide as a major version before its "How long" section was added, so Versions has one.
  const guide = wikiFiles['../../docs/example/wiki/Style guide.md'] as string;
  await saveVersion(folder, 'Style guide', guide.slice(0, guide.indexOf('## How long')).trimEnd() + '\n', 'Ana', new Date('2026-11-10T16:00:00Z'));
  const people: Credit[] = [];
  for (const [i, person] of PEOPLE.entries()) {
    people.push(await savePerson(folder, { ...person, linkedin: '' }, 'Kiva', new Date(Date.parse('2026-11-09T14:00:00Z') + i * 1000)));
  }
  await fillScripts(folder, people, blobs.get('leaf-closeup.jpg')!, now);
  return folder;
}

// The script's own story into a folder that already holds its files (assets/, voice/): its plan, History, comments,
// flags, back notes and visits, then the template. Also used by the big example (scripts/bigexample/build.test.ts),
// which keeps the photosynthesis episode beside its own as a second script, with the folder's people as `people`.
export async function fillScripts(folder: FileSystemDirectoryHandle, people: Credit[], leafPhoto: Blob, now: Date): Promise<void> {
  const dir = await folder.getDirectoryHandle(SCRIPT, { create: true });
  // Ana is the second voice (#221): she says row 4, under the short name "Ana", from Sam's version on. The park shot is
  // given to two people from the start, Jordan to film it and Leo to bring the students (#213).
  const sent = credited(raw(SCRIPT, 'script.md'), people.map((p) => (p.name === 'Ana' ? { ...p, as: 'Ana' } : p)))
    .replace('- Park b-roll of a deep breath (to film)\n', '- Park b-roll of a deep breath (to film: Jordan, Leo)\n');
  await writePlan(dir, raw(SCRIPT, 'plan.md'));
  const draft = (text: string) => text.replace('status: in review', 'status: draft');
  const text = samsVersion(sent);
  const at = (when: string) => new Date(when);
  let last: Version | null = null;
  for (const save of kivasSaves(draft(sent))) {
    last = await addVersion(dir, { parents: last ? [last.id] : [], who: 'Kiva', kind: 'edit', text: save.text }, at(save.when));
  }
  // A send for review is also the next official version, r1 (RV-9), as the app makes it.
  const send = await addVersion(dir, { parents: [last!.id], who: 'Kiva', kind: 'review', text: sent, note: 'Sent for review',
    message: 'Is the zoom in row 3 too fast?', official: true, series: 'r' }, at('2026-11-09T14:41:00Z'));
  const leaf = new File([leafPhoto], 'leaf-from-my-garden.jpg', { type: 'image/jpeg' });
  await addNote(dir, { kind: 'comment', who: 'Ana', row: 'k3f9a', field: 'on_screen', quote: 'Slow push-in on a sunlit leaf.',
    text: 'Could we shoot a real leaf for this instead of stock footage?' }, at('2026-11-09T15:02:00Z'), [leaf]);
  await addNote(dir, { kind: 'suggestion', who: 'Ana', row: 'p8x2m', field: 'dialogue', quote: 'simple', replace: 'everyday',
    text: 'Students hear "simple" as "easy".' }, at('2026-11-09T15:04:00Z'));
  await addNote(dir, { kind: 'comment', who: 'Ana', row: 't1q7c', field: 'dialogue', quote: 'chloroplasts',
    text: 'Could the narrator slow down here? It\'s a new word for most students.' }, at('2026-11-09T15:07:00Z'));
  const zoom = await addNote(dir, { kind: 'comment', who: 'Ana', row: 't1q7c', field: 'on_screen', quote: 'leaf to cell to chloroplast',
    text: 'This goes by too fast to follow.' }, at('2026-11-09T15:09:00Z'));
  // Two reviewers (#213): Leo adds his note, and Ana sends it back with hers, so the writer gets both.
  const leos = await writeBackNote(dir, { id: newId(), by: 'Leo', who: 'Leo', made: '2026-11-10T08:45:00.000Z',
    text: 'My class tried it: **row 3** lost them. Fine after that.' }, at('2026-11-10T08:45:00Z'));
  const back = await addVersion(dir, { parents: [send.id], who: 'Ana', kind: 'review', text: draft(sent), note: 'Sent back to writer',
    message: 'Yes, the zoom is too fast. The filmmakers also asked for a rough storyboard.',
    notes: [{ id: leos.id, by: leos.by, made: leos.made, text: leos.text }] }, at('2026-11-10T09:30:00Z'));
  // Sam's saves (SAMS): the zoom, row 4, the real leaf, then the next morning the timeline's lines.
  let edit = back;
  for (const save of samsSaves(draft(sent))) edit = await addVersion(dir, { parents: [edit.id], who: 'Sam', kind: 'edit', text: save.text }, at(save.when));
  await addNote(dir, { kind: 'reply', who: 'Sam', about: zoom.id, text: 'Slowed down, a few seconds on each step.' }, at('2026-11-10T15:13:00Z'));
  await addNote(dir, { kind: 'resolve', who: 'Sam', about: zoom.id }, at('2026-11-10T15:13:30Z'));
  // Sam keeps what the zoom taught as a lesson (WL-1): a page in the wiki's Lessons folder, and a + on the bookmark.
  const zoomed = threads(await listNotes(dir)).find((t) => t.comment.id === zoom.id)!;
  const row3 = parseVersion(text).blocks.find((b): b is Row => b.type === 'row' && b.id === 't1q7c') ?? null;
  const { saveLesson } = await import('./lessons'); // only when the example is made: kept out of the start download
  await saveLesson(folder, { lesson: 'Give a new idea a few seconds on screen', script: 'How Photosynthesis Works', row: row3, n: 3,
    t: zoomed, saver: 'Sam', when: at('2026-11-10T15:14:00Z') });
  await addNote(dir, { kind: 'flag', who: 'Sam', row: 'z4r5e', text: 'Park shot still to film: Jordan is waiting for a dry morning.' },
    at('2026-11-10T15:20:00Z'));
  // A fact to check (AP-9 with AP-8): citing a source on row 1 clears it. Not on row 2: the tour's Feedback step needs a
  // row short enough to leave room for its card in a 720 px window, and a flag makes a row taller.
  await addNote(dir, { kind: 'flag', who: 'Sam', row: 'k3f9a', text: 'Needs a source' }, at('2026-11-10T15:21:00Z'));
  await addVersion(dir, { parents: [edit.id], who: 'Sam', kind: 'review', text, note: 'Sent for review',
    message: 'Zoom slowed down, and there\'s a timeline under the script for the filmmakers.', official: true, series: 'r' }, at('2026-11-11T09:10:00Z'));
  const quiz = await addNote(dir, { kind: 'comment', who: 'Leo', row: 'z4r5e', field: 'dialogue', quote: '',
    text: 'Could we end on a quiz question?' }, at('2026-11-11T10:02:00Z'));
  await addNote(dir, { kind: 'reply', who: 'Sam', about: quiz.id, text: 'Good idea. Saving it for episode 4.' }, at('2026-11-11T10:15:00Z'));
  await addNote(dir, { kind: 'hold', who: 'Sam', about: quiz.id }, at('2026-11-11T10:16:00Z'));
  // This round, Ana has added her note for the writer without sending it back: Send back shows it to the next reviewer.
  await writeBackNote(dir, { id: newId(), by: 'Ana', who: 'Ana', made: '2026-11-11T11:40:00.000Z',
    text: 'The zoom works now. Happy with the science.' }, at('2026-11-11T11:40:00Z'));
  // Leo was here yesterday, Ana three hours ago: the top bar names Ana, and its list shows both.
  const leoLeft = new Date(now.getTime() - 26 * 60 * 60 * 1000).toISOString();
  await writeEditing(dir, { v: 1, who: 'Leo', since: new Date(now.getTime() - 26.5 * 60 * 60 * 1000).toISOString(), seen: leoLeft, last_written: '', left: leoLeft });
  const left = new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString();
  const came = new Date(now.getTime() - 3.5 * 60 * 60 * 1000).toISOString();
  await writeEditing(dir, { v: 1, who: 'Ana', since: came, seen: left, last_written: '', left });
  await writeFile(dir, 'script.md', text);
  // A template to start new scripts from (AP-15), crediting who usually works on one.
  const template = await folder.getDirectoryHandle(TEMPLATE, { create: true });
  await writeFile(template, 'script.md', credited(raw(TEMPLATE, 'script.md'), people.filter((p) => ['Kiva', 'Ana'].includes(p.name))));
  await fillArchived(folder, people);
  // The script mid-review (BX-20), loaded only when the example is made: kept out of the start download.
  const { fillSalt, SALT } = await import('./examplesalt');
  await fillSalt(folder, credited(raw(SALT, 'script.md'), people.filter((p) => ['Maya', 'Ana', 'Leo', 'Kiva', 'Jordan'].includes(p.name))), raw(SALT, 'plan.md'), { edited, savesBefore });
}

// Two scripts put away (AP-80, BX-17: Kiva 2026-12-19, "where archive in example"), so the list's archive icon shows
// in both examples: Kiva's first draft, archived as a draft, and Sam's episode, archived while in review (r1), so
// Unarchive puts back a different status in each. History is written as the app writes it (saving.svelte.ts `shelve`).
export const ARCHIVED_SCRIPTS = ['Episode 01 - How Seeds Sprout', 'Episode 02 - How Bees Make Honey'];
async function fillArchived(folder: FileSystemDirectoryHandle, people: Credit[]) {
  const stories: { who: string; saves: string[]; sent?: string; archived: string; was: string }[] = [
    { who: 'Kiva', saves: ['2026-10-05T10:00:00Z', '2026-10-06T09:30:00Z'], archived: '2026-10-20T16:00:00Z', was: 'draft' },
    { who: 'Sam', saves: ['2026-10-12T11:00:00Z'], sent: '2026-10-13T14:00:00Z', archived: '2026-10-27T10:15:00Z', was: 'in review' },
  ];
  for (const [i, name] of ARCHIVED_SCRIPTS.entries()) {
    const { who, saves, sent, archived, was } = stories[i];
    const text = credited(raw(name, 'script.md'), people.filter((p) => p.name === who));
    const as = (status: string) => text.replace('status: archived', `status: ${status}`);
    // Every save adds rows, so no dot repeats the one before (BX-15): the first save is the hook alone.
    const hook = (t: string) => t.slice(0, t.indexOf('# The idea')).trimEnd() + '\n';
    const dir = await folder.getDirectoryHandle(name, { create: true });
    let last: Version | null = null;
    for (const [n, when] of saves.entries()) {
      const draft = as('draft');
      last = await addVersion(dir, { parents: last ? [last.id] : [], who, kind: 'edit', text: n < saves.length - 1 ? hook(draft) : draft }, new Date(when));
    }
    if (sent) last = await addVersion(dir, { parents: [last!.id], who, kind: 'review', text: as('in review'), note: 'Sent for review', official: true, series: 'r' }, new Date(sent));
    await addVersion(dir, { parents: [last!.id], who, kind: 'review', text, note: ARCHIVED, was }, new Date(archived));
    await writeFile(dir, 'script.md', text);
  }
}

// The open script may be writing a file in the example just then (its 30 s "here" or a History entry): removing a
// folder with a file being written fails (NoModificationAllowedError, or InvalidModificationError when a file is
// added to it while it is being removed), so it is tried again a moment later.
export async function removeWhenFree(root: FileSystemDirectoryHandle, name: string) {
  for (let tries = 0; ; tries++) {
    try {
      return await root.removeEntry(name, { recursive: true });
    } catch (error) {
      const busy = error instanceof DOMException && ['NoModificationAllowedError', 'InvalidModificationError'].includes(error.name);
      if (tries >= 40 || !busy) throw error;
      await new Promise((r) => setTimeout(r, 50));
    }
  }
}


async function copy(from: FileSystemDirectoryHandle, to: FileSystemDirectoryHandle) {
  for (const handle of await listing(from)) {
    const { name } = handle;
    if (handle.kind === 'directory') await copy(handle as FileSystemDirectoryHandle, await to.getDirectoryHandle(name, { create: true }));
    else await writeFile(to, name, await fileOf(handle as FileSystemFileHandle));
  }
}
