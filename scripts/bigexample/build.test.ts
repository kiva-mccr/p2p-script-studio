// The big example's folder (BX-1): the episode's text, wiki and plan from scripts/bigexample/episode/, and everything
// the app keeps in .studio/ (people, a History of about 30 saves over a fortnight with two branches and a join, comments of every kind,
// flags, back notes, visits, a wiki version), written through the app's own functions so it stays in the real format.
// The footage (media.ts), documents (made.py) and takes (takes.py) are made first, into the same folder. Run by hand:
//   BIG_EXAMPLE=<folder> npx vitest run -c scripts/bigexample/vitest.config.ts
// <folder> then holds "Water Cycle/" (the folder to open) with the script in "Episode 07 - How the Water Cycle Works",
// and beside it the small example's episode and template (docs/example), written by the app's own example code.
import { it } from 'vitest';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { addVersion, ARCHIVED, listVersions, PUBLISHED, type Version } from '../../src/lib/history';
import { addNote, listNotes, threads } from '../../src/lib/comments';
import { saveLesson } from '../../src/lib/lessons';
import { parseVideo } from '../../src/lib/published';
import { newId, writeBackNote } from '../../src/lib/backnotes';
import { writeEditing } from '../../src/lib/editing';
import { creditData, savePerson, type Credit } from '../../src/lib/people';
import { writePlan } from '../../src/lib/planning';
import { branchFolder, closeBranch, splitOff } from '../../src/lib/branches';
import { saveVersion } from '../../src/lib/wiki';
import { ARCHIVED_SCRIPTS, edited, fillScripts, savesBefore, SCRIPT as SMALL } from '../../src/lib/example';
import { writeFile } from '../../src/lib/files';
import { diskFolder } from './diskfolder';
import { featureNames, PLACES } from './features';
import { parseScript, parseVersion, readFileRef, rows, type Row, type Script } from '../../src/lib/script';
import { changeChoices, clipBars, editedClip, layout, type Clip } from '../../src/lib/timeline';

const HERE = dirname(new URL(import.meta.url).pathname);
const SCRIPT = 'Episode 07 - How the Water Cycle Works';
const ROWS = 31;
// The upright Short (BX-18c, Kiva's pick 2026-12-19): five of the episode's rows, published, so its takes are theirs.
const SHORT = 'Short - Where Does the Rain Go';
// The maths lesson drawn in code (BX-21): pi.py's animations and sketches, Leo's and Maya's takes.
const PI = 'Lesson - Why Does Pi Turn Up in Every Circle';
// One-Minute Sky (BX-22): five upright Shorts started from one template, each at a different stage (sky.py, sky/).
// The old maps episode (BX-23): thirteen Library of Congress scans, every one credited (maps.py, maps/).
const MAPS = 'Episode 08 - Who Drew the First Map of the World';
const SKY_TEMPLATE = 'Template - One-Minute Sky';
const SKY = ['Sky 1 - Why Is the Sky Blue', 'Sky 2 - Why Does the Moon Change Shape', 'Sky 3 - Why Are Sunsets Red', 'Sky 4 - Why Do Stars Twinkle',
  'Sky 5 - Does the Moon Get Bigger at the Horizon'];
const PEOPLE = [
  { name: 'Kiva', role: 'Writer and narrator', email: 'kiva@example.org' },
  { name: 'Sam', role: 'Writer', email: 'sam@example.org' },
  { name: 'Ana', role: 'Science reviewer', email: 'ana@example.org' },
  { name: 'Leo', role: 'Teacher reviewer', email: 'leo@example.org' },
  { name: 'Maya', role: 'Animator', email: 'maya@example.org' },
  { name: 'Jordan', role: 'Camera', email: 'jordan@example.org' },
  // The two experts "Ask an expert" interviews, made up like everyone here.
  { name: 'Rhea Vance', role: 'Hydrologist, interviewed', email: 'rhea@example.org' },
  { name: 'Owen Tate', role: 'Soil scientist, interviewed', email: 'owen@example.org' },
];
// The short name each speaker's rows go under (credits' `as`); everyone else is the narrator or doesn't speak.
const SPEAKS_AS: Record<string, string> = { Ana: 'Ana', 'Rhea Vance': 'Rhea', 'Owen Tate': 'Owen' };
const at = (when: string) => new Date(when);
const draft = (text: string) => text.replace('status: in review', 'status: draft');
const swap = (text: string, from: string, to: string) => {
  if (!text.includes(from)) throw new Error(`The big example's script no longer has "${from}"`);
  return text.replace(from, to);
};

