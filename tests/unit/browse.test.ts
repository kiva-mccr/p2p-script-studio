import { describe, expect, it } from 'vitest';
import { chipOf, findIn, fits } from '../../src/lib/browse';

describe('the asset browser\'s chips and Find (AS-16a)', () => {
  it('puts each file under one kind', () => {
    expect(chipOf('path', 'assets/leaf.jpg')).toBe('pictures');
    expect(chipOf('path', 'assets/scan.TIF')).toBe('pictures');
    expect(chipOf('path', 'assets/rain.mov')).toBe('videos');
    expect(chipOf('path', 'assets/thunder.wav')).toBe('sound');
    expect(chipOf('path', 'assets/slides.pptx')).toBe('documents');
    expect(chipOf('path', 'assets/notes')).toBe('documents');
    expect(chipOf('link', 'Rain sound')).toBe('links');
    expect(chipOf('words', 'A real leaf (to film)')).toBeNull();
  });

  it('keeps files in no row under Not in any row, and everything under All', () => {
    expect(fits('unused', { kind: 'path', name: 'a.jpg', uses: 0 })).toBe(true);
    expect(fits('unused', { kind: 'path', name: 'a.jpg', uses: 2 })).toBe(false);
    expect(fits('unused', { kind: 'path', name: 'a.jpg' })).toBe(false); // not known: not listed as unused
    expect(fits('all', { kind: 'words', name: 'to film' })).toBe(true);
    // AS-37b: what is missing or still to find, whatever its kind.
    expect(fits('needs', { kind: 'words', name: 'to film', needs: true })).toBe(true);
    expect(fits('needs', { kind: 'path', name: 'a.jpg', needs: true })).toBe(true);
    expect(fits('needs', { kind: 'path', name: 'a.jpg' })).toBe(false);
    expect(fits('sound', { kind: 'path', name: 'b.mp3' })).toBe(true);
  });

  const files = ['leaf-closeup.jpg', 'cloud_timelapse.mp4', 'music-bed.mp3', 'thunder.wav', 'snowplough.jpg'];
  const find = (q: string) => findIn(files, q, (f) => f);
  it('forgives a typo, letters left out and words in another order, and keeps the list\'s own order', () => {
    expect(find('thnder')).toEqual(['thunder.wav']);
    expect(find('snowplow')).toEqual(['snowplough.jpg']);
    expect(find('lef clos')).toEqual(['leaf-closeup.jpg']);
    expect(find('timelapse cloud')).toEqual(['cloud_timelapse.mp4']);
    expect(find('jpg')).toEqual(['leaf-closeup.jpg', 'snowplough.jpg']);
    expect(find('zzz')).toEqual([]);
    expect(find('  ')).toEqual(files);
  });

  it('finds a file by the words of the rows using it', () => {
    const items = [{ name: 'a.jpg', words: 'Every leaf is a tiny factory' }, { name: 'b.jpg', words: 'Rain falls' }];
    expect(findIn(items, 'factry', (i) => `${i.name} ${i.words}`).map((i) => i.name)).toEqual(['a.jpg']);
  });
});
