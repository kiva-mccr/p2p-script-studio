// The selected words' earlier wordings, for Pick from before (CM-8, lib/wordings.md).
import { describe, expect, it } from 'vitest';
import { wordings } from '../../src/lib/wordings';
import type { Version } from '../../src/lib/history';

const cell = 'Every leaf is running a food factory.';

const version = (dialogue: string, who: string, when: string): Version => ({
  v: 1, id: when, parents: [], who, when, kind: 'edit', note: '', sha256: '',
  text: `---\ntitle: T\n---\n\n## 1 <!-- id: r1 -->\nDialogue:\n${dialogue}\n\nOn screen:\nA leaf.\n`,
});
const same = (t: string) => t;

describe('wordings (CM-8)', () => {
  it('lists the selected words as each version wrote them, oldest first, each once, now last', () => {
    const versions = [
      version('Every leaf is running a tiny factory.', 'Kiva', '2026-12-01T09:00:00Z'),
      version('Every leaf is running a tiny factory.', 'Sam', '2026-12-01T10:00:00Z'),
      version('Every leaf is running a little factory.', 'Kiva', '2026-12-02T09:00:00Z'),
      version('A leaf is running a small factory.', 'Ben', '2026-12-02T10:00:00Z'), // other words changed too
      version(cell, 'Kiva', '2026-12-03T11:00:00Z'),
    ];
    expect(wordings(versions, 'r1', 'dialogue', cell, 'food factory', same)).toEqual([
      { text: 'tiny factory', who: 'Kiva', when: '2026-12-01T09:00:00Z', now: false },
      { text: 'little factory', who: 'Kiva', when: '2026-12-02T09:00:00Z', now: false },
      { text: 'food factory', who: '', when: '', now: true },
    ]);
  });
  it('has nothing for words not in the cell or a row not in the versions', () => {
    expect(wordings([], 'r1', 'dialogue', cell, 'gone', same)).toEqual([]);
    expect(wordings([version('Other.', 'Kiva', '2026-12-01T09:00:00Z')], 'r9', 'dialogue', cell, 'food', same)).toEqual([{ text: 'food', who: '', when: '', now: true }]);
  });
});
