import { describe, expect, it } from 'vitest';
import { VIDEO, between, frameSize, itemAt, megabytes, tries, videoBits, videoFps, videoFrame, wrap } from '../../src/lib/video';
import { shapeOf, withShape } from '../../src/lib/timeline';

describe('the video (SB-3)', () => {
  it('is wide or upright at 720p or 1080p', () => {
    expect(frameSize('1080', 'wide')).toEqual({ width: 1920, height: 1080 });
    expect(frameSize('720', 'wide')).toEqual({ width: 1280, height: 720 });
    expect(frameSize('1080', 'upright')).toEqual({ width: 1080, height: 1920 });
    expect(frameSize('720', 'upright')).toEqual({ width: 720, height: 1280 });
  });

  it('guesses its size from its length', () => {
    const bits = (size: '720' | '1080') => videoBits({ ...VIDEO, size }, frameSize(size, 'wide'));
    expect(megabytes(60, bits('1080'))).toBe(20); // (2.5 + 0.128) Mbit/s for a minute
    expect(megabytes(60, bits('720'))).toBe(10);
    expect(megabytes(0, bits('720'))).toBe(1);
  });

  it('takes a size and rate of your own (#217), made even, over the timeline\'s shape', () => {
    const own = { ...VIDEO, size: 'custom' as const, ownWidth: '1081', ownHeight: '1350', fps: 'custom' as const, ownFps: '23.976' };
    expect(videoFrame(own, 'wide')).toEqual({ width: 1080, height: 1350 });
    expect(videoFrame(own, 'upright')).toEqual({ width: 1080, height: 1350 });
    expect(videoFrame({ ...own, ownHeight: '9' }, 'wide')).toBeNull();
    expect(videoFrame(VIDEO, 'upright')).toEqual({ width: 1080, height: 1920 });
    expect(videoFps(own)).toBeCloseTo(24000 / 1001, 9);
    expect(videoFps({ ...own, ownFps: '12.5' })).toBe(12.5);
    expect(videoFps({ ...own, ownFps: '0' })).toBeNull();
    expect(videoFps(VIDEO)).toBe(30);
    expect(videoBits(own, { width: 1080, height: 1350 })).toBe(1_758_000); // 1080p's rate, by pixels
  });

  it('finds the clip on screen at a moment, and none in a gap or after the end', () => {
    const items = [{ name: 'a', start: 0, seconds: 2 }, { name: 'b', start: 2, seconds: 3 }, { name: 'c', start: 6, seconds: 1 }];
    expect(itemAt(items, 0)).toBe(0);
    expect(itemAt(items, 1.99)).toBe(0);
    expect(itemAt(items, 2)).toBe(1);
    expect(itemAt(items, 5.5)).toBe(-1);
    expect(itemAt(items, 6.5)).toBe(2);
    expect(itemAt(items, 7)).toBe(-1);
    expect(itemAt([], 0)).toBe(-1);
  });

  it('wraps text to at most three lines, or as many as asked', () => {
    const measure = (s: string) => s.length;
    expect(wrap('one two three', 20, measure)).toEqual(['one two three']);
    expect(wrap('one two three', 8, measure)).toEqual(['one two', 'three']);
    expect(wrap('a b c d e f g h', 3, measure)).toEqual(['a b', 'c d', 'e f…']);
    expect(wrap('a b c d e f g h', 3, measure, 2)).toEqual(['a b', 'c d…']); // the on-screen title (EX-30)
  });

  it('keeps its shape in the front matter: upright written, wide left out', () => {
    expect(shapeOf(null)).toBe('wide');
    expect(shapeOf('title: X\nshape: upright')).toBe('upright');
    expect(withShape('title: X', 'upright')).toBe('title: X\nshape: upright');
    expect(withShape('title: X\nshape: upright', 'wide')).toBe('title: X');
    expect(withShape('shape: upright', 'wide')).toBe(null);
    expect(withShape(null, 'upright')).toBe('shape: upright');
  });

  it("a slowed clip's moment between two frames is mixed by how far along it is (PB-8)", () => {
    expect(between(1.0, 1.0, 1 + 1 / 30)).toBe(0);
    expect(between(1 + 1 / 60, 1.0, 1 + 1 / 30)).toBeCloseTo(0.5);
    expect(between(2, 1, 1.5)).toBe(1);
    expect(between(1.2, 1.2, 1.2)).toBe(0); // the last frame: nothing after it to mix
  });
});

describe('the export asks for the graphics card first (PB-6)', () => {
  it('tries each format on the graphics card, then as the browser chooses, MP4 before WebM', () => {
    expect(tries().map((t) => `${t.video}+${t.audio}${t.hardware ? ' card' : ''}`)).toEqual([
      'avc+aac card', 'avc+aac', 'avc+opus card', 'avc+opus', 'vp9+opus card', 'vp9+opus', 'vp8+opus card', 'vp8+opus',
    ]);
  });
});
