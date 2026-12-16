import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { setUp, still } from './folder';

// Scroll bars that glide when dragged (UX-17): the browser's bar is see-through and the app draws its own over it.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const ids = [...example.matchAll(/## \d+ <!-- id: (\w+) -->/g)].map((m) => m[1]);

// Headless Chromium hides scroll bars; a real desktop has them.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

// The browser's own scroll bar's width here, from a box made to have one.
const t0Of = (page: Page) => page.evaluate(() => {
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;width:100px;height:100px;overflow:scroll';
  document.body.append(d);
  const w = d.offsetWidth - d.clientWidth;
  d.remove();
  return w;
});

async function openReview(page: Page) {
  const files: Record<string, string> = { 'Episode 03/script.md': example };
  for (let i = 0; i < 30; i++) {
    const id = `g${String(i).padStart(7, '0')}`;
    files[`Episode 03/.studio/comments/20261109T1000${String(i).padStart(2, '0')}Z_${id}.json`] = JSON.stringify({ v: 1, id, kind: 'comment',
      who: 'Ana', when: '2026-11-09T10:00:00Z', row: ids[i % ids.length], field: 'dialogue', quote: 'the', text: `A comment long enough to wrap onto a second line, number ${i}` });
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await setUp(page, '#/Episode%2003', files);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('article', { name: 'Comment by Ana' })).toHaveCount(30);
}

// The thumb of the bar drawn over `box` (the track sits beside it in the page).
const trackOf = (page: Page, sel: string) => page.locator(`${sel} + .glide-track.glide-y`);

