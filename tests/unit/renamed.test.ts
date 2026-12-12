import { afterEach, describe, expect, it, vi } from 'vitest';
import { addNote, listNotes, threads } from '../../src/lib/comments';
import { readEditing, writeEditing } from '../../src/lib/editing';
import { pick } from '../../src/lib/forme';
import { addVersion, listVersions } from '../../src/lib/history';
import { memFolder } from '../../src/lib/memfolder';
import { listPeople, savePerson } from '../../src/lib/people';
import { asNow, nowNamed, setRenamed } from '../../src/lib/renamed';
import { parseScript, withAuthor } from '../../src/lib/script';
import { drawn, who } from '../../src/lib/who.svelte';

// ME-1: a rename is one note in the folder's people; every record is shown under the name its writer has now, and
// the record itself is never changed.
afterEach(() => setRenamed([]));

describe('a person’s earlier names', () => {
  it('lead to the name they have now, however the letters were written', () => {
    setRenamed([{ name: 'Sam K', was: ['Sam', 'Sammy'] }, { name: 'Ana' }]);
    expect(nowNamed('Sam')).toBe('Sam K');
    expect(nowNamed(' sammy ')).toBe('Sam K');
    expect(nowNamed('Ana')).toBe('Ana');
    expect(nowNamed('Lee')).toBe('Lee');
  });
  it('a name someone has today is never taken for another person’s earlier one', () => {
    setRenamed([{ name: 'Sam K', was: ['Sam'] }, { name: 'Sam' }]);
    expect(nowNamed('Sam')).toBe('Sam');
  });
  it('their own name in other letters is theirs too', () => {
    setRenamed([{ name: 'Sam', was: ['sam'] }]);
    expect(nowNamed('sam')).toBe('Sam');
    expect(nowNamed('SAM')).toBe('Sam');
  });
  it('a record nobody in it was renamed comes back itself; a renamed one as one copy, the record left as written', () => {
    const lee = { who: 'Lee', text: 'x' };
    const sam = { who: 'Sam and Lee', text: 'y' };
    expect(asNow(lee, 'who')).toBe(lee);
    setRenamed([{ name: 'Sam K', was: ['Sam'] }]);
    expect(asNow(lee, 'who')).toBe(lee);
    const shown = asNow(sam, 'who');
    expect(shown).toEqual({ who: 'Sam K and Lee', text: 'y' });
    expect(asNow(sam, 'who')).toBe(shown);
    expect(sam.who).toBe('Sam and Lee');
    setRenamed([{ name: 'Samuel', was: ['Sam', 'Sam K'] }]);
    expect(asNow(sam, 'who').who).toBe('Samuel and Lee');
  });
});

describe('what was written under an earlier name', () => {
  it('comments and History read under the new name, the comment stays its writer’s to edit, and the files are as written', async () => {
    const dir = await memFolder('renamed-records');
    const note = await addNote(dir, { kind: 'comment', who: 'Sam', row: 'r1', field: 'dialogue', text: 'First.' });
    await addVersion(dir, { parents: [], who: 'Sam and Lee', kind: 'edit', text: '# T\n' });
    setRenamed([{ name: 'Sam K', was: ['Sam'] }]);
    await addNote(dir, { kind: 'edit', who: 'Sam K', about: note.id, text: 'Changed.' });
    const notes = await listNotes(dir);
    expect(notes.map((n) => n.who)).toEqual(['Sam K', 'Sam K']);
    expect(threads(notes)[0].comment.text).toBe('Changed.'); // an edit by the same person under the new name counts
    expect((await listVersions(dir)).map((v) => v.who)).toEqual(['Sam K and Lee']);
    setRenamed([]);
    expect((await listNotes(dir)).map((n) => n.who).sort()).toEqual(['Sam', 'Sam K']); // the files never changed
  });
  it('a renamed person with the script open under both names is one person, the newest seen', async () => {
    const dir = await memFolder('renamed-editing');
    const from = Date.now();
    const at = (ms: number) => new Date(from - ms).toISOString();
    await writeEditing(dir, { v: 1, who: 'Sam', since: at(9000), seen: at(5000), last_written: at(5000) });
    await writeEditing(dir, { v: 1, who: 'Sam K', since: at(2000), seen: at(1000), last_written: at(1000) });
    expect((await readEditing(dir)).length).toBe(2);
    setRenamed([{ name: 'Sam K', was: ['Sam'] }]);
    expect((await readEditing(dir)).map((e) => [e.who, e.since])).toEqual([['Sam K', at(2000)]]);
  });
  it('For me finds you in a summary left under your earlier name', () => {
    const waiting = { review: true, replies: 2, back: false, finds: 0 };
    const all = { by: { sam: waiting }, anyone: { review: false, replies: 0, back: false, finds: 0 } };
    expect(pick(all, 'Sam K')).toEqual(all.anyone);
    setRenamed([{ name: 'Sam K', was: ['Sam'] }]);
    expect(pick(all, 'Sam K')).toEqual(waiting);
    expect(pick(all, 'Lee')).toEqual(all.anyone);
  });
  it('a renamed author is listed once, under the new name', () => {
    const script = parseScript('---\ntitle: T\nauthors: [Ana, Sam]\n---\n');
    expect(withAuthor(script, 'Sam K').front).toContain('authors: [Ana, Sam, Sam K]');
    setRenamed([{ name: 'Sam K', was: ['Sam'] }]);
    expect(withAuthor(script, 'Sam K').front).toContain('authors: [Ana, Sam K]');
    expect(withAuthor(script, 'Ana')).toBe(script);
  });
});