it('makes the big example', async () => {
  const out = process.env.BIG_EXAMPLE;
  if (!out) throw new Error('Set BIG_EXAMPLE to the folder that holds assets/, voice/ and CREDITS.md');
  const top = join(out, 'Water Cycle');
  rmSync(top, { recursive: true, force: true });
  const dirPath = join(top, SCRIPT);
  mkdirSync(dirPath, { recursive: true });
  for (const sub of ['assets', 'voice']) cpSync(join(out, sub), join(dirPath, sub), { recursive: true });
  cpSync(join(HERE, 'episode', 'assets'), join(dirPath, 'assets'), { recursive: true });
  cpSync(join(HERE, 'episode', 'wiki'), join(top, 'wiki'), { recursive: true });
  cpSync(join(out, 'CREDITS.md'), join(top, 'CREDITS.md'));
  cpSync(join(HERE, 'plugins'), join(top, 'plugins'), { recursive: true });
  const example = join(HERE, '..', '..', 'docs', 'example');
  const music = join(example, SMALL, 'assets', 'music-bed.mp3');
  cpSync(music, join(dirPath, 'assets', 'music-bed.mp3'));

  const folder = diskFolder(top);
  const dir = await folder.getDirectoryHandle(SCRIPT);
  const people: Credit[] = [];
  for (const [i, person] of PEOPLE.entries()) {
    // Each made-up person picked a colour and a picture (ME-1, BX-18c), as Settings › You saves them (made.py draws them).
    const picture = `data:image/png;base64,${readFileSync(join(out, 'review', `${person.name}.png`)).toString('base64')}`;
    const saved = await savePerson(folder, { ...person, linkedin: '', colour: String(i + 1), picture }, 'Kiva',
      new Date(Date.parse('2026-11-24T14:00:00Z') + i * 1000), false, true);
    if (!saved.colour || !saved.picture) throw new Error(`${person.name} has no colour or picture`);
    people.push(saved);
  }
  const raw = readFileSync(join(HERE, 'episode', 'script.md'), 'utf8');
  const credited = raw.replace(/^(authors: .*\n)/m, `$1credits: ${JSON.stringify(people.map((p) => creditData(SPEAKS_AS[p.name] ? { ...p, as: SPEAKS_AS[p.name] } : p)))}\n`);
  await writePlan(dir, readFileSync(join(HERE, 'episode', 'plan.md'), 'utf8'));
  await saveVersion(folder, 'Glossary', readFileSync(join(top, 'wiki', 'Glossary.md'), 'utf8').replace(/- \*\*Collection[^\n]*\n/, ''), 'Ana', at('2026-11-26T10:00:00Z'));

  // The History (BX-15b, Kiva 2026-12-18: "how they would during a real script building process"; BX-18, 2026-12-19:
  // "I don't see enough citations"): a real fortnight, read backwards from the script as it is now (`episode/script.md`
  // is the newest version). Kiva writes the first half over two days and Sam the rest; Sam sends it (r1) with no
  // sources yet, Ana sends it back asking for them, two branches each do real work (Maya's simpler words, Sam's
  // shorter cut), and the working line slows row 11, rewords rows 6 and 15 to what the sources say, cites everything
  // in two passes, joins Maya's row 5 and closes her branch, adds Leo's closing question (row 31) and sends r2.
  // Every save changes rows; saves on the rows the dot before changed fold into it, as real ones do.
  const kidsWords: [string, string][] = [['floats up as water vapour, which you can\'t see', 'turns into an invisible gas called water vapour']];
  const noCites = (text: string, from = '') => {
    const at = from ? text.indexOf(from) : 0;
    if (at < 0) throw new Error(`The big example's script no longer has "${from}"`);
    return text.slice(0, at) + text.slice(at).replace(/ ?\[@[^\]\n]+\]/g, '');
  };
  const newest = draft(credited);
  const withQuestion = newest;
  const joinedText = swap(withQuestion, withQuestion.slice(withQuestion.indexOf('## 31 <!-- id: wcn31 -->')), '').trimEnd() + '\n';
  const cited = edited(joinedText, kidsWords);
  const halfCited = noCites(cited, '# Ask an expert');
  const reworded = noCites(cited);
  const row15 = swap(reworded, 'One hurricane, Harvey, dropped more than a metre and a half of rain near Nederland, Texas.',
    'A single hurricane can drop more water than a whole country uses in a year.');
  const row6 = swap(row15, 'About nine tenths of the moisture in the air rose from oceans, seas, lakes and rivers.',
    'Every day, the sun lifts more than a thousand cubic kilometres of water into the air.');
  const first = swap(row6, 'harvey-swirl.webm (edit: to 0:12.91, 1.25×)', 'harvey-swirl.webm (edit: to 0:12.91, 2×)');
  const sent = first.replace('status: draft', 'status: in review');
  const before = savesBefore(first, [
    { when: '2026-11-28T15:00:00Z', undo: [['more than a thousand cubic kilometres', 'about a thousand cubic kilometres']] },
    // A tick: only how the video looks (row 11's storm sped up, which Ana finds too fast).
    { when: '2026-11-28T11:20:00Z', undo: [['harvey-swirl.webm (edit: to 0:12.91, 2×)', 'harvey-swirl.webm (edit: to 0:12.91)']] },
    { when: '2026-11-27T16:40:00Z', cut: '# Wrap-up' },
    { when: '2026-11-27T15:10:00Z', cut: '# Collection' },
    { when: '2026-11-27T11:00:00Z', cut: '# Ask an expert' },
    { when: '2026-11-26T16:00:00Z', undo: [['a journey older than the dinosaurs', 'a journey millions of years long']] },
    { when: '2026-11-26T10:15:00Z', cut: '## 17 <!-- id: wcn17 -->' },
    { when: '2026-11-26T09:30:00Z', cut: '# Precipitation' },
    { when: '2026-11-25T16:30:00Z', undo: [['so it turns back into tiny droplets, and the droplets crowd together into clouds.', 'so it turns back into clouds.']] },
    { when: '2026-11-25T16:20:00Z', cut: '# Condensation' },
    { when: '2026-11-25T11:00:00Z', cut: '## 6 <!-- id: wc5ee -->' },
    { when: '2026-11-25T10:38:00Z', undo: [['It starts with the sun. Sunlight warms', 'Sunlight warms']] },
    { when: '2026-11-25T10:30:00Z', cut: '## 4 <!-- id: wc3cc -->' },
    { when: '2026-11-25T09:00:00Z' },
  ], 'big example');
  let last: Version | null = null;
  for (const save of before) {
    last = await addVersion(dir, { parents: last ? [last.id] : [], who: save.when < '2026-11-27' ? 'Kiva' : 'Sam', kind: 'edit', text: save.text }, at(save.when));
  }
  const send1 = await addVersion(dir, { parents: [last!.id], who: 'Sam', kind: 'review', text: sent, note: 'Sent for review',
    message: 'First full cut with the NASA footage. Is row 11 too fast at 2×?', official: true, series: 'r' }, at('2026-11-29T10:00:00Z'));
  const fast = await addNote(dir, { kind: 'comment', who: 'Ana', row: 'wc9ii', field: 'on_screen', quote: 'swirling',
    text: 'At 2× this is hard to follow.' }, at('2026-11-29T13:00:00Z'));
  const figure = await addNote(dir, { kind: 'comment', who: 'Ana', row: 'wc5ee', field: 'dialogue', quote: 'more than a thousand cubic kilometres',
    text: 'Where is this figure from? I can\'t find it. **Every number needs a source** before this goes out.' }, at('2026-11-29T13:05:00Z'));
  // A suggestion Sam accepts with the save that rewords row 15 (BX-18c): the words it asks for are the words there now.
  const harvey = await addNote(dir, { kind: 'suggestion', who: 'Ana', row: 'wc12m', field: 'dialogue',
    quote: 'A single hurricane can drop more water than a whole country uses in a year.',
    replace: 'One hurricane, Harvey, dropped more than a metre and a half of rain near Nederland, Texas.',
    text: 'No page backs the old line. NOAA\'s report on Harvey has this one.' }, at('2026-11-29T13:07:00Z'));
  await addNote(dir, { kind: 'comment', who: 'Leo', row: 'wc1aa', field: 'dialogue', quote: 'older than the dinosaurs',
    text: 'My class loved this line.' }, at('2026-11-29T14:00:00Z'));
  const quiz = await addNote(dir, { kind: 'comment', who: 'Leo', row: 'wc19u', field: 'dialogue', quote: '',
    text: 'Could we end on a question for the class?' }, at('2026-11-29T14:10:00Z'));
  const leos = await writeBackNote(dir, { id: newId(), by: 'Leo', who: 'Leo', made: '2026-11-30T08:00:00.000Z',
    text: 'Rows 14 and 28 are a lot to take in at once, but **students liked them**.' }, at('2026-11-30T08:00:00Z'));
  const back = await addVersion(dir, { parents: [send1.id], who: 'Ana', kind: 'review', text: first, note: 'Sent back to writer',
    message: 'Row 11 is too fast, and nothing is sourced yet: please cite every figure, starting with rows 6 and 15.', notes: [{ id: leos.id, by: leos.by, made: leos.made, text: leos.text }] },
  at('2026-11-30T09:00:00Z'));

  // Two branches from the send back: Maya's simpler words for younger viewers (row 5, then rows 3 and 7), and Sam's
  // shorter cut (the camera original out, then the sky's share).
  const kids = await splitOff(dir, "Kids' version", 'Maya', back, at('2026-12-01T10:00:00Z'));
  const kidsBack: [string, string][] = kidsWords.map(([simple, plain]) => [plain, simple]);
  const kidsDir = (await branchFolder(dir, kids.id))!;
  let kidsEdit = await splitVersion(dir, kids.id);
  let kidsText = first;
  for (const [when, words] of [['2026-12-02T11:00:00Z', kidsBack], ['2026-12-02T14:30:00Z', [['and it never really runs out', 'and it never runs out'],
    ["It's as if the rain were falling upwards", "It's like rain falling upwards"]]]] as [string, [string, string][]][]) {
    kidsText = edited(kidsText, words);
    kidsEdit = await addVersion(dir, { parents: [kidsEdit.id], who: 'Maya', kind: 'edit', text: kidsText, branch: kids.id }, at(when));
  }
  await writeFile(kidsDir, 'script.md', kidsText);
  const short = await splitOff(dir, 'Shorter cut', 'Sam', back, at('2026-12-02T15:00:00Z'));
  const noCamera = first.replace(/## \d+ <!-- id: wc13n -->[^]*?(?=# Ask an expert)/, '');
  const shortText = noCamera.replace(/## \d+ <!-- id: wcn27 -->[^]*?(?=# Wrap-up)/, '');
  if (noCamera === first || shortText === noCamera) throw new Error('The Shorter cut no longer cuts two rows');
  let shortEdit = await splitVersion(dir, short.id);
  for (const [when, text] of [['2026-12-03T09:00:00Z', noCamera], ['2026-12-03T09:25:00Z', shortText]]) {
    shortEdit = await addVersion(dir, { parents: [shortEdit.id], who: 'Sam', kind: 'edit', text, branch: short.id }, at(when));
  }
  await writeFile((await branchFolder(dir, short.id))!, 'script.md', shortText);

  // Back on the working line: row 11 slowed (a tick), rows 6 and 15 reworded to what the sources say, every figure
  // cited in two passes, Maya's row 5 joined in (only that row) and her branch closed, Leo's question added, then the
  // second send.
  const v9 = await addVersion(dir, { parents: [back.id], who: 'Sam', kind: 'edit', text: row6 }, at('2026-12-04T10:00:00Z'));
  await addNote(dir, { kind: 'reply', who: 'Sam', about: fast.id, text: 'Slowed to 1.25×.' }, at('2026-12-04T10:05:00Z'));
  await addNote(dir, { kind: 'resolve', who: 'Sam', about: fast.id }, at('2026-12-04T10:06:00Z'));
  const v10 = await addVersion(dir, { parents: [v9.id], who: 'Sam', kind: 'edit', text: row15 }, at('2026-12-04T11:00:00Z'));
  await addNote(dir, { kind: 'reply', who: 'Sam', about: figure.id, text: 'I couldn\'t find it either. Reworded to what USGS says, and cited.' }, at('2026-12-04T11:05:00Z'));
  await addNote(dir, { kind: 'resolve', who: 'Sam', about: figure.id }, at('2026-12-04T11:06:00Z'));
  await addNote(dir, { kind: 'accept', who: 'Sam', about: harvey.id }, at('2026-12-04T11:00:30Z'));
  // Two comments kept as lessons (WL-1, BX-18c): a page each in the wiki's Lessons folder.
  const done = threads(await listNotes(dir));
  const rowOf = (text: string, id: string) => parseVersion(text).blocks.find((b): b is Row => b.type === 'row' && b.id === id) ?? null;
  for (const [note, lesson, id, n, when] of [[figure, 'Every number needs a source before it is sent', 'wc5ee', 6, '2026-12-04T11:10:00Z'],
    [fast, 'Past 1.5× a storm is hard to follow', 'wc9ii', 11, '2026-12-04T10:10:00Z']] as const) {
    await saveLesson(folder, { lesson, script: 'Where Does the Rain Go?', row: rowOf(row15, id), n, t: done.find((t) => t.comment.id === note.id)!, saver: 'Sam', when: at(when) });
  }
  const v11 = await addVersion(dir, { parents: [v10.id], who: 'Sam', kind: 'edit', text: reworded }, at('2026-12-04T15:00:00Z'));
  const v12 = await addVersion(dir, { parents: [v11.id], who: 'Sam', kind: 'edit', text: halfCited }, at('2026-12-05T09:30:00Z'));
  const v13 = await addVersion(dir, { parents: [v12.id], who: 'Kiva', kind: 'edit', text: cited }, at('2026-12-05T14:00:00Z'));
  const joined = await addVersion(dir, { parents: [v13.id, kidsEdit.id], who: 'Sam', kind: 'merge', note: 'Joined lines', text: joinedText },
    at('2026-12-05T16:00:00Z'));
  await closeBranch(dir, kids, true, at('2026-12-05T16:00:01Z'));
  // Row 5's take was read before the join, so it shows as Outdated, like row 26's (takes.py's OLDER).
  const v15 = await addVersion(dir, { parents: [joined.id], who: 'Sam', kind: 'edit', text: withQuestion }, at('2026-12-06T16:00:00Z'));
  await addNote(dir, { kind: 'reply', who: 'Sam', about: quiz.id, text: 'Added as row 31, in Ana\'s voice.' }, at('2026-12-06T16:05:00Z'));
  await addNote(dir, { kind: 'resolve', who: 'Sam', about: quiz.id }, at('2026-12-06T16:06:00Z'));
  const final = credited;
  await addVersion(dir, { parents: [v15.id], who: 'Sam', kind: 'review', text: final, note: 'Sent for review',
    message: 'Every figure is cited now and every NASA picture credited. Row 11 slowed, the kids\' wording joined into row 5, Leo\'s question is row 31. The well shot is still to film.', official: true, series: 'r' },
  at('2026-12-07T09:00:00Z'));
  // Every save changes something: no dot in History repeats the one before.
  const saved = await listVersions(dir);
  for (const v of saved) {
    const from = saved.find((p) => p.id === v.parents[0]);
    if (from && v.kind !== 'split' && from.text === v.text) throw new Error(`${v.who}'s save of ${v.when} changes nothing`);
  }

  // This round's comments: one of each kind, on several rows.
  await addNote(dir, { kind: 'suggestion', who: 'Ana', row: 'wc15q', field: 'dialogue', quote: 'More than two thirds', replace: 'About 69 percent',
    text: 'USGS gives 68.7 percent. Say the number?' }, at('2026-12-07T13:00:00Z'));
  const photo = new File([readFileSync(join(dirPath, 'assets', 'thunderheads.jpg'))], 'better-cloud-photo.jpg', { type: 'image/jpeg' });
  await addNote(dir, { kind: 'comment', who: 'Ana', row: 'wc8hh', field: 'on_screen', quote: 'thunderheads from orbit',
    text: 'This one might read better at this size.' }, at('2026-12-07T13:10:00Z'), [photo]);
  const chart = await addNote(dir, { kind: 'comment', who: 'Leo', row: 'wcn27', field: 'on_screen', quote: 'a tiny share',
    text: 'Could this be a bar chart the class can read off?' }, at('2026-12-07T14:00:00Z'));
  await addNote(dir, { kind: 'reply', who: 'Sam', about: chart.id, text: 'Next episode.' }, at('2026-12-07T14:20:00Z'));
  await addNote(dir, { kind: 'hold', who: 'Sam', about: chart.id }, at('2026-12-07T14:21:00Z'));
  await addNote(dir, { kind: 'comment', who: 'Jordan', row: 'wc17s', field: 'files', quote: '',
    text: 'Waiting for a dry morning to fly the drone over the well.' }, at('2026-12-07T15:00:00Z'));
  await addNote(dir, { kind: 'comment', who: 'Maya', row: 'wc13n', field: 'on_screen', quote: "it won't play",
    text: 'This is the camera original on purpose, to check the "can\'t play" label.' }, at('2026-12-07T15:30:00Z'));
  // BX-18c: a suggestion that would put older words back, rejected; one from a plugin, still open; two frames of the
  // video drawn on (DR-2: a comment on the timeline with the frame's picture, named by its moment); and two comments
  // whose words link to another row (RL-1).
  const putBack = await addNote(dir, { kind: 'suggestion', who: 'Leo', row: 'wc4dd', field: 'dialogue', quote: 'floats up as water vapour, which you can\'t see',
    replace: 'turns into an invisible gas called water vapour', text: 'My older class knows the word "gas". Put the first wording back?' }, at('2026-12-07T14:30:00Z'));
  await addNote(dir, { kind: 'reply', who: 'Sam', about: putBack.id, text: 'Keeping Maya\'s wording: this one is for the younger class.' }, at('2026-12-07T14:40:00Z'));
  await addNote(dir, { kind: 'reject', who: 'Sam', about: putBack.id }, at('2026-12-07T14:41:00Z'));
  await addNote(dir, { kind: 'suggestion', who: 'Plain words (plugin)', row: 'wc19u', field: 'dialogue', quote: 'remember', replace: 'think',
    text: 'A shorter word.' }, at('2026-12-07T16:00:00Z'));
  for (const [who, row, name, text, when] of [['Ana', 'wc9ii', 'frame 2.4 s into row 11.png', 'At 0:02: the eye is here. Could the corner clips stay off it?', '2026-12-07T13:20:00Z'],
    ['Jordan', 'wc15q', 'frame 3 s into row 24.png', 'At 0:03: this is where the ice front starts to pull back.', '2026-12-07T15:10:00Z']] as const) {
    await addNote(dir, { kind: 'comment', who, row, field: 'on_screen', quote: '', on: 'timeline', text }, at(when),
      [new File([readFileSync(join(out, 'review', name))], name, { type: 'image/png' })]);
  }
  await addNote(dir, { kind: 'comment', who: 'Leo', row: 'wcn29', field: 'dialogue', quote: 'Sea to sky',
    text: 'This says in four beats what [four steps, all happening right now](#row/wc18t) says in one. Keep both?' }, at('2026-12-07T14:50:00Z'));
  await addNote(dir, { kind: 'comment', who: 'Ana', row: 'wc7gg', field: 'dialogue', quote: 'the other tenth',
    text: 'Good: it adds up with [About nine tenths](#row/wc5ee).' }, at('2026-12-07T13:15:00Z'));
  await addNote(dir, { kind: 'flag', who: 'Ana', row: 'wcn08', text: 'Needs a source' }, at('2026-12-07T13:01:00Z'));
  await addNote(dir, { kind: 'flag', who: 'Sam', row: 'wc17s', text: 'Well shot still to film.' }, at('2026-12-07T09:05:00Z'));
  await writeBackNote(dir, { id: newId(), by: 'Ana', who: 'Ana', made: '2026-12-08T10:00:00.000Z',
    text: 'Every figure checks out against its source now. Row 8 still wants one.' }, at('2026-12-08T10:00:00Z'));
  await writeEditing(dir, { v: 1, who: 'Leo', since: '2026-12-08T08:00:00.000Z', seen: '2026-12-08T08:30:00.000Z', last_written: '', left: '2026-12-08T08:30:00.000Z' });
  await writeEditing(dir, { v: 1, who: 'Ana', since: '2026-12-08T09:30:00.000Z', seen: '2026-12-08T10:05:00.000Z', last_written: '', left: '2026-12-08T10:05:00.000Z' });
  await writeFile(dir, 'script.md', final);
  // Each copy of the script reads back as it was written, no row twice (KP-22: the Shorter cut held row 19 twice).
  for (const [where, text] of [['', final], [`.studio/branches/${kids.id}`, kidsText], [`.studio/branches/${short.id}`, shortText]]) {
    const onDisk = readFileSync(join(dirPath, where, 'script.md'), 'utf8');
    if (onDisk !== text) throw new Error(`${where || 'script.md'} doesn't read back as written`);
    const ids = rows(parseScript(onDisk)).map((row) => row.id);
    if (new Set(ids).size !== ids.length) throw new Error(`${where || 'script.md'} has a row id twice`);
  }
  // The small example's episode as a second script (Kiva, 2026-12-15), so Reuse a file, the script list and Find have
  // two scripts to work across: its files and takes, the wiki pages it cites (two sources) and its Guides page, then
  // its History, comments and template through the app's own example code, with this folder's people.
  for (const sub of ['assets', 'voice']) cpSync(join(example, SMALL, sub), join(top, SMALL, sub), { recursive: true });
  for (const sub of ['sources', 'Guides', 'assets']) cpSync(join(example, 'wiki', sub), join(top, 'wiki', sub), { recursive: true });
  await fillScripts(folder, people, new Blob([readFileSync(join(example, SMALL, 'assets', 'leaf-closeup.jpg'))]), at('2026-12-08T13:00:00Z'));
  const small = rows(parseScript(readFileSync(join(top, SMALL, 'script.md'), 'utf8')));
  if (small.length !== 5) throw new Error(`The photosynthesis episode: 5 rows expected, ${small.length} read`);
  for (const row of small) {
    for (const line of row.files.filter((l) => l.startsWith('assets/'))) {
      if (!existsSync(join(top, SMALL, readFileRef(line).target))) throw new Error(`Photosynthesis row ${row.id} names ${line}, which isn't there`);
    }
  }
  if ((await listVersions(await folder.getDirectoryHandle(SMALL))).length < 4) throw new Error('The photosynthesis episode has no History');
  // Two archived scripts come with it (BX-17, Kiva 2026-12-19), so the list's archive icon shows in the big example too.
  for (const name of ARCHIVED_SCRIPTS) {
    if (!/^status: archived$/m.test(readFileSync(join(top, name, 'script.md'), 'utf8'))) throw new Error(`${name} isn't archived`);
  }
  // The Short (BX-18c): upright and published, its rows said word for word as the episode's, so their takes are copied.
  const shortDir = join(top, SHORT);
  mkdirSync(join(shortDir, 'voice'), { recursive: true });
  mkdirSync(join(shortDir, 'assets'), { recursive: true });
  const shortRaw = readFileSync(join(HERE, 'short', 'script.md'), 'utf8');
  const inShort = people.filter((p) => ['Sam', 'Ana'].includes(p.name));
  const shortFinal = shortRaw.replace(/^(authors: .*\n)/m, `$1credits: ${JSON.stringify(inShort.map((p) => creditData(SPEAKS_AS[p.name] ? { ...p, as: SPEAKS_AS[p.name] } : p)))}\n`);
  const episodeRows = rows(parseScript(final));
  for (const row of rows(parseScript(shortFinal))) {
    if (episodeRows.find((r) => r.id === row.id)?.dialogue !== row.dialogue) throw new Error(`The Short's row ${row.id} no longer says what the episode's does`);
    for (const ext of ['webm', 'json']) cpSync(join(dirPath, 'voice', `row-${row.id}.${ext}`), join(shortDir, 'voice', `row-${row.id}.${ext}`));
    for (const line of row.files.filter((l) => l.startsWith('assets/'))) {
      const { target } = readFileRef(line);
      cpSync(join(dirPath, target), join(shortDir, target));
    }
  }
  const video = readFileSync(join(HERE, 'short', 'video.md'), 'utf8');
  cpSync(join(HERE, 'short', 'video.md'), join(shortDir, 'video.md'));
  const shortFolder = await folder.getDirectoryHandle(SHORT);
  const asDraft = shortFinal.replace('status: published', 'status: draft');
  const cutDown = await addVersion(shortFolder, { parents: [], who: 'Sam', kind: 'edit', text: asDraft.slice(0, asDraft.indexOf('## 4 <!--')).trimEnd() + '\n' }, at('2026-12-08T15:00:00Z'));
  const whole = await addVersion(shortFolder, { parents: [cutDown.id], who: 'Sam', kind: 'edit', text: asDraft }, at('2026-12-08T16:10:00Z'));
  await addVersion(shortFolder, { parents: [whole.id], who: 'Sam', kind: 'review', text: shortFinal, note: PUBLISHED, official: true, series: 'p',
    link: parseVideo(video).link, was: 'draft' }, at(parseVideo(video).published));
  await writeFile(shortFolder, 'script.md', shortFinal);
  if (!/^shape: upright$/m.test(shortFinal) || !parseVideo(video).published) throw new Error('The Short is no longer upright and published');
  await piLesson(out, top, folder, people);
  await skySeries(out, top, folder, people);
  await oldMaps(out, top, folder, people);
  // Review's extras read back as the app reads them: of the four suggestions one is accepted, one rejected and two
  // open (one a plugin's); two comments carry a frame's picture; two link to a row; two lessons are kept.
  const all = threads(await listNotes(dir));
  const suggested = all.filter((t) => t.comment.kind === 'suggestion');
  const frames = all.filter((t) => t.comment.on === 'timeline' && t.comment.files?.some((f) => /^frame [\d.]+ s into row \d+\.png$/.test(f.name)));
  const linked = all.filter((t) => /\]\(#row\/\w+\)/.test(t.comment.text ?? ''));
  const lessons = readdirSync(join(top, 'wiki', 'Lessons')).filter((n) => n.endsWith('.md'));
  if (suggested.length !== 4 || suggested.filter((t) => t.resolved).length !== 2 || !suggested.some((t) => t.comment.who.endsWith('(plugin)'))) {
    throw new Error(`Suggestions: 4 expected with 2 decided and 1 from a plugin, ${suggested.length} read with ${suggested.filter((t) => t.resolved).length} decided`);
  }
  // Five lessons: this episode's two, the photosynthesis episode's one and the sea salt script's two (BX-20).
  if (frames.length !== 2 || linked.length !== 2 || lessons.length !== 5) throw new Error(`Review's extras: ${frames.length} frames, ${linked.length} row links, ${lessons.length} lessons (2, 2 and 5 expected)`);
  for (const t of linked) {
    const id = /\(#row\/(\w+)\)/.exec(t.comment.text!)![1];
    if (!episodeRows.some((r) => r.id === id)) throw new Error(`A comment links to row ${id}, which isn't there`);
  }
  // The folder's plugins (PL-1) each name an app that is there, and the wiki's tick list of tools is in Guides.
  const plugins = readdirSync(join(top, 'plugins')).filter((n) => existsSync(join(top, 'plugins', n, 'plugin.json')));
  for (const name of plugins) {
    const about = JSON.parse(readFileSync(join(top, 'plugins', name, 'plugin.json'), 'utf8')) as { name: string; licence: string; app?: string };
    if (!about.name || !about.licence.startsWith('MIT') || !existsSync(join(top, 'plugins', name, about.app ?? 'index.html'))) throw new Error(`The plugin ${name} isn't whole`);
  }
  // Sketch (Kiva, 2026-12-19: "Yes" to having it in the example) is the file the user picked and tried (DR-1): a
  // change to it is made on purpose, with its new SHA-256 here.
  const sketch = createHash('sha256').update(readFileSync(join(top, 'plugins', 'sketch', 'sketch.html'))).digest('hex');
  if (sketch !== '32f16e496343e623c456795000b1890023115d5fb7717363304c4e00fbf4caca') throw new Error(`Sketch isn't the build that was tried: ${sketch}`);
  if (plugins.length !== 3 || !existsSync(join(top, 'wiki', 'Guides', 'Try everything.md'))) throw new Error('The plugins or the Try everything page are missing');
  everyFeature(top);
  // Every file a wiki page shows is there (the Style guide's calculator was once left out).
  for (const name of readdirSync(join(top, 'wiki')).filter((n) => n.endsWith('.md'))) {
    for (const [, shown] of readFileSync(join(top, 'wiki', name), 'utf8').matchAll(/!\[\[([^\]]+)\]\]/g)) {
      if (!existsSync(join(top, 'wiki', 'assets', shown)) && !existsSync(join(top, 'wiki', shown))) throw new Error(`${name} shows ${shown}, which isn't there`);
    }
  }
  // Every row is read, and every file a row names is there.
  const read = rows(parseScript(final));
  if (read.length !== ROWS) throw new Error(`${ROWS} rows expected, ${read.length} read`);
  sourced(read, join(top, 'wiki'));
  interview(read);
  let named = 0;
  for (const row of read) {
    for (const line of row.files.filter((l) => l.startsWith('assets/'))) {
      const { target } = readFileRef(line);
      if (!existsSync(join(dirPath, target))) throw new Error(`Row ${row.id} names ${target}, which isn't there`);
      named++;
    }
  }
  if (named < 30) throw new Error(`Only ${named} files named`);
  clipsInView(parseScript(final), dirPath);
  // Today's clip features stay in (BX-13b): a named layout with two pictures taking turns in one place, clips on top in
  // three places ordered as layers, a clip sped to fit its row, a cropped photo and a clip stitched to words (SW-1).
  for (const want of ['layout big and two small, place shares: assets/sunglint.jpg then ', 'place on top right small: ',
    'place on top at 6% 6% size 34%: ', 'layers: [', 'helene-2.jpg (edit: crop ', 'from "sun" to "ocean"',
    // BX-18b: the drawn title, loop and end card (scenes.py), two 3D captures with a camera move, one turned over
    // (splats.py), two photos saved on their sides and turned back, and clips on top sped to fit their turn.
    'assets/title.webm', 'assets/water-loop.webm (edit: fit row)', 'assets/end-card.webm', 'cloudy-earth.ply (edit: view turn 0° tilt 10° away 3.2 at 0 0 0, moving to ',
    ', upright x 90°)', 'helene-1.jpg (edit: turned left)', 'milton-through-the-window.jpg (edit: turned right)', ', fit turn) (timeline)']) {
    if (!final.includes(want)) throw new Error(`The big example no longer shows "${want}"`);
  }
  console.log(`Made ${top}: ${count(top)} files`);
});

// The π lesson (BX-21, Kiva's Go 2026-12-19: more examples, each one kind of work in depth): a maths lesson where every
// picture is made in code (pi.py: six Manim animations, two of them loops, and two pencil sketches), two speakers, four
// equations, two rows where nobody speaks, three clips on top stitched to spoken words, and a wiki page with two
// calculators. Its text is `pi/`; its History is Leo's four mornings and a send for review with two notes waiting.
async function piLesson(out: string, top: string, folder: FileSystemDirectoryHandle, people: Credit[]) {
  const piPath = join(top, PI);
  mkdirSync(piPath, { recursive: true });
  for (const sub of ['assets', 'voice']) cpSync(join(out, 'pi', sub), join(piPath, sub), { recursive: true });
  cpSync(join(HERE, 'pi', 'wiki'), join(top, 'wiki'), { recursive: true });
  const speakers = people.filter((p) => ['Leo', 'Maya'].includes(p.name)).map((p) => ({ ...p, as: p.name }));
  const final = readFileSync(join(HERE, 'pi', 'script.md'), 'utf8').replace(/^(authors: .*\n)/m, `$1credits: ${JSON.stringify(speakers.map(creditData))}\n`);
  const dir = await folder.getDirectoryHandle(PI);
  await writePlan(dir, readFileSync(join(HERE, 'pi', 'plan.md'), 'utf8'));
  const asDraft = final.replace('status: in review', 'status: draft');
  let last: Version | null = null;
  for (const save of savesBefore(asDraft, [
    { when: '2026-12-17T09:40:00Z', undo: [[' [@wiki/Pi by hand]', '']] },
    { when: '2026-12-16T16:10:00Z', cut: '# How much of it' },
    { when: '2026-12-16T15:30:00Z', undo: [['Everything else is the same sentence said another way.', 'The rest is algebra.']] },
    { when: '2026-12-15T10:20:00Z', cut: '# Use it' },
    { when: '2026-12-14T11:00:00Z', cut: '# Measure it' },
    { when: '2026-12-14T10:30:00Z' },
  ], 'π lesson')) {
    last = await addVersion(dir, { parents: last ? [last.id] : [], who: 'Leo', kind: 'edit', text: save.text }, at(save.when));
  }
  await addVersion(dir, { parents: [last!.id], who: 'Leo', kind: 'review', text: final, note: 'Sent for review',
    message: 'Maya drew everything in code, so nothing here needs a licence. Is row 9 long enough without anyone talking?', official: true, series: 'r' }, at('2026-12-17T10:00:00Z'));
  await addNote(dir, { kind: 'comment', who: 'Ana', row: 'pi9wd', field: 'on_screen', quote: 'something very close to a rectangle',
    text: 'Seven seconds is right. I needed all of it the first time through.' }, at('2026-12-17T14:10:00Z'));
  await addNote(dir, { kind: 'suggestion', who: 'Kiva', row: 'pi6sz', field: 'dialogue', quote: 'a little more than three times the way across', replace: 'a bit more than three times the way across',
    text: 'Maya says "a bit" in the row before. Same word, so it sounds like you are answering her.' }, at('2026-12-17T15:30:00Z'));
  await writeFile(dir, 'script.md', final);

  const lesson = rows(parseScript(final));
  const said = (row: Row) => row.dialogue.replace(/\s*\[@[^\]]+\]/g, '').trim();
  for (const row of lesson) {
    // Every Timeline line is one the app reads whole and writes back the same.
    if (row.timeline && changeChoices(row, () => {}) !== row.timeline) throw new Error(`The π lesson's row ${row.id}: the app writes its Timeline line differently`);
    for (const line of row.files.filter((l) => l.startsWith('assets/'))) {
      if (!existsSync(join(piPath, readFileRef(line).target))) throw new Error(`The π lesson's row ${row.id} names ${line}, which isn't there`);
    }
    const take = join(piPath, 'voice', `row-${row.id}.json`);
    if (!said(row)) {
      if (existsSync(take) || !/lasts \d+ s/.test(row.timeline)) throw new Error(`The π lesson's silent row ${row.id} needs a length and no take`);
      continue;
    }
    const heard = JSON.parse(readFileSync(take, 'utf8')) as { text: string; words?: unknown[] };
    if (heard.text !== said(row) || !heard.words?.length) throw new Error(`The π lesson's row ${row.id}: its take is of other words, or was never heard`);
  }
  const count = (has: RegExp) => (final.match(has) ?? []).length;
  const page = readFileSync(join(top, 'wiki', 'Pi by hand.md'), 'utf8');
  const shows: [string, number, number][] = [['rows', lesson.length, 12], ['speakers', new Set(lesson.map((r) => r.speaker).filter(Boolean)).size, 2],
    ['animations', readdirSync(join(piPath, 'assets')).filter((n) => n.endsWith('.webm')).length, 6], ['sketches', readdirSync(join(piPath, 'assets')).filter((n) => n.endsWith('-sketch.png')).length, 2],
    ['equations', count(/\$[^$\n]+\$/g), 4], ['loops', count(/repeats\)/g), 6], ['silent rows', count(/^Timeline: lasts \d+ s$/gm), 2],
    ['stitches to a word', count(/^Timeline: .* from "\w+" to /gm), 3], ['calculators', (page.match(/!\[\[[^\]]+\.html\]\]/g) ?? []).length, 2]];
  for (const [what, found, want] of shows) if (found !== want) throw new Error(`The π lesson: ${want} ${what} expected, ${found} found`);
  for (const [, shown] of page.matchAll(/!\[\[([^\]]+)\]\]/g)) if (!existsSync(join(top, 'wiki', shown))) throw new Error(`Pi by hand shows ${shown}, which isn't there`);
  if (!existsSync(join(top, 'wiki', 'sources', 'nasa-jpl-pi-digits.md'))) throw new Error('The π lesson cites a source that is not in the wiki');
}

