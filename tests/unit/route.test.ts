import { describe, expect, it } from 'vitest';
import { commentLink, findLink, opensComment, opensFind, opensReview, opensRow, parseRoute, routeHash, rowLink, shareLink } from '../../src/lib/route';

describe('parseRoute', () => {
  it('reads an empty hash as the list', () => {
    expect(parseRoute('')).toEqual([]);
    expect(parseRoute('#/')).toEqual([]);
  });
  it('decodes each part', () => {
    expect(parseRoute('#/Season%201/Episode%2003')).toEqual(['Season 1', 'Episode 03']);
  });
  it('never climbs out of the folder', () => {
    expect(parseRoute('#/../secret/./x')).toEqual(['secret', 'x']);
  });
  it('reads a part that is cut short ("%E") as written, never failing', () => {
    expect(parseRoute('#/Ep%E')).toEqual(['Ep%E']);
  });
  it('round-trips with routeHash', () => {
    const parts = ['Episode 03 - How Photosynthesis Works'];
    expect(parseRoute(routeHash(parts))).toEqual(parts);
  });
});

describe('shared links (RV-10)', () => {
  it('end in ?review, which opens Review and is not part of the path', () => {
    const link = shareLink('https://example.com/app/#/Season%201/Episode%2003');
    expect(link).toBe('https://example.com/app/#/Season%201/Episode%2003?review');
    const hash = new URL(link).hash;
    expect(opensReview(hash)).toBe(true);
    expect(parseRoute(hash)).toEqual(['Season 1', 'Episode 03']);
  });
  it('are not marked twice', () => {
    expect(shareLink('https://example.com/#/Leaves?review')).toBe('https://example.com/#/Leaves?review');
  });
  it('a plain link opens Write', () => {
    expect(opensReview('#/Leaves')).toBe(false);
  });
});

describe('a link to one row (IM-3)', () => {
  it('opens Review at the row by its id; the path is unchanged', () => {
    const link = rowLink('https://example.com/app/#/Season%201/Episode%2003', 't1q7c');
    expect(link).toBe('https://example.com/app/#/Season%201/Episode%2003?review&row=t1q7c');
    const hash = new URL(link).hash;
    expect(opensReview(hash)).toBe(true);
    expect(opensRow(hash)).toEqual({ id: 't1q7c', branch: '' });
    expect(parseRoute(hash)).toEqual(['Season 1', 'Episode 03']);
  });
  it('is made the same from Review, or from another row\'s link', () => {
    expect(rowLink('https://example.com/#/Leaves?review', 'a1')).toBe('https://example.com/#/Leaves?review&row=a1');
    expect(rowLink('https://example.com/#/Leaves?review&row=a1', 'b2')).toBe('https://example.com/#/Leaves?review&row=b2');
  });
  it('old links name no row', () => {
    expect(opensRow('#/Leaves?review')).toBe(null);
    expect(opensRow('#/Leaves')).toBe(null);
  });
  it('names the branch it was copied in, so it opens there (none: script.md)', () => {
    const link = rowLink('https://example.com/#/Leaves', 'a1', 'b-7 x');
    expect(link).toBe('https://example.com/#/Leaves?review&row=a1&branch=b-7%20x');
    expect(opensRow(new URL(link).hash)).toEqual({ id: 'a1', branch: 'b-7 x' });
    expect(rowLink('https://example.com/#/Leaves?review&row=a1&branch=b1', 'c3')).toBe('https://example.com/#/Leaves?review&row=c3');
  });
});

describe('a link at a comment (CM-5)', () => {
  it('opens the script, with the comment to show', () => {
    const link = commentLink(['Ep 03'], 'abc12345');
    expect(parseRoute(link)).toEqual(['Ep 03']);
    expect(opensComment(link)).toBe('abc12345');
    expect(opensComment('#/Ep%2003')).toBe('');
  });
  it('a link cut short is read as written, not a blank page', () => {
    expect(opensComment('#/Ep?comment=ab%E')).toBe('ab%E');
    expect(opensRow('#/Ep?review&row=wc1%E')).toEqual({ id: 'wc1%E', branch: '' });
  });
});

describe('a row found by the list\'s search (IM-2)', () => {
  it('opens the script on Write, with the words and the row', () => {
    const link = findLink(['Ep 03'], 'sun & rain?', 'k3f9a');
    expect(link).toBe('#/Ep%2003?find=sun%20%26%20rain%3F&row=k3f9a');
    expect(parseRoute(link)).toEqual(['Ep 03']);
    expect(opensFind(link)).toEqual({ words: 'sun & rain?', row: 'k3f9a' });
    expect(opensReview(link)).toBe(false);
    expect(opensRow(link)).toBeNull();
    expect(opensFind('#/Ep%2003')).toBeNull();
    expect(opensFind('#/Ep?review&row=a1')).toBeNull();
  });
});
