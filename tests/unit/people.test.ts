import { describe, expect, it } from 'vitest';
import example from '../../docs/example/Episode 03 - How Photosynthesis Works/script.md?raw';
import { toFdx } from '../../src/lib/fdx';
import { toFountain } from '../../src/lib/fountain';
import { merge } from '../../src/lib/merge';
import { canHelpPicture, contactLine, creditedOn, helpPicture, linkedinUrl, listPeople, savePerson, mergeCredits, readCredits, shownCredits, writeCredits, type Credit } from '../../src/lib/people';
import { frontOf, parseScript, writeScript } from '../../src/lib/script';
import { memFolder } from '../../src/lib/memfolder';
import { share } from '../../src/lib/share';

const kiva: Credit = { id: 'k1', name: 'Kiva', role: 'Writer' };
const sam: Credit = { id: 's1', name: 'Sam', role: 'Narrator' };
const lee: Credit = { id: 'l1', name: 'Lee', role: 'Animated the leaf, and the "chloroplast"' };
const withCredits = (text: string, credits: Credit[]) => {
  const script = parseScript(text);
  script.front = writeCredits(script.front, credits);
  return writeScript(script);
};

describe('credits in the front matter', () => {
  it('are one line of JSON that reads back the same, and the line goes when there are none', () => {
    const front = writeCredits('title: X\nstatus: draft', [kiva, lee])!;
    expect(front.split('\n')).toHaveLength(3);
    expect(front).toContain('credits: [{"id":"k1","name":"Kiva","role":"Writer"},');
    expect(readCredits(front)).toEqual([kiva, lee]);
    expect(writeCredits(front, [])).toBe('title: X\nstatus: draft');
    expect(writeCredits(null, [])).toBeNull();
  });
  it('a line that cannot be read gives no credits, and nameless ones are left out of exports', () => {
    expect(readCredits('credits: [oops')).toEqual([]);
    expect(readCredits('title: X')).toEqual([]);
    expect(shownCredits(writeCredits('', [kiva, { id: 'x', name: ' ', role: '' }]))).toEqual([kiva]);
  });
  it('keep the rest of the script as it was', () => {
    const text = withCredits(example, [kiva]);
    expect(withCredits(text, [])).toBe(example);
  });
});

describe('two saves at once', () => {
  it('takes the side that changed', () => {
    expect(mergeCredits([kiva], [kiva, sam], [kiva])).toEqual([kiva, sam]);
    expect(mergeCredits([kiva], [kiva], [])).toEqual([]);
  });
  it('when both changed, keeps theirs with yours on top', () => {
    // They added Lee; you added Sam and changed Kiva's blurb.
    const mine = [{ ...kiva, role: 'Wrote it' }, sam];
    expect(mergeCredits([kiva], mine, [kiva, lee])).toEqual([{ ...kiva, role: 'Wrote it' }, lee, sam]);
    // You took Kiva out; they added Lee.
    expect(mergeCredits([kiva, sam], [sam], [kiva, sam, lee])).toEqual([sam, lee]);
  });
  it('are combined by lib/merge without a clash', () => {
    const base = withCredits(example, [kiva]);
    const result = merge(base, withCredits(example, [kiva, sam]), withCredits(example, [kiva, lee]));
    expect(result.clashes).toEqual([]);
    expect(readCredits(parseScript(result.text({})).front)).toEqual([kiva, lee, sam]);
  });
});

