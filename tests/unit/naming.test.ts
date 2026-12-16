import { describe, expect, it } from 'vitest';
import { cameraName, newName, renameInRows, toName } from '../../src/lib/naming';
import { parseScript, writeScript } from '../../src/lib/script';

// AS-10: name the files one by one.
describe('cameraName', () => {
  it("knows a camera's, a phone's and a screen grab's names", () => {
    for (const n of ['IMG_4021.mp4', 'DSC00071.jpg', 'DSCN1234.JPG', 'PXL_20261204_093112.jpg', 'Screenshot 2026-12-04 at 09.31.png', 'VID_2026.mp4', '20261204_093112.jpg', 'GOPR0042.MP4', 'WhatsApp Image 2026-12-04.jpeg'])
      expect(cameraName(n), n).toBe(true);
  });
  it('leaves names people gave alone', () => {
    for (const n of ['title-card.png', 'leaf-closeup.jpg', 'images of cells.png', 'dscription.png', 'take 12.mp4', 'imagine.png'])
      expect(cameraName(n), n).toBe(false);
  });
});

describe('toName', () => {
  const script = parseScript('# A\n\n## 1 <!-- id: a1 -->\nFiles:\n- assets/IMG_1.jpg\n- assets/leaf.jpg\n- assets/clips/DSC0001.jpg\n- [x](https://x.org/IMG_2.jpg)\n\n## 2 <!-- id: a2 -->\nFiles:\n- assets/IMG_1.jpg\n- assets/PXL_3.jpg\n');
  it('lists the files in assets/ with camera names, once, in order, with their rows; not missing ones', () => {
    expect(toName(script, new Set()).map((a) => [a.target, a.rows])).toEqual([['assets/IMG_1.jpg', [1, 2]], ['assets/PXL_3.jpg', [2]]]);
    expect(toName(script, new Set(['assets/PXL_3.jpg'])).map((a) => a.target)).toEqual(['assets/IMG_1.jpg']);
  });
});

describe('newName', () => {
  it("keeps the file's own extension and makes the name safe", () => {
    expect(newName('IMG_1.jpg', 'sunlit waves')).toBe('sunlit waves.jpg');
    expect(newName('IMG_1.jpg', 'sunlit-waves.jpg')).toBe('sunlit-waves.jpg');
    expect(newName('IMG_1.jpg', 'a/b: c?')).toBe('a b c.jpg');
  });
  it('is null for nothing typed, or the same name in other letters', () => {
    expect(newName('IMG_1.jpg', '   ')).toBeNull();
    expect(newName('IMG_1.jpg', 'img_1')).toBeNull();
  });
});

describe('renameInRows', () => {
  it("changes every row's Files line and Timeline mention, keeping the rest of each line", () => {
    const script = parseScript('# A\n\n## 1 <!-- id: a1 -->\nFiles:\n- assets/IMG_1.mp4 (edit: 0:01 to 0:03) [@credit] (timeline)\n- assets/other.png\n\nTimeline: without assets/IMG_1.mp4, collage\n\n## 2 <!-- id: a2 -->\nFiles:\n- assets/IMG_1.mp4\n');
    expect(renameInRows(script, 'assets/IMG_1.mp4', 'assets/waves.mp4')).toBe(true);
    const text = writeScript(script);
    expect(text).toContain('- assets/waves.mp4 (edit: 0:01 to 0:03) [@credit] (timeline)\n- assets/other.png');
    expect(text).toContain('Timeline: without assets/waves.mp4, place shares: assets/other.png');
    expect(text.match(/assets\/waves\.mp4/g)).toHaveLength(3);
    expect(text).not.toContain('IMG_1');
    expect(renameInRows(script, 'assets/IMG_1.mp4', 'assets/x.mp4')).toBe(false);
  });

  it('AS-12: a renamed picture keeps the place it shares in a collage', () => {
    const script = parseScript('# A\n\n## 1 <!-- id: a1 -->\nFiles:\n- assets/leaf.png\n- assets/a.mp4\n- assets/b.mp4\n\nTimeline: collage, same place assets/b.mp4\n');
    expect(renameInRows(script, 'assets/b.mp4', 'assets/river.mp4')).toBe(true);
    expect(writeScript(script)).toContain('- assets/river.mp4\n\nTimeline: place shares: assets/leaf.png, place shares: assets/a.mp4 then assets/river.mp4\n');
  });
});
