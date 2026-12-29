// The drive is back (LF-2c, docs/local-folder.md): what was changed on this computer meanwhile (lib/journal.ts) goes
// to the team's folder. A script's text is combined row by row, as any save; records are copied; nothing a teammate
// wrote is replaced. Cut short, it is all sent again: each step leaves what is already there.

import { awayFolder, isChange, workOf } from './awayfolder';
import { currentText } from './currenttext';
import { diff, fold } from './changes';
import { subpath } from './dirs';
import { patiently, writeText } from './files';
import { edited, editsOf, noteWritten, type Journal } from './journal';
import { sentFrom, SHARED, skipped, type Kept } from './mirror';
import { renameInRows } from './naming';
import { announce, follow } from './news';
import { combinePlans, readPlan, writePlan } from './planning';
import { parseVideo, readVideo } from './published';
import { freeName } from './folder';
import { listing, readFile, readText } from './read';
import { Saving, backupKey, unsentKey, type Backup } from './saving.svelte';
import { parseVersion, writeScript } from './script';
import { sendVideo } from './videokept';

type Dir = FileSystemDirectoryHandle;
type Home = { kept: Dir; list: (script: string) => Promise<Kept | null> };

/** `edits`: how many rows, comments, takes and pages went. `ask`: the branch ('' for script.md) in which someone changed
 * the same place meanwhile: its text waits in this browser and is asked about when it is next opened. */
type Sent = { script: string; edits: number; ask: string | null };
// What is being sent. `beat` is called at each step: it throws once the sending was given up on (a drive that hangs),
// so what it was waiting for does nothing more when it comes at last. `longer`: ms the next step may take besides.
type Job = { team: Dir; kept: Dir; me: string; beat: (longer?: number) => void };
/** `was`: its name here. `failed`: why it couldn't be sent; its edits stay noted, for the next time. */
export type Result = Sent & { was: string; failed?: unknown };

/** Sends every script's edits to `team`. Throws when the drive goes again; what wasn't sent stays noted. */
export async function sendBack(team: Dir, home: Home, copies: Dir | null, me: string, beat: Job['beat'] = () => {}): Promise<Result[]> {
  const job: Job = { team, kept: home.kept, me, beat };
  const here = awayFolder(team.name, home.kept, copies, home.list);
  const sent: Result[] = [];
  for (const was of await edited(home.kept)) {
    try {
      const edits = (await editsOf(home.kept, was))!;
      const one = was === SHARED ? await sendShared(here, edits, job) : await sendScript(here, was, edits, await home.list(was), job);
      beat();
      await sentFrom(team, home.kept, was, one.script);
      sent.push({ ...one, was });
    } catch (failed) {
      beat();
      await names(team); // the drive itself is away: that is for the caller
      sent.push({ script: was, was, edits: 0, ask: null, failed });
    }
  }
  return sent;
}

const names = async (dir: Dir) => new Set((await listing(dir)).map((entry) => entry.name)); // throws when the drive is away
const split = (key: string): [string[], string] => ((parts) => [parts.slice(0, -1), parts.at(-1)!])(key.split('/'));
const fileAt = async (dir: Dir, key: string): Promise<File> => readFile(await subpath(dir, split(key)[0]), split(key)[1]);

// The name `name` goes by there: Windows takes "Leaf" and "leaf" for one.
const sameName = (there: Iterable<string>, name: string) => [...there].find((other) => other.toLowerCase() === name.toLowerCase());
// The file here, null when it isn't: noted just before a write that never came, or a big one with no copy.
const mineAt = (dir: Dir, key: string): Promise<File | null> => fileAt(dir, key).catch((e) => {
  if ((e as DOMException).name === 'NotFoundError') return null;
  throw e;
});

// A file that is this person's alone: a `.studio/` record, written once under a name of its own, or part of a script
// not there yet. One there already that differs was cut short as it was sent.
async function copy(from: Dir, to: Dir, key: string, { beat }: Job): Promise<void> {
  const file = await mineAt(from, key);
  if (!file) return;
  const [folders, name] = split(key);
  const at = await subpath(to, folders, true);
  if ((await names(at)).has(name) && (await sameBytes(file, await readFile(at, name), beat))) return;
  await sendFile(at, name, file, beat);
}

