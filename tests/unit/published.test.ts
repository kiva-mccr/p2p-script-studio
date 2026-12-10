import { describe, expect, it } from 'vitest';
import { chapterLines, mergeVideo, NO_VIDEO, parseVideo, publishedOn, videoText, webLink, withLines } from '../../src/lib/published';
import { holdEnds, isUnpublish, versionNames, type Version } from '../../src/lib/history';
import { statusAge } from '../../src/lib/statusage';
import { timelineFile, HOW } from '../../src/lib/subtitles';

// YT-1: video.md, the published video's page beside script.md.
const full = { ...NO_VIDEO, title: 'How Leaves Eat', description: 'Line one.\n\n0:00 Intro', link: 'https://videos.example/a', thumbnail: 'assets/leaf.jpg',
  published: '2026-12-10T22:40:00Z', branch: 'k3f9a1b2' };

describe('video.md', () => {
  it('reads back what it writes', () => {
    expect(videoText(full)).toBe('---\ntitle: How Leaves Eat\nlink: https://videos.example/a\nthumbnail: assets/leaf.jpg\npublished: 2026-12-10T22:40:00Z\nbranch: k3f9a1b2\n---\n\nLine one.\n\n0:00 Intro\n');
    expect(parseVideo(videoText(full))).toEqual(full);
    expect(videoText(NO_VIDEO)).toBe('');
    expect(parseVideo('')).toEqual(NO_VIDEO);
  });
  it('keeps a title in quotes, a description that looks like front matter, and lines it does not know', () => {
    for (const title of ['"Leaves"', "'Leaves'", 'Leaves: a "tiny" factory', '---']) expect(parseVideo(videoText({ ...full, title })).title).toBe(title);
    for (const description of ['---\nnot front matter\n---', 'title: no', '\n\nstarts blank', 'ends blank\n\n']) expect(parseVideo(videoText({ ...NO_VIDEO, description })).description).toBe(description);
    const newer = '---\ntitle: A\ntags: [leaf, sun]\n---\n\nBody\n';
    expect(parseVideo(newer).more).toEqual(['tags: [leaf, sun]']);
    expect(videoText(parseVideo(newer))).toBe(newer);
    expect(parseVideo('---\r\ntitle: A\r\n---\r\n\r\nBody\r\n')).toEqual({ ...NO_VIDEO, title: 'A', description: 'Body' });
    expect(parseVideo('Just words, typed by hand.')).toEqual({ ...NO_VIDEO, description: 'Just words, typed by hand.' });
  });
  it('two people at once: each field you changed is yours, the rest theirs', () => {
    const base = { ...NO_VIDEO, title: 'A', description: 'd' };
    expect(mergeVideo(base, { ...base, title: 'Mine' }, { ...base, description: 'Theirs', link: 'https://x.example' }))
      .toEqual({ ...NO_VIDEO, title: 'Mine', description: 'Theirs', link: 'https://x.example' });
    expect(mergeVideo(base, { ...base, title: 'Mine' }, { ...base, title: 'Theirs' }).title).toBe('Mine');
  });
  it('only http(s) is a link', () => {
    expect(webLink(' https://videos.example/a ')).toBe('https://videos.example/a');
    for (const bad of ['', 'videos.example/a', 'javascript:alert(1)', 'https://a b', 'data:text/html,x', 'ftp://x']) expect(webLink(bad)).toBe('');
  });
  it('dates, chapters and added lines', () => {
    const now = Date.parse('2026-12-20T12:00:00Z');
    expect(publishedOn('2026-12-10T12:00:00Z', now)).toBe('Dec 10');
    expect(publishedOn('2025-12-10T12:00:00Z', now)).toBe('Dec 10, 2025');
    expect(publishedOn('', now)).toBe('');
    expect(chapterLines([{ title: 'Intro', start: 0, seconds: 11, first: 'a' }, { title: 'Inside', start: 71.4, seconds: 5, first: 'b' }])).toBe('0:00 Intro\n1:11 Inside');
    expect(withLines('Hello.\n', '0:00 Intro')).toBe('Hello.\n\n0:00 Intro');
    expect(withLines('', '0:00 Intro')).toBe('0:00 Intro');
    expect(withLines('Hello.', '')).toBe('Hello.');
  });
});

describe('History and the published video', () => {
  const v = (id: string, extra: Partial<Version>): Version => ({ v: 1, id, parents: [], who: 'Sam', when: '2026-12-10T12:00:00Z', kind: 'review', note: '', sha256: '', text: '', ...extra });
  const list = [v('a', { note: 'Approved', official: true, series: 'ap' }), v('b', { note: 'Published', official: true, series: 'p', link: 'https://x.example', was: 'approved' }),
    v('c', { note: 'Unpublished' }), v('d', { note: 'Published', official: true, series: 'p' })];
  it('Publish is p1, p2 …, counted on its own; Unpublish is shown but is no version', () => {
    expect([...versionNames(list).values()]).toEqual(['ap1', 'p1', 'p2']);
    expect(list.map(isUnpublish)).toEqual([false, false, true, false]);
  });
  it('comments on hold do not come back at a Publish', () => {
    expect(holdEnds(list)).toEqual([]);
  });
  it('the top bar reads Published with its date', () => {
    expect(statusAge(list, 'published', Date.parse('2026-12-20T12:00:00Z'))?.age).toBe('Dec 10');
    expect(statusAge(list.slice(0, 3), 'published')).toBeNull();
  });
});

describe('subtitles from the timeline, as a file', () => {
  it('cuts the rows’ words as Export › Subtitles does, or gives none', () => {
    const rows = [{ row: 1, words: [{ word: 'Every', start: 0 }, { word: 'leaf.', start: 0.4 }], end: 1 }];
    const out = timelineFile(rows, { ...HOW, from: 'timeline' });
    expect(out?.count).toBe(1);
    expect(out?.text).toContain('Every leaf.');
    expect(out?.text).toMatch(/^1\n00:00:00,000 --> /);
    expect(timelineFile([], HOW)).toBeNull();
  });
});
