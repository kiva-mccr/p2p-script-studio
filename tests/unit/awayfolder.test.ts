import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { awayFolder } from '../../src/lib/awayfolder';
import { isAway } from '../../src/lib/isaway';
import { writeChange } from '../../src/lib/changefiles';
import { diff } from '../../src/lib/changes';
import { edited, editsOf } from '../../src/lib/journal';
import { memFolder } from '../../src/lib/memfolder';
import { bring, type Kept } from '../../src/lib/mirror';
import { hasAccess } from '../../src/lib/remember';
import { Saving, stopSaving } from '../../src/lib/saving.svelte';
import { sendBack } from '../../src/lib/sendback';
import { NO_VIDEO, parseVideo } from '../../src/lib/published';
import { keepTyped, lostOf, sendTyped, settleVideo, typedOf } from '../../src/lib/videokept';

// The drive down and back (LF-2b, LF-2c), against folders in memory: a script kept here, edited here, and sent.
type Dir = FileSystemDirectoryHandle;
const BIG = 'x'.repeat(70_000);

// One at a time per name, as the browser's.
let stored = new Map<string, string>();
const turns = new Map<string, Promise<unknown>>();
beforeEach(() => {
  stored = new Map();
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => void stored.set(k, v), removeItem: (k: string) => void stored.delete(k) });
  turns.clear();
  vi.stubGlobal('navigator', { locks: {
    query: async () => ({ held: [] }),
    request: (name: string, a: unknown, b?: unknown) => {
      const job = (b ?? a) as () => Promise<unknown>;
      const next = (turns.get(name) ?? Promise.resolve()).then(job);
      turns.set(name, next.catch(() => {}));
      return next;
    },
  } });
});

afterAll(() => void vi.unstubAllGlobals());

async function put(root: Dir, path: string, text: string) {
  let dir = root;
  const parts = path.split('/');
  for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create: true });
  const w = await (await dir.getFileHandle(parts.at(-1)!, { create: true })).createWritable();
  await w.write(text);
  await w.close();
}
async function file(root: Dir, path: string): Promise<File> {
  let dir = root;
  const parts = path.split('/');
  for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
  return (await dir.getFileHandle(parts.at(-1)!)).getFile();
}
const read = async (root: Dir, path: string) => (await file(root, path)).text();
const has = (root: Dir, path: string) => file(root, path).then(() => true, () => false);

const row = (id: string, said: string) => `## ${id} <!-- id: ${id} -->\nDialogue:\n${said}\n`;
const script = (one: string, two: string) => `---\ntitle: One\nstatus: draft\n---\n\n${row('aaaa1', one)}\n${row('bbbb2', two)}`;
const take = (at: number, by: string) => JSON.stringify({ by, at, seconds: 1, text: 'Hi' });

// The team's folder with `files`, script "One" kept here from it, and this computer's folder in its place.
async function down(files: Record<string, string> = {}) {
  const id = Math.random();
  const team = await memFolder(`team-${id}`);
  const kept = await memFolder(`here-${id}`);
  const copies = await memFolder(`copies-${id}`);
  for (const [path, text] of Object.entries({ 'One/script.md': script('Hello.', 'Bye.'), ...files })) await put(team, path, text);
  const to = await kept.getDirectoryHandle('One', { create: true });
  const list: Kept = await bring(await team.getDirectoryHandle('One'), to, { v: 1, when: '', files: {}, big: {} }, true);
  await put(kept, '.kept/One.json', JSON.stringify(list));
  const home = { kept, list: async (name: string) => (await has(kept, `.kept/${name}.json`) ? JSON.parse(await read(kept, `.kept/${name}.json`)) as Kept : null) };
  const here = awayFolder(team.name, kept, copies, home.list);
  return { team, kept, copies, here, list, home, send: () => sendBack(team, home, copies, 'Sam') };
}
// A save as the script screen makes one, script.md included.
async function save(here: Dir, name: string, before: string, after: string) {
  await writeChange(await here.getDirectoryHandle(name), 'Sam', diff(before, after)!);
  await put(here, `${name}/script.md`, after);
}
const backups = () => [...stored.keys()].filter((key) => key.startsWith('uns'));

