// The example's script caught mid-review (BX-20; Kiva's Go 2026-12-19): "Why Is the Sea Salty?", Maya's first script,
// on its second round with three reviewers. Words only: what it shows is Review and History. Its story is written
// backwards from docs/example's script.md (the newest text), through the same functions the app saves with.

import { addNote, listNotes, threads } from './comments';
import { newId, writeBackNote } from './backnotes';
import { branchFolder, closeBranch, splitOff } from './branches';
import { addVersion, listVersions, type Version } from './history';
import { writeFile } from './files';
import { saveLesson } from './lessons';
import { writePlan } from './planning';
import { parseVersion, type Row } from './script';

export const SALT = 'Episode 04 - Why Is the Sea Salty';
const TITLE = 'Why Is the Sea Salty?';

// What each later save put in, newest first, as [now, before]: undoing them in order gives the text as first sent.
const LEOS: [string, string][] = [
  ['It lifts water off the sea as vapour and leaves the salt behind.', 'It evaporates water off the surface, and the salt gets left behind.'],
  ['What comes off the rock is minerals,', 'What comes off the rock is dissolved minerals,'],
];
const BUILDING: [string, string] = ['a layer as tall as a forty-storey building', 'a layer 150 metres deep'];
const ACIDIC: [string, string] = ['makes it very slightly acidic', 'turns it into a weak acid'];

type Save = { when: string; undo?: [string, string][]; cut?: string };
type Tools = {
  edited: (text: string, edits: [string, string][], what?: string) => string;
  savesBefore: (last: string, saves: Save[], what?: string) => { when: string; text: string }[];
};

const without = (text: string, row: string, upTo: string) => {
  const out = text.replace(new RegExp(`## \\d+ <!-- id: ${row} -->[^]*?(?=${upTo})`), '');
  if (out === text) throw new Error(`The sea salt example no longer has row ${row}`);
  return out;
};

