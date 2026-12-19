import { describe, expect, it } from 'vitest';
import { lastUsed, moveOut, unusedFiles, usedNames } from '../../src/lib/prune';
import { addAsset } from '../../src/lib/folder';
import { writeText } from '../../src/lib/files';
import { memFolder } from '../../src/lib/memfolder';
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

describe('unusedFiles', () => {
  // YT-2: a thumbnail uploaded on Export › Published video is in no row, and must never be offered for clearing out.
  it('leaves out the published video’s thumbnail, whatever its case, and lists the rest', async () => {
    const dir = await memFolder('prune-thumbnail');
    for (const name of ['Leaf.JPG', 'Video Thumb.png', 'old.png']) await addAsset(dir, new File([name], name));
    const s = script('- assets/Leaf.JPG');
    expect((await unusedFiles(dir, s)).map((f) => f.name)).toEqual(['old.png', 'Video Thumb.png']);
    await writeText(dir, 'video.md', '---\nthumbnail: assets/video thumb.png\n---\n');
    expect((await unusedFiles(dir, s)).map((f) => f.name)).toEqual(['old.png']);
  });
  it('never moves out the thumbnail, even when it was chosen after the list was read', async () => {
    const dir = await memFolder('prune-thumbnail-late');
    for (const name of ['cover.png', 'old.png']) await addAsset(dir, new File([name], name));
    await writeText(dir, 'video.md', '---\nthumbnail: assets/cover.png\n---\n');
    expect((await moveOut(dir, ['cover.png', 'old.png'])).map((m) => m.name)).toEqual(['old.png']);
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

