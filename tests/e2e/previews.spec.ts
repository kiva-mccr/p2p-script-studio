import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './base';
import { bmp, noWebCodecs, setUp, webm, writeFile } from './folder';
import { docx, wordFile } from '../zip';

// AP-19 (mock-up 41): files in Images & files get a preview of their kind. All the files are made here: a 2×2 TIFF,
// a two-page PDF, a one-second WAV, a Word file, a webm recorded from a canvas in the browser, and files that get none.

const b64 = (bytes: Buffer | Uint8Array) => 'base64:' + Buffer.from(bytes).toString('base64');

function tiff(): Buffer {
  // Little-endian, one strip of 2×2 RGB pixels, no packing.
  const entries: [number, number, number, number][] = [
    [256, 3, 1, 2], [257, 3, 1, 2], [258, 3, 1, 8], [259, 3, 1, 1], [262, 3, 1, 2],
    [273, 4, 1, 8 + 2 + 10 * 12 + 4], [277, 3, 1, 3], [278, 3, 1, 2], [279, 4, 1, 12], [284, 3, 1, 1],
  ];
  const buf = Buffer.alloc(8 + 2 + entries.length * 12 + 4 + 12);
  buf.write('II', 0);
  buf.writeUInt16LE(42, 2);
  buf.writeUInt32LE(8, 4);
  buf.writeUInt16LE(entries.length, 8);
  entries.forEach(([tag, type, count, value], i) => {
    const at = 10 + i * 12;
    buf.writeUInt16LE(tag, at);
    buf.writeUInt16LE(type, at + 2);
    buf.writeUInt32LE(count, at + 4);
    if (type === 3) buf.writeUInt16LE(value, at + 8);
    else buf.writeUInt32LE(value, at + 8);
  });
  Buffer.from([0, 128, 0, 0, 128, 0, 0, 128, 0, 0, 128, 0]).copy(buf, 8 + 2 + entries.length * 12 + 4);
  return buf;
}

function pdf(): string {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 280] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 280] >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('');
  return out + `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
}

function wav(seconds: number): Buffer {
  const n = 8000 * seconds;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(8000, 24); buf.writeUInt32LE(16000, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  return buf;
}

const row = (n: number, files: string[]) =>
  `## ${n}\nDialogue:\nLine ${n}.\n\nOn screen:\nShot ${n}.\n\nFiles:\n${files.map((f) => `- assets/${f}`).join('\n')}\n`;

const SCRIPT = `---\ntitle: Previews\nstatus: draft\n---\n\n# Files\n\n${[
  row(1, ['scan.tif']),
  row(2, ['clip.webm', 'broken.mp4']),
  row(3, ['birdsong.wav']),
  row(4, ['storyboard.pdf']),
  row(5, ['expert-notes.docx', 'label-text.txt']),
  row(6, ['end-card.pptx']),
  row(7, ['worksheet.docx']),
  row(8, ['interview.mov', 'footage.zip']),
].join('\n')}`;

