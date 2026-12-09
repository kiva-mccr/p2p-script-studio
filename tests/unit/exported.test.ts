import { describe, expect, it } from 'vitest';
import example from '../../docs/example/Episode 03 - How Photosynthesis Works/script.md?raw';
import { numbered, numberedById, oneLine, readSeconds, saidInTime, screenplay, standOf, timedWords, walk, wordsOut } from '../../src/lib/exported';
import { blankRow, parseScript, rows } from '../../src/lib/script';
import { layout } from '../../src/lib/timeline';

const script = parseScript(example);

describe('the script as exported', () => {
  it('walks every block in order, numbering rows and not sections', () => {
    const walked = walk(script);
    expect(walked).toHaveLength(script.blocks.length);
    expect(walked.map((w) => ('row' in w ? w.row : w.section))).toEqual(script.blocks);
    expect(numbered(script).map((r) => r.n)).toEqual(rows(script).map((_, i) => i + 1));
    expect(numbered(script).map((r) => r.row)).toEqual(rows(script));
    const third = rows(script)[2];
    expect(numberedById(script).get(third.id)).toEqual({ row: third, n: 3 });
  });

  it('gives the title line: the version and a status that is not draft', () => {
    expect(standOf('status: approved', 'r3')).toBe('r3 · Approved');
    expect(standOf('status: draft', '')).toBe('Draft');
    expect(standOf(null, '')).toBe('Draft');
  });

  it('turns text to one line, and marks other apps lack to plain words', () => {
    expect(oneLine(' a \n  b\n')).toBe('a b');
    expect(wordsOut('~~old~~ **new** [site](https://example.com) $x^2$ fact[@smith]')).toBe('old **new** site (https://example.com) x^2 fact');
  });

  it('gives a row’s read time from its words', () => {
    expect(readSeconds({ ...blankRow('a'), dialogue: 'one two three' }, 180)).toBe(1);
  });

  it('applies the screenplay settings once for Fountain, Final Draft and their preview', () => {
    const first = (how: Parameters<typeof screenplay>[1]) => screenplay(script, how).find((s) => 'row' in s) as Extract<ReturnType<typeof screenplay>[number], { row: unknown }>;
    const on = first({ speaker: 'SAM', scenes: true, numbers: true, files: true });
    expect(on.n).toBe(1);
    expect(on.files).toEqual(rows(script)[0].files);
    expect(on.own).toBe(!!rows(script)[0].speaker);
    expect(on.speaker).toBe(rows(script)[0].speaker || 'SAM');
    const off = first({ speaker: 'SAM', scenes: true, numbers: false, files: false });
    expect(off.n).toBe(0);
    expect(off.files).toEqual([]);
    expect(screenplay(script, { speaker: '', scenes: true, numbers: true, files: true })).toHaveLength(script.blocks.length);
  });

  it('times the rows that are said, and leaves out a row with no words', () => {
    const length = (row: { dialogue: string }) => ({ seconds: row.dialogue.trim() ? 2 : 1, take: false });
    const silent = { ...script, blocks: [...script.blocks, { ...blankRow('zzzzz'), onScreen: 'Just a picture' }] };
    const said = saidInTime(silent, layout(silent, length).blocks, length);
    expect(said.map((s) => s.row.id)).toEqual(rows(script).filter((r) => r.dialogue.trim()).map((r) => r.id));
    const timed = timedWords(said);
    expect(timed[0].row).toBe(said[0].n);
    expect(timed[0].words[0].start).toBe(said[0].block.start + said[0].words[0].start);
    expect(timed[1].words[0].start).toBeGreaterThanOrEqual(timed[0].end - 1e-9);
  });
});