describe('credits in exports', () => {
  const script = parseScript(example);
  it('Fountain lists them on the title page', () => {
    const out = toFountain(script, 'How Photosynthesis Works', 'Draft', 'Nov 13, 2026', undefined, [kiva, { id: 'x', name: 'Jo', role: '' }]);
    expect(out).toContain('Author: Kiva, Sam\nCredits:\n    Kiva, Writer\n    Jo\nDraft date:');
    expect(toFountain(script, 'T', 'Draft', 'Nov 13, 2026')).not.toContain('Credits:');
  });
  it('Final Draft lists them on the title page', () => {
    const out = toFdx(script, 'T', 'Draft', 'Nov 13, 2026', undefined, [lee]);
    expect(out).toContain('<Text>Credits</Text></Paragraph>\n<Paragraph Alignment="Center" Type="General"><Text>Lee, Animated the leaf, and the &quot;chloroplast&quot;</Text>');
  });
  it('Copy for Teams adds one line of names and blurbs', () => {
    const shared = share({ title: 'T', link: 'https://x.org', status: 'draft', version: '', who: '', when: 0, open: 0, voice: 0 },
      parseScript(withCredits(example, [kiva, sam])));
    expect(shared.text).toContain('\nCredits: Kiva, Writer · Sam, Narrator\n');
    expect(shared.html).toContain('<br>Credits: Kiva, Writer · Sam, Narrator<br>');
  });
});

describe('contact details', () => {
  it('show on one line, and LinkedIn becomes a link', () => {
    expect(contactLine({ email: 'sam@example.org', linkedin: 'linkedin.com/in/sam' })).toBe('sam@example.org · linkedin.com/in/sam');
    expect(contactLine({ email: '', linkedin: '' })).toBe('');
    expect(linkedinUrl('linkedin.com/in/sam')).toBe('https://linkedin.com/in/sam');
    expect(linkedinUrl('https://www.linkedin.com/in/sam')).toBe('https://www.linkedin.com/in/sam');
  });
});

// AR-10g: People reads only each script's front matter, the start of the file, to find who is credited where.
describe('the scripts that credit each person', () => {
  const put = async (root: FileSystemDirectoryHandle, path: string, text: string) => {
    const parts = path.split('/');
    let dir = root;
    for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create: true });
    const w = await (await dir.getFileHandle(parts.at(-1)!, { create: true })).createWritable();
    await w.write(text);
    await w.close();
  };
  const scriptWith = (title: string, credits: Credit[], rows = '') =>
    `---\ntitle: ${title}\n${writeCredits(null, credits)}\n---\n\n## 1 <!-- id: aaaaa -->\nDialogue:\n${rows}\n`;

  it('finds the front matter only once its closing line is whole', () => {
    expect(frontOf('---\ntitle: A\n---\n## 1')).toBe('title: A');
    expect(frontOf('---\r\ntitle: A\r\n---\r\n')).toBe('title: A');
    expect(frontOf('---\ntitle: A\n---')).toBeNull(); // the last line may be cut short: never read
    expect(frontOf('---\ntitle: A\n')).toBeNull();
    expect(frontOf('## 1\n---\n')).toBeNull();
  });

  it('reads every script, a long credits line too, and skips folders without one', async () => {
    const root = await memFolder('credited-on');
    const many = Array.from({ length: 400 }, (_, i) => ({ id: `p${i}`, name: `Person ${i}`, role: 'Helped with the leaf scene' }));
    await put(root, 'Trailer/script.md', scriptWith('Trailer', [kiva, sam], 'Hello. '.repeat(5000)));
    await put(root, 'Long/script.md', scriptWith('Long credits', [...many, kiva]));
    await put(root, 'Water/script.md', '## 1 <!-- id: bbbbb -->\nDialogue:\nNo front matter.\n');
    await put(root, 'Empty/notes.txt', 'no script here');
    await put(root, '.studio/script.md', scriptWith('Not a script', [lee]));
    const on = await creditedOn(root);
    expect(writeCredits(null, many)!.length).toBeGreaterThan(16 * 1024);
    expect(on.get('k1')?.map((s) => s.title).sort()).toEqual(['Long credits', 'Trailer']);
    expect(on.get('s1')).toEqual([{ path: ['Trailer'], title: 'Trailer' }]);
    expect(on.get('p399')).toEqual([{ path: ['Long'], title: 'Long credits' }]);
    expect(on.has('l1')).toBe(false);
  });
});