describe('the folder kept here, in the place of the team’s (LF-2b)', () => {
  it('shows the scripts kept here with the dates they have there, and the big files from their copies', async () => {
    const { team, kept, copies, here, list } = await down({ 'One/assets/clip.mp4': BIG });
    await kept.getDirectoryHandle('Cut short', { create: true });
    const names: string[] = [];
    for await (const name of here.keys()) names.push(name);
    expect(names).toEqual(['One']);
    expect(isAway(here)).toBe(true);
    expect(isAway(team)).toBe(false);
    expect((await file(here, 'One/script.md')).lastModified).toBe((await file(team, 'One/script.md')).lastModified);
    await expect(read(here, 'One/assets/clip.mp4')).rejects.toThrow(); // not copied: it isn't here
    await put(copies, `One/assets/clip.mp4/${list.big['assets/clip.mp4']}.mp4`, BIG);
    expect(await read(here, 'One/assets/clip.mp4')).toBe(BIG);
  });

  it('notes what is written, with the text before it, and refuses to rename or delete the team’s files', async () => {
    const { kept, here } = await down({ 'One/assets/a.svg': 'a' });
    expect(await edited(kept)).toEqual([]);
    await save(here, 'One', script('Hello.', 'Bye.'), script('Hello there.', 'Bye.'));
    await put(here, 'One/.studio/editing/sam.json', '{}'); // who is here now is nobody's edit
    const edits = (await editsOf(kept, 'One'))!;
    expect(edits.files).toEqual(['script.md']);
    expect(edits.base['script.md']).toBe(script('Hello.', 'Bye.'));
    const assets = await (await here.getDirectoryHandle('One')).getDirectoryHandle('assets');
    await expect(assets.removeEntry('a.svg')).rejects.toThrow('waits until it is back');
    await expect(here.removeEntry('One', { recursive: true })).rejects.toThrow('waits until it is back');
    await expect(here.getDirectoryHandle('wiki', { create: true })).rejects.toThrow();
  });
});

