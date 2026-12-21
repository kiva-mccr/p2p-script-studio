import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extFor, fileKind, isPicture, isVideo, kindName, inside, opensAs, turns, typeOf, unnamed } from '../../src/lib/filekinds';

// FT-1: one list of file kinds. These hold what each screen asked of its own list before, so nothing looks different.
describe('the one list of file kinds (FT-1)', () => {
  it('picks the kind of preview from the name', () => {
    expect(fileKind('assets/leaf.JPG')).toBe('image');
    expect(fileKind('scan.tiff')).toBe('tif');
    expect(fileKind('clouds.mov')).toBe('video');
    expect(fileKind('birdsong.wav')).toBe('audio');
    expect(fileKind('storyboard.pdf')).toBe('pdf');
    expect(fileKind('notes.md')).toBe('text');
    expect(fileKind('facts.csv')).toBe('text');
    expect(fileKind('expert-notes.docx')).toBe('word');
    expect(fileKind('end-card.pptx')).toBe('slides');
    expect(fileKind('old-deck.ppt')).toBeNull();
    expect(fileKind('quiz.html')).toBe('page');
    expect(fileKind('old.doc')).toBeNull();
  });

  it('knows a .jfif is a JPEG', () => {
    expect(fileKind('cat.jfif')).toBe('image');
    expect(isPicture('cat.JFIF')).toBe(true);
    expect(turns('cat.jfif')).toBe(true);
    expect(typeOf('cat.jfif')).toBe('image/jpeg');
    expect(opensAs('cat.jfif')).toBe('image/jpeg');
  });

  it('gives every screen the same pictures and videos as before', () => {
    const pictures = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'bmp'];
    for (const e of pictures) expect(isPicture(`a.${e}`), e).toBe(true);
    for (const e of ['tif', 'tiff', 'mp4', 'pdf', 'heic', 'psd']) expect(isPicture(`a.${e}`), e).toBe(false);
    for (const e of ['mp4', 'webm', 'mov', 'M4V']) expect(isVideo(`a.${e}`), e).toBe(true);
    // An .ogv previews (a browser may play it) but the timeline never took it as a clip.
    expect(fileKind('a.ogv')).toBe('video');
    expect(isVideo('a.ogv')).toBe(false);
    for (const e of ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'avif']) expect(turns(`a.${e}`), e).toBe(true);
    for (const e of ['gif', 'svg', 'tif', 'mp4']) expect(turns(`a.${e}`), e).toBe(false);
  });

  it('names kinds with no preview', () => {
    expect(kindName('end-card.pptx')).toBe('PowerPoint');
    expect(kindName('budget.XLSX')).toBe('Excel');
    expect(kindName('logo-pack.zip')).toBe('Zip');
    expect(kindName('model.blend')).toBe('BLEND');
    expect(kindName('README')).toBe('File');
  });

  it('names a pasted picture by its type', () => {
    expect(extFor('image/jpeg')).toBe('.jpg');
    expect(extFor('image/png')).toBe('.png');
    expect(extFor('image/svg+xml')).toBe('.svg');
    expect(extFor('image/tiff')).toBe('.tif');
    expect(extFor('image/x-odd')).toBeUndefined();
  });

  it('looks inside only a file whose name says nothing it knows', () => {
    expect(unnamed('photo')).toBe(true);
    expect(unnamed('photo.dat')).toBe(true);
    expect(unnamed('photo.jfif')).toBe(false);
    expect(unnamed('deck.pptx')).toBe(false);
  });

  it('tells a JPEG, a PNG, a GIF and a PDF from inside, and nothing from text', async () => {
    // The preview then goes by the extension found (lib/preview.ts), so a GIF found inside still isn't shrunk.
    const kindInside = async (bytes: BlobPart) => fileKind(`x.${(await inside(new Blob([bytes])))?.ext ?? ''}`);
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
    expect((await inside(new Blob([jpeg])))?.ext).toBe('jpg');
    expect(await kindInside(jpeg)).toBe('image');
    expect(await kindInside(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48, 0x44, 0x52]))).toBe('image');
    expect((await inside(new Blob(['GIF89a\x01\x00\x01\x00'])))?.ext).toBe('gif');
    expect(await kindInside('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n')).toBe('pdf');
    expect(await inside(new Blob(['Just some words.']))).toBeUndefined();
  });

  it('is the only list of extensions in the code', () => {
    // A regex naming two or more of these extensions is a second list (FT-1); the few kept on purpose are named here.
    const kept = new Set(['src/lib/people.ts']); // the picture types a profile's data: address may hold (checked, untrusted)
    const twoOf = /\b(?:jpe\?g|jpg|png|gif|webp|mp4|webm|mov|wav|mp3|pdf|tiff\?)\|(?:jpe\?g|jpg|png|gif|webp|svg|mp4|webm|mov|m4v|wav|mp3|pdf|tiff\?)\b/;
    const found: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|svelte)$/.test(name) && path !== join('src', 'lib', 'filekinds.ts') && twoOf.test(readFileSync(path, 'utf8')) && !kept.has(path.replaceAll('\\', '/'))) found.push(path);
      }
    };
    walk('src');
    expect(found, 'a file kind list outside lib/filekinds.ts').toEqual([]);
  });
});