test("dragging the comments' scroll bar glides there over a few frames, as the wheel does", async ({ page }) => {
  await openReview(page);
  const list = page.locator('aside .list');
  // The browser's own bar is there (its room is kept) but not seen.
  expect(await list.evaluate((el) => [el.style.scrollbarColor, (el as HTMLElement).offsetWidth - el.clientWidth > 0])).toEqual(['transparent transparent', true]);
  const track = trackOf(page, 'aside .list');
  await expect(track).toBeVisible();
  const [t, l] = [(await track.boundingBox())!, (await list.boundingBox())!];
  expect(Math.round(t.x + t.width)).toBe(Math.round(l.x + l.width)); // over the browser's bar
  const thumb = (await track.locator('.glide-thumb').boundingBox())!;
  // Record the list's scroll on every frame while the thumb is dragged a long way at once.
  await list.evaluate((el) => {
    const w = window as unknown as { seen: number[] };
    w.seen = [];
    const tick = () => { w.seen.push(el.scrollTop); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + 5);
  await page.mouse.down();
  await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + 305);
  // The thumb is under the cursor at once, never trailing behind it on a fast drag (Kiva); the list glides after it.
  expect(Math.abs((await track.locator('.glide-thumb').boundingBox())!.y - (thumb.y + 300))).toBeLessThan(2);
  await page.mouse.up();
  const end = await list.evaluate((el) => el.scrollHeight - el.clientHeight);
  const goal = Math.min(end, (300 / (t.height - thumb.height)) * end);
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeCloseTo(goal, -1);
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  const between = new Set(seen.filter((s) => s > 5 && s < goal - 5).map(Math.round));
  expect(between.size).toBeGreaterThanOrEqual(3); // it passed through several places on the way: a glide, not a jump
  // The thumb followed, and the wheel still scrolls as before.
  expect((await track.locator('.glide-thumb').boundingBox())!.y).toBeGreaterThan(thumb.y + 250);
  await list.hover();
  const before = await list.evaluate((el) => el.scrollTop);
  await page.mouse.wheel(0, -200);
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeLessThan(before);
});

test("the page's own scroll bar glides too, and a press on its empty track goes there", async ({ page }) => {
  await openReview(page);
  await page.getByRole('button', { name: /^Write/ }).click();
  const track = page.locator('.glide-track.glide-page.glide-y');
  await expect(track).toBeVisible();
  const t0 = await t0Of(page);
  expect(t0).toBeGreaterThan(0);
  // The browser's own page bar can't be drawn over, so it goes; its room is kept, so nothing moves sideways.
  expect(await page.evaluate(() => [document.documentElement.style.scrollbarWidth, innerWidth - document.body.offsetWidth])).toEqual(['none', t0]);
  const t = (await track.boundingBox())!;
  expect([Math.round(t.x + t.width), Math.round(t.width)]).toEqual([1280, t0]); // in the room the page's bar had
  await page.mouse.click(t.x + t.width / 2, t.y + t.height - 20);
  await expect.poll(() => page.evaluate(() => Math.round(scrollY + innerHeight - document.documentElement.scrollHeight))).toBeGreaterThan(-60);
});

// Every box that scrolls has the app's bar (a new scrolling panel needs `{@attach glide}`): none shows the browser's.
const browserBars = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('body *')].filter((el) => {
  const css = getComputedStyle(el);
  if (css.scrollbarWidth === 'none' || el.style.scrollbarColor === 'transparent transparent') return false;
  const side = el.offsetWidth - el.clientWidth - el.clientLeft - parseFloat(css.borderRightWidth);
  const below = el.offsetHeight - el.clientHeight - el.clientTop - parseFloat(css.borderBottomWidth);
  return (/auto|scroll/.test(css.overflowY) && side > 0 && el.clientWidth > 0) || (/auto|scroll/.test(css.overflowX) && below > 0 && el.clientHeight > 0);
}).map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`));

test('no box shows the browser\'s own scroll bar, on any tab or the timeline', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await openReview(page);
  expect(await browserBars(page)).toEqual([]);
  for (const tab of [/^Write/, /^History/, /^Assets/]) {
    await page.getByRole('button', { name: tab }).click();
    await expect(page.getByRole('button', { name: tab }).first()).toHaveAttribute('aria-current', 'page'); // the Mode bar's
    await still(page); // the tab is drawn
    expect(await browserBars(page), String(tab)).toEqual([]);
  }
  const timeline = page.locator('[data-tour="timeline"]');
  await page.getByRole('button', { name: /^Write/ }).click();
  await timeline.getByRole('button', { name: /^Row 2 · / }).click();
  await still(page); // the page has gone to row 2
  expect(await browserBars(page)).toEqual([]);
});

// Issue #826 (Kiva, Edge, 2124 × 1015): Export > Print / PDF's page is drawn at paper size and shrunk with CSS `zoom`;
// its bar was placed at the zoom's share of where it belongs, in the middle of the page instead of at its right edge.
test('a box inside a shrunk page has its bar at its own right edge, and a drag stays under the mouse (Print / PDF, #826)', async ({ page }) => {
  await page.setViewportSize({ width: 2124, height: 1015 });
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Print…' }).click(); // Export > Print / PDF
  await page.getByLabel('Landscape').check();
  await page.getByLabel('Text size').fill('140'); // the rows run past the page, so it scrolls
  const rows = page.getByLabel('Preview').locator('.rows');
  await expect(rows).toBeVisible();
  expect(await page.locator('.paper').evaluate((e) => e.currentCSSZoom)).toBeLessThan(0.9); // it is shrunk
  const track = page.locator('.rows + .glide-track.glide-y');
  await expect(track).toBeVisible();
  await expect.poll(async () => {
    const r = (await rows.boundingBox())!, t = (await track.boundingBox())!;
    return [t.x + t.width - (r.x + r.width), t.y - r.y, t.height - r.height].map((d) => Math.abs(Math.round(d)));
  }).toEqual([0, 0, 0]);
  // The thumb taken a third of the way down its track brings the rows a third of the way down.
  const thumb = (await track.locator('.glide-thumb').boundingBox())!, t = (await track.boundingBox())!;
  const by = (t.height - thumb.height) / 3;
  await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + 4);
  await page.mouse.down();
  await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + 4 + by, { steps: 8 });
  await page.mouse.up();
  const share = () => rows.evaluate((e) => Math.round((e.scrollTop / (e.scrollHeight - e.clientHeight)) * 100));
  await expect.poll(share).toBeGreaterThanOrEqual(30);
  await page.waitForTimeout(300); // the glide has settled
  expect(await share()).toBeLessThanOrEqual(37);
});