describe('edits sent when the drive is back (LF-2c)', () => {
  it('combines the text with what a teammate wrote meanwhile, and leaves nothing to send', async () => {
    const { team, kept, here, send } = await down();
    await save(here, 'One', script('Hello.', 'Bye.'), script('Hello there.', 'Bye.'));
    await put(team, 'One/script.md', script('Hello.', 'Bye now.'));
    await put(here, 'One/.studio/comments/20261228T100000Z_sam00001.json', '{"v":1}');
    expect(await send()).toEqual([{ was: 'One', script: 'One', edits: 2, ask: null }]);
    const now = await read(team, 'One/script.md');
    expect(now).toContain('Hello there.');
    expect(now).toContain('Bye now.');
    expect(await has(team, 'One/.studio/comments/20261228T100000Z_sam00001.json')).toBe(true);
    expect(await edited(kept)).toEqual([]);
    expect(backups()).toEqual([]);
    expect(await send()).toEqual([]);
  });

  it('never picks between two people: the same place changed is kept for the script to ask', async () => {
    const { team, here, send } = await down();
    await save(here, 'One', script('Hello.', 'Bye.'), script('Hello from me.', 'Bye.'));
    await put(team, 'One/script.md', script('Hello from Ana.', 'Bye.'));
    expect((await send())[0].ask).toBe('');
    expect(await read(team, 'One/script.md')).toContain('Hello from Ana.');
    expect(backups()).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem(backups()[0])!)).toMatchObject({ text: expect.stringContaining('Hello from me.') });
  });

  it('sends a save script.md does not hold yet, and typing not saved yet', async () => {
    const { team, here, send } = await down();
    await writeChange(await here.getDirectoryHandle('One'), 'Sam', diff(script('Hello.', 'Bye.'), script('Hello there.', 'Bye.'))!);
    localStorage.setItem(`unsaved:${team.name}/One`, JSON.stringify({ base: script('Hello there.', 'Bye.'), text: script('Hello there, all.', 'Bye.') }));
    await send();
    expect(await read(team, 'One/script.md')).toContain('Hello there, all.');
  });

  it('gives an added file the next free name when a teammate used it, in the rows too', async () => {
    const { team, here, send } = await down();
    const before = script('Hello.', 'Bye.');
    await put(here, 'One/assets/leaf.png', 'mine');
    await save(here, 'One', before, `${before.trimEnd()}\n\nFiles:\n- assets/leaf.png\n`);
    await put(team, 'One/assets/leaf.png', 'theirs');
    await send();
    expect(await read(team, 'One/assets/leaf.png')).toBe('theirs');
    expect(await read(team, 'One/assets/leaf 2.png')).toBe('mine');
    expect(await read(team, 'One/script.md')).toContain('assets/leaf 2.png');
  });

  it('keeps the newest take of a row, and removes only the take that was removed here', async () => {
    const { team, here, send } = await down({ 'One/voice/row-aaaa1.json': take(1, 'Kiva'), 'One/voice/row-aaaa1.webm': 'old',
      'One/voice/row-bbbb2.json': take(1, 'Kiva'), 'One/voice/row-bbbb2.webm': 'old', 'One/voice/row-cccc3.json': take(1, 'Kiva'), 'One/voice/row-cccc3.webm': 'old' });
    for (const id of ['aaaa1', 'bbbb2']) {
      await put(here, `One/voice/row-${id}.webm`, 'mine');
      await put(here, `One/voice/row-${id}.json`, take(5, 'Sam'));
    }
    const voice = await (await here.getDirectoryHandle('One')).getDirectoryHandle('voice');
    await voice.removeEntry('row-cccc3.webm');
    await voice.removeEntry('row-cccc3.json');
    await put(team, 'One/voice/row-bbbb2.webm', 'newer');
    await put(team, 'One/voice/row-bbbb2.json', take(9, 'Ana'));
    await send();
    expect(await read(team, 'One/voice/row-aaaa1.webm')).toBe('mine');
    expect(await read(team, 'One/voice/row-bbbb2.webm')).toBe('newer');
    expect(await has(team, 'One/voice/row-cccc3.json')).toBe(false);
  });

  it('sends a script made here whole, under a free name, and once only', async () => {
    const { team, kept, here, send } = await down();
    await here.getDirectoryHandle('Two', { create: true });
    await put(here, 'Two/script.md', script('Mine.', 'Bye.'));
    await put(here, 'Two/assets/a.svg', 'a');
    await put(team, 'Two/script.md', script('Ana’s.', 'Bye.'));
    const edits = await read(kept, '.edits/Two.json');
    expect(await send()).toEqual([{ was: 'Two', script: 'Two 2', edits: 2, ask: null }]);
    expect(await read(team, 'Two/script.md')).toContain('Ana’s.');
    expect(await read(team, 'Two 2/assets/a.svg')).toBe('a');
    // Cut short before it was let go of: sent again, nothing is made twice.
    await put(kept, 'Two/script.md', script('Mine.', 'Bye.'));
    await put(kept, '.edits/Two.json', edits);
    await send();
    expect(await has(team, 'Two 3/script.md')).toBe(false);
  });

  it('writes again what was cut short on its way, and never waits on it (review of LF-2c)', async () => {
    const { team, here, send } = await down();
    const note = 'One/.studio/comments/20261228T100000Z_sam00001.json';
    await put(here, note, '{"v":1}');
    await put(here, 'One/voice/row-aaaa1.webm', 'mine');
    await put(here, 'One/voice/row-aaaa1.json', take(5, 'Sam'));
    await save(here, 'One', script('Hello.', 'Bye.'), script('Hello there.', 'Bye.'));
    await put(team, note, '');
    await put(team, 'One/voice/row-aaaa1.json', '');
    expect((await send())[0].failed).toBeUndefined();
    expect(await read(team, note)).toBe('{"v":1}');
    expect(await read(team, 'One/voice/row-aaaa1.json')).toBe(take(5, 'Sam'));
    expect(await read(team, 'One/script.md')).toContain('Hello there.');
  });

  it('sends what was added to a new branch after its first text went', async () => {
    const { team, kept, here, send } = await down();
    const text = 'One/.studio/branches/ab12cd34/script.md';
    await put(here, text, script('Branch.', 'Bye.'));
    await put(team, text, script('Branch.', 'Bye.')); // sent, then the drive went
    await put(kept, '.edits/One.json', JSON.stringify({ v: 1, files: ['.studio/branches/ab12cd34/script.md'], gone: [], base: { '.studio/branches/ab12cd34/script.md': script('Branch.', 'Bye.') } }));
    await put(here, text, script('Branch, longer.', 'Bye.'));
    await send();
    expect(await read(team, text)).toContain('Branch, longer.');
  });

  it('takes a script whose name differs in capitals for the same name, as Windows does', async () => {
    const { team, here, send } = await down();
    await here.getDirectoryHandle('Leaf', { create: true });
    await put(here, 'Leaf/script.md', script('Mine.', 'Bye.'));
    await put(team, 'leaf/script.md', script('Ana’s.', 'Bye.'));
    expect((await send())[0].script).toBe('Leaf 2');
  });

  it('typing while the script opens leaves the edits to pick between alone', async () => {
    const { team, here, send } = await down();
    await save(here, 'One', script('Hello.', 'Bye.'), script('Hello from me.', 'Bye.'));
    await put(team, 'One/script.md', script('Hello from Ana.', 'Bye.'));
    await send();
    const file = new Saving(team, () => 'Sam', () => {}, () => {});
    const opening = file.open(['One']);
    while (!file.script) await Promise.resolve(); // the moment it shows, well before opening is done
    expect(file.status).toBe('saved');
    (file.script!.blocks[1] as { dialogue: string }).dialogue = 'Bye, typed early.';
    file.changed();
    await opening;
    expect(file.status).toBe('conflict');
    file.resolve(Object.fromEntries(file.clash!.merged.clashes.map((c) => [c.key, 'theirs'])));
    await vi.waitUntil(() => file.status === 'saved');
    const now = await read(team, 'One/script.md');
    expect(now).toContain('Hello from me.');
    expect(now).toContain('Bye, typed early.');
    expect(backups()).toEqual([]);
    file.stop();
  });

  it('a script closed because the drive went writes nothing more when it is back', async () => {
    const { team } = await down();
    const file = new Saving(team, () => 'Sam', () => {}, () => {});
    await file.open(['One']);
    (file.script!.blocks[0] as { dialogue: string }).dialogue = 'Old words.';
    file.changed();
    stopSaving(team);
    await file.save();
    await file.sync();
    expect(await read(team, 'One/script.md')).not.toContain('Old words.');
    const next = new Saving(team, () => 'Sam', () => {}, () => {});
    await next.open(['One']);
    (next.script!.blocks[0] as { dialogue: string }).dialogue = 'New words.';
    next.changed();
    await next.save();
    expect(await read(team, 'One/script.md')).toContain('New words.');
    next.stop();
  });

  it('sends a file again under its own name when its copy was cut short, unless someone is writing one (audit 2026-12-28)', async () => {
    const { team, here, send } = await down();
    await put(here, 'One/assets/clip.mp4', 'mine');
    await put(here, 'One/assets/pic.jpg', 'mine too');
    await put(team, 'One/assets/clip.mp4', '');
    await put(team, 'One/assets/pic.jpg', '');
    await put(team, 'One/assets/pic.jpg.crswap', 'half'); // a teammate's, on its way
    await send();
    expect(await read(team, 'One/assets/clip.mp4')).toBe('mine');
    expect(await has(team, 'One/assets/clip 2.mp4')).toBe(false);
    expect(await read(team, 'One/assets/pic 2.jpg')).toBe('mine too');
  });

  it('a big file on its way counts as the drive answering, and stops when it is given up on', async () => {
    const { team, kept, copies, here, home } = await down();
    await put(here, 'One/assets/clip.mp4', 'x'.repeat(9 * 1024 * 1024)); // three pieces
    let over = 0;
    const stop = () => { if (++over >= 3) throw new Error('given up'); };
    vi.useFakeTimers({ toFake: ['setTimeout'], shouldAdvanceTime: true, advanceTimeDelta: 500 });
    const cut = await sendBack(team, home, copies, 'Sam', stop).catch((e: Error) => e);
    vi.useRealTimers();
    expect(cut).toMatchObject({ message: 'given up' });
    expect((await file(team, 'One/assets/clip.mp4')).size).toBe(0);
    let beats = 0;
    await sendBack(team, home, copies, 'Sam', () => void beats++);
    expect(beats).toBeGreaterThan(4);
    expect((await file(team, 'One/assets/clip.mp4')).size).toBe(9 * 1024 * 1024);
    expect(await edited(kept)).toEqual([]);
  });

  it('typing not saved here yet is still sent after a first try that failed', async () => {
    const { team, here, send } = await down();
    await save(here, 'One', script('Hello.', 'Bye.'), script('Hello there.', 'Bye.'));
    localStorage.setItem(`unsaved:${team.name}/One`, JSON.stringify({ base: script('Hello there.', 'Bye.'), text: script('Hello there, all.', 'Bye.') }));
    const opening = vi.spyOn(Saving.prototype, 'open').mockRejectedValueOnce(new Error('refused'));
    expect((await send())[0].failed).toBeTruthy();
    opening.mockRestore();
    await send();
    expect(await read(team, 'One/script.md')).toContain('Hello there, all.');
    expect(backups()).toEqual([]);
  });

  it('opened here before they were picked between, the edits are still asked about on the drive', async () => {
    const { team, kept, here, send } = await down();
    await save(here, 'One', script('Hello.', 'Bye.'), script('Hello from me.', 'Bye.'));
    await put(team, 'One/script.md', script('Hello from Ana.', 'Bye.'));
    expect((await send())[0].ask).toBe('');
    // The drive goes again before the copy here is brought in step: it still has this person's words.
    expect(await read(kept, 'One/script.md')).toContain('Hello from me.');
    for (let i = 0; i < 2; i++) {
      const away = new Saving(here, () => 'Sam', () => {}, () => {});
      await away.open(['One']);
      expect(away.clash).toBeNull();
      await away.saveWaiting();
      away.stop();
      expect(backups()).toHaveLength(1);
    }
    const back = new Saving(team, () => 'Sam', () => {}, () => {});
    await back.open(['One']);
    expect(back.status).toBe('conflict');
    back.stop();
    // Not answered, and the copy here now has the teammate's words: the next outage asks too.
    await put(kept, 'One/script.md', script('Hello from Ana.', 'Bye.'));
    await (await (await kept.getDirectoryHandle('One')).getDirectoryHandle('.studio')).removeEntry('changes', { recursive: true }).catch(() => {});
    const next = new Saving(here, () => 'Sam', () => {}, () => {});
    await next.open(['One']);
    expect(next.status).toBe('conflict');
    next.stop();
  });

  it('keeps that typing too when an earlier outage’s question is still open', async () => {
    const { team, kept, here, send } = await down();
    await put(team, 'One/script.md', script('Hello from Ana.', 'Bye.'));
    const before = script('Hello.', 'Bye.');
    localStorage.setItem(`unsent:unsaved:${team.name}/One`, JSON.stringify({ base: script('Hi.', 'Bye.'), text: script('Hi from me.', 'Bye.') }));
    await save(here, 'One', before, script('Hello there.', 'Bye.'));
    localStorage.setItem(`unsaved:${team.name}/One`, JSON.stringify({ base: script('Hello there.', 'Bye.'), text: script('Hello there, all.', 'Bye.') }));
    const opening = vi.spyOn(Saving.prototype, 'open').mockRejectedValueOnce(new Error('refused'));
    expect((await send())[0].failed).toBeTruthy();
    opening.mockRestore();
    expect((await send())[0].ask).toBe('');
    expect(JSON.parse(stored.get(`unsent:unsaved:${team.name}/One`)!).text).toContain('Hello there, all.');
    expect(await edited(kept)).toEqual([]);
  });

  it('asks this computer’s folder for the OK, which the browser can take back', async () => {
    const { kept, here } = await down();
    expect(await hasAccess(here)).toBe(true);
    (kept as unknown as { queryPermission: () => Promise<string> }).queryPermission = async () => 'prompt';
    expect(await hasAccess(here)).toBe(false);
  });

  it('keeps the edits when the drive goes again, or when one script can’t be sent', async () => {
    const { team, kept, here, send } = await down();
    await save(here, 'One', script('Hello.', 'Bye.'), script('Hello there.', 'Bye.'));
    const values = team.values;
    team.values = () => { throw new DOMException('gone', 'NotFoundError'); };
    await expect(send()).rejects.toThrow('gone');
    expect(await edited(kept)).toEqual(['One']);
    team.values = values;
    await put(kept, '.edits/Broken.json', 'not a list');
    const sent = await send();
    expect(sent.map((one) => [one.script, !!one.failed])).toEqual([['Broken', true], ['One', false]]);
    expect(await read(team, 'One/script.md')).toContain('Hello there.');
    expect(await edited(kept)).toEqual(['Broken']);
  });
});

