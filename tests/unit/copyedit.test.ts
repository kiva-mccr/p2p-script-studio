import { describe, expect, it } from 'vitest';
import { NO_EDIT, readEdit } from '../../src/lib/clipedit';
import { copiedText, copyParts, editedFiles, kindOf, partsOf } from '../../src/lib/copyedit';

const drone = readEdit('assets/drone.mp4 (edit: 0:03 to 0:12.5, 2×, muted, reversed, crop 15% 9% 72% 82%)')!;

describe('copy edits from another video (AS-7)', () => {
  it('lists every edited video and picture with its row, the bare path, never a plain one', () => {
    const rows = [
      { files: ['assets/drone.mp4 (edit: 2×) [@nasa]', 'assets/plain.mp4'] },
      { files: [] },
      { files: ['assets/street.mov (edit: muted) (timeline)', 'assets/board.jpg (edit: turned right, crop 10% 10% 80% 80%)'] },
    ];
    expect(editedFiles(rows).map(({ path, row }) => [path, row])).toEqual([['assets/drone.mp4', 1], ['assets/street.mov', 3], ['assets/board.jpg', 3]]);
    // The Edit window keeps its own kind: videos from videos, pictures from pictures (AS-7b).
    expect(editedFiles(rows).map(({ path }) => kindOf(path))).toEqual(['video', 'video', 'picture']);
  });

  it('offers only what the source changed, all ticked but the cut', () => {
    expect(partsOf(drone).map((p) => [p.part, p.value, p.ticked])).toEqual([
      ['crop', 'rectangle', true], ['speed', '2×', true], ['sound', 'muted', true], ['direction', 'reversed', true], ['cut', '0:03 to 0:12.5', false],
    ]);
    expect(partsOf(readEdit('a.mp4 (edit: from 0:02)')!).map((p) => p.value)).toEqual(['0:02 to the end']);
  });

  it('copies only the ticked parts, keeping the rest', () => {
    const into = { ...NO_EDIT, reversed: true, from: 1, to: 2 };
    const e = copyParts(into, drone, ['crop', 'speed']);
    expect(e).toMatchObject({ speed: 2, muted: false, reversed: true, from: 1, to: 2, crop: drone.crop });
    expect(e.crop).not.toBe(drone.crop);
  });

  it('keeps a copied cut inside this file', () => {
    expect(copyParts(NO_EDIT, drone, ['cut'], 8)).toMatchObject({ from: 3, to: undefined });
    expect(copyParts(NO_EDIT, drone, ['cut'], 2)).toMatchObject({ from: undefined, to: undefined });
    expect(copyParts(NO_EDIT, drone, ['cut'])).toMatchObject({ from: 3, to: 12.5 });
  });

  it('says what was copied', () => {
    expect(copiedText(['Crop'], 'a.mp4')).toBe('Copied crop from a.mp4.');
    expect(copiedText(['Crop', 'Speed', 'Cut'], 'a.mp4')).toBe('Copied crop, speed and cut from a.mp4.');
  });

  // AS-7b (Kiva's picks, 2026-12-16): a picture copies its turn and crop from another picture.
  it('offers and copies a picture’s turn and crop', () => {
    const board = readEdit('assets/board.jpg (edit: turned left, crop 10% 20% 60% 50%)')!;
    expect(partsOf(board).map((p) => [p.part, p.value, p.ticked])).toEqual([['turn', 'left', true], ['crop', 'rectangle', true]]);
    expect(copyParts({ ...NO_EDIT, turn: 1 }, board, ['turn', 'crop'])).toMatchObject({ turn: 3, crop: board.crop });
    // The crop alone keeps this picture's own turn.
    expect(copyParts({ ...NO_EDIT, turn: 1 }, board, ['crop'])).toMatchObject({ turn: 1, crop: board.crop });
    expect(copiedText(['Turn', 'Crop'], 'board.jpg')).toBe('Copied turn and crop from board.jpg.');
  });
});