async function sendShared(from: Dir, edits: Journal, job: Job): Promise<Sent> {
  for (const key of edits.files) await copy(from, job.team, key, job);
  return { script: SHARED, edits: 0, ask: null };
}

async function sendScript(here: Dir, script: string, edits: Journal, list: Kept | null, job: Job): Promise<Sent> {
  const { team } = job;
  if (!(await names(here)).has(script)) return { script, edits: 0, ask: null }; // sent, and cut short as it was let go of
  const from = await here.getDirectoryHandle(script);
  const theirs = sameName(await names(team), script);
  const there = theirs ? await team.getDirectoryHandle(theirs) : null;
  // Made here, or removed from the team's folder meanwhile: all of it goes, so nothing written here is lost.
  if (!list || !there || !(await names(there)).has('script.md')) return sendWhole(from, script, job);
  follow(team, there); // its writes leave a note for the others
  const renamed: [string, string][] = [];
  let count = 0;
  for (const key of edits.files) {
    const path = key.split('/');
    if (isChange(path) || path.at(-1)!.endsWith('.crswap') || key in edits.base) continue; // the texts come last
    if (path[0] === '.studio') {
      if (path.at(-1) === 'script.md') await sendBranch(from, there, script, key, job);
      else await copy(from, there, key, job);
      if (path[1] === 'comments') count++;
    } else if (path[0] !== 'voice') {
      const got = await putFile(from, there, key, job);
      if (got !== key) renamed.push([key, got]);
    }
  }
  count += await sendTakes(from, there, edits, list, job);
  if ('plan.md' in edits.base) {
    const now = await readPlan(there);
    const plan = combinePlans(edits.base['plan.md'], await readPlan(from), now);
    if (plan !== now) (await writePlan(there, plan), count++);
  }
  if ('video.md' in edits.base) { // from before its page was locked in an outage (KP-119)
    const mine = await readVideo(from);
    const thumbnail = renamed.find(([was]) => was === mine.thumbnail)?.[1] ?? mine.thumbnail;
    await sendVideo(there, team.name, theirs!, { base: parseVideo(edits.base['video.md']), mine: { ...mine, thumbnail } });
    count++;
  }
  job.beat();
  let ask: string | null = null;
  for (const [key, base] of Object.entries(edits.base)) {
    if (split(key)[1] !== 'script.md') continue;
    const text = await sendText(theirs!, script, from, there, key, base, renamed, job);
    count += text.rows;
    ask ??= text.ask;
  }
  await announce(there, 'change'); // records alone leave no note of their own
  return { script: theirs!, edits: count, ask };
}

// Asked by listing, which fails when the drive is away: a look-up by name would then say "not there".
async function isThere(dir: Dir, key: string): Promise<boolean> {
  let at = dir;
  for (const part of split(key)[0]) {
    if (!(await names(at)).has(part)) return false;
    at = await at.getDirectoryHandle(part);
  }
  return (await names(at)).has(split(key)[1]);
}

// The whole script, under a free name when the team has another of that name. script.md goes last: until it is in, a
// folder of that name is this one, begun before.
async function sendWhole(from: Dir, script: string, job: Job): Promise<Sent> {
  const { team, beat } = job;
  const text = await currentText(from);
  const taken = await names(team);
  let name = script;
  for (let n = 2; sameName(taken, name); name = `${script} ${n++}`) {
    const dir = await team.getDirectoryHandle((name = sameName(taken, name)!));
    if (!(await names(dir)).has('script.md')) break;
    if ((await readText(dir, 'script.md')) === text) return { script: name, edits: 0, ask: null }; // sent before
  }
  const to = await team.getDirectoryHandle(name, { create: true });
  follow(team, to);
  const walk = async (dir: Dir, at: string[]): Promise<void> => {
    for (const entry of await listing(dir)) {
      const path = [...at, entry.name];
      if (skipped(path) || path.join('/') === 'script.md') continue;
      if (entry.kind === 'directory') await walk(entry as Dir, path);
      else if (isChange(path)) continue; // in the text sent
      else if (entry.name === 'script.md') await sendBranch(from, to, script, path.join('/'), job, true);
      else await copy(from, to, path.join('/'), job);
    }
  };
  await walk(from, []);
  beat();
  await writeText(to, 'script.md', text);
  await announce(to, 'script');
  // Typing not saved yet goes along to the new name.
  const typed = localStorage.getItem(backupKey(team, [script], ''));
  if (typed && name !== script) (localStorage.setItem(backupKey(team, [name], ''), typed), localStorage.removeItem(backupKey(team, [script], '')));
  return { script: name, edits: parseVersion(text).blocks.filter((b) => b.type === 'row').length, ask: null };
}

