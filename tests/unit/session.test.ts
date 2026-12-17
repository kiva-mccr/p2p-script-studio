import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { memFolder } from '../../src/lib/memfolder';
import { filesRead, readText } from '../../src/lib/read';
import { closed, saved } from '../../src/lib/leaving';
import { isEditing, readEditing } from '../../src/lib/editing';
import { Session, type Parts } from '../../src/lib/session.svelte';
import { frontValue } from '../../src/lib/script';

// An open script's life (lib/session.svelte.ts), against a folder in memory with the clock in the test's hands.
const SCRIPT = '---\ntitle: T\n---\n';

const sessions: Session[] = []; // closed after each test, so `saved()` never reaches another test's session

async function opened() {
  const root = await memFolder('Shared');
  const dir = await root.getDirectoryHandle('Episode', { create: true });
  const w = await (await dir.getFileHandle('script.md', { create: true })).createWritable();
  await w.write(SCRIPT);
  await w.close();
  const calls = { files: 0, notes: 0, counts: 0, takes: 0 };
  const parts: Parts = {
    takes: { load: async () => void calls.takes++, levelAll: () => {}, recording: '' },
    notes: { refresh: async () => void calls.notes++ },
    files: async () => void calls.files++,
    counts: async () => void calls.counts++,
    busy: () => false,
  };
  const session = new Session(root, () => 'Sam', () => {}, () => {});
  sessions.push(session);
  const found = await session.open(['Episode'], parts);
  // When this person's "… is editing" file last said they were here.
  const editing = async (): Promise<string> => {
    const folder = await (await dir.getDirectoryHandle('.studio')).getDirectoryHandle('editing');
    let seen = '';
    for await (const name of folder.keys()) seen = JSON.parse(await readText(folder, name)).seen;
    return seen;
  };
  // A note from another computer that this script changed (lib/news.ts): only its name is read.
  let n = 0;
  const news = async () => {
    const folder = await (await root.getDirectoryHandle('.studio', { create: true })).getDirectoryHandle('news', { create: true });
    const w = await (await folder.getFileHandle(`20990101T00000${n++}000Z_abcdef_Episode.json`, { create: true })).createWritable();
    await w.write('{}');
    await w.close();
  };
  return { session, calls, found, editing, news };
}

