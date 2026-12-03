import { describe, expect, it } from 'vitest';
import { compare, ownFile, readStamp, sameStamp, stampLabel, stampOf, UPDATE_LINK } from '../../src/lib/selfupdate';
import { stampText } from '../../src/lib/version';
import { updateFileName } from '../../src/lib/sealedfile';

// Update the sealed app from inside it (SE-13): the stamp tells the new file from any other, and which is newer.
describe('the sealed file\'s stamp', () => {
  it('is read from the head, and only from a sealed file', () => {
    expect(readStamp('<meta name="sealed-build" content="392 2026-12-02T13:29:44Z" />')).toEqual({ pr: 392, at: '2026-12-02T13:29:44Z' });
    expect(readStamp('<meta name="sealed-build" content="dev" />')).toBe('dev');
    expect(readStamp('<html><head><title>Notes</title>')).toBeNull();
    expect(readStamp('<meta name="sealed-build" content="x y" />')).toBeNull();
    expect(stampText({ pr: 392, title: 'T', at: '2026-12-02T13:29:44Z' })).toBe('392 2026-12-02T13:29:44Z');
    expect(stampText(null)).toBe('dev');
  });

  it('reads only the first bytes of a big file', async () => {
    const file = new Blob(['<meta name="sealed-build" content="dev" />', 'x'.repeat(5e6)]);
    expect(await stampOf(file)).toBe('dev');
    expect(await stampOf(new Blob(['x'.repeat(20000), '<meta name="sealed-build" content="dev" />']))).toBeNull();
  });

  it('compares versions by when they went live; a dev build cannot be placed', () => {
    const a = { pr: 379, at: '2026-12-01T10:00:00Z' };
    const b = { pr: 392, at: '2026-12-02T13:29:44Z' };
    expect(compare(a, b)).toBe('newer');
    expect(compare(b, a)).toBe('older');
    expect(compare(a, { ...a })).toBe('same');
    expect(compare('dev', b)).toBe('unknown');
    expect(sameStamp('dev', 'dev')).toBe(true);
    expect(sameStamp('dev', a)).toBe(false);
    expect(stampLabel(b, 'en-GB')).toBe('PR #392, from 2 Dec');
  });
});

describe('the open file', () => {
  it('is named from the tab\'s address, its folder written as Windows writes it', () => {
    expect(ownFile('file:///C:/Users/Sam/Desktop/Script%20Studio/p2p-script-studio-sealed.html'))
      .toEqual({ name: 'p2p-script-studio-sealed.html', folder: 'C:\\Users\\Sam\\Desktop\\Script Studio' });
    expect(ownFile('file:///home/sam/apps/studio.html')).toEqual({ name: 'studio.html', folder: '/home/sam/apps' });
  });

  it('is updated from the Download sealed page, not the .html itself (which would open as a page)', () => {
    expect(UPDATE_LINK).toBe('https://p2p-script-studio.kivamccr.xyz/#update-sealed');
    // Named with its version, so it never lands on top of the app's own file (the user, 2026-12-02).
    expect(updateFileName({ pr: 383, at: '2026-12-02T09:17:14-05:00' })).toBe('p2p-script-studio-sealed-2026-12-02-pr383.html');
    expect(updateFileName(null)).toBe('p2p-script-studio-sealed.html');
  });
});