// A branch split off here: its text, with the saves its script.md doesn't hold yet. Once it is there it is a text like
// any other (`base`), should the drive go before everything is sent and more be written here.
async function sendBranch(from: Dir, to: Dir, script: string, key: string, { kept, beat }: Job, whole = false): Promise<void> {
  const [folders, name] = split(key);
  if (!whole && key in ((await editsOf(kept, script))?.base ?? {})) return;
  const text = await currentText(await subpath(from, folders));
  const at = await subpath(to, folders, true);
  if (!(await names(at)).has(name) || (await readText(at, name)) !== text) {
    beat();
    await writeText(at, name, text);
  }
  await noteWritten(kept, script, '', { [key]: text });
}

// A picture, video or other file added here: under its own name, or the next free one when a teammate used it for
// another file meanwhile. Returns the path it has there.
async function putFile(from: Dir, to: Dir, key: string, { beat }: Job): Promise<string> {
  const file = await mineAt(from, key);
  if (!file) return key;
  const [folders, own] = split(key);
  const at = await subpath(to, folders, true);
  const there = new Map([...(await names(at))].map((name) => [name.toLowerCase(), name]));
  let sent = false;
  const name = await freeName(own, async (tried) => {
    const other = there.get(tried.toLowerCase());
    if (!other) return false;
    const found = await readFile(at, other);
    // Empty, and nobody is writing it (the browser's unfinished .crswap beside it): cut short on its way, so it is free.
    const writing = [...there.keys()].some((name) => name.startsWith(`${tried.toLowerCase()}.`) && name.endsWith('.crswap'));
    if (!found.size && file.size && !writing) return false;
    return !(sent = await sameBytes(file, found, beat));
  });
  const as = there.get(name.toLowerCase()) ?? name;
  if (!sent) await sendFile(at, as, file, beat);
  return [...folders, as].join('/');
}

// Written in pieces, each one a sign that the drive answers: a big video takes longer than a drive that hangs is given.
async function sendFile(at: Dir, name: string, file: File, beat: Job['beat']): Promise<void> {
  await patiently(async () => {
    beat();
    const writable = await (await at.getFileHandle(name, { create: true })).createWritable();
    const began = Date.now();
    try {
      for (let from = 0; from < file.size; from += PIECE) {
        await writable.write(file.slice(from, from + PIECE));
        beat();
      }
      beat(2 * (Date.now() - began)); // the browser checks the whole file before it puts it in place, with no word meanwhile
      await writable.close();
    } catch (e) {
      await writable.abort().catch(() => {});
      throw e;
    }
  });
  beat();
}

const PIECE = 4 * 1024 * 1024;
async function sameBytes(a: File, b: File, beat: Job['beat']): Promise<boolean> {
  if (a.size !== b.size) return false;
  for (let at = 0; at < a.size; at += PIECE) {
    const [x, y] = await Promise.all([a, b].map(async (file) => new Uint8Array(await file.slice(at, at + PIECE).arrayBuffer())));
    if (x.some((byte, i) => byte !== y[i])) return false;
    beat();
  }
  return true;
}