/** The script's plan, History (two split-off lines, one joined), comments, suggestions, flags and lessons. */
// `tools` are example.ts's own `edited` and `savesBefore`, handed in: importing them here would be an import loop.
export async function fillSalt(folder: FileSystemDirectoryHandle, raw: string, plan: string, tools: Tools): Promise<void> {
  const { savesBefore } = tools;
  const edited = (text: string, edits: [string, string][]) => tools.edited(text, edits, 'sea salt script');
  const dir = await folder.getDirectoryHandle(SALT, { create: true });
  const at = (when: string) => new Date(when);
  const say = (kind: 'reply' | 'resolve' | 'accept' | 'reject', who: string, about: string, when: string, text?: string) =>
    addNote(dir, text === undefined ? { kind, who, about } : { kind, who, about, text }, at(when));
  await writePlan(dir, plan);

  // The texts, newest to oldest.
  const sent2 = raw;
  const joined = sent2.replace('status: in review', 'status: draft');
  const before9 = edited(joined, LEOS); // row 9 added, Leo's words not joined yet
  const cited = without(before9, 'ss9vt', '# How much');
  const tower = cited.replace(/ \[@[^\]\n]+\]/g, '');
  const acid = edited(tower, [BUILDING]);
  const first = edited(acid, [ACIDIC]);
  const sent1 = first.replace('status: draft', 'status: in review');

  // Maya's draft, over three mornings.
  let last: Version | null = null;
  for (const save of savesBefore(first, [
    { when: '2026-12-10T09:15:00Z', cut: '# Wrap-up' },
    { when: '2026-12-09T14:40:00Z', cut: '# How much' },
    { when: '2026-12-09T14:00:00Z', undo: [['But it never stops delivering.', 'But it keeps coming.']] },
    { when: '2026-12-08T10:05:00Z', cut: '# Why it stays' },
    { when: '2026-12-08T09:42:00Z', cut: '# Where the salt starts' },
    { when: '2026-12-08T09:10:00Z' },
  ], 'sea salt script')) {
    last = await addVersion(dir, { parents: last ? [last.id] : [], who: 'Maya', kind: 'edit', text: save.text }, at(save.when));
  }
  const send1 = await addVersion(dir, { parents: [last!.id], who: 'Maya', kind: 'review', text: sent1, note: 'Sent for review',
    message: 'My first one. The numbers are from memory, so please check them harder than the writing.', official: true, series: 'r' }, at('2026-12-10T09:30:00Z'));

  // Round one: Ana on the science, Leo on how it lands with a class.
  const weakAcid = await addNote(dir, { kind: 'suggestion', who: 'Ana', row: 'ss3rn', field: 'dialogue', quote: ACIDIC[1], replace: ACIDIC[0],
    text: 'Say "acid" and they picture something that burns. This is nearer fizzy water.' }, at('2026-12-10T13:02:00Z'));
  const number = await addNote(dir, { kind: 'comment', who: 'Ana', row: 'ss10n', field: 'dialogue', quote: 'thirty-five grams',
    text: 'I get the same number, but where did you get it? It needs its page before anyone records this.' }, at('2026-12-10T13:06:00Z'));
  const metres = await addNote(dir, { kind: 'suggestion', who: 'Ana', row: 'ss12s', field: 'dialogue', quote: BUILDING[1], replace: BUILDING[0],
    text: 'USGS has it at more than 500 feet, about a 40-storey building. A building is easier to picture than a depth, too.' }, at('2026-12-10T13:11:00Z'));
  const only = await addNote(dir, { kind: 'comment', who: 'Ana', row: 'ss8lp', field: 'dialogue', quote: 'The salt only ever travels one way.',
    text: 'Rivers aren\'t the only way in. Vents on the sea floor add minerals as well. Worth one row?' }, at('2026-12-10T13:15:00Z'));
  const question = await addNote(dir, { kind: 'suggestion', who: 'Leo', row: 'ss1ha', field: 'dialogue', quote: 'So why is the sea salty?', replace: 'So where does all the salt come from?',
    text: 'This is the question the video goes on to answer.' }, at('2026-12-10T15:40:00Z'));
  const loop = await addNote(dir, { kind: 'comment', who: 'Leo', row: 'ss8lp', field: 'on_screen', quote: 'The loop drawn as a circle',
    text: 'My year 7s drew this exact loop last term. If it looks like the one in their books they\'ll get it straight away.' }, at('2026-12-10T15:46:00Z'));
  const leos = await writeBackNote(dir, { id: newId(), by: 'Leo', who: 'Leo', made: '2026-12-11T08:20:00.000Z',
    text: 'Read it to 7B. They were with it until **row 7**: nobody knew "evaporates". I\'ll have a go at plainer wording on a line of my own.' }, at('2026-12-11T08:20:00Z'));
  const back = await addVersion(dir, { parents: [send1.id], who: 'Ana', kind: 'review', text: first, note: 'Sent back to writer',
    message: 'It reads well. Rows 10 to 12 need their sources, and row 12\'s number is off.',
    notes: [{ id: leos.id, by: leos.by, made: leos.made, text: leos.text }] }, at('2026-12-11T10:00:00Z'));

  // Two lines split off from the send back: Leo's plainer words (joined later) and Kiva's one-minute cut (still open).
  const splitVersion = async (id: string) => (await listVersions(dir)).find((v) => v.kind === 'split' && v.branch === id)!;
  const plain = await splitOff(dir, 'Plainer words', 'Leo', back, at('2026-12-11T13:00:00Z'));
  let plainEdit = await splitVersion(plain.id);
  let plainText = first;
  for (const [when, words] of [['2026-12-11T13:20:00Z', LEOS[0]], ['2026-12-11T13:35:00Z', LEOS[1]]] as const) {
    plainText = edited(plainText, [[words[1], words[0]]]);
    plainEdit = await addVersion(dir, { parents: [plainEdit.id], who: 'Leo', kind: 'edit', text: plainText, branch: plain.id }, at(when));
  }
  await writeFile((await branchFolder(dir, plain.id))!, 'script.md', plainText);
  const minute = await splitOff(dir, 'One-minute cut', 'Kiva', back, at('2026-12-12T09:00:00Z'));
  let minuteEdit = await splitVersion(minute.id);
  let minuteText = first;
  for (const [when, row, upTo] of [['2026-12-12T09:12:00Z', 'ss4rc', '## \\d+ <!-- id: ss5mn'], ['2026-12-12T09:20:00Z', 'ss6rv', '# Why it stays']] as const) {
    minuteText = without(minuteText, row, upTo);
    minuteEdit = await addVersion(dir, { parents: [minuteEdit.id], who: 'Kiva', kind: 'edit', text: minuteText, branch: minute.id }, at(when));
  }
  await writeFile((await branchFolder(dir, minute.id))!, 'script.md', minuteText);

  // Maya's answers on the working line: Ana's two rewordings taken, the sources put in, a row for the vents, Leo's
  // line joined and closed, then the second send.
  let edit = await addVersion(dir, { parents: [back.id], who: 'Maya', kind: 'edit', text: acid }, at('2026-12-14T10:00:00Z'));
  await say('accept', 'Maya', weakAcid.id, '2026-12-14T10:00:30Z');
  edit = await addVersion(dir, { parents: [edit.id], who: 'Maya', kind: 'edit', text: tower }, at('2026-12-14T10:20:00Z'));
  await say('accept', 'Maya', metres.id, '2026-12-14T10:20:30Z');
  await say('reply', 'Maya', question.id, '2026-12-14T10:31:00Z', 'Keeping it. It\'s the title, and it\'s what a kid would type into a search box.');
  await say('reject', 'Maya', question.id, '2026-12-14T10:32:00Z');
  edit = await addVersion(dir, { parents: [edit.id], who: 'Maya', kind: 'edit', text: cited }, at('2026-12-14T11:00:00Z'));
  await say('reply', 'Maya', number.id, '2026-12-14T11:04:00Z', 'The USGS Water Science School page. It\'s cited on the row now and saved in the wiki.');
  await say('resolve', 'Maya', number.id, '2026-12-14T11:05:00Z');
  await say('reply', 'Maya', loop.id, '2026-12-14T11:20:00Z', 'Asked Kiva for the drawing from the water cycle episode. Same one, with a salt dot added.');
  await say('resolve', 'Maya', loop.id, '2026-12-14T11:21:00Z');
  edit = await addVersion(dir, { parents: [edit.id], who: 'Maya', kind: 'edit', text: before9 }, at('2026-12-14T15:00:00Z'));
  await say('reply', 'Maya', only.id, '2026-12-14T15:03:00Z', 'Added as row 9. I don\'t have a page for it yet.');
  await say('resolve', 'Maya', only.id, '2026-12-14T15:04:00Z');
  const done = threads(await listNotes(dir));
  const rowOf = (id: string) => parseVersion(before9).blocks.find((b): b is Row => b.type === 'row' && b.id === id) ?? null;
  for (const [note, lesson, id, n, when] of [[number, 'Cite a number the day you write it', 'ss10n', 10, '2026-12-14T11:10:00Z'],
    [loop, 'Reuse a drawing the class already knows', 'ss8lp', 8, '2026-12-14T11:25:00Z']] as const) {
    await saveLesson(folder, { lesson, script: TITLE, row: rowOf(id), n, t: done.find((t) => t.comment.id === note.id)!, saver: 'Maya', when: at(when) });
  }
  edit = await addVersion(dir, { parents: [edit.id, plainEdit.id], who: 'Maya', kind: 'merge', note: 'Joined lines', text: joined }, at('2026-12-15T09:30:00Z'));
  await closeBranch(dir, plain, true, at('2026-12-15T09:30:01Z'));
  await addVersion(dir, { parents: [edit.id], who: 'Maya', kind: 'review', text: sent2, note: 'Sent for review',
    message: 'Sources are in for rows 3 and 10 to 12, and Leo\'s wording is joined into rows 5 and 7. Row 9 is new and has no source yet.', official: true, series: 'r' },
  at('2026-12-15T10:00:00Z'));

  // Round two, still open: three suggestions (one would put the old words back), two comments that point at another
  // row, a question from the camera, three flags, and Kiva's note waiting for the next send back.
  const litre = await addNote(dir, { kind: 'suggestion', who: 'Ana', row: 'ss10n', field: 'dialogue', quote: 'in every litre', replace: 'in every kilogram of seawater',
    text: 'The 35 is by weight. A litre of seawater weighs a bit over a kilo, so "litre" is slightly out.' }, at('2026-12-15T14:05:00Z'));
  await say('reply', 'Leo', litre.id, '2026-12-15T16:10:00Z', '"Kilogram of seawater" is a mouthful at eleven. Could the line just say three and a half percent?');
  const putBack = await addNote(dir, { kind: 'suggestion', who: 'Leo', row: 'ss3rn', field: 'dialogue', quote: ACIDIC[0], replace: ACIDIC[1],
    text: 'They did weak acids with vinegar in the autumn. "Slightly acidic" went straight past them.' }, at('2026-12-15T16:02:00Z'));
  await say('reply', 'Ana', putBack.id, '2026-12-16T09:12:00Z', 'I could live with "a very weak acid". Maya, your call.');
  await addNote(dir, { kind: 'suggestion', who: 'Kiva', row: 'ss6rv', field: 'dialogue', quote: 'tastes of nothing', replace: 'tastes like plain water',
    text: 'I trip on "tastes of nothing" every time I read it aloud.' }, at('2026-12-16T11:30:00Z'));
  const oneWay = await addNote(dir, { kind: 'comment', who: 'Leo', row: 'ss13d', field: 'dialogue', quote: 'why isn\'t the sea getting saltier?',
    text: 'A sharp kid will say this contradicts [The salt only ever travels one way](#row/ss8lp). One of the two has to give.' }, at('2026-12-15T16:20:00Z'));
  await say('reply', 'Maya', oneWay.id, '2026-12-16T08:40:00Z', 'Fair. Row 8 could end on "and the salt stays put", which is still true.');
  await addNote(dir, { kind: 'comment', who: 'Ana', row: 'ss9vt', field: 'dialogue', quote: 'Hot water pours out of cracks in the sea floor',
    text: 'Right, but it wants a page like [about thirty-five grams](#row/ss10n) has. NOAA\'s vents pages should do.' }, at('2026-12-15T14:12:00Z'));
  const can = await addNote(dir, { kind: 'comment', who: 'Jordan', row: 'ss3rn', field: 'files', quote: '',
    text: 'The quarry has the right rock. It hasn\'t rained in two weeks. Is a watering can cheating?' }, at('2026-12-16T12:05:00Z'));
  await say('reply', 'Kiva', can.id, '2026-12-16T12:30:00Z', 'Not if the can stays out of shot.');
  await addNote(dir, { kind: 'flag', who: 'Ana', row: 'ss9vt', text: 'Needs a source' }, at('2026-12-15T14:13:00Z'));
  await addNote(dir, { kind: 'flag', who: 'Ana', row: 'ss14e', text: 'Needs a source' }, at('2026-12-15T14:20:00Z'));
  await addNote(dir, { kind: 'flag', who: 'Jordan', row: 'ss3rn', text: 'Rain shot is waiting on rain.' }, at('2026-12-16T12:06:00Z'));
  await writeBackNote(dir, { id: newId(), by: 'Kiva', who: 'Kiva', made: '2026-12-16T11:35:00.000Z',
    text: 'Read it aloud twice, about 1:50 at my pace. **Row 6** is the only line I stumble on.' }, at('2026-12-16T11:35:00Z'));
  await writeFile(dir, 'script.md', sent2);
}
