import { describe, expect, it } from 'vitest';
import { lastUsed, size, usedNames } from '../../src/lib/prune';
import { parseScript } from '../../src/lib/script';
import type { Version } from '../../src/lib/history';

const script = (files: string) => parseScript(`## 1 <!-- id: a1 -->\nDialogue:\nHi\n\nFiles:\n${files}\n`);
const version = (id: string, when: string, text: string, official = false): Version =>
  ({ v: 1, id, parents: [], who: 'Sam', when, kind: official ? 'official' : 'edit', note: '', sha256: '', text, ...(official ? { series: 'r' } : {}) });

describe('usedNames', () => {
  it('names every assets/ file a row lists, timeline-only and credited ones too, in lower case', () => {
    const s = script('- assets/Leaf.JPG [@okafor]\n- assets/icon.png (timeline)\n- [A link](https://example.com/x.png)\n- Drone shot (to film)\n- other/thing.png');
    expect([...usedNames(s)].sort()).toEqual(['icon.png', 'leaf.jpg']);
  });
});

describe('lastUsed', () => {
  const versions = [
    version('a', '2026-11-03T10:00:00Z', 'Files:\n- assets/old.mp4', true),
    version('b', '2026-11-05T10:00:00Z', 'Files:\n- assets/old.mp4\n- assets/v1.png'),
    version('c', '2026-11-21T10:00:00Z', 'Files:\n- assets/new.png'),
  ];
  it('finds the newest version naming each file, with its official name when it has one', () => {
    const found = lastUsed(versions, ['old.mp4', 'v1.png', 'never.pdf']);
    expect(found.get('old.mp4')).toEqual({ name: '', when: '2026-11-05T10:00:00Z' });
    expect(found.get('v1.png')).toEqual({ name: '', when: '2026-11-05T10:00:00Z' });
    expect(found.has('never.pdf')).toBe(false);
    expect(lastUsed(versions.slice(0, 1), ['old.mp4']).get('old.mp4')).toEqual({ name: 'r1', when: '2026-11-03T10:00:00Z' });
  });
});

describe('size', () => {
  it('reads like the mock-up', () => {
    expect([size(212e6), size(4.1e6), size(820e3), size(10)]).toEqual(['212 MB', '4.1 MB', '820 KB', '1 KB']);
  });
});
