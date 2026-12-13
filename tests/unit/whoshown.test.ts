import { describe, expect, it } from 'vitest';
import { whoShown } from '../../src/lib/whoshown';
import type { Block, Row } from '../../src/lib/script';

const row = (speaker: string): Row => ({ type: 'row', id: speaker + Math.random(), note: '', more: '', speaker } as Row);
const section = (title: string): Block => ({ type: 'section', title, note: '' });
const names = (blocks: Block[]) => {
  const shown = whoShown(blocks);
  return blocks.map((b) => (b.type === 'row' ? (shown.has(b) ? b.speaker : '-') : '§'));
};

describe('whoShown (UI-4)', () => {
  it('names a speaker where they start, never the narrator', () => {
    expect(names([row(''), row('Ana'), row('Ana'), row(''), row('Ana'), row('Sam')])).toEqual(['-', 'Ana', '-', '-', 'Ana', 'Sam']);
  });

  it('names the speaker again on the first row of a section', () => {
    expect(names([row('Ana'), row('Sam'), section('Middle'), row('Sam'), row('Sam')])).toEqual(['Ana', 'Sam', '§', 'Sam', '-']);
  });

  it('names no one when the script has one voice', () => {
    expect(names([row('Ana'), section('Middle'), row('Ana')])).toEqual(['-', '§', '-']);
    expect(names([row(''), row('')])).toEqual(['-', '-']);
    expect(names([])).toEqual([]);
  });
});