// Credits (the user, 2026-12-19): anyone may add a picture for someone with none, or change one a helper added, but a
// picture the person chose for themselves is never replaced, and one they choose later takes the helper's place.
describe('pictures added for someone else', () => {
  const pic = (letter: string) => `data:image/jpeg;base64,${letter.repeat(8)}`;
  const blank = { role: '', email: '', linkedin: '' };

  it('help where there is none, can be changed or removed, and never replace a picture of their own', async () => {
    const root = await memFolder('help-picture');
    const jo = await savePerson(root, { name: 'Jo', ...blank }, 'Kiva', new Date('2026-12-19T01:00:00Z'));
    const ana = await savePerson(root, { name: 'Ana', ...blank, picture: pic('A') }, 'Ana', new Date('2026-12-19T01:00:00Z'), false, true);
    expect(canHelpPicture(jo)).toBe(true);
    expect(canHelpPicture(ana)).toBe(false); // a picture from before helpers existed is the person's own

    const helped = await helpPicture(root, jo.id, pic('B'), 'Kiva', new Date('2026-12-19T01:01:00Z'));
    expect(helped).toMatchObject({ picture: pic('B'), pictureBy: 'Kiva' });
    expect(await helpPicture(root, jo.id, pic('C'), 'Sam', new Date('2026-12-19T01:02:00Z'))).toMatchObject({ picture: pic('C'), pictureBy: 'Sam' });
    expect(await helpPicture(root, ana.id, pic('D'), 'Kiva', new Date('2026-12-19T01:03:00Z'))).toBe(false);

    // Another save of Jo from anywhere else (contact details) keeps who added the picture.
    await savePerson(root, { ...jo, email: 'jo@example.org' }, 'Kiva', new Date('2026-12-19T01:04:00Z'));
    let now = await listPeople(root);
    expect(now.find((p) => p.id === jo.id)).toMatchObject({ email: 'jo@example.org', picture: pic('C'), pictureBy: 'Sam' });
    expect(now.find((p) => p.id === ana.id)?.picture).toBe(pic('A'));

    // Jo's own picture (Settings › You saves with `own`, no pictureBy) is theirs from then on.
    await savePerson(root, { ...jo, picture: pic('E') }, 'Jo', new Date('2026-12-19T01:05:00Z'), false, true);
    expect(await helpPicture(root, jo.id, pic('F'), 'Kiva', new Date('2026-12-19T01:06:00Z'))).toBe(false);
    now = await listPeople(root);
    expect(now.find((p) => p.id === jo.id)).toMatchObject({ picture: pic('E') });
    expect(now.find((p) => p.id === jo.id)?.pictureBy).toBeUndefined();

    // Removing a helper's picture gives the letter back.
    const lee = await savePerson(root, { name: 'Lee', ...blank }, 'Kiva', new Date('2026-12-19T01:07:00Z'));
    await helpPicture(root, lee.id, pic('G'), 'Kiva', new Date('2026-12-19T01:08:00Z'));
    expect(await helpPicture(root, lee.id, '', 'Kiva', new Date('2026-12-19T01:09:00Z'))).not.toHaveProperty('picture');

    // Your own picture from Credits is yours: you can change it again, nobody else can.
    const kiva = await savePerson(root, { name: 'Kiva', ...blank }, 'Kiva', new Date('2026-12-19T01:10:00Z'));
    expect(await helpPicture(root, kiva.id, pic('H'), 'Kiva', new Date('2026-12-19T01:11:00Z'))).not.toHaveProperty('pictureBy');
    expect(await helpPicture(root, kiva.id, pic('I'), 'Kiva', new Date('2026-12-19T01:12:00Z'))).toMatchObject({ picture: pic('I') });
    expect(await helpPicture(root, kiva.id, pic('J'), 'Sam', new Date('2026-12-19T01:13:00Z'))).toBe(false);
  });

  it('a pictureBy without a picture, or with one that is no picture, is dropped', async () => {
    const root = await memFolder('help-picture-odd');
    const odd = await savePerson(root, { name: 'Odd', ...blank, pictureBy: 'Kiva' }, 'Kiva', new Date(), false, true);
    expect(odd).not.toHaveProperty('pictureBy');
  });
});
