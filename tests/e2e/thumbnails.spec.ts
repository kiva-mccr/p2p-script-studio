import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './base';
import { colourAt, setUp } from './folder';
import { writePsdBuffer } from 'ag-psd';
import { makeZip } from '../zip';

// AS-38b (Kiva, 2026-12-21: "all assets in the asset browser should have a thumbnail if possible, like for pdfs,
// pptx, ply, mov, docx, html"; picks and Go 13:43Z): a PowerPoint shows its slide 1, drawn by PptxViewJS in the locked
// box (else the picture PowerPoint saved in it), and a web page shows how it looks, its scripts taken out.

const b64 = (bytes: Buffer | Uint8Array) => 'base64:' + Buffer.from(bytes).toString('base64');
const EXAMPLE = 'docs/example/Episode 03 - How Photosynthesis Works/assets/';
const SLIDES = b64(readFileSync(`${EXAMPLE}lesson-slides.pptx`));
// A .pptx that no reader can draw (no slides at all), with the picture PowerPoint saves of slide 1.
const SAVED_ONLY = b64(makeZip({ 'docProps/thumbnail.jpeg': readFileSync(`${EXAMPLE}leaf-closeup.jpg`) }, false));
// A page painted green, whose script would paint it red: drawn, not run, it stays green.
const PAGE = '<!doctype html><html><head><style>html,body{margin:0;height:100%;background:rgb(20,160,60)}</style></head>' +
  '<body onload="document.body.style.background=\'red\'"><h1>Quiz</h1><script>document.body.style.background = "red";</script></body></html>';

const SCRIPT = '---\ntitle: Kinds\n---\n\n# Files\n\n## 1\nDialogue:\nOne.\n\nFiles:\n- assets/lesson-slides.pptx\n- assets/saved.pptx\n- assets/quiz.html\n';

async function open(page: Page) {
  await setUp(page, '#/Kinds', {
    'Kinds/script.md': SCRIPT,
    'Kinds/assets/lesson-slides.pptx': SLIDES,
    'Kinds/assets/saved.pptx': SAVED_ONLY,
    'Kinds/assets/quiz.html': PAGE,
  });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
}

test('a PowerPoint and a web page get their picture on Assets tiles and in the row', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  // In the row: slide 1 with the slide count, and the page as a picture.
  await expect(page.getByRole('button', { name: 'Open lesson-slides.pptx' })).toContainText('Slide 1 of', { timeout: 30000 });
  await page.getByRole('button', { name: /^Assets/ }).click();
  const list = page.getByRole('region', { name: 'Assets' });
  const tile = (name: string) => list.locator('.files .tile').filter({ has: page.locator('.name', { hasText: name }) });
  for (const name of ['lesson-slides.pptx', 'saved.pptx', 'quiz.html']) {
    await expect.poll(() => tile(name).locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth), { message: name, timeout: 30000 }).toBeGreaterThan(0);
  }
  await expect(tile('lesson-slides.pptx').locator('.kind')).toHaveText('PowerPoint');
  await expect(tile('quiz.html').locator('.kind')).toHaveText('Web page');
  // The page's script and onload never ran: it is green, not red.
  const [[r, g]] = await colourAt(page, tile('quiz.html').locator('img'), [[0.5, 0.8]]);
  expect(g).toBeGreaterThan(120);
  expect(r).toBeLessThan(90);
});

// AS-38c (Kiva's pick: "your six plus the cheap ones"): an iPhone's HEIC, a Photoshop file, a Keynote deck, an
// Illustrator file and a text file get a picture too.
const HEIC = b64(readFileSync(new URL('./fixtures/made-up.heic', import.meta.url)));
function psd(): string {
  const w = 40, h = 30, data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([200, 30, 30, 255], i * 4);
  return b64(writePsdBuffer({ width: w, height: h, imageData: { width: w, height: h, data }, children: [] } as never));
}
// Keynote keeps a picture of slide 1 in its package; nothing here can draw the slides themselves.
const KEYNOTE = b64(makeZip({ 'Index/Document.iwa': 'made up', 'preview.jpg': readFileSync(`${EXAMPLE}leaf-closeup.jpg`) }, false));
// An Illustrator file is a PDF inside ("Create PDF Compatible File"): one 200 × 280 page.
function ai(): string {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 280] >>'];
  let out = '%PDF-1.4\n';
  const at = objects.map((body, i) => ((out += `${i + 1} 0 obj\n${body}\nendobj\n`), out.lastIndexOf(`${i + 1} 0 obj`)));
  const xref = out.length;
  out += `xref\n0 4\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}`;
  return out + `trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
}

test('HEIC, Photoshop, Keynote, Illustrator and text files get a picture on Assets tiles', async ({ page }) => {
  test.setTimeout(90_000);
  const names = ['phone.heic', 'title.psd', 'talk.key', 'logo.ai', 'notes.md'];
  await setUp(page, '#/More', {
    'More/script.md': `---\ntitle: More\n---\n\n# Files\n\n## 1\nDialogue:\nOne.\n\nFiles:\n${names.map((n) => `- assets/${n}`).join('\n')}\n`,
    'More/assets/phone.heic': HEIC,
    'More/assets/title.psd': psd(),
    'More/assets/talk.key': KEYNOTE,
    'More/assets/logo.ai': ai(),
    'More/assets/notes.md': '# Shot list\n\nOpen on the leaf.\nPush in slowly.\n',
  });
  await page.getByRole('button', { name: /^Assets/ }).click();
  const list = page.getByRole('region', { name: 'Assets' });
  const tile = (name: string) => list.locator('.files .tile').filter({ has: page.locator('.name', { hasText: name }) });
  for (const name of names.slice(0, 4)) {
    await expect.poll(() => tile(name).locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth), { message: name, timeout: 30000 }).toBeGreaterThan(0);
  }
  await expect(tile('title.psd').locator('.kind')).toHaveText('Photoshop');
  await expect(tile('talk.key').locator('.kind')).toHaveText('Keynote');
  await expect(tile('logo.ai').locator('.kind')).toHaveText('Illustrator');
  // The Photoshop file's own picture: red.
  const [[r, g]] = await colourAt(page, tile('title.psd').locator('img'), [[0.5, 0.5]]);
  expect(r).toBeGreaterThan(150);
  expect(g).toBeLessThan(80);
  // A text file: its first lines as a little page, with its kind.
  await expect(tile('notes.md').locator('.sheet')).toContainText('Push in slowly.');
  await expect(tile('notes.md').locator('.kind')).toHaveText('Markdown');
});