// One-Minute Sky (BX-22, Kiva's Go 2026-12-19: more examples, each one kind of work in depth): a series. Five upright
// Shorts started from one template, each at a different stage: published, in review, sent back, half written and
// archived. Every picture is drawn in code (sky.py); the intro, the outro and the logo are the same three files in
// every script, as Reuse a file copies them; the first three have takes, the draft and the archived one have none.
async function skySeries(out: string, top: string, folder: FileSystemDirectoryHandle, people: Credit[]) {
  cpSync(join(HERE, 'sky', 'wiki'), join(top, 'wiki'), { recursive: true });
  const team = people.filter((p) => ['Kiva', 'Maya', 'Ana', 'Leo'].includes(p.name));
  const shared = ['assets/sky-logo.png', 'assets/sky-intro.webm', 'assets/sky-outro.webm'];
  const texts: string[] = [];
  for (const [n, name] of [SKY_TEMPLATE, ...SKY].entries()) {
    const text = readFileSync(join(HERE, 'sky', n ? String(n) : 'template', 'script.md'), 'utf8')
      .replace(/^(authors: .*\n)/m, `$1credits: ${JSON.stringify(team.map(creditData))}\n`);
    texts.push(text);
    mkdirSync(join(top, name, 'assets'), { recursive: true });
    const named = rows(parseScript(text)).flatMap((row) => row.files.filter((l) => l.startsWith('assets/')).map((l) => readFileRef(l).target));
    for (const target of new Set([...shared, ...named])) cpSync(join(out, 'sky', target), join(top, name, target));
    if (n >= 1 && n <= 3) cpSync(join(out, 'sky', String(n), 'voice'), join(top, name, 'voice'), { recursive: true });
  }
  const dirs = await Promise.all([SKY_TEMPLATE, ...SKY].map((name) => folder.getDirectoryHandle(name)));
  const as = (text: string, status: string) => text.replace(/^status: .*$/m, `status: ${status}`);
  const saves = async (dir: FileSystemDirectoryHandle, last: string, before: Parameters<typeof savesBefore>[1], what: string) => {
    let v: Version | null = null;
    for (const save of savesBefore(last, before, what)) v = await addVersion(dir, { parents: v ? [v.id] : [], who: 'Kiva', kind: 'edit', text: save.text }, at(save.when));
    return v!;
  };
  await writeFile(dirs[0], 'script.md', texts[0]);

  // 1, published: written in a morning, sent, approved by Ana the next day, out on the Friday.
  const [, blue, moon, sunset, twinkle, illusion] = texts;
  let v = await saves(dirs[1], as(blue, 'draft'), [{ when: '2026-12-08T11:00:00Z', cut: '# Outro' }, { when: '2026-12-08T10:15:00Z', cut: '# Three beats' },
    { when: '2026-12-08T09:30:00Z' }], 'sky 1');
  v = await addVersion(dirs[1], { parents: [v.id], who: 'Kiva', kind: 'review', text: as(blue, 'in review'), note: 'Sent for review',
    message: 'First one of the series. Is "scatters" a word a ten-year-old has?', official: true, series: 'r' }, at('2026-12-08T11:10:00Z'));
  const scatters = await addNote(dirs[1], { kind: 'comment', who: 'Ana', row: 'bl4sc', field: 'dialogue', quote: 'scatters',
    text: 'They have it from marbles and from spilling things. Keep it.' }, at('2026-12-09T09:20:00Z'));
  await addNote(dirs[1], { kind: 'resolve', who: 'Kiva', about: scatters.id }, at('2026-12-09T09:45:00Z'));
  v = await addVersion(dirs[1], { parents: [v.id], who: 'Ana', kind: 'review', text: as(blue, 'approved'), note: 'Approved', official: true, series: 'ap', was: 'in review' },
    at('2026-12-09T09:30:00Z'));
  const video = readFileSync(join(HERE, 'sky', '1', 'video.md'), 'utf8');
  cpSync(join(HERE, 'sky', '1', 'video.md'), join(top, SKY[0], 'video.md'));
  cpSync(join(out, 'sky', 'assets', 'blue-thumbnail.png'), join(top, SKY[0], 'assets', 'blue-thumbnail.png'));
  await addVersion(dirs[1], { parents: [v.id], who: 'Kiva', kind: 'review', text: blue, note: PUBLISHED, official: true, series: 'p', link: parseVideo(video).link, was: 'approved' },
    at(parseVideo(video).published));
  await writeFile(dirs[1], 'script.md', blue);

  // 2, in review (r1): two notes waiting, one of them answered and still open.
  v = await saves(dirs[2], as(moon, 'draft'), [{ when: '2026-12-15T10:20:00Z', undo: [['It\'s pointing at the Sun, even after the Sun has set.', 'It points at the Sun.']] },
    { when: '2026-12-14T16:00:00Z', cut: '# Outro' }, { when: '2026-12-14T15:10:00Z', cut: '## 4 <!-- id: mn4hf -->' }], 'sky 2');
  await addVersion(dirs[2], { parents: [v.id], who: 'Kiva', kind: 'review', text: moon, note: 'Sent for review',
    message: 'Row 5 is long for a Short. Tell me if it drags.', official: true, series: 'r' }, at('2026-12-15T10:30:00Z'));
  const month = await addNote(dirs[2], { kind: 'comment', who: 'Ana', row: 'mn5or', field: 'dialogue', quote: 'about once a month',
    text: 'One trip round is 27.3 days and new Moon to new Moon is 29.5. You give the right number for the phases, but "once a month" straight before it will get us letters.' },
    at('2026-12-15T14:05:00Z'));
  await addNote(dirs[2], { kind: 'reply', who: 'Kiva', about: month.id, text: 'I\'d rather take the letters than say two numbers in one breath. Leaving it unless Leo minds.' }, at('2026-12-15T16:40:00Z'));
  await addNote(dirs[2], { kind: 'suggestion', who: 'Leo', row: 'mn1hk', field: 'dialogue', quote: 'Nothing is covering it at all.', replace: 'Nothing is covering it.',
    text: 'It lands harder without "at all".' }, at('2026-12-16T08:50:00Z'));
  await writeFile(dirs[2], 'script.md', moon);

  // 3, sent back: Ana wanted a reason in row 6, not a joke. Kiva rewrote it, so its take is of the old line.
  const joke = edited(sunset, [['On Mars it goes the other way. The dust there lets blue light through more easily, so the sunsets are blue. [@nasa-mars-sunsets]',
    'On Mars it\'s the other way round: red sky, blue sunset. Mars is just backwards.']], 'sky 3');
  v = await saves(dirs[3], joke, [{ when: '2026-12-16T11:30:00Z', cut: '# Outro' }, { when: '2026-12-16T10:00:00Z', cut: '## 4 <!-- id: ss4bl -->' }], 'sky 3');
  v = await addVersion(dirs[3], { parents: [v.id], who: 'Kiva', kind: 'review', text: as(joke, 'in review'), note: 'Sent for review', official: true, series: 'r' },
    at('2026-12-16T11:40:00Z'));
  v = await addVersion(dirs[3], { parents: [v.id], who: 'Ana', kind: 'review', text: joke, note: 'Sent back to writer',
    message: 'Row 6: "Mars is just backwards" is a joke, not a reason, and someone will quote it back at us. NASA\'s Mars page says the dust lets the blue through. Say that. Row 4 is the best row in the series so far.' },
    at('2026-12-17T09:15:00Z'));
  await addVersion(dirs[3], { parents: [v.id], who: 'Kiva', kind: 'edit', text: sunset }, at('2026-12-18T10:05:00Z'));
  await writeFile(dirs[3], 'script.md', sunset);

  // 4, a draft half written: three rows done, one a note to self with a picture still to find, two as the template left them.
  await saves(dirs[4], twinkle, [{ when: '2026-12-19T09:50:00Z', undo: [['Planets don\'t twinkle, or hardly. Why? Ana says it\'s because a planet is a tiny disc and a star is a point. Find a page that says so before writing this line.',
    'What happens because of it.']] }, { when: '2026-12-18T15:30:00Z' }], 'sky 4');
  await addNote(dirs[4], { kind: 'flag', who: 'Kiva', row: 'tw4pl', text: 'Needs a source' }, at('2026-12-19T09:52:00Z'));
  await writeFile(dirs[4], 'script.md', twinkle);

  // 5, archived as a draft: written, never recorded, put away with the reason in a comment.
  v = await saves(dirs[5], as(illusion, 'draft'), [{ when: '2026-12-13T11:20:00Z', cut: '# Outro' }, { when: '2026-12-12T14:00:00Z', cut: '# Three beats' }], 'sky 5');
  await addNote(dirs[5], { kind: 'comment', who: 'Kiva', row: 'mi5br', field: 'dialogue', quote: 'there is still no explanation that everyone accepts',
    text: 'Putting this one away. The honest ending is "nobody knows", and a minute isn\'t long enough to make that feel like an answer. It could be a ten-minute episode.' },
    at('2026-12-16T15:55:00Z'));
  await addVersion(dirs[5], { parents: [v.id], who: 'Kiva', kind: 'review', text: illusion, note: ARCHIVED, was: 'draft' }, at('2026-12-16T16:00:00Z'));
  await writeFile(dirs[5], 'script.md', illusion);

  // What the series must keep showing.
  const said = (row: Row) => row.dialogue.replace(/\s*\[@[^\]]+\]/g, '').trim();
  const want = ['draft', 'published', 'in review', 'draft', 'draft', 'archived'];
  let takes = 0, outdated = 0, onTop = 0;
  for (const [n, name] of [SKY_TEMPLATE, ...SKY].entries()) {
    const script = parseScript(readFileSync(join(top, name, 'script.md'), 'utf8'));
    const text = texts[n];
    if (!new RegExp(`^status: ${want[n]}$`, 'm').test(text) || !/^shape: upright$/m.test(text)) throw new Error(`${name}: ${want[n]} and upright expected`);
    if (rows(script).length !== 6) throw new Error(`${name}: 6 rows expected, as the template has`);
    for (const file of shared) if (!existsSync(join(top, name, file))) throw new Error(`${name} lacks ${file}, which every script of the series has`);
    for (const row of rows(script)) {
      if (row.timeline && changeChoices(row, () => {}) !== row.timeline) throw new Error(`${name}, row ${row.id}: the app writes its Timeline line differently`);
      onTop += (row.timeline.match(/place on top/g) ?? []).length;
      for (const line of row.files.filter((l) => l.startsWith('assets/'))) {
        if (!existsSync(join(top, name, readFileRef(line).target))) throw new Error(`${name}, row ${row.id} names ${line}, which isn't there`);
      }
      for (const [, key] of (row.dialogue + row.files.join(' ')).matchAll(/\[@([^\]]+)\]/g)) {
        if (!existsSync(join(top, 'wiki', 'sources', `${key}.md`))) throw new Error(`${name}, row ${row.id} cites ${key}, which isn't in the wiki`);
      }
      const take = join(top, name, 'voice', `row-${row.id}.json`);
      if (n < 1 || n > 3 || !said(row)) {
        if (existsSync(take)) throw new Error(`${name}, row ${row.id} has a take it shouldn't`);
        continue;
      }
      const heard = JSON.parse(readFileSync(take, 'utf8')) as { text: string; words?: unknown[] };
      if (!heard.words?.length) throw new Error(`${name}, row ${row.id}: its take was never heard`);
      takes++;
      if (heard.text !== said(row)) outdated++;
      // A stitch names a word as Whisper heard it ("day side" came back as "dayside").
      for (const [, word] of row.timeline.matchAll(/(?:from|to) "([^"]+)"/g)) {
        if (!(heard.words as [string][]).some(([w]) => w.toLowerCase().replace(/[^\w']/g, '') === word.toLowerCase())) throw new Error(`${name}, row ${row.id} stitches to "${word}", which its take doesn't say`);
      }
    }
  }
  // Fifteen takes (five spoken rows in each of three), one of them of a line since rewritten; a logo in a corner of
  // every spoken row that is written, and one more clip on top in each of the first three.
  if (takes !== 15 || outdated !== 1 || onTop < 26) throw new Error(`One-Minute Sky: ${takes} takes, ${outdated} outdated, ${onTop} clips on top (15, 1 and 26 expected)`);
  if (!parseVideo(video).published || !existsSync(join(top, SKY[0], parseVideo(video).thumbnail ?? ''))) throw new Error('Sky 1 is no longer published with a thumbnail');
}

// The old maps episode (BX-23, Kiva's Go 2026-12-19: more examples, each one kind of work in depth): a film made of
// documents. Twelve world maps from 1325 to 1840 as thirteen scans, every picture credited to its Library of Congress
// record and every date cited to it; crops, two maps turned upside down (one edit copied to the other), a scan
// replaced by a sharper one, three collages, two pictures in a corner, a PDF, a Word file and three links. It is
// approved: Ana's fact check cut a claim no record backs, and the History keeps that.
async function oldMaps(out: string, top: string, folder: FileSystemDirectoryHandle, people: Credit[]) {
  const mapsPath = join(top, MAPS);
  mkdirSync(mapsPath, { recursive: true });
  for (const sub of ['assets', 'voice']) cpSync(join(out, 'maps', sub), join(mapsPath, sub), { recursive: true });
  cpSync(join(HERE, 'maps', 'wiki'), join(top, 'wiki'), { recursive: true });
  const team = people.filter((p) => ['Kiva', 'Ana'].includes(p.name));
  const final = readFileSync(join(HERE, 'maps', 'script.md'), 'utf8').replace(/^(authors: .*\n)/m, `$1credits: ${JSON.stringify(team.map(creditData))}\n`);
  const dir = await folder.getDirectoryHandle(MAPS);
  await writePlan(dir, readFileSync(join(HERE, 'maps', 'plan.md'), 'utf8'));
  const as = (text: string, status: string) => text.replace(/^status: .*$/m, `status: ${status}`);
  // Read backwards from the script as approved: before Ana's check row 12 credited people the record doesn't name,
  // and before that every row used the first, small scan of the 1507 map.
  const checked = as(final, 'draft');
  const claimed = edited(checked, [['Matteo Ricci\'s map of 1602 was the first in Chinese to show the Americas.',
    'In 1602 Matteo Ricci and his Chinese colleagues printed the first map in Chinese to show the Americas.']], 'old maps');
  const small = claimed.replaceAll('assets/waldseemuller-1507.jpg', 'assets/waldseemuller-1507-small.jpg');
  let v: Version | null = null;
  for (const save of savesBefore(small, [{ when: '2026-12-12T15:00:00Z', cut: '# The answer' }, { when: '2026-12-12T11:00:00Z', cut: '# Copies of copies' },
    { when: '2026-12-11T16:00:00Z', cut: '# Meanwhile' }, { when: '2026-12-11T10:00:00Z', cut: '# Ptolemy' }, { when: '2026-12-10T14:00:00Z' }], 'old maps')) {
    v = await addVersion(dir, { parents: v ? [v.id] : [], who: 'Kiva', kind: 'edit', text: save.text }, at(save.when));
  }
  v = await addVersion(dir, { parents: [v!.id], who: 'Kiva', kind: 'edit', text: claimed }, at('2026-12-13T09:20:00Z'));
  v = await addVersion(dir, { parents: [v.id], who: 'Kiva', kind: 'review', text: as(claimed, 'in review'), note: 'Sent for review',
    message: 'Ana: every date and every "first" should be in that map\'s record. Tell me where one isn\'t.', official: true, series: 'r' }, at('2026-12-13T09:30:00Z'));
  const colleagues = await addNote(dir, { kind: 'comment', who: 'Ana', row: 'mp12r', field: 'dialogue', quote: 'and his Chinese colleagues',
    text: 'True as far as I know, but the record names only Ricci and it is the one source we cite for this map. Cut it or bring a second source.' }, at('2026-12-14T10:05:00Z'));
  const habit = await addNote(dir, { kind: 'comment', who: 'Ana', row: 'mp9ds', field: 'dialogue', quote: 'North at the top is a habit we picked up.',
    text: 'This sentence is ours, not the record\'s. I\'m fine with it as the narrator talking. Flagging it so nobody thinks it\'s cited.' }, at('2026-12-14T10:12:00Z'));
  v = await addVersion(dir, { parents: [v.id], who: 'Kiva', kind: 'edit', text: checked }, at('2026-12-14T14:20:00Z'));
  await addNote(dir, { kind: 'reply', who: 'Kiva', about: colleagues.id, text: 'Cut. One record per map was the rule, and I broke it.' }, at('2026-12-14T14:21:00Z'));
  await addNote(dir, { kind: 'resolve', who: 'Kiva', about: colleagues.id }, at('2026-12-14T14:21:30Z'));
  await addNote(dir, { kind: 'reply', who: 'Kiva', about: habit.id, text: 'Keeping it, and I moved the citation in front of it so it reads as mine.' }, at('2026-12-14T14:25:00Z'));
  await addNote(dir, { kind: 'resolve', who: 'Ana', about: habit.id }, at('2026-12-15T09:02:00Z'));
  v = await addVersion(dir, { parents: [v.id], who: 'Kiva', kind: 'review', text: as(final, 'in review'), note: 'Sent for review',
    message: 'Row 12 cut back to what the record says. Takes re-recorded.', official: true, series: 'r' }, at('2026-12-14T15:30:00Z'));
  await addVersion(dir, { parents: [v.id], who: 'Ana', kind: 'review', text: final, note: 'Approved', official: true, series: 'ap', was: 'in review' }, at('2026-12-15T09:05:00Z'));
  await writeFile(dir, 'script.md', final);

  const episode = rows(parseScript(final));
  const said = (row: Row) => row.dialogue.replace(/\s*\[@[^\]]+\]/g, '').trim();
  const pictures = new Set<string>();
  for (const row of episode) {
    if (row.timeline && changeChoices(row, () => {}) !== row.timeline) throw new Error(`Old maps, row ${row.id}: the app writes its Timeline line "${changeChoices(row, () => {})}"`);
    for (const line of row.files.filter((l) => l.startsWith('assets/'))) {
      const { target } = readFileRef(line);
      if (!existsSync(join(mapsPath, target))) throw new Error(`Old maps, row ${row.id} names ${target}, which isn't there`);
      if (!target.endsWith('.jpg')) continue;
      pictures.add(target);
      // Every picture is credited to its record.
      if (!/\[@loc-[\w-]+\]/.test(line)) throw new Error(`Old maps, row ${row.id}: ${target} has no credit`);
    }
    for (const [, key] of (row.dialogue + ' ' + row.files.join(' ')).matchAll(/\[@([^\]]+)\]/g)) {
      if (!existsSync(join(top, 'wiki', 'sources', `${key}.md`))) throw new Error(`Old maps, row ${row.id} cites ${key}, which isn't in the wiki`);
    }
    // Every date said is cited.
    if (/\b1[0-9]{3}\b/.test(said(row)) && !/\[@loc-/.test(row.dialogue)) throw new Error(`Old maps, row ${row.id} says a year and cites nothing`);
    const heard = JSON.parse(readFileSync(join(mapsPath, 'voice', `row-${row.id}.json`), 'utf8')) as { text: string; words?: [string][] };
    if (heard.text !== said(row) || !heard.words?.length) throw new Error(`Old maps, row ${row.id}: its take is of other words, or was never heard`);
    for (const [, word] of row.timeline.matchAll(/(?:from|to|at) "([^"]+)"/g)) {
      if (!heard.words.some(([w]) => w.toLowerCase().replace(/[^\w']/g, '') === word.toLowerCase())) throw new Error(`Old maps, row ${row.id} names the word "${word}", which its take doesn't say`);
    }
  }
  const count = (has: RegExp) => (final.match(has) ?? []).length;
  const turn = 'turned upside down, crop 3% 5% 94% 90%';
  const shows: [string, number, number][] = [['rows', episode.length, 16], ['scans', pictures.size, 13], ['crops', count(/\(edit: [^)]*crop /g), 7],
    ['pictures turned with one edit', final.split(turn).length - 1, 2], ['collages', count(/^Timeline: (layout [\w ]+, )?place shares: .*, place shares: /gm), 3], ['pictures in a corner', count(/place on top/g), 2],
    ['documents', count(/^- assets\/[\w-]+\.(pdf|docx)$/gm), 2], ['links', count(/^- \[[^\]]+\]\(https:\/\/www\.loc\.gov\/item\/\w+\/\)$/gm), 3],
    ['sources', readdirSync(join(HERE, 'maps', 'wiki', 'sources')).length, 12]];
  for (const [what, found, want] of shows) if (found !== want) throw new Error(`Old maps: ${want} ${what} expected, ${found} found`);
  // The scan that was replaced is still in the folder, as Replace leaves it, and the History still names it.
  if (!existsSync(join(mapsPath, 'assets', 'waldseemuller-1507-small.jpg')) || final.includes('-small.jpg') || !small.includes('-small.jpg')) throw new Error('Old maps: the replaced scan is gone');
  if (!/^status: approved$/m.test(final)) throw new Error('Old maps is no longer approved');
}

// Every row shows its own pictures (Kiva, 2026-12-10: clips running on "under next" hid most rows): no clip covers
// a whole row or a hold, and only row 10's runs on, by at most RUN_ON s; row 12's is cut and row 20 waits, so all three
// SB-20 choices are in. And no clip stops before its turn ends (BX-8, Kiva: clips "too short for their speaking time"
// looked like a freeze), except ENDS_EARLY's, which shows it once. The takes play whole: they have no measure, so the app doesn't crop them (lib/cleanup.md).
const RUN_ON = 3;
const RUNS_ON = 'wc10j';
const FROZEN = 0.1; // a clip ending this much before its turn ends shows a still picture
// The one clip that ends before its line on purpose (Kiva, 2026-12-10: "only do that once to show it off"): row 5's waves.
const ENDS_EARLY = 'wc5ee';
function clipsInView(script: Script, dirPath: string) {
  const seconds = new Map<string, number>();
  // A browser can't play the ProRes .mov, so the app never knows its length: it stops at its row's end.
  const clip = (path: string) => {
    if (!/\.(mp4|webm)$/i.test(path)) return undefined;
    if (!seconds.has(path)) seconds.set(path, Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(dirPath, path)]).toString()));
    return seconds.get(path);
  };
  // A row with nothing said has no take: it lasts what its Timeline line says (`lasts 4 s`), or the app's 3 s.
  const take = (row: { id: string; timeline?: string }) => {
    const file = join(dirPath, 'voice', `row-${row.id}.json`);
    if (existsSync(file)) return { seconds: JSON.parse(readFileSync(file, 'utf8')).seconds as number, take: true };
    return { seconds: Number(/lasts (\d+(?:\.\d+)?) s/.exec(row.timeline ?? '')?.[1] ?? 3), take: false };
  };
  const timeline = (id: string) => rows(script).find((r) => r.id === id)?.timeline ?? '';
  const { blocks } = layout(script, take, clip);
  for (const b of blocks) {
    if (!b.covered) continue;
    if (b.covered.from !== RUNS_ON || b.covered.seconds > RUN_ON || b.covered.seconds >= b.seconds - 0.001) {
      throw new Error(`${b.id} is hidden for ${b.covered.seconds.toFixed(1)} s by ${b.covered.from}'s clip: trim it (edit: to …)`);
    }
  }
  let early = false;
  for (const b of blocks) {
    if (b.kind !== 'row') continue;
    const row = rows(script).find((r) => r.id === b.id)!;
    for (const shot of b.shots) {
      const seconds = editedClip(row, shot.path, clip);
      if (seconds === undefined || seconds >= shot.seconds - FROZEN) continue;
      // A clip that repeats (AS-21) is shorter than its turn on purpose: it plays again, it doesn't stand still.
      if (row.files.some((l) => l.includes(shot.path) && /\(edit: [^)]*repeats/.test(l))) continue;
      if (b.id === ENDS_EARLY) early = true;
      else throw new Error(`${b.id}'s ${shot.path} plays ${seconds.toFixed(2)} s of its ${shot.seconds.toFixed(2)} s, then stands still: lengthen or slow it`);
    }
  }
  if (!early) throw new Error(`${ENDS_EARLY}'s clip no longer ends before its line: the example shows that once`);
  const how = new Set<Clip>(clipBars(blocks, timeline, (path) => clip(path)).map((bar) => bar.how));
  for (const want of ['runs', 'waits', 'stops'] as const) if (!how.has(want)) throw new Error(`No clip ${want} any more`);
}

// "Ask an expert" (Kiva, 2026-12-18: "an interview within the piece with an expert"; "whenever we show one of
// something that can have multiple we should have more"): Ana asks two experts, each speaking under their own name,
// and each expert's row has two clips on top at once.
function interview(read: ReturnType<typeof rows>) {
  const speakers = new Set(read.map((row) => row.speaker).filter(Boolean));
  for (const who of ['Ana', 'Rhea', 'Owen']) if (!speakers.has(who)) throw new Error(`No row is ${who}'s any more`);
  for (const id of ['wcx3c', 'wcx4d']) {
    const on = (read.find((row) => row.id === id)?.timeline ?? '').match(/place on top/g)?.length ?? 0;
    if (on < 2) throw new Error(`${id} has ${on} clips on top: the interview shows two at once`);
  }
}

// Sourced (BX-18, Kiva 2026-12-19: "I don't see enough citations"): every figure said or shown is cited, every source
// cited is in the wiki with a link and the words that back it, and the pictures carry their credits. Row 8 is the one
// left without on purpose: its "Needs a source" flag shows what an uncited row looks like.
const CITES = 24;
const CREDITS = 13;
function sourced(read: ReturnType<typeof rows>, wiki: string) {
  const tags = (text: string) => [...text.matchAll(/\[@([^\]\n]+)\]/g)].map((m) => m[1]);
  const said = read.flatMap((row) => tags(`${row.dialogue}\n${row.onScreen}`));
  const credits = read.flatMap((row) => row.files.flatMap(tags));
  if (said.length < CITES) throw new Error(`Only ${said.length} citations in the words: ${CITES} expected`);
  if (credits.length < CREDITS) throw new Error(`Only ${credits.length} picture credits: ${CREDITS} expected`);
  for (const key of new Set([...said, ...credits])) {
    if (key.startsWith('wiki/')) {
      if (!existsSync(join(wiki, `${key.slice(5)}.md`))) throw new Error(`[@${key}] names a wiki page that isn't there`);
      continue;
    }
    const file = join(wiki, 'sources', `${key}.md`);
    if (!existsSync(file)) throw new Error(`[@${key}] names a source that isn't in wiki/sources`);
    const text = readFileSync(file, 'utf8');
    if (!/^link: https:\/\//m.test(text)) throw new Error(`The source ${key} has no link`);
  }
  // A figure in the dialogue (a number, or a share in words) sits in a row that cites something.
  for (const row of read) {
    const figure = /\d|percent|tenth|third|million|billion|thousand/.test(row.dialogue.replace(/\[@[^\]]+\]/g, ''));
    if (figure && !tags(`${row.dialogue}\n${row.onScreen}`).length) throw new Error(`Row ${row.id} says a figure and cites nothing`);
  }
}

// The first version of a branch (its "Split off").
async function splitVersion(dir: FileSystemDirectoryHandle, branch: string): Promise<Version> {
  return (await listVersions(dir)).find((v) => v.kind === 'split' && v.branch === branch)!;
}

function count(path: string): number {
  return readdirSync(path).reduce((n, name) => n + (statSync(join(path, name)).isDirectory() ? count(join(path, name)) : 1), 0);
}

// Every entry of docs/features.md has its place (BX-18d, features.ts): in the example's content, as often as its proof
// asks; as a bold line on the wiki's "Try everything" page; or named as the website's own.
function everyFeature(top: string) {
  const names = featureNames(readFileSync(join(HERE, '..', '..', 'docs', 'features.md'), 'utf8'));
  const unplaced = names.filter((n) => !PLACES[n]);
  const gone = Object.keys(PLACES).filter((n) => !names.includes(n));
  if (unplaced.length) throw new Error(`docs/features.md has entries the big example gives no place (scripts/bigexample/features.ts): ${unplaced.join(', ')}`);
  if (gone.length) throw new Error(`scripts/bigexample/features.ts names features docs/features.md no longer has: ${gone.join(', ')}`);
  const comments = join(top, SCRIPT, '.studio', 'comments');
  const texts: Record<string, string> = {
    script: readFileSync(join(top, SCRIPT, 'script.md'), 'utf8'),
    short: readFileSync(join(top, SHORT, 'script.md'), 'utf8'),
    comments: (readdirSync(comments, { recursive: true }) as string[]).filter((n) => n.endsWith('.json')).map((n) => readFileSync(join(comments, n), 'utf8')).join('\n'),
  };
  const tools = readFileSync(join(top, 'wiki', 'Guides', 'Try everything.md'), 'utf8');
  const short: string[] = [];
  for (const [name, place] of Object.entries(PLACES)) {
    if (place.where === 'tool' && !tools.includes(`**${name}**`)) short.push(`${name}: no line on "Try everything"`);
    if (place.where !== 'example') continue;
    for (const proof of place.shows) {
      const found = proof.in.startsWith('files:')
        ? (existsSync(join(top, proof.in.slice(6))) ? readdirSync(join(top, proof.in.slice(6))).filter((n) => proof.has.test(n)).length : 0)
        : (texts[proof.in].match(proof.has) ?? []).length;
      if (found < proof.times) short.push(`${name}: ${proof.has} found ${found} times in ${proof.in}, ${proof.times} expected`);
    }
  }
  if (short.length) throw new Error(`The big example no longer shows every feature:\n${short.join('\n')}`);
}
