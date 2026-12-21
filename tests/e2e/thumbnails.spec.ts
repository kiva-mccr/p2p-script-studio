import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './base';
import { colourAt, setUp } from './folder';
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
