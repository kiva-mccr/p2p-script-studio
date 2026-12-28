// The drive is back (LF-2c, docs/local-folder.md): what was changed on this computer meanwhile (lib/journal.ts) goes
// to the team's folder. A script's text is combined row by row, as any save; records are copied; nothing a teammate
// wrote is replaced. Cut short, it is all sent again: each step leaves what is already there.

import { awayFolder, isChange, workOf } from './awayfolder';
import { currentText } from './currenttext';
import { diff, fold } from './changes';
import { subpath } from './dirs';
import { patiently, writeFile, writeText } from './files';
import { edited, editsOf, type Journal } from './journal';
import { sentFrom, SHARED, skipped, type Kept } from './mirror';
import { renameInRows } from './naming';
import { announce, follow } from './news';
import { combinePlans, readPlan, writePlan } from './planning';
import { parseVideo, readVideo, saveVideo } from './published';
import { freeName } from './folder';
import { listing, readFile, readText } from './read';
import { Saving, backupKey, type Backup } from './saving.svelte';
import { parseVersion, writeScript } from './script';

type Dir = FileSystemDirectoryHandle;
type Home = { kept: Dir; list: (script: string) => Promise<Kept | null> };

/** `edits`: how many rows, comments, takes and pages went. `ask`: someone changed the same place meanwhile, so the
 * script's text waits in this browser and is asked about when the script is next opened. */
type Sent = { script: string; edits: number; ask: boolean };
/** `was`: its name here. `failed`: why it couldn't be sent; its edits stay noted, for the next time. */
export type Result = Sent & { was: string; failed?: unknown };

/** Sends every script's edits to `team`. Throws when the drive goes again; what wasn't sent stays noted. */
export async function sendBack(team: Dir, home: Home, copies: Dir | null, me: string): Promise<Result[]> {
  const here = awayFolder(team.name, home.kept, copies, home.list);
  const sent: Result[] = [];
  for (const was of await edited(home.kept)) {
    try {
      const edits = (await editsOf(home.kept, was))!;
      const one = was === SHARED ? await sendShared(here, team, edits) : await sendScript(here, team, was, edits, await home.list(was), me);
      await sentFrom(team, home.kept, was, one.script);
      sent.push({ ...one, was });
    } catch (failed) {
      await names(team); // the drive itself is away: that is for the caller
      sent.push({ script: was, was, edits: 0, ask: false, failed });
    }
  }
  return sent;
}

const names = async (dir: Dir) => new Set((await listing(dir)).map((entry) => entry.name)); // throws when the drive is away
const split = (key: string): [string[], string] => ((parts) => [parts.slice(0, -1), parts.at(-1)!])(key.split('/'));
const fileAt = async (dir: Dir, key: string): Promise<File> => readFile(await subpath(dir, split(key)[0]), split(key)[1]);

// Copied when nothing has that name yet. A `.studio/` record is written once under a name of its own, so one that is
// there already is this one, sent before.
async function copyOnce(from: Dir, to: Dir, key: string): Promise<void> {
  const [folders, name] = split(key);
  const at = await subpath(to, folders, true);
  if ((await names(at)).has(name)) return;
  // A branch's text goes with the saves its script.md doesn't hold yet: those files stay here.
  const file = name === 'script.md' ? await currentText(await subpath(from, folders)) : await fileAt(from, key).catch(() => null); // null: a big file whose copy here is gone
  if (file !== null) await patiently(() => writeFile(at, name, file));
}

async function sendShared(from: Dir, to: Dir, edits: Journal): Promise<Sent> {
  for (const key of edits.files) await copyOnce(from, to, key);
  return { script: SHARED, edits: 0, ask: false };
}

