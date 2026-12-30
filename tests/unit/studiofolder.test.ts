import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { memFolder } from '../../src/lib/memfolder';
import { follow } from '../../src/lib/news';
import { addVersion } from '../../src/lib/history';
import { splitOff } from '../../src/lib/branches';
import { writeChapter } from '../../src/lib/chapters';
import { addNote } from '../../src/lib/comments';
import { writeChange, writeFolded } from '../../src/lib/changefiles';
import { writeEditing } from '../../src/lib/editing';
import { writeBackNote } from '../../src/lib/backnotes';
import { removePerson, savePerson } from '../../src/lib/people';
import { writeSummary } from '../../src/lib/summary';
import { addWord } from '../../src/lib/words';
import { addHide } from '../../src/lib/prescreenhides';
import { addScreening } from '../../src/lib/screening';
import { addTaken } from '../../src/lib/rulebook';
import { pickPage } from '../../src/lib/screenpages';

// Every kind of file the app writes in `.studio/` (docs/studio-folder.md), written with a fixed clock and fixed random
// ids, and compared byte for byte with the folder as the app wrote it before the record store (CR-8, the plan agreed
// 2026-12-09: "files on disk byte for byte the same"). `UPDATE_GOLDEN=1` rewrites the golden file: only for a change
// to the format that docs/studio-folder.md also describes.
const GOLDEN = 'tests/fixtures/studio-folder.json';

async function files(dir: FileSystemDirectoryHandle, path = ''): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for await (const [name, entry] of (dir as unknown as AsyncIterable<[string, FileSystemHandle]>)) {
    const at = path ? `${path}/${name}` : name;
    if (entry.kind === 'directory') Object.assign(out, await files(entry as FileSystemDirectoryHandle, at));
    else {
      const file = await (entry as FileSystemFileHandle).getFile();
      out[at] = name.endsWith('.gz')
        ? await new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).text()
        : await file.text();
    }
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

describe('the .studio folder, byte for byte', () => {
  afterEach(() => vi.useRealTimers());

  it('writes every kind of file exactly as before', async () => {
    let n = 0;
    vi.spyOn(crypto, 'getRandomValues').mockImplementation(((a: Uint8Array) => {
      for (let i = 0; i < a.length; i++) a[i] = (n++ * 7 + 3) % 256;
      return a;
    }) as never);
    vi.useFakeTimers({ toFake: ['Date'] });
    let clock = Date.parse('2026-12-09T10:00:00.123Z');
    const tick = () => new Date((clock += 1234));
    vi.setSystemTime(clock);

    const root = await memFolder(`studio-golden-${Math.random()}`);
    const dir = await root.getDirectoryHandle('Episode 03', { create: true });
    follow(root, dir);

    vi.setSystemTime(tick());
    const v1 = await addVersion(dir, { parents: [], who: 'Sam', kind: 'edit', text: '# A\n', note: 'First' }, new Date(clock));
    vi.setSystemTime(tick());
    await addVersion(dir, { parents: [v1.id], who: 'Ana', kind: 'review', text: '# B\n', note: 'Sent for review', message: 'Have a look', official: true, series: 'r' }, new Date(clock));
    vi.setSystemTime(tick());
    await writeChapter(dir, [['20261209T100001Z_aaaa.json', v1]], new Date(clock));
    vi.setSystemTime(tick());
    await addNote(dir, { kind: 'comment', who: 'Ana', row: 'k3f9a', text: 'A source?', quote: 'leaf' } as never, new Date(clock));
    vi.setSystemTime(tick());
    await writeChange(dir, 'Sam', { rows: { k3f9a: [null, { dialogue: 'Hi', onScreen: '', files: [], note: '' }] } } as never, new Date(clock));
    vi.setSystemTime(tick());
    await writeFolded(dir, { sha256: 'abc', changes: ['x.json'] });
    vi.setSystemTime(tick());
    await writeEditing(dir, { v: 1, who: 'Sam Lee', since: new Date(clock).toISOString(), seen: new Date(clock).toISOString(), last_written: '' });
    vi.setSystemTime(tick());
    await writeBackNote(dir, { id: 'note1234', by: 'Ana', who: 'Ana', made: new Date(clock).toISOString(), text: 'Lovely.' }, new Date(clock));
    vi.setSystemTime(tick());
    const priya = await savePerson(root, { name: ' Priya ', role: 'Reviewer', email: 'p@example.org', linkedin: '' }, 'Sam', new Date(clock));
    vi.setSystemTime(tick());
    await removePerson(root, priya, 'Sam', new Date(clock));
    vi.setSystemTime(tick());
    await writeSummary(dir, { print: 'p', head: { title: 'A', status: 'draft', edited: 1, who: 'Sam' } as never, counts: { missing: 0, flagged: 0, takeSeconds: 0, words: 1, dirs: [] }, forAll: { by: {}, anyone: { review: false, replies: 0, back: false } } as never, who: 'Sam' });
    vi.setSystemTime(tick());
    await splitOff(dir, 'Shorter cut', 'Sam', v1, new Date(clock)); // so the files before it keep their ids (HI-4c)
    vi.setSystemTime(tick());
    await addWord(dir, 'Zorbleton', 'Sam', new Date(clock)); // after, for the same reason (SP-1)
    vi.setSystemTime(tick());
    await addHide(dir, 'ben00001', 'k3f9a', 'Sam', new Date(clock)); // and after that (WL-2a)
    vi.setSystemTime(tick());
    await addScreening(dir, [{ row: 'k3f9a', words: 'simple', note: 'The team says "everyday" for this.', swap: 'everyday', lesson: 'Say everyday', path: 'Lessons/say-everyday' }], 'Sam', new Date(clock)); // WL-2f
    vi.setSystemTime(tick());
    await pickPage(root, 'Style guide', true, 'Sam', new Date(clock)); // WL-2g
    vi.setSystemTime(tick());
    await addHide(dir, '20261228T100000123Z_k2m9qa7x#0', 'k3f9a', 'Sam', new Date(clock), 'used');
    vi.setSystemTime(tick());
    await addTaken(root, { comments: ['n1', 'n2'] }, 'Sam', new Date(clock)); // WL-6
    vi.setSystemTime(tick());
    await addHide(dir, 'ben00001', 'k3f9a', 'Sam', new Date(clock), 'applies', { why: 'Same mistake', title: 'Say everyday', words: 'simple' }); // WL-7
    vi.setSystemTime(tick());
    const picked = await addTaken(root, { comments: ['n3'], picks: [ // WL-10
      { kind: 'new', was: '', rule: 'Title every chart.', not: '', from: ['n3'], kept: true, saved: { rule: 'Give every chart a title.', not: 'a map' } },
      { kind: 'new', was: '', rule: 'Warmer colours.', not: '', from: ['n3'], kept: false, why: 'One taste' },
    ] }, 'Sam', new Date(clock));
    vi.setSystemTime(tick());
    await addTaken(root, { learnt: [picked] }, 'Sam', new Date(clock));

    const now = { ...(await files(root)) };
    if (process.env.UPDATE_GOLDEN) writeFileSync(GOLDEN, JSON.stringify(now, null, 2) + '\n');
    const golden = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    expect(Object.keys(now), 'the same files, by name').toEqual(Object.keys(golden));
    for (const name of Object.keys(golden)) expect(now[name], `${name}: the same bytes`).toBe(golden[name]);
  });
});
