// The drive going down and coming back (LF-2b, LF-2c). When a read or a save fails and the team's folder doesn't
// answer, the scripts kept on this computer (lib/awayfolder.ts) take its place. When it answers again, what was
// edited meanwhile is sent (lib/sendback.ts) and the team's folder is back. App.svelte does the swapping. All of
// it is one download (lib/drive.svelte.ts), there before it is needed: the network may go with the drive.

import { awayFolder } from './awayfolder';
import type { Host } from './drive.svelte';
import { edited } from './journal';
import { keys } from './keys';
import { knob } from './knobs';
import { inUse } from './leaving';
import { local } from './localfolder.svelte';
import { AWAY, keptOf } from './mirror';
import { problem } from './problems';
import { askAccess } from './remember';
import { parseRoute, routeHash } from './route';
import { sendBack } from './sendback';

type Dir = FileSystemDirectoryHandle;

let host: Host;
let drive: Host['drive'];
let team: Dir | null = null; // the team's folder, while away
let going = false; // one change of place at a time
let release: (() => void) | undefined;

const ANSWER = knob('check-for', 5000); // a drive that takes longer than this to answer is taken for down
const EVERY = knob('drive-every', 15_000); // asked this often whether it is back
const QUIET = knob('drive-quiet', 10_000); // no key for this long before the script is closed to go back
const CLOSING = 8000; // the open script's last save gets this long on a drive that went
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

/** Something couldn't be read or saved: is it the drive? */
export async function doubt(app: Host): Promise<void> {
  ({ drive } = (host = app));
  const folder = host.folder();
  if (!folder || drive.away || going) return;
  going = true;
  try {
    if ((await reach(folder)) !== 'down') return;
    if (inUse()) return void setTimeout(() => void doubt(host), 5000); // a take being recorded, the teleprompter
    await openAway(host, folder);
  } finally {
    going = false;
  }
}

/** Opens the scripts kept of `folder`'s in its place. False when none are. */
export async function openAway(app: Host, folder: Dir): Promise<boolean> {
  ({ drive } = (host = app));
  const home = await keptOf(folder);
  if (!home) return false;
  const copies = await local.folder!.getDirectoryHandle('copies').catch(() => null);
  await hold();
  await host.swap(async () => {
    team = folder;
    drive.away = true;
    drive.done = null;
    host.use(awayFolder(folder.name, home.kept, copies, home.list));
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
  Object.assign(drive, { away: false, sending: false, done: null });
}

let looked: Dir | null = null;
/** The team's folder is open: edits left on this computer by an earlier visit are sent, or, if it couldn't be read, the
 * scripts kept here open now that the folder on this computer can be. */
export async function lookForEdits(app: Host): Promise<void> {
  ({ drive } = (host = app));
  const folder = host.folder();
  if (!folder || drive.away || going || looked === folder) return;
  looked = folder;
  const home = await keptOf(folder);
  if (!home) return;
  const at = await reach(folder);
  if (at === 'down') return doubt(host);
  if (at === 'asks' || going || !(await edited(home.kept)).length) return;
  if ((await navigator.locks.query()).held?.some((lock) => lock.name === AWAY)) return; // another tab is at it
  going = true;
  await back(folder).finally(() => (going = false));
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
let keyAt = 0;
let asking = false;

async function look(): Promise<void> {
  if (!team || going || Date.now() < wait) return;
  going = true;
  try {
    const at = await reach(team);
    if (at === 'asks') ask(team);
    // Not under someone's hands: a word being typed, a take, a window open over the script.
    if (at !== 'there' || !team || inUse() || Date.now() - keyAt < QUIET || document.querySelector('[role=dialog], dialog[open]')) return;
    tabs?.postMessage('back');
    await back(team);
  } finally {
    going = false;
  }
}

// The browser took back its OK with the drive: the next click asks for it.
function ask(folder: Dir) {
  if (asking) return;
  asking = true;
  addEventListener('click', () => void askAccess(folder).catch(() => false).then(() => ((asking = false), look())), { once: true, capture: true });
}

// Sends what waits and opens `folder` again. The drive gone once more, or another tab still at it: as it was.
async function back(folder: Dir): Promise<void> {
  drive.sending = true;
  try {
    await host.swap(async () => {
      const home = await keptOf(folder);
      if (!home) throw new Error("The folder on this computer couldn't be read");
      const copies = await local.folder!.getDirectoryHandle('copies').catch(() => null);
      release?.();
      release = undefined;
      const sent = await navigator.locks.request(AWAY, { signal: AbortSignal.timeout(OTHERS) }, () => sendBack(folder, home, copies, host.me()));
      settled();
      const failed = sent.filter((one) => one.failed);
      drive.done = {
        edits: sent.reduce((sum, one) => sum + one.edits, 0),
        ask: sent.flatMap((one) => (one.ask ? [one.script] : [])),
        failed: failed.length ? problem(`Your edits to ${failed.map((one) => one.script).join(', ')} couldn't be sent yet. They are safe on this computer and are tried again when the app next opens.`, 'sending edits made while the drive was down', failed[0].failed) : '',
      };
      // A script made here whose name was taken meanwhile is open under its new one.
      const moved = sent.find((one) => one.was !== one.script && one.was === parseRoute(location.hash)[0]);
      if (moved) location.hash = routeHash([moved.script]);
      looked = folder;
      host.use(folder);
    });
  } catch {
    wait = Date.now() + 60_000;
    if (team) await hold();
  } finally {
    drive.sending = false;
  }
}

let timer: ReturnType<typeof setInterval> | undefined;
let unwatch = () => {};
let tabs: BroadcastChannel | undefined;
const onLook = () => void look();

function listen() {
  stop();
  timer = setInterval(onLook, EVERY);
  addEventListener('focus', onLook);
  unwatch = keys.watch(() => void (keyAt = Date.now()), { capture: true });
  // A tab behind this one asks rarely (the browser slows it): told, it closes its script at once.
  tabs = new BroadcastChannel('drive');
  tabs.onmessage = onLook;
}

function stop() {
  clearInterval(timer);
  removeEventListener('focus', onLook);
  unwatch();
  tabs?.close();
  tabs = undefined;
}