describe('Session', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    vi.stubGlobal('document', { hidden: false });
    vi.stubGlobal('window', { addEventListener: () => {}, removeEventListener: () => {} });
  });
  afterEach(() => {
    for (const s of sessions.splice(0)) s.close('Sam');
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('opens the script, and says so when it is not there', async () => {
    const { session, found } = await opened();
    expect(found).toBe(true);
    expect(session.file.script).not.toBeNull();
    const none = new Session(await memFolder('Empty'), () => 'Sam', () => {}, () => {});
    sessions.push(none);
    expect(await none.open(['Nothing'], {} as Parts)).toBe(false);
  });

  it('Archive (AP-80) keeps the status it had in History, and Unarchive puts it back with no new version', async () => {
    const { session } = await opened();
    const file = session.file;
    const status = () => frontValue(file.script?.front ?? null, 'status');
    expect(await file.shelve(true)).toBe(true);
    expect(status()).toBe('archived');
    expect(await file.shelve(false)).toBe(true);
    expect(status()).toBe('draft');
  });

  it('one clock: alone, a look every 30 s (inside only when told), and the editing file every 60 s', async () => {
    const { session, calls, editing, news } = await opened();
    session.start();
    const before = await editing();
    await news();
    await vi.advanceTimersByTimeAsync(5_000); // the first tick looks at once
    await vi.waitFor(() => expect(calls.counts).toBe(1)); // a note about this script: it looks inside
    expect([calls.files, calls.notes, session.looks]).toEqual([1, 1, 1]);
    await vi.advanceTimersByTimeAsync(25_000);
    expect(session.looks).toBe(1); // five ticks, none due
    await vi.advanceTimersByTimeAsync(5_000);
    await vi.waitFor(() => expect(session.looks).toBe(2)); // once more after a note, in case its file came late
    await vi.advanceTimersByTimeAsync(30_000);
    expect(session.looks).toBe(2); // no note: who is here is read, nothing inside
    await vi.waitFor(async () => expect(Date.parse(await editing()) - Date.parse(before)).toBe(60_000));
    session.close('Sam');
    const ticks = calls.counts;
    await vi.advanceTimersByTimeAsync(120_000);
    expect(calls.counts).toBe(ticks); // closed: the clock has stopped
  });

  // NV-1: the script can be typed in as soon as it is open, while comments, takes and counts are still read (`start`
  // comes after them). "New version" Reload's `saved()` must already save that typing.
  it('typing before the clock starts is saved by saved() (Reload to a new version)', async () => {
    const { session } = await opened();
    session.file.script!.intro = 'Typed just before the reload.';
    session.file.edited();
    expect(session.file.status).toBe('waiting');
    await saved();
    expect(session.file.status).toBe('saved');
    expect(session.file.shared).toContain('Typed just before the reload.');
  });

  it('a Reload while the script still opens waits for the opening, then saves', async () => {
    const root = await memFolder('Shared');
    const dir = await root.getDirectoryHandle('Episode', { create: true });
    const w = await (await dir.getFileHandle('script.md', { create: true })).createWritable();
    await w.write(SCRIPT);
    await w.close();
    const session = new Session(root, () => 'Sam', () => {}, () => {});
    sessions.push(session);
    const opening = session.open(['Episode'], {} as Parts);
    const leave = vi.spyOn(session.file, 'leave');
    let done = false;
    const saving = saved().then(() => (done = true));
    expect(leave).not.toHaveBeenCalled();
    await opening;
    await saving;
    expect([done, leave.mock.calls.length]).toEqual([true, 1]);
  });

  it('a script closed while it still opens leaves no saver behind', async () => {
    const root = await memFolder('Shared');
    const dir = await root.getDirectoryHandle('Episode', { create: true });
    const w = await (await dir.getFileHandle('script.md', { create: true })).createWritable();
    await w.write(SCRIPT);
    await w.close();
    const session = new Session(root, () => 'Sam', () => {}, () => {});
    const opening = session.open(['Episode'], {} as Parts);
    session.close('Sam');
    expect(await opening).toBe(true);
    const leave = vi.spyOn(session.file, 'leave');
    await saved();
    expect(leave).not.toHaveBeenCalled();
  });

  // KP-32: left on a slow drive before the Editor's reads were done, the Editor still called `start`, and the left
  // script kept writing "… is editing" every 60 s; the opening's own file also came after the one marked `left`.
  it('a script closed while it still opens says it was left, and its clock never starts', async () => {
    const root = await memFolder('Shared');
    const dir = await root.getDirectoryHandle('Episode', { create: true });
    const w = await (await dir.getFileHandle('script.md', { create: true })).createWritable();
    await w.write(SCRIPT);
    await w.close();
    const session = new Session(root, () => 'Sam', () => {}, () => {});
    const opening = session.open(['Episode'], {} as Parts);
    session.close('Sam');
    expect(await opening).toBe(true);
    await closed();
    session.start(); // the Editor's reads finish after it is gone
    await vi.advanceTimersByTimeAsync(120_000);
    await closed();
    const entries = await readEditing(dir);
    expect(entries.map((e) => [e.who, !!e.left])).toEqual([['Sam', true]]);
    expect(entries.some((e) => isEditing(e))).toBe(false);
  });

  it('a Reload just after leaving a script that still opens waits for its saving (KP-32)', async () => {
    const root = await memFolder('Shared');
    const dir = await root.getDirectoryHandle('Episode', { create: true });
    const w = await (await dir.getFileHandle('script.md', { create: true })).createWritable();
    await w.write(SCRIPT);
    await w.close();
    const session = new Session(root, () => 'Sam', () => {}, () => {});
    void session.open(['Episode'], {} as Parts);
    const leave = vi.spyOn(session.file, 'leave');
    session.close('Sam');
    await saved();
    expect(leave).toHaveBeenCalledTimes(1);
    await closed();
  });

  it('a hidden tab is not checked; shown again, it is checked at once', async () => {
    const { session, calls, news } = await opened();
    await news();
    vi.stubGlobal('document', { hidden: true });
    await session.check();
    expect(session.looks).toBe(0);
    vi.stubGlobal('document', { hidden: false });
    session.shown();
    await vi.waitFor(() => expect(calls.counts).toBe(1));
  });
});

// The Editor has no timers of its own: every background look is on the session's clock.
describe('Editor.svelte', () => {
  const editor = readFileSync('src/screens/Editor.svelte', 'utf8');
  it.each(['setInterval(', 'new News(', 'new Away(', 'new Saving('])('leaves %s to the session', (word) => {
    expect(editor.includes(word), `Editor.svelte uses ${word} itself`).toBe(false);
  });

  // KP-32: the opening's reads go on after the screen is left; each step after a wait checks `gone` first, so a
  // left script starts no clock and runs no waiting join or branch switch for a screen already gone.
  it('stops its opening once the screen is gone', () => {
    const mount = editor.slice(editor.indexOf('onMount(async'), editor.indexOf('session.start()'));
    expect(editor).toMatch(/onDestroy\(\(\) => \{\s*gone = true;/);
    for (const wait of ['await session.open(', 'await listBranches(', 'await takes;']) {
      const after = mount.slice(mount.indexOf(wait));
      expect(mount.includes(wait) && /^[^\n]*\n\s*(const found = .*\n\s*)?if \(gone\) return/.test(after), `no gone check after ${wait}`).toBe(true);
    }
  });

  it('leaving twice with nothing changed reads nothing the second time (TS-2)', async () => {
    const { session } = await opened();
    await session.file.leave();
    const before = filesRead();
    await session.file.leave();
    expect(filesRead()).toBe(before);
  });
});