describe('the folder’s people', () => {
  it('keep a colour and earlier names through a change of anything else, and drop a colour that isn’t one', async () => {
    const root = await memFolder('renamed-people');
    const sam = await savePerson(root, { name: 'Sam K', role: '', email: '', linkedin: '', colour: '#A1B2C3', was: ['Sam'] }, 'Sam K', new Date('2026-12-01T10:00:00Z'));
    await savePerson(root, { ...sam, email: 'sam@example.org' }, 'Ana', new Date('2026-12-01T10:00:01Z'));
    await savePerson(root, { name: 'Ana', role: '', email: '', linkedin: '', colour: 'red; x' }, 'Ana', new Date('2026-12-01T10:00:02Z'));
    expect(await listPeople(root)).toEqual([
      { id: expect.any(String), name: 'Ana', role: '', email: '', linkedin: '' },
      { id: sam.id, name: 'Sam K', role: '', email: 'sam@example.org', linkedin: '', colour: '#a1b2c3', was: ['Sam'] },
    ]);
  });
  it('a picture is kept only as a small data: picture, through a change of anything else, and taken away with \'\'', async () => {
    const root = await memFolder('renamed-picture');
    const picture = 'data:image/jpeg;base64,/9j/4AAQ==';
    who.sit(root, 'Sam', true);
    // The newest file about a person counts, to the millisecond: no two changes share one.
    const change = async (to: Parameters<typeof who.change>[0]) => (await new Promise((done) => setTimeout(done, 3)), who.change(to));
    await change({ picture });
    await change({ colour: '4' });
    expect(who.picture('Sam')).toBe(picture);
    for (const bad of ['https://example.org/me.jpg', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:text/html;base64,PGI+', `data:image/png;base64,${'A'.repeat(60_000)}`, 'data:image/jpeg;base64,/9j" onerror="x']) {
      await change({ picture: bad }); // not a picture: the one before stays
      expect(who.picture('Sam')).toBe(picture);
      await savePerson(root, { name: bad.slice(0, 22), role: '', email: '', linkedin: '', picture: bad }, 'Lee'); // typed into a file by hand
    }
    expect((await listPeople(root)).filter((p) => p.picture).map((p) => p.name)).toEqual(['Sam']);
    await change({ name: 'Sam K' });
    expect(who.picture('Sam')).toBe(picture); // a record under the earlier name gets today's picture
    await change({ picture: '' });
    expect((await listPeople(root)).find((p) => p.name === 'Sam K')).toEqual({ id: expect.any(String), name: 'Sam K', role: '', email: '', linkedin: '', colour: '4', was: ['Sam'] });
    who.sit(null, '', false);
  });
  it('a window opened before someone renamed themselves saves their contact details without undoing it', async () => {
    const root = await memFolder('renamed-stale');
    const before = await savePerson(root, { name: 'Sam', role: '', email: '', linkedin: '' }, 'Ana');
    const tick = () => new Promise((done) => setTimeout(done, 3)); // the newest file counts, to the millisecond
    who.sit(root, 'Sam', true);
    await tick();
    await who.change({ name: 'Sam K', colour: '6', picture: 'data:image/png;base64,AAAA' });
    await tick();
    await savePerson(root, { ...before, email: 'sam@example.org' }, 'Ana'); // Ana's copy is from before
    expect(await listPeople(root)).toEqual([{ id: before.id, name: 'Sam K', role: '', email: 'sam@example.org', linkedin: '', colour: '6', was: ['Sam'], picture: 'data:image/png;base64,AAAA' }]);
    who.sit(null, '', false);
  });
  it('the people kept in this browser hold no picture', async () => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
    const root = await memFolder('renamed-kept');
    await savePerson(root, { name: 'Sam', role: '', email: '', linkedin: '', colour: '2', picture: 'data:image/png;base64,AAAA' }, 'Sam');
    who.sit(root, 'Sam', false);
    await who.refresh();
    expect(who.picture('Sam')).toBe('data:image/png;base64,AAAA');
    expect(JSON.parse(kept.get('people-now:renamed-kept')!)).toEqual([{ name: 'Sam', colour: '2' }]);
    who.sit(null, '', false);
    vi.unstubAllGlobals();
  });
  it('Settings › You: a colour adds you to the people; a new name keeps the earlier one, and another person’s name is refused', async () => {
    const root = await memFolder('renamed-you');
    await savePerson(root, { name: 'Ana', role: '', email: '', linkedin: '', was: ['Annie'] }, 'Ana');
    who.sit(root, 'Sam', true);
    await who.refresh();
    expect(who.refused(' ')).toBe('Type your name first.');
    expect(who.refused('ana')).toContain('Ana is already someone in this folder.');
    expect(who.refused('Annie')).toContain('Annie was their name before');
    expect(who.refused('Sammy J')).toBe('');
    asNow({ who: 'Lee' }, 'who'); // Lee wrote a comment read this visit, with no file among the people
    expect(who.refused('lee')).toContain('Someone called lee has written');
    expect(who.refused('Sam')).toBe(''); // your own name, written by you, is never refused
    const tick = () => new Promise((done) => setTimeout(done, 3)); // the newest file about a person counts, to the millisecond
    await who.change({ colour: '3' });
    expect(who.colour('Sam')).toBe('3');
    await tick();
    await who.change({ name: 'Sam K' });
    expect(who.renamedTo).toBe('Sam K');
    who.sit(root, 'Sam K', true);
    await tick();
    await who.change({ name: 'Samuel' });
    expect((await listPeople(root)).find((p) => p.name === 'Samuel')).toMatchObject({ colour: '3', was: ['Sam', 'Sam K'] });
    expect(who.colour('Sam')).toBe('3'); // a record under the first name gets today's colour
    expect(nowNamed('Sam K')).toBe('Samuel');
    // A tab still open under the first name changes the same person: one Samuel, never a second person called Sam.
    who.sit(root, 'Sam', true);
    await tick();
    await who.change({ colour: '#12ab34' });
    await who.change({ colour: 'red' }); // not a colour: the one before stays
    const people = await listPeople(root);
    expect(people.map((p) => p.name)).toEqual(['Ana', 'Samuel']);
    expect(people[1]).toMatchObject({ colour: '#12ab34', was: ['Sam', 'Sam K'] });
    who.sit(null, '', false);
  });
  it('a dot’s colours: a set colour by its token with a white letter, a pale colour of their own with a dark one', () => {
    expect(drawn('3')).toEqual({ fill: 'var(--person-3)', ink: 'var(--on-dark)' });
    expect(drawn('#ffee00')).toEqual({ fill: '#ffee00', ink: 'var(--ink)' });
    expect(drawn('#203040')).toEqual({ fill: '#203040', ink: 'var(--on-dark)' });
    expect(who.colour('Lee')).toBe(who.colour(' lee ')); // nobody picked: always the same for a name
    expect(Number(who.colour('Lee'))).toBeGreaterThanOrEqual(1);
  });
});
