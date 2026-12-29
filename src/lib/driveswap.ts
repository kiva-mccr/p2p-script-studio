// The drive going down and coming back (LF-2b, LF-2c). When a read or a save fails and the team's folder doesn't
// answer, the scripts kept on this computer (lib/awayfolder.ts) take its place. When it answers again, what was
// edited meanwhile is sent (lib/sendback.ts) and the team's folder is back. App.svelte does the swapping. All of
// it is one download (lib/drive.svelte.ts), there before it is needed: the network may go with the drive.

import { awayFolder } from './awayfolder';
import type { Host } from './drive.svelte';
import { edited } from './journal';
import { keys } from './keys';
import { knob } from './knobs';
import { copyingIn, inUse } from './leaving';
import { local } from './localfolder.svelte';
import { AWAY, keptOf } from './mirror';
import { problem } from './problems';
import { askAccess, hasAccess } from './remember';
import { parseRoute, routeHash } from './route';
import { chooseBranch } from './branches';
import { stopSaving } from './saving.svelte';
import { sendBack } from './sendback';
import { sendAllTyped, videoPage } from './videokept';

type Dir = FileSystemDirectoryHandle;

let host: Host;
let drive: Host['drive'];
let team: Dir | null = null; // the team's folder, while away
let going = false; // one change of place at a time
let release: (() => void) | undefined;

const ANSWER = knob('check-for', 5000); // a drive that takes longer than this to answer is taken for down
const EVERY = knob('drive-every', 15_000); // asked this often whether it is back
const QUIET = knob('drive-quiet', 10_000); // no key for this long before the script is closed to go back
const CLOSING = 8000; // the open script's last save gets this long: on a drive that went it may never end
const STALLED = knob('drive-stalled', 5 * 60_000); // sending gets nothing done for this long: the drive hangs
const OTHERS = 20_000; // other tabs get this long to close their scripts too

const later = (ms: number) => new Promise<'late'>((done) => setTimeout(() => done('late'), ms));

// Whether the drive answers: 'asks' when the browser wants its OK again, which says nothing about the drive.
async function reach(dir: Dir): Promise<'there' | 'asks' | 'down'> {
  try {
    return (await Promise.race([dir.values().next(), later(ANSWER)])) === 'late' ? 'down' : 'there';
  } catch (e) {
    return (e as DOMException).name === 'NotAllowedError' ? 'asks' : 'down';
  }
}

let tries = 0;
/** Something couldn't be read or saved: is it the drive? True when it doesn't answer. */
export async function doubt(app: Host): Promise<boolean> {
  ({ drive } = (host = app));
  const folder = host.folder();
  if (!folder || drive.away || going) return drive.away;
  going = true;
  try {
    if ((await reach(folder)) !== 'down') return false;
    videoPage.outages++;
    // A take being recorded, the teleprompter: asked again, a minute at most (a take may never be saved on this drive).
    if (inUse() && tries++ < 12) return !!setTimeout(() => void doubt(host), 5000);
    tries = 0;
    await openAway(host, folder);
    return true;
  } finally {
    going = false;
  }
}

// Made again after each try to send: it remembers what is kept, and that changes as it is sent.
const copiesFolder = () => local.folder!.getDirectoryHandle('copies').catch(() => null);
const keptFolder = async (folder: Dir, home: NonNullable<Awaited<ReturnType<typeof keptOf>>>) => awayFolder(folder.name, home.kept, await copiesFolder(), home.list);

/** Opens the scripts kept of `folder`'s in its place. False when none are. */
export async function openAway(app: Host, folder: Dir): Promise<boolean> {
  ({ drive } = (host = app));
  const home = await keptOf(folder);
  if (!home) return false;
  await hold();
  const page = videoPage.open; // the Published video page is opened again after, locked
  await host.swap(async () => {
    videoPage.again = page;
    videoPage.outages++;
    stopSaving(folder);
    team = folder;
    drive.away = true;
    drive.done = null;
    host.use(await keptFolder(folder, home));
  }, CLOSING);
  listen();
  return true;
}

/** Another folder was picked: the one that was away is let go of. Its edits wait on this computer until it is open again. */
export function settled(): void {
  stop();
  release?.();
  release = undefined;
  team = null;
  Object.assign(drive, { away: false, sending: false, waiting: false, done: null });
}

let looked: Dir | null = null; // the team's folder with nothing left to send to it
let again: ReturnType<typeof setTimeout> | undefined;
/** The team's folder is open: edits left on this computer by an earlier visit are sent, now or as soon as that can be;
 * or, if it couldn't be read, the scripts kept here open now that the folder on this computer can be. */
export async function lookForEdits(app: Host): Promise<void> {
  ({ drive } = (host = app));
  clearTimeout(again);
  const folder = host.folder();
  if (!folder || drive.away || going || looked === folder) return;
  const home = await keptOf(folder);
  if (!home) return;
  const at = await reach(folder);
  if (at === 'down') return void doubt(host);
  if (at === 'there') void sendAllTyped(folder);
  const waiting = await edited(home.kept);
  if (going || drive.away || host.folder() !== folder) return;
  if (!waiting.length) return void ((looked = folder), (drive.waiting = false));
  const elsewhere = (await navigator.locks.query()).held?.some((lock) => lock.name === AWAY); // another tab is at it
  if (at === 'there' && !elsewhere && calm()) {
    going = true;
    await back(folder).finally(() => (going = false));
  }
  if (looked === folder) return;
  drive.waiting = true;
  again = setTimeout(() => void lookForEdits(host), Math.max(EVERY, wait - Date.now()));
}