// Two seconds of 16×16 red in Apple ProRes (made with ffmpeg's prores_ks), which no browser decodes.
const PRORES =
  'base64:AAAAFGZ0eXBxdCAgAAACAHF0ICAAAAAId2lkZQAAAXBtZGF0AAAAtGljcGYAlAAATGF2YwAQABCAAAICAkAAAwQHCQsNDg8/BwcLDA4PPz8JCw0ODz8/PwsLDQ4/Pz8/Cw0OPz8/Pz8NDj8/Pz8/Pw0/Pz8/Pz8/Pz8/Pz8/Pz8EBwkLDQ4PPwcHCwwODz8/CQsNDg8/Pz8LCw0OPz8/PwsNDj8/Pz8/DQ4/Pz8/Pz8NPz8/Pz8/Pz8/Pz8/Pz8/QAAAABgAATAADjAIAAMAAhl4wBT4DoIAAAAAtGljcGYAlAAATGF2YwAQABCAAAICAkAAAwQHCQsNDg8/BwcLDA4PPz8JCw0ODz8/PwsLDQ4/Pz8/Cw0OPz8/Pz8NDj8/Pz8/Pw0/Pz8/Pz8/Pz8/Pz8/Pz8EBwkLDQ4PPwcHCwwODz8/CQsNDg8/Pz8LCw0OPz8/PwsNDj8/Pz8/DQ4/Pz8/Pz8NPz8/Pz8/Pz8/Pz8/Pz8/QAAAABgAATAADjAIAAMAAhl4wBT4DoIAAAACwm1vb3YAAABsbXZoZAAAAAAAAAAAAAAAAAAAA+gAAAfQAAEAAAEAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAItdHJhawAAAFx0a2hkAAAAAwAAAAAAAAAAAAAAAQAAAAAAAAfQAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAQAAAAAAQAAAAEAAAAAAAJGVkdHMAAAAcZWxzdAAAAAAAAAABAAAH0AAAAAAAAQAAAAABpW1kaWEAAAAgbWRoZAAAAAAAAAAAAAAAAAAAQAAAAIAAf/8AAAAAAC1oZGxyAAAAAG1obHJ2aWRlAAAAAAAAAAAAAAAADFZpZGVvSGFuZGxlcgAAAVBtaW5mAAAAFHZtaGQAAAABAAAAAAAAAAAAAAAsaGRscgAAAABkaGxydXJsIAAAAAAAAAAAAAAAAAtEYXRhSGFuZGxlcgAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAORzdGJsAAAAgHN0c2QAAAAAAAAAAQAAAHBhcGNvAAAAAAAAAAEAAAAARkZNUAAAAgAAAAIAABAAEABIAAAASAAAAAAAAAABF0xhdmM2MC4zMS4xMDIgcHJvcmVzX2tzAAAAAAAAAAAAGP//AAAACmZpZWwBAAAAABBwYXNwAAAAAQAAAAEAAAAYc3R0cwAAAAAAAAABAAAAAgAAQAAAAAAcc3RzYwAAAAAAAAABAAAAAQAAAAIAAAABAAAAFHN0c3oAAAAAAAAAtAAAAAIAAAAUc3RjbwAAAAAAAAABAAAAJAAAACF1ZHRhAAAAGalzd3IADVXETGF2ZjYwLjE2LjEwMA==';

async function openPreviews(page: Page) {
  const video = await webm(page);
  await setUp(page, '#/Previews', {
    'Previews/script.md': SCRIPT,
    'Previews/assets/scan.tif': b64(tiff()),
    'Previews/assets/clip.webm': video,
    'Previews/assets/broken.mp4': 'not a video',
    'Previews/assets/birdsong.wav': b64(wav(1)),
    'Previews/assets/storyboard.pdf': pdf(),
    'Previews/assets/expert-notes.docx': b64(docx(['Notes from Dr. Patel', 'Say "carbon dioxide" first.', 'Arrows both ways.', 'More later.'])),
    'Previews/assets/label-text.txt': 'IN: carbon dioxide + water\r\nOUT: glucose + oxygen\r\n',
    'Previews/assets/end-card.pptx': 'pptx',
    'Previews/assets/worksheet.docx': b64(wordFile([['Photosynthesis worksheet', 'Label the leaf.'], ['Teacher notes', 'Answers.']])),
    'Previews/assets/interview.mov': PRORES,
    'Previews/assets/footage.zip': 'zip',
  });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
}

