import { describe, expect, it } from 'vitest';
import raw from '../../docs/example/Episode 04 - Why Is the Sea Salty/script.md?raw';
import plan from '../../docs/example/Episode 04 - Why Is the Sea Salty/plan.md?raw';
import { edited, savesBefore } from '../../src/lib/example';
import { fillSalt, SALT } from '../../src/lib/examplesalt';
import { listBranches } from '../../src/lib/branches';
import { flags, listNotes, threads } from '../../src/lib/comments';
import { listVersions } from '../../src/lib/history';
import { memFolder } from '../../src/lib/memfolder';
import { listing, readText } from '../../src/lib/read';
import { parseScript, writeScript, type Row } from '../../src/lib/script';

// The example's script mid-review (BX-20): its story is made from the newest text backwards, so a reworded row in
// docs/example must still find every edit, quote and row the story names.
describe('the sea salt example', () => {
  it('is a script on its second round, with a History, two lines, and review notes of every outcome', async () => {
    const folder = await memFolder('Example');
    await fillSalt(folder, raw, plan, { edited, savesBefore });
    const dir = await folder.getDirectoryHandle(SALT);
    expect(await readText(dir, 'script.md')).toBe(raw);
    expect(writeScript(parseScript(raw))).toBe(raw);
    const rows = parseScript(raw).blocks.filter((b): b is Row & { type: 'row' } => b.type === 'row');
    expect(rows).toHaveLength(14);

    // Every save changes something, and both sends are official.
    const saved = await listVersions(dir);
    for (const v of saved) {
      const from = saved.find((p) => p.id === v.parents[0]);
      if (from && v.kind !== 'split') expect(from.text, `${v.who}'s save of ${v.when}`).not.toBe(v.text);
    }
    expect(saved.filter((v) => v.note === 'Sent for review')).toHaveLength(2);
    expect(saved.filter((v) => v.kind === 'merge')).toHaveLength(1);
    const lines = await listBranches(dir);
    expect(lines.map((b) => [b.name, !!b.closed])).toEqual([['Plainer words', true], ['One-minute cut', false]]);

    // Six suggestions: two accepted, one rejected, three open, one of which would put accepted words back.
    const all = threads(await listNotes(dir));
    const suggestions = all.filter((t) => t.comment.kind === 'suggestion');
    expect(suggestions).toHaveLength(6);
    expect(suggestions.filter((t) => t.decision === 'accepted')).toHaveLength(2);
    expect(suggestions.filter((t) => t.decision === 'rejected')).toHaveLength(1);
    const open = suggestions.filter((t) => !t.decision);
    // An open suggestion's words are in the script as it is now; an accepted one's new words are.
    for (const t of open) expect(rows.find((r) => r.id === t.comment.row)!.dialogue).toContain(t.comment.quote);
    for (const t of suggestions.filter((t) => t.decision === 'accepted')) expect(rows.find((r) => r.id === t.comment.row)!.dialogue).toContain(t.comment.replace);
    // Comments: three resolved (two kept as lessons), three open, two of them linking to a row that exists.
    const comments = all.filter((t) => t.comment.kind === 'comment');
    expect(comments.filter((t) => t.resolved)).toHaveLength(3);
    expect(comments.filter((t) => !t.resolved)).toHaveLength(3);
    const links = comments.flatMap((t) => [t.comment, ...t.replies]).flatMap((n) => [...(n.text ?? '').matchAll(/\]\(#row\/(\w+)\)/g)].map((m) => m[1]));
    expect(links).toHaveLength(2);
    for (const id of links) expect(rows.map((r) => r.id)).toContain(id);
    expect([...flags(await listNotes(dir), rows.map((r) => r.id)).values()].map((f) => f.text).sort()).toEqual(['Needs a source', 'Needs a source', 'Rain shot is waiting on rain.']);
    const lessons = (await listing(await (await folder.getDirectoryHandle('wiki')).getDirectoryHandle('Lessons'))).map((e) => e.name).sort();
    expect(lessons).toEqual(['cite-a-number-the-day-you-write-it.md', 'reuse-a-drawing-the-class-already-knows.md']);
  });
});
