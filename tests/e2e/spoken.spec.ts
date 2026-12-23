import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { readFile, setUp } from './folder';

// AU-14: the word being said lit while the script plays, from the times the speech model heard in the take. A
// stand-in hears (`window.studioHear`); the take is the fake microphone's WAV, as in play.spec.ts: 1.5 s with a tone
// from 0.2 s to 1.3 s, so the crop plays about that second.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const words = 'Every leaf you have ever seen is running a tiny factory.'.split(' ');

async function openAndRecord(page: Page, hear: 'words' | 'fail', files: Record<string, string> = { 'Episode 03/script.md': example }) {
  await page.addInitScript((how) => {
    const w = window as unknown as Record<string, unknown>;
    const wav = () => {
      const rate = 8000, n = rate * 1.5, buf = new DataView(new ArrayBuffer(44 + n * 2));
      const text = (at: number, s: string) => [...s].forEach((c, i) => buf.setUint8(at + i, c.charCodeAt(0)));
      text(0, 'RIFF'); buf.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt '); buf.setUint32(16, 16, true);
      buf.setUint16(20, 1, true); buf.setUint16(22, 1, true); buf.setUint32(24, rate, true); buf.setUint32(28, rate * 2, true);
      buf.setUint16(32, 2, true); buf.setUint16(34, 16, true); text(36, 'data'); buf.setUint32(40, n * 2, true);
      for (let i = 0.2 * rate; i < 1.3 * rate; i++) buf.setInt16(44 + i * 2, Math.round(8000 * Math.sin(i / 3)), true);
      return new Blob([buf], { type: 'audio/wav' });
    };
    w.studioRecord = async () => ({ stop: async () => wav() });
    // Each word a tenth of a second, from 0.22 s; "running" (the 8th) not heard, as a mishearing.
    const said = 'Every leaf you have ever seen is runny a tiny factory.'.split(' ');
    w.studioHear = async () => {
      if (how === 'fail') throw new Error('no model');
      return said.map((word, i) => [word, 0.22 + i * 0.1, 0.3 + i * 0.1]);
    };
    // Every word lit while playing, in order, as the page saw it each frame.
    const seen: string[] = [];
    w.litSeen = seen;
    const look = () => {
      const mark = CSS.highlights.get('spoken');
      const r = mark && [...mark][0];
      if (r) {
        const range = document.createRange();
        range.setStart(r.startContainer, r.startOffset);
        range.setEnd(r.endContainer, r.endOffset);
        if (seen.at(-1) !== range.toString()) seen.push(range.toString());
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, hear);
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.getByRole('button', { name: 'Record row 1 again' })).toBeVisible();
}

const seen = (page: Page) => page.evaluate(() => (window as unknown as { litSeen: string[] }).litSeen.splice(0));

test('a take is heard once recorded, and its words light one by one as it plays, in Write and Review', async ({ page }) => {
  await openAndRecord(page, 'words');
  // Heard right away, though row 1 isn't cut on a word, and kept with the take.
  await expect(page.locator('[data-row="k3f9a"] .take .play')).toHaveAttribute('title', /Words timed from the take/); // in ▶'s tooltip (RM-1)
  const take = JSON.parse(await readFile(page, 'Episode 03/voice/row-k3f9a.json'));
  expect(take.words).toHaveLength(11);
  expect(take.words[0]).toEqual(['Every', 0.22, 0.3]);
  await seen(page);

  await page.getByRole('button', { name: 'Play row 1' }).click();
  await expect(page.getByRole('button', { name: 'Record row 1 again' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as unknown as { litSeen: string[] }).litSeen.length), { timeout: 10_000 }).toBeGreaterThan(4);
  await expect.poll(() => page.evaluate(() => CSS.highlights.has('spoken'))).toBe(false); // nothing lit once it ends
  const write = await seen(page);
  // In order, only words of the line, never "running" (not heard), and full stops left out.
  const at = write.map((w) => words.indexOf(w === 'factory' ? 'factory.' : w));
  expect(at).not.toContain(-1);
  expect(at).toEqual([...at].sort((a, b) => a - b));
  expect(write).not.toContain('running');

  await page.getByRole('button', { name: /^Review/ }).click();
  await page.getByRole('button', { name: 'Play row 1' }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { litSeen: string[] }).litSeen.length), { timeout: 10_000 }).toBeGreaterThan(4);
});

test('a cited word is lit too, its citation mark left out', async ({ page }) => {
  // "factory.¹": the mark is drawn against the word, so the cell's text read "factory.1" and it was never lit.
  const cited = example.replace('a tiny factory.', 'a tiny factory.[@how-leaves-make-food]');
  const source = readFileSync('docs/example/wiki/sources/how-leaves-make-food.md', 'utf8');
  await openAndRecord(page, 'words', { 'Episode 03/script.md': cited, 'wiki/sources/how-leaves-make-food.md': source });
  await expect(page.locator('[data-row="k3f9a"] sup.cite')).toBeVisible();
  await expect(page.locator('[data-row="k3f9a"] .take .play')).toHaveAttribute('title', /Words timed from the take/); // in ▶'s tooltip (RM-1)
  await seen(page);
  await page.getByRole('button', { name: 'Play row 1' }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { litSeen: string[] }).litSeen.includes('factory')), { timeout: 10_000 }).toBe(true);
});

test('a take the model couldn\'t hear lights nothing, and says why', async ({ page }) => {
  await openAndRecord(page, 'fail');
  await expect(page.locator('[data-row="k3f9a"]').getByText('Words aren\'t lit: the speech model couldn\'t be used.')).toBeVisible();
  await page.getByRole('button', { name: 'Play row 1' }).click();
  await expect(page.locator('.row.here')).toBeVisible();
  await page.waitForTimeout(1500); // a window: it plays, and nothing lights
  expect(await seen(page)).toEqual([]);
});

// SB-23: with Text set to Dialogue, the timeline's preview shows the sentence as a caption, the word heard lit in it.
test('the timeline preview\'s caption lights the word being said, never one not heard', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await openAndRecord(page, 'words', { 'Episode 03/script.md': example.replace('authors: [Kiva, Sam]\n', 'authors: [Kiva, Sam]\npreview text: dialogue\n') });
  await expect(page.locator('[data-row="k3f9a"] .take .play')).toHaveAttribute('title', /Words timed from the take/); // in ▶'s tooltip (RM-1)
  await page.evaluate(() => {
    const w = window as unknown as { capSeen: string[] };
    w.capSeen = [];
    const look = () => {
      const lit = document.querySelector('.preview .cap .lit')?.textContent;
      if (lit && w.capSeen.at(-1) !== lit) w.capSeen.push(lit);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.getByRole('button', { name: 'Play from row 1' }).click();
  const cap = page.locator('.preview .cap');
  await expect(cap).toHaveText('Every leaf you have ever seen is running a tiny factory.');
  await expect.poll(() => page.evaluate(() => (window as unknown as { capSeen: string[] }).capSeen.length), { timeout: 10_000 }).toBeGreaterThan(4);
  const lit = await page.evaluate(() => (window as unknown as { capSeen: string[] }).capSeen);
  const at = lit.map((w) => words.indexOf(w));
  expect(at).not.toContain(-1);
  expect(at).toEqual([...at].sort((a, b) => a - b));
  expect(lit).not.toContain('running');
});