// Held while this tab works on the scripts kept here: no tab copies over them or sends them meanwhile.
const hold = () => new Promise<void>((held) => {
  if (release) return held();
  void navigator.locks.request(AWAY, { mode: 'shared' }, () => new Promise<void>((done) => {
    release = done;
    held();
  }));
});

let wait = 0; // not before this time, after sending didn't work
let touchAt = 0;
const touched = () => void (touchAt = Date.now());
keys.watch(touched, { capture: true });
addEventListener('pointerdown', touched, { capture: true });
// Not under someone's hands: a word being typed, a take, a file being copied in, a window open over the script.
const calm = () => !inUse() && !copyingIn() && Date.now() - touchAt >= QUIET && !document.querySelector('[role=dialog], dialog[open]');
let asking = false;

async function look(): Promise<void> {
  if (!team || going || Date.now() < wait || !host.folder()) return; // no folder: in the example, or picking another
  going = true;
  try {
    const at = await reach(team);
    if (at === 'asks') ask(team);
    if (at !== 'there' || !team || !calm()) return;
    // Its OK for the folder on this computer: without it nothing kept here can be read, let alone sent.
    if (local.folder && !(await hasAccess(local.folder).catch(() => true))) return ask(local.folder);
    tabs?.postMessage('back');
    await back(team);
  } finally {
    going = false;
  }
}

// The browser took back its OK, with the drive or by itself: the next click asks for it.
function ask(folder: Dir) {
  if (asking) return;
  asking = true;
  addEventListener('click', () => void askAccess(folder).catch(() => false).then(() => ((asking = false), look())), { once: true, capture: true });
}

// Sends what waits and opens `folder` again. The drive gone once more, or another tab still at it: as it was.
async function back(folder: Dir): Promise<void> {
  drive.sending = true;
  const page = videoPage.open;
  await host.swap(async () => {
    videoPage.again = page;
    const home = await keptOf(folder);
    const away = team !== null && host.folder();
    if (away) stopSaving(away);
    try {
      if (!home) throw new Error("The folder on this computer couldn't be read");
      release?.();
      release = undefined;
      const copies = await copiesFolder();
      const sent = await navigator.locks.request(AWAY, { signal: AbortSignal.timeout(OTHERS) },
        () => unlessStalled(async (beat) => {
          const edits = await sendBack(folder, home, copies, host.me(), beat);
          await sendAllTyped(folder);
          return edits;
        }));
      settled();
      const failed = sent.filter((one) => one.failed);
      const ask = sent.filter((one) => one.ask !== null);
      for (const one of ask) chooseBranch(folder.name, [one.script], one.ask!); // where the question is
      drive.done = {
        edits: sent.reduce((sum, one) => sum + one.edits, 0),
        ask: ask.map((one) => one.script),
        failed: failed.length ? problem(`Your edits to ${failed.map((one) => one.script).join(', ')} couldn't be sent yet. They are safe on this computer and are tried again when the app next opens.`, 'sending edits made while the drive was down', failed[0].failed) : '',
      };
      // A script made here whose name was taken meanwhile is open under its new one.
      const moved = sent.find((one) => one.was !== one.script && one.was === parseRoute(location.hash)[0]);
      if (moved) location.hash = routeHash([moved.script]);
      looked = folder;
      host.use(folder);
    } catch {
      wait = Date.now() + 60_000;
      if (!away) return;
      await hold();
      if (home) host.use(await keptFolder(folder, home));
    }
  }, CLOSING).finally(() => (drive.sending = false));
}

// `work` until it has done nothing for STALLED: then it is given up on, and does nothing more should it go on.
async function unlessStalled<T>(work: (beat: (longer?: number) => void) => Promise<T>): Promise<T> {
  let last = Date.now();
  let over = false;
  const beat = (longer = 0) => {
    if (over) throw new Error('The sending was given up on');
    last = Date.now() + longer;
  };
  let watch: ReturnType<typeof setInterval> | undefined;
  try {
    return await Promise.race([work(beat), new Promise<never>((_, fail) => {
      watch = setInterval(() => Date.now() - last > STALLED && ((over = true), fail(new Error('The drive stopped answering'))), 1000);
    })]);
  } finally {
    clearInterval(watch);
  }
}

let timer: ReturnType<typeof setInterval> | undefined;
let tabs: BroadcastChannel | undefined;
const onLook = () => void look();

function listen() {
  stop();
  timer = setInterval(onLook, EVERY);
  addEventListener('focus', onLook);
  // A tab behind this one asks rarely (the browser slows it): told, it closes its script at once.
  tabs = new BroadcastChannel('drive');
  tabs.onmessage = onLook;
}

function stop() {
  clearInterval(timer);
  removeEventListener('focus', onLook);
  tabs?.close();
  tabs = undefined;
}