// Takes: the newest recording of a row stays, whoever made it, as when two people record it with the drive up.
async function sendTakes(from: Dir, to: Dir, edits: Journal, list: Kept, { beat }: Job): Promise<number> {
  const jsons = (keys: string[]) => keys.filter((key) => /^voice\/[^/]+\.json$/.test(key));
  let count = 0;
  // Null when there is no take, or its note was cut short as it was sent.
  const madeAt = async (file: File | null): Promise<number | null> => {
    try {
      return file && (Number(JSON.parse(await file.text()).at) || 0);
    } catch (e) {
      if (e instanceof SyntaxError) return null;
      throw e;
    }
  };
  const theirNote = async (key: string) => {
    const at = await subpath(to, ['voice'], true);
    return (await names(at)).has(split(key)[1]) ? fileAt(to, key) : null;
  };
  for (const key of jsons(edits.files)) {
    const sound = key.replace(/json$/, 'webm');
    const [mine, theirs] = [await madeAt(await mineAt(from, key)), await madeAt(await theirNote(key))];
    // Only its note changed here (its level, its words) and the take itself is another one now, or gone.
    if (mine === null || (theirs ?? 0) > mine || (theirs !== mine && !edits.files.includes(sound))) continue;
    const at = await subpath(to, ['voice'], true);
    for (const part of [sound, key]) {
      if (!edits.files.includes(part)) continue;
      const file = await mineAt(from, part);
      if (file) await sendFile(at, split(part)[1], file, beat);
    }
    count++;
  }
  for (const key of jsons(edits.gone)) {
    const file = await theirNote(key);
    if (!file || `${file.lastModified}-${file.size}` !== list.files[key]) continue; // recorded again there meanwhile: it stays
    beat();
    const at = await subpath(to, ['voice']);
    for (const part of [split(key)[1], split(key)[1].replace(/json$/, 'webm')]) await at.removeEntry(part).catch(() => {});
    count++;
  }
  return count;
}

// A script's or a branch's text goes the way typing left unsaved does (lib/saving.svelte.ts): kept in this browser
// with what it was typed on, folded in as the script opens, and saved as this person's change with its History entry.
// Someone changed the same place: it stays in the browser, and opening the script asks whose to keep.
async function sendText(theirs: string, script: string, from: Dir, to: Dir, key: string, base: string, renamed: [string, string][],
  { team, me, beat }: Job): Promise<{ rows: number; ask: string | null }> {
  const work = workOf(key.split('/'));
  const branch = work[2] ?? '';
  let mine = await currentText(await subpath(from, work));
  if (renamed.length) {
    const parsed = parseVersion(mine);
    for (const [was, now] of renamed) renameInRows(parsed, was, now);
    mine = writeScript(parsed);
  }
  const kept = unsentKey(team, [theirs], branch);
  const before: Backup | null = JSON.parse(localStorage.getItem(kept) ?? 'null');
  // Typed last, and not saved here yet: now, or as a try to send that failed found it (its own key is gone by then).
  const saved = mine;
  if (before?.typed?.on === base) mine = withEdits(mine, before.typed.base, before.typed.text);
  const typedKey = backupKey(team, [script], branch);
  const typed: Backup | null = JSON.parse(localStorage.getItem(typedKey) ?? 'null');
  if (typed) mine = withEdits(mine, typed.base, typed.text);
  const delta = diff(base, mine);
  if (!delta) {
    if (before?.base === base) localStorage.removeItem(kept); // all taken back since
    return { rows: 0, ask: null };
  }
  const rows = Object.keys(delta.rows).length || 1;
  if (branch && !(await isThere(to, key))) {
    beat();
    await writeText(await subpath(to, work, true), 'script.md', mine); // the branch went meanwhile
    return { rows, ask: null };
  }
  // Edits of an earlier outage not picked between yet stay a question: these go on top of them.
  const unsent: Backup = before && before.base !== base ? { base: before.base, text: withEdits(before.text, base, mine) } : { base, text: mine };
  if (mine !== saved) unsent.typed = { base: saved, text: mine, on: base };
  localStorage.setItem(kept, JSON.stringify(unsent));
  if (typed) localStorage.removeItem(typedKey);
  const file = new Saving(team, () => me, () => {}, () => {});
  try {
    if (!(await file.open([theirs], branch)) || file.branch !== branch) throw new Error(`${script} couldn't be opened`);
    beat();
    await file.saveWaiting();
    const ask = file.status === 'conflict';
    if (!ask) await file.leave();
    if (!ask && file.status !== 'saved') throw new Error(`${script} couldn't be saved: ${file.problem}`);
    await file.here(true);
    if (!ask) localStorage.removeItem(kept);
    return { rows, ask: ask ? branch : null };
  } finally {
    file.stop(); // or it would try a failed save again by itself, later
  }
}

// `text` with what was changed from `before` to `after`, which wins where both changed.
function withEdits(text: string, before: string, after: string): string {
  const delta = diff(before, after);
  if (!delta) return text;
  const merged = fold(delta, text);
  return merged.text(Object.fromEntries(merged.clashes.map((c) => [c.key, 'theirs'])));
}