async function sendScript(here: Dir, team: Dir, script: string, edits: Journal, list: Kept | null, me: string): Promise<Sent> {
  if (!(await names(here)).has(script)) return { script, edits: 0, ask: false }; // sent, and cut short as it was let go of
  const from = await here.getDirectoryHandle(script);
  const there = (await names(team)).has(script) ? await team.getDirectoryHandle(script) : null;
  // Made here, or removed from the team's folder meanwhile: all of it goes, so nothing written here is lost.
  if (!list || !there || !(await names(there)).has('script.md')) return sendWhole(from, team, script);
  follow(team, there); // its writes leave a note for the others
  const renamed: [string, string][] = [];
  let count = 0;
  for (const key of edits.files) {
    const path = key.split('/');
    if (isChange(path) || path.at(-1)!.endsWith('.crswap') || key in edits.base) continue; // the texts come last
    if (path[0] === '.studio') {
      await copyOnce(from, there, key); // a new branch's own text too
      if (path[1] === 'comments') count++;
    } else if (path[0] !== 'voice') {
      const got = await putFile(from, there, key);
      if (got !== key) renamed.push([key, got]);
    }
  }
  count += await sendTakes(from, there, edits, list);
  if ('plan.md' in edits.base) {
    const theirs = await readPlan(there);
    const plan = combinePlans(edits.base['plan.md'], await readPlan(from), theirs);
    if (plan !== theirs) (await writePlan(there, plan), count++);
  }
  if ('video.md' in edits.base) {
    const mine = await readVideo(from);
    const thumbnail = renamed.find(([was]) => was === mine.thumbnail)?.[1] ?? mine.thumbnail;
    await saveVideo(there, parseVideo(edits.base['video.md']), { ...mine, thumbnail });
    count++;
  }
  let ask = false;
  for (const [key, base] of Object.entries(edits.base)) {
    if (split(key)[1] !== 'script.md') continue;
    const text = await sendText(team, script, from, there, key, base, renamed, me);
    count += text.rows;
    ask ||= text.ask;
  }
  await announce(there, 'change'); // records alone leave no note of their own
  return { script, edits: count, ask };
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
async function sendWhole(from: Dir, team: Dir, script: string): Promise<Sent> {
  const text = await currentText(from);
  const taken = await names(team);
  let name = script;
  for (let n = 2; taken.has(name); name = `${script} ${n++}`) {
    const dir = await team.getDirectoryHandle(name);
    if (!(await names(dir)).has('script.md')) break;
    if ((await readText(dir, 'script.md')) === text) return { script: name, edits: 0, ask: false }; // sent before
  }
  const to = await team.getDirectoryHandle(name, { create: true });
  follow(team, to);
  const walk = async (dir: Dir, at: string[]): Promise<void> => {
    for (const entry of await listing(dir)) {
      const path = [...at, entry.name];
      if (skipped(path) || path.join('/') === 'script.md') continue;
      if (entry.kind === 'directory') await walk(entry as Dir, path);
      else await copyOnce(from, to, path.join('/'));
    }
  };
  await walk(from, []);
  await writeText(to, 'script.md', text);
  await announce(to, 'script');
  // Typing not saved yet goes along to the new name.
  const typed = localStorage.getItem(backupKey(team, [script], ''));
  if (typed && name !== script) (localStorage.setItem(backupKey(team, [name], ''), typed), localStorage.removeItem(backupKey(team, [script], '')));
  return { script: name, edits: parseVersion(text).blocks.filter((b) => b.type === 'row').length, ask: false };
}

// A picture, video or other file added here: under its own name, or the next free one when a teammate used it for
// another file meanwhile. Returns the path it has there.
async function putFile(from: Dir, to: Dir, key: string): Promise<string> {
  const file = await fileAt(from, key);
  const [folders, own] = split(key);
  const at = await subpath(to, folders, true);
  const there = new Map([...(await names(at))].map((name) => [name.toLowerCase(), name]));
  const name = await freeName(own, async (tried) => {
    const other = there.get(tried.toLowerCase());
    return !!other && !(await sameBytes(file, await readFile(at, other)));
  });
  const other = there.get(name.toLowerCase());
  if (!other) await patiently(() => writeFile(at, name, file));
  return [...folders, other ?? name].join('/');
}

const PIECE = 4 * 1024 * 1024;
async function sameBytes(a: File, b: File): Promise<boolean> {
  if (a.size !== b.size) return false;
  for (let at = 0; at < a.size; at += PIECE) {
    const [x, y] = await Promise.all([a, b].map(async (file) => new Uint8Array(await file.slice(at, at + PIECE).arrayBuffer())));
    if (x.some((byte, i) => byte !== y[i])) return false;
  }
  return true;
}

// Takes: the newest recording of a row stays, whoever made it, as when two people record it with the drive up.
async function sendTakes(from: Dir, to: Dir, edits: Journal, list: Kept): Promise<number> {
  const jsons = (keys: string[]) => keys.filter((key) => /^voice\/[^/]+\.json$/.test(key));
  let count = 0;
  const madeAt = async (dir: Dir, key: string): Promise<number | null> => {
    if (!(await names(await subpath(dir, ['voice'], true))).has(split(key)[1])) return null;
    return Number(JSON.parse(await (await fileAt(dir, key)).text()).at) || 0;
  };
  for (const key of jsons(edits.files)) {
    const sound = key.replace(/json$/, 'webm');
    const [mine, theirs] = [await madeAt(from, key), await madeAt(to, key)];
    // Only its note changed here (its level, its words) and the take itself is another one now, or gone.
    if (mine === null || (theirs ?? 0) > mine || (theirs !== mine && !edits.files.includes(sound))) continue;
    const at = await subpath(to, ['voice'], true);
    for (const part of [sound, key]) {
      if (!edits.files.includes(part)) continue;
      const file = await fileAt(from, part);
      await patiently(() => writeFile(at, split(part)[1], file));
    }
    count++;
  }
  for (const key of jsons(edits.gone)) {
    const at = await subpath(to, ['voice'], true);
    if (!(await names(at)).has(split(key)[1])) continue;
    const file = await fileAt(to, key);
    if (`${file.lastModified}-${file.size}` !== list.files[key]) continue; // recorded again there meanwhile: it stays
    for (const part of [split(key)[1], split(key)[1].replace(/json$/, 'webm')]) await at.removeEntry(part).catch(() => {});
    count++;
  }
  return count;
}

// A script's or a branch's text goes the way typing left unsaved does (lib/saving.svelte.ts): kept in this browser
// with what it was typed on, folded in as the script opens, and saved as this person's change with its History entry.
// Someone changed the same place: it stays in the browser, and opening the script asks whose to keep.
async function sendText(team: Dir, script: string, from: Dir, to: Dir, key: string, base: string, renamed: [string, string][], me: string): Promise<{ rows: number; ask: boolean }> {
  const work = workOf(key.split('/'));
  const branch = work[2] ?? '';
  let mine = await currentText(await subpath(from, work));
  if (renamed.length) {
    const parsed = parseVersion(mine);
    for (const [was, now] of renamed) renameInRows(parsed, was, now);
    mine = writeScript(parsed);
  }
  const kept = backupKey(team, [script], branch);
  const typed: Backup | null = JSON.parse(localStorage.getItem(kept) ?? 'null');
  const last = typed && diff(typed.base, typed.text);
  if (last) mine = ((merged) => merged.text(Object.fromEntries(merged.clashes.map((c) => [c.key, 'theirs']))))(fold(last, mine)); // typed last
  const delta = diff(base, mine);
  if (!delta) return { rows: 0, ask: false };
  const rows = Object.keys(delta.rows).length || 1;
  if (branch && !(await isThere(to, key))) {
    await writeText(await subpath(to, work, true), 'script.md', mine); // the branch went meanwhile
    return { rows, ask: false };
  }
  localStorage.setItem(kept, JSON.stringify({ base, text: mine, away: true } satisfies Backup));
  const file = new Saving(team, () => me, () => {}, () => {});
  if (!(await file.open([script], branch)) || file.branch !== branch) throw new Error(`${script} couldn't be opened`);
  await file.saveWaiting();
  const ask = file.status === 'conflict';
  if (!ask) await file.leave();
  await file.here(true);
  if (!ask && file.status !== 'saved') throw new Error(`${script} couldn't be saved: ${file.problem}`);
  if (!ask) localStorage.removeItem(kept);
  return { rows, ask };
}