test('each kind of file gets its preview in Images & files', async ({ page }) => {
  await openPreviews(page);

  // A TIFF, which Chrome can't draw itself, is drawn as a picture.
  const tif = page.getByRole('button', { name: 'Open scan.tif' }).locator('img');
  await expect.poll(() => tif.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(2);

  // A PDF: a picture of page 1 and the page count.
  const pdfButton = page.getByRole('button', { name: 'Open storyboard.pdf' });
  await expect(pdfButton).toContainText('Page 1 of 2', { timeout: 15000 });
  expect(await pdfButton.locator('img').evaluate((img: HTMLImageElement) => img.naturalHeight)).toBe(240);

  // Word and text: the first three lines, and … when there are more.
  await expect(page.getByRole('button', { name: 'Open expert-notes.docx' }).locator('.line'))
    .toHaveText(['Notes from Dr. Patel', 'Say "carbon dioxide" first.', 'Arrows both ways.', '…']);
  await expect(page.getByRole('button', { name: 'Open label-text.txt' }).locator('.line'))
    .toHaveText(['IN: carbon dioxide + water', 'OUT: glucose + oxygen']);

  // No preview: the chip says the kind and the size; so does a video the browser can't play.
  await expect(page.getByRole('button', { name: 'end-card.pptx · PowerPoint, 1 KB' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'broken.mp4 · MP4, 1 KB' })).toBeVisible();

  // A video shows a still from its start, and no player until ▶ (AP-39); ▶ plays it right in the cell, with the
  // site's player bar under the picture (a plain bar, no waveform: PX-2, Kiva 2026-12-19), not the browser's controls.
  const video = page.locator('video[aria-label="clip.webm"]');
  const still = page.locator('.video img');
  await expect.poll(() => still.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('video')).toHaveCount(0);
  await page.getByRole('button', { name: 'Play clip.webm here' }).click();
  await expect(video).not.toHaveAttribute('controls');
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
  const filmBar = page.locator('.film-bar');
  await expect(filmBar.getByRole('slider', { name: 'Where in clip.webm' })).toBeVisible();
  await expect(filmBar.locator('.wave')).toHaveCount(0);
  // Paused, the bar's ▶ plays it again (watched by its play event: the clip is short and may end before a look).
  await video.evaluate((v: HTMLVideoElement) => (v.pause(), v.addEventListener('play', () => (v.dataset.played = 'yes'), { once: true })));
  await filmBar.getByRole('button', { name: 'Play clip.webm' }).click();
  await expect(video).toHaveAttribute('data-played', 'yes');

  // Sound: the player bar with its length, that plays, pauses, and comes back to Play at the end.
  const sound = page.locator('.sound');
  await expect(sound.locator('.length')).toHaveText('0:01');
  await page.getByRole('button', { name: 'Play birdsong.wav' }).click();
  await expect(page.getByRole('button', { name: 'Pause birdsong.wav' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play birdsong.wav' })).toBeVisible({ timeout: 5000 });
});

// RL-1: the still is decoded by Mediabunny; where WebCodecs can't decode, a <video> is sought for it instead.
test('a video gets its still where WebCodecs can\'t decode it too', async ({ page }) => {
  await noWebCodecs(page);
  await openPreviews(page);
  await expect.poll(() => page.locator('.video img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

// AS-14a: a video's still is decoded in a worker, never on the page (a 4K frame drawn on the page for each video froze
// it while Reuse a file filled in), and one worker serves every video rather than one started for each.
test('video stills are made in one worker, off the page', async ({ page }) => {
  await page.addInitScript(() => {
    const W = window.Worker, w = window as unknown as { framesWorkers: number };
    w.framesWorkers = 0;
    window.Worker = class extends W {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        if (String(url).includes('frames')) w.framesWorkers++;
      }
    };
  });
  const video = await webm(page);
  await setUp(page, '#/Two', {
    'Two/script.md': `---\ntitle: Two\nstatus: draft\n---\n\n${row(1, ['one.webm']) }\n${row(2, ['two.webm'])}`,
    'Two/assets/one.webm': video,
    'Two/assets/two.webm': video,
  });
  const stills = page.locator('.video img');
  await expect(stills).toHaveCount(2);
  for (const still of await stills.all()) await expect.poll(() => still.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as unknown as { framesWorkers: number }).framesWorkers)).toBe(1);
});

// CR-12: a tab left open across a deploy can't load the old decoder chunk (it is gone from the site); the still then
// comes from a <video> as where WebCodecs can't decode, rather than failing.
test('a video gets its still when the decoder\'s chunk can\'t be loaded (a deploy since the page opened)', async ({ page }) => {
  // The decoder's chunk is found by what's in it (its name is Vite's to pick); the app's own entry stays.
  await page.route(/\/assets\/(?!index-)[^/]+\.js$/, async (route) => {
    const got = await route.fetch();
    if ((await got.text()).includes('CanvasSink')) await route.fulfill({ status: 404, body: '' });
    else await route.fulfill({ response: got });
  });
  await openPreviews(page);
  await expect.poll(() => page.locator('.video img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  // A chunk still being fetched for the route when the test ends failed it, or the next one (seen under load, 2026-12-11).
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('a previewed file\'s name and × fade in over its preview on hover or focus, with no chip, so the row keeps its height (#209)', async ({ page }) => {
  await openPreviews(page);
  const cell = page.getByRole('group', { name: 'Images and files, row 1' });
  const open = cell.getByRole('button', { name: 'Open scan.tif' });
  await expect(open).toBeVisible();
  await expect(cell.locator('.chip')).toHaveCount(0);
  const over = cell.locator('.over');
  await expect(over).toHaveText(/scan\.tif/);
  const opacity = () => over.evaluate((el) => getComputedStyle(el).opacity);
  await expect.poll(opacity).toBe('0');
  const height = await cell.evaluate((el) => el.getBoundingClientRect().height);

  await open.hover();
  await expect.poll(opacity).toBe('1');
  expect(await cell.evaluate((el) => el.getBoundingClientRect().height)).toBe(height);
  await page.mouse.move(0, 0);
  await expect.poll(opacity).toBe('0');
  await open.focus();
  await expect.poll(opacity).toBe('1');

  // A sound's slim player keeps its chip; a file with no preview too.
  await expect(page.getByRole('group', { name: 'Images and files, row 3' }).locator('.chip')).toContainText('birdsong.wav');
  await expect(page.getByRole('group', { name: 'Images and files, row 6' }).locator('.chip')).toContainText('end-card.pptx');

  await open.hover();
  await cell.getByRole('button', { name: 'Remove scan.tif' }).click();
  await expect(open).toHaveCount(0);
  await expect(cell.locator('.over')).toHaveCount(0);
});

// EX-32 (Kiva's Go 2026-12-18): a Word file shows its page 1 as Word draws it, drawn by docx-preview in the locked box,
// with the page count; one the library can't draw keeps its first lines (above).
test('a Word file shows its page 1 as a picture, and the big view draws its other pages as they scroll near', async ({ page }) => {
  await openPreviews(page);
  const word = page.getByRole('button', { name: 'Open worksheet.docx' });
  await expect(word).toContainText('Page 1 of 2', { timeout: 20000 });
  expect(await word.locator('img').evaluate((img: HTMLImageElement) => img.naturalHeight)).toBe(240);

  await page.getByRole('button', { name: /^Assets/ }).click();
  await page.getByRole('region', { name: 'Assets' }).getByRole('button', { name: 'worksheet.docx' }).click();
  const big = page.getByRole('dialog', { name: 'worksheet.docx shown big' });
  await expect(big.locator('.cap')).toHaveText('worksheet.docx · Row 7 · 2 pages');
  // Page 1 at once, from the copy kept when the row's preview was made; page 2 once it's scrolled to.
  const first = big.getByRole('img', { name: 'Page 1' });
  await expect(first).toBeVisible();
  expect(await first.evaluate((img: HTMLImageElement) => img.naturalHeight)).toBeGreaterThan(1000);
  // Nothing is drawn for the big view until page 2 comes near. Other Word files' previews draw in boxes of their own
  // (expert-notes.docx is tried, in row 5 and in the Assets list, and gives up), and under load they can still be
  // open here: the count is waited for, and a box the big view opened too early would never close, so still fails.
  const boxes = page.locator('iframe[title="Word page"]');
  await expect(boxes).toHaveCount(0, { timeout: 30000 });
  await expect(big.getByText('Page 2…')).toBeVisible();
  await big.getByText('Page 2…').scrollIntoViewIfNeeded();
  await expect(big.getByRole('img', { name: 'Page 2' })).toBeVisible({ timeout: 20000 });
  // The box draws in the page's own hidden frame; it goes when the view closes.
  await page.keyboard.press('Escape');
  await expect(boxes).toHaveCount(0);
});

test('the Assets tab shows thumbnails of TIFFs, PDFs, Word files and videos too', async ({ page }) => {
  await openPreviews(page);
  await page.getByRole('button', { name: /^Assets/ }).click();
  const list = page.getByRole('region', { name: 'Assets' });
  // scan.tif, storyboard.pdf, worksheet.docx's page 1 and clip.webm's still (broken.mp4 can't be played; the made-up
  // expert-notes.docx has no parts a reader looks for); never a player (AP-39).
  await expect(list.locator('.files .tile img')).toHaveCount(4, { timeout: 20000 });
  await expect(list.locator('video')).toHaveCount(0);
  // A drawn page carries its kind in a corner (Kiva's pick, 2026-12-21); a photo or a video's still doesn't.
  const tile = (name: string) => list.locator('.files .tile').filter({ has: page.locator('.name', { hasText: name }) });
  await expect(tile('storyboard.pdf').locator('.kind')).toHaveText('PDF');
  await expect(tile('worksheet.docx').locator('.kind')).toHaveText('Word');
  await expect(tile('clip.webm').locator('.kind')).toHaveCount(0);
  // A file with no picture shows its kind's icon and name; a ProRes video, which no browser decodes, its length too.
  await expect(tile('end-card.pptx').locator('.icon')).toHaveText('PowerPoint');
  await expect(tile('footage.zip').locator('.icon')).toHaveText('Zip');
  await expect(tile('interview.mov').locator('.icon')).toHaveText('MOV');
  await expect(tile('interview.mov').locator('.length')).toHaveText('0:02');
});

// EX-33 (Kiva, 2026-12-21: "all assets in the asset browser should have a thumbnail"): Reuse a file's browser, here
// as the Assets tab's Every script, draws the same pictures as the tab: a TIFF and a PDF's page 1 too.
test('Every script and Reuse a file show PDF and TIFF pictures too', async ({ page }) => {
  await openPreviews(page);
  await page.getByRole('button', { name: /^Assets/ }).click();
  const assets = page.getByRole('region', { name: 'Assets' });
  await assets.getByRole('group', { name: 'Whose files' }).getByRole('button', { name: 'Every script' }).click();
  const every = assets.getByRole('region', { name: 'Files in every script' });
  for (const name of ['scan.tif', 'storyboard.pdf']) {
    const img = every.locator('.tile').filter({ has: page.locator('.name', { hasText: name }) }).locator('img');
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth), { message: name, timeout: 20000 }).toBeGreaterThan(0);
  }
});

// AP-39: a big picture is previewed from a small copy, at most 240 px tall (twice the 120 px it is shown at), so
// scrolling doesn't make Chrome unpack the whole photo again and again.
test('a big picture is previewed from a small copy', async ({ page }) => {
  await setUp(page, '#/Big', {
    'Big/script.md': `---\ntitle: Big\n---\n\n# Files\n\n${row(1, ['photo.bmp', 'small.bmp'])}`,
    'Big/assets/photo.bmp': b64(bmp(800, 600)),
    'Big/assets/small.bmp': b64(bmp(40, 30)),
  });
  const big = page.getByRole('button', { name: 'Open photo.bmp' }).locator('img');
  await expect.poll(() => big.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([320, 240]);
  // A picture small already is shown as itself.
  const small = page.getByRole('button', { name: 'Open small.bmp' }).locator('img');
  await expect.poll(() => small.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([40, 30]);
});

// FT-1: a JPEG saved as .jfif, or with no extension at all, is told from inside it and gets its picture; a name that
// says nothing and holds nothing known stays a chip.
test('a .jfif photo and a photo with no extension get their picture', async ({ page }) => {
  const jpeg = b64(readFileSync('docs/example/Episode 03 - How Photosynthesis Works/assets/leaf-closeup.jpg'));
  await setUp(page, '#/Kinds', {
    'Kinds/script.md': `---\ntitle: Kinds\n---\n\n# Files\n\n${row(1, ['cat.jfif', 'photo', 'notes.dat'])}`,
    'Kinds/assets/cat.jfif': jpeg,
    'Kinds/assets/photo': jpeg,
    'Kinds/assets/notes.dat': 'only words',
  });
  for (const name of ['cat.jfif', 'photo']) {
    const img = page.getByRole('button', { name: `Open ${name}` }).locator('img');
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth), { message: name }).toBeGreaterThan(0);
  }
  await expect(page.getByRole('button', { name: 'notes.dat · DAT, 1 KB' })).toBeVisible();
  // A .jfif can be turned and cropped like any JPEG; a picture known only from inside is previewed, not edited (the
  // timeline goes by the name).
  await expect(page.getByRole('button', { name: 'Edit cat.jfif' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit photo', exact: true })).toHaveCount(0);
});

test('previews wait for their row to come near, with a grey stand-in until then', async ({ page }) => {
  // 40 rows with a file each: row 40 is far more than two screens down.
  const rows = Array.from({ length: 40 }, (_, i) => row(i + 1, [`scan-${i + 1}.tif`]));
  const files: Record<string, string> = { 'Far/script.md': `---\ntitle: Far\n---\n\n# Files\n\n${rows.join('\n')}` };
  for (let i = 1; i <= 40; i++) files[`Far/assets/scan-${i}.tif`] = b64(tiff());
  await setUp(page, '#/Far', files);
  await expect(page.getByRole('button', { name: 'Open scan-1.tif' })).toBeVisible({ timeout: 15000 });

  const last = page.locator('[data-block]').filter({ has: page.getByLabel('Dialogue, row 40') });
  await expect(last.locator('.stand-in.tif')).toBeAttached();
  await expect(last.getByRole('button', { name: 'Open scan-40.tif' })).toHaveCount(0);
  // The stand-in is about the preview's size, so the row doesn't jump when it comes.
  expect(await last.locator('.stand-in').evaluate((el) => el.getBoundingClientRect().height)).toBe(72); // a tile's height (RM-1)

  await last.scrollIntoViewIfNeeded();
  await expect(last.getByRole('button', { name: 'Open scan-40.tif' })).toBeVisible({ timeout: 15000 });
  await expect(last.locator('.stand-in')).toHaveCount(0);
});

// AU-13: one sound at a time. Playing the sound pauses the video playing in another row.
// Kiva 2026-12-19 (option D): a sound plays with the site's player bar: the ▶ pill, its waveform as the bar, a handle
// to drag or move with the keys (a blue dot in it while paused), the length and mute; no browser controls.
test('a sound in Images and files plays with the player bar: waveform, handle, keys and mute', async ({ page }) => {
  await openPreviews(page);
  const sound = page.locator('.sound');
  const audio = sound.locator('audio');
  await expect(audio).not.toHaveAttribute('controls');
  await expect(sound.locator('.wave.drawn')).toBeAttached(); // wavesurfer drew the waveform
  const handle = sound.getByRole('slider', { name: 'Where in birdsong.wav' });
  await expect(handle).toHaveAttribute('aria-valuetext', '0:00 of 0:01');
  await expect(handle).toHaveClass(/paused/);
  await handle.focus();
  await page.keyboard.press('End');
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0.9);
  await page.keyboard.press('Home');
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBe(0);
  await page.keyboard.press('ArrowRight'); // five seconds on: past this one-second sound's end
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBe(1);
  await page.keyboard.press('Home');
  await page.getByRole('button', { name: 'Play birdsong.wav' }).click();
  await expect(handle).not.toHaveClass(/paused/);
  await page.getByRole('button', { name: 'Pause birdsong.wav' }).click();
  // Under load the one-second sound can end just as Pause is pressed, and the press plays it again: wait until it is
  // paused (or has played to its end), then go back to its start, so Space below always starts it.
  await expect(handle).toHaveClass(/paused/, { timeout: 5000 });
  await handle.focus();
  await page.keyboard.press('Home');
  // Space on the handle plays the sound, not the script (the Editor's Space skips the bar's handle).
  // The sound is one second long, so it can end before a check sees "Pause": listen for its play event instead.
  await audio.evaluate((a: HTMLAudioElement) => a.addEventListener('play', () => (a.dataset.played = 'yes'), { once: true }));
  await handle.focus();
  await page.keyboard.press(' ');
  await expect(audio).toHaveAttribute('data-played', 'yes');
  await expect(page.getByRole('button', { name: 'Play the script' })).toBeVisible(); // the script's player didn't start
  await sound.getByRole('button', { name: 'Mute' }).click();
  expect(await audio.evaluate((a: HTMLAudioElement) => a.muted)).toBe(true);
  await expect(sound.getByRole('button', { name: 'Sound on' })).toHaveAttribute('aria-pressed', 'true');
  // Its end shows paused again. Taken there with End: under CI's load the sound played at about a twentieth of its
  // speed, so waiting for its one second to run out took over five.
  await handle.focus();
  await page.keyboard.press('End');
  await expect(handle).toHaveClass(/paused/);
});

test('a sound shown big plays by itself with the player bar', async ({ page }) => {
  await openPreviews(page);
  await page.getByRole('button', { name: /^Assets/ }).click();
  await page.getByRole('region', { name: 'Assets' }).getByRole('button', { name: 'birdsong.wav' }).click();
  const big = page.getByRole('dialog', { name: 'birdsong.wav shown big' });
  await expect(big.getByRole('slider', { name: 'Where in birdsong.wav' })).toBeVisible();
  await expect(big.locator('audio')).not.toHaveAttribute('controls');
  await expect.poll(() => big.locator('audio').evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
  // Paused, it stays paused (it once started again by itself), and the handle's keys stay the bar's: → moves the
  // sound, not to the next file; Space plays it, and doesn't close the view.
  await big.getByRole('button', { name: 'Pause birdsong.wav' }).click();
  await page.waitForTimeout(300); // time for a sound that wrongly starts again by itself to do so
  expect(await big.locator('audio').evaluate((a: HTMLAudioElement) => a.paused)).toBe(true);
  await big.getByRole('slider').focus();
  await page.keyboard.press('ArrowRight');
  await expect(big).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'birdsong.wav shown big' })).toBeVisible();
  await page.keyboard.press('Home');
  // The sound is one second long, so it can end before a check sees "Pause": listen for its play event instead.
  await big.locator('audio').evaluate((a: HTMLAudioElement) => a.addEventListener('play', () => (a.dataset.played = 'yes'), { once: true }));
  await page.keyboard.press(' ');
  await expect(big.locator('audio')).toHaveAttribute('data-played', 'yes');
  await expect(big).toBeVisible();
});

test('a video shown big plays by itself with the plain player bar under it (PX-2)', async ({ page }) => {
  await openPreviews(page);
  await page.getByRole('button', { name: /^Assets/ }).click();
  await page.getByRole('region', { name: 'Assets' }).getByRole('button', { name: 'clip.webm' }).click();
  const big = page.getByRole('dialog', { name: 'clip.webm shown big' });
  const video = big.locator('video');
  await expect(video).not.toHaveAttribute('controls');
  await expect(big.getByRole('slider', { name: 'Where in clip.webm' })).toBeVisible();
  await expect(big.locator('.wave')).toHaveCount(0); // a video's bar is a plain line
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
  // The bar sits under the picture, as wide as it.
  const [pic, bar] = [await video.boundingBox(), await big.locator('.player').boundingBox()];
  expect(bar!.y).toBeGreaterThanOrEqual(pic!.y + pic!.height);
  await big.getByRole('slider').focus();
  await page.keyboard.press('Home');
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeLessThan(1);
  await expect(big).toBeVisible(); // Home stayed the bar's
});

test('a video shown big goes full screen from its bar, F or a double-click, and back (PX-3)', async ({ page }) => {
  await openPreviews(page);
  // Not on the small video in Images and files (Kiva's pick: too narrow; shown big it has the button).
  await page.getByRole('button', { name: 'Play clip.webm here' }).click();
  await expect(page.locator('.film-bar').getByRole('slider')).toBeVisible();
  await expect(page.locator('.film-bar').getByRole('button', { name: 'Full screen' })).toHaveCount(0);
  await page.getByRole('button', { name: /^Assets/ }).click();
  await page.getByRole('region', { name: 'Assets' }).getByRole('button', { name: 'clip.webm' }).click();
  const big = page.getByRole('dialog', { name: 'clip.webm shown big' });
  const full = () => page.evaluate(() => document.fullscreenElement?.className ?? '');
  await big.getByRole('button', { name: 'Full screen' }).click();
  await expect.poll(full).toContain('film');
  await expect(big.getByRole('button', { name: 'Leave full screen' })).toBeVisible();
  // The picture fills the screen; the bar floats over its bottom.
  const [pic, bar, view] = [await big.locator('video').boundingBox(), await big.locator('.player').boundingBox(), page.viewportSize()!];
  expect(pic!.width).toBe(view.width);
  expect(pic!.height).toBe(view.height);
  expect(bar!.y + bar!.height).toBeGreaterThan(view.height - 80);
  // Playing with the mouse at rest, the bar fades after two seconds; a move brings it back.
  await big.locator('video').evaluate((v: HTMLVideoElement) => ((v.loop = true), v.play()));
  await page.mouse.move(view.width / 2, view.height / 2);
  await expect(big.locator('.film')).toHaveClass(/idle/, { timeout: 4000 });
  await page.mouse.move(view.width / 2 + 40, view.height / 2);
  await expect(big.locator('.film')).not.toHaveClass(/idle/);
  // Paused with a key while the mouse rests (Space, F): the bar shows again at once.
  await expect(big.locator('.film')).toHaveClass(/idle/, { timeout: 4000 });
  await big.locator('video').evaluate((v: HTMLVideoElement) => ((v.loop = false), v.pause()));
  await expect(big.locator('.film')).not.toHaveClass(/idle/);
  await big.getByRole('slider').focus();
  await page.keyboard.press('f');
  await expect.poll(full).toBe('');
  await expect(big).toBeVisible();
  await big.locator('video').dblclick();
  await expect.poll(full).toContain('film');
  await big.getByRole('button', { name: 'Leave full screen' }).click();
  await expect.poll(full).toBe('');
  await expect(big).toBeVisible();
});

test('starting one preview pauses the one playing (AU-13)', async ({ page }) => {
  await openPreviews(page);
  const video = page.locator('video[aria-label="clip.webm"]');
  await page.getByRole('button', { name: 'Play clip.webm here' }).click();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true);
  await page.getByRole('button', { name: 'Play birdsong.wav' }).click();
  await expect(page.getByRole('button', { name: 'Pause birdsong.wav' })).toBeVisible();
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

test('Review and History show the files\' previews too, History only for files put in or taken out (Kiva, 2026-12-10)', async ({ page }) => {
  const shots = (files: string[]) => `---\ntitle: Shots\nstatus: draft\n---\n\n# Files\n\n${row(1, files)}`;
  const picture = b64(bmp(4, 3));
  await setUp(page, '#/Shots', {
    'Shots/script.md': shots(['old.bmp', 'kept.bmp', 'sketch.bmp (timeline)']),
    'Shots/assets/old.bmp': picture,
    'Shots/assets/kept.bmp': picture,
    'Shots/assets/new.bmp': picture,
    'Shots/assets/sketch.bmp': picture,
  });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();

  // Review: the previews above the names, which stay as text to quote; a timeline-only file keeps just its name.
  await page.getByRole('button', { name: /^Review/ }).click();
  const files = page.locator('[data-play]').filter({ has: page.getByLabel('Images & files, row 1') });
  await expect(files.getByRole('button', { name: 'Open old.bmp' })).toBeVisible();
  await expect(files.getByRole('button', { name: 'Open kept.bmp' })).toBeVisible();
  await expect(page.getByLabel('Images & files, row 1')).toContainText('sketch.bmp');
  await expect(files.getByRole('button', { name: 'Open sketch.bmp' })).toHaveCount(0);

  // No list of names under the pictures (Kiva, 2026-12-14): a picture's name lies over it and shows only under the
  // mouse, still in the cell's text to select; a file with no picture is a chip.
  const cell = page.getByLabel('Images & files, row 1');
  const name = cell.locator('.over').filter({ hasText: 'old.bmp' });
  const opacity = () => name.evaluate((el) => getComputedStyle(el).opacity);
  await expect.poll(opacity).toBe('0');
  await expect(cell.locator('.chip')).toHaveText('sketch.bmp');
  const shot = files.getByRole('button', { name: 'Open old.bmp' });
  await shot.hover();
  await expect.poll(opacity).toBe('1');
  const [over, under] = [(await name.boundingBox())!, (await shot.locator('..').boundingBox())!]; // over its picture's box
  expect(over.y + over.height).toBeCloseTo(under.y + under.height, 0);
  expect(over.x).toBeGreaterThanOrEqual(under.x - 1);
  await page.mouse.move(0, 0);
  await expect.poll(opacity).toBe('0');
  // Its words can be selected to comment on; once a comment quotes it, the name stays shown.
  await shot.hover();
  await expect.poll(opacity).toBe('1');
  const words = (await name.locator('span').boundingBox())!;
  await page.mouse.move(words.x + 1, words.y + words.height / 2);
  await page.mouse.down();
  await page.mouse.move(words.x + words.width - 1, words.y + words.height / 2, { steps: 4 });
  await page.mouse.up();
  const form = page.getByRole('form', { name: 'New comment' });
  await expect(form.locator('blockquote')).toHaveText('old.bmp');
  await form.getByLabel('Comment', { exact: true }).fill('Is this the right shot?');
  await form.getByRole('button', { name: 'Add comment' }).click();
  await page.mouse.move(0, 0);
  await expect.poll(opacity).toBe('1');

  // History: old.bmp taken out (grey), new.bmp put in; kept.bmp, there both times, gets no preview.
  await page.getByRole('link', { name: 'Video Scripts' }).click();
  await writeFile(page, 'Shots/script.md', shots(['kept.bmp', 'new.bmp', 'sketch.bmp (timeline)']), { outside: true });
  await page.getByRole('link', { name: /Shots/ }).click();
  await page.getByRole('button', { name: 'History' }).click();
  const changes = page.getByRole('region', { name: 'Changes' });
  await expect(changes.locator('.gone').getByRole('button', { name: 'Open old.bmp' })).toBeVisible();
  await expect(changes.getByRole('button', { name: 'Open new.bmp' })).toBeVisible();
  await expect(changes.locator('.gone').getByRole('button', { name: 'Open new.bmp' })).toHaveCount(0);
  await expect(changes.getByRole('button', { name: 'Open kept.bmp' })).toHaveCount(0);
});