describe('the published video’s page, locked while the drive is down (KP-119)', () => {
  const base = { ...NO_VIDEO, title: 'Leaves', description: 'How.' };
  it('keeps a teammate’s field and hands yours back; your other fields are saved', () => {
    const { out, lost } = settleVideo(base, { ...base, title: 'Mine ', link: 'https://a.example' }, { ...base, title: 'Theirs' });
    expect(out).toEqual({ ...base, title: 'Theirs', link: 'https://a.example' });
    expect(lost).toEqual({ title: 'Mine' });
    expect(settleVideo(base, { ...base, title: 'Same' }, { ...base, title: 'Same' }).lost).toEqual({});
    const out2 = settleVideo(base, { ...base, published: '2026-12-10T22:40:00Z' }, { ...base, published: '2026-12-11T00:00:00Z', branch: 'b1' }).out;
    expect([out2.published, out2.branch]).toEqual(['2026-12-11T00:00:00Z', 'b1']);
  });
  it('sends what was typed as the drive went once, and lets go of it', async () => {
    const team = await memFolder(`team-${Math.random()}`);
    await put(team, 'One/video.md', '---\ntitle: Theirs\n---\n\nHow.\n');
    const dir = await team.getDirectoryHandle('One');
    keepTyped('Team', 'One', { base, mine: { ...base, title: 'Mine', link: 'https://a.example' } });
    await sendTyped(dir, 'Team', 'One');
    expect(parseVideo(await read(team, 'One/video.md'))).toEqual({ ...base, title: 'Theirs', link: 'https://a.example' });
    expect(typedOf('Team', 'One')).toBeNull();
    expect(lostOf('Team', 'One')).toEqual({ title: 'Mine' });
    expect(await sendTyped(dir, 'Team', 'One')).toBeNull();
  });
  it('edits of an outage before the page was locked go by the same rule', async () => {
    const { team, here, send } = await down({ 'One/video.md': '---\ntitle: Leaves\n---\n' });
    await put(here, 'One/video.md', '---\ntitle: Mine\nlink: https://a.example\n---\n');
    await put(team, 'One/video.md', '---\ntitle: Theirs\n---\n');
    await send();
    expect(await read(team, 'One/video.md')).toBe('---\ntitle: Theirs\nlink: https://a.example\n---\n');
    expect(lostOf(team.name, 'One')).toEqual({ title: 'Mine' });
  });
});
