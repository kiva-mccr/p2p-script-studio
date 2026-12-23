import { expect, test, type Locator, type Page } from './base';
import { readFileSync } from 'node:fs';
import { setUp, still } from './folder';
import { open } from './long';

// Feedback mode (AP-48, board 71): click a part, write a note, and GitHub's new issue page opens filled in.

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const firstLine = 'Every leaf you have ever seen is running a tiny factory.';

async function openScript(page: Page) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.context().route('https://github.com/**', (r) => r.fulfill({ body: 'GitHub' }));
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue(firstLine);
}

// Feedback… is in the ? menu of the top bar (SB-5).
async function startFeedback(page: Page) {
  await page.getByRole('button', { name: 'Help and version' }).click();
  await page.getByRole('menuitem', { name: 'Feedback…' }).click();
  await expect(page.getByRole('menu', { name: 'Help and version' })).toHaveCount(0);
}

async function issueFrom(page: Page, click: () => Promise<void>) {
  const popup = page.waitForEvent('popup');
  await click();
  const url = new URL((await popup).url());
  return { url, title: url.searchParams.get('title')!, body: url.searchParams.get('body')! };
}

test('clicking a part opens a GitHub issue that says what and where, with the picture copied', async ({ page }) => {
  await openScript(page);
  await startFeedback(page);
  await expect(page.getByRole('status').filter({ hasText: 'click a part' })).toBeVisible();

  // The click picks the part; the page's own click is held back (no recording starts).
  await page.getByRole('button', { name: 'Record row 1' }).click();
  const panel = page.getByRole('region', { name: 'Feedback' });
  await expect(panel.getByRole('heading')).toHaveText('Feedback on: button "Record row 1", row 1');
  await expect(page.getByRole('button', { name: 'Stop recording row 1' })).toHaveCount(0);
  await expect(panel.getByRole('textbox')).toBeFocused();
  await panel.getByRole('textbox').fill('Hard to tell when it is recording.');
  const picture = panel.getByRole('img', { name: 'The part, outlined' });
  await expect(picture).toBeVisible();
  // Uncovered, the other picture shows; covered again, the first comes back as it was (issue #244).
  const blurred = await picture.getAttribute('src');
  await panel.getByLabel("Cover the script's words and names").uncheck();
  await expect(picture).not.toHaveAttribute('src', blurred!);
  await panel.getByLabel("Cover the script's words and names").check();
  await expect(picture).toHaveAttribute('src', blurred!);

  const { url, title, body } = await issueFrom(page, () => panel.getByRole('button', { name: 'Open on GitHub' }).click());
  expect(url.origin + url.pathname).toBe('https://github.com/kiva-mccr/p2p-script-studio/issues/new');
  expect(url.searchParams.get('labels')).toBe('feedback');
  expect(title).toBe('Feedback: button "Record row 1" (Write)');
  expect(body).toContain('Hard to tell when it is recording.');
  expect(body).toContain('| Screen | Write |');
  expect(body).toContain('| Code | WriteRow.svelte, data-tour="take" |');
  expect(body).toContain('| Row, column | row 1, the mic |');
  expect(body).toMatch(/\| Selector \| `\[data-row="[^"]+"\] > .*button\.mic/);
  expect(body).toContain('| Version | dev build |');
  expect(body).toMatch(/\| Browser \| Chrome \d+ on \w+, window 1280 × 720 \|/);
  expect(body).toContain('Paste the picture here');
  // Nothing from the script unless allowed: no name, no address, no words.
  expect(body).not.toContain('Episode');
  expect(body).not.toContain('tiny factory');
  await expect(panel.getByRole('status')).toContainText('The picture is copied');
  const types = await page.evaluate(async () => (await navigator.clipboard.read()).flatMap((i) => i.types));
  expect(types).toContain('image/png');

  await panel.getByRole('button', { name: 'Close' }).click();
  await expect(panel).toHaveCount(0);
  // Back to normal: the mic records again.
  await expect(page.locator('html')).not.toHaveClass(/feedback-picking/);
});

test('a text box says its column; the script can be named; Copy instead copies the same text', async ({ page }) => {
  await openScript(page);
  await startFeedback(page);
  await page.getByLabel('On screen, row 2').click();
  const panel = page.getByRole('region', { name: 'Feedback' });
  await expect(panel.getByRole('heading')).toHaveText('Feedback on: text box "On screen, row 2", row 2');
  await panel.getByLabel('Say which script').check();
  await panel.getByLabel('Add a picture of this part').uncheck();
  await expect(panel.getByRole('img')).toHaveCount(0);

  await panel.getByRole('button', { name: 'Copy instead' }).click();
  await expect(panel.getByRole('status')).toHaveText(/^Copied\./);
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toMatch(/^Feedback: text box "On screen, row 2" \(Write\)\n\n\*\*Note\*\*/);
  expect(text).toContain('| Row, column | row 2, On screen |');
  expect(text).toContain('| Script | Episode 03 |');
  expect(text).toContain('| Screen | Write (#/Episode%2003) |');
  expect(text).not.toContain('Paste the picture');

  const { body } = await issueFrom(page, () => panel.getByRole('button', { name: 'Open on GitHub' }).click());
  expect(body).not.toContain('**Picture**');
  await expect(panel.getByRole('status')).toHaveText(/Press Submit new issue there\.$/);
});

test("a file's name is the script's, so it's left out of the part's name", async ({ page }) => {
  await openScript(page);
  await startFeedback(page);
  await page.getByRole('button', { name: 'leaf-closeup.jpg', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Feedback' });
  await expect(panel.getByRole('heading')).toHaveText('Feedback on: button (a file), row 1');
  await panel.getByRole('button', { name: 'Cancel' }).click();
  await expect(panel).toHaveCount(0);
});

test('the panel is always whole on screen, even in a short window (a bug the user hit)', async ({ page }) => {
  await openScript(page);
  for (const [height, row] of [[520, 'Record row 2'], [800, 'Record row 4'], [800, 'Record row 1']] as const) {
    await page.setViewportSize({ width: 1280, height });
    await startFeedback(page);
    await page.getByRole('button', { name: row }).click();
    const panel = page.getByRole('region', { name: 'Feedback' });
    const picture = panel.getByRole('img', { name: 'The part, outlined' });
    await expect(picture).toBeVisible();
    // KP-57: measured as the picture loads, the panel is still where its smaller self fitted (26 px past the window,
    // never drawn there): it is placed again from its new size before the next frame is drawn. Two frames on, it has.
    await expect(picture).toHaveJSProperty('complete', true);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const box = (await panel.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
    expect(box.x + box.width).toBeLessThanOrEqual(1280);
    await panel.getByRole('button', { name: 'Cancel' }).click();
  }
});

test('Esc stops picking, and the page works as before', async ({ page }) => {
  await openScript(page);
  await startFeedback(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('status').filter({ hasText: 'click a part' })).toHaveCount(0);
  await page.getByLabel('Dialogue, row 1').click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeFocused();
  await expect(page.getByRole('region', { name: 'Feedback' })).toHaveCount(0);
});

// Issue #354 (board 94): Use the page pauses picking, so a menu can be opened and a part inside it picked. It replaced
// holding Shift (AP-49), which took Shift+click (a new tab) away from links.
test('Use the page pauses picking to open a menu, and Pick goes back to pick a part inside it', async ({ page }) => {
  await openScript(page);
  await startFeedback(page);
  const picking = page.getByRole('status').filter({ hasText: 'U uses the page' });
  const paused = page.getByRole('status').filter({ hasText: 'Feedback paused' });
  await expect(picking).toBeVisible();
  await picking.getByRole('button', { name: 'Use the page' }).click();
  await expect(paused).toBeVisible();
  await expect(picking).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.classList.contains('feedback-picking'))).toBe(false);

  await page.getByRole('button', { name: 'Help and version' }).click();
  const menu = page.getByRole('menu', { name: 'Help and version' });
  await expect(menu).toBeVisible();
  await expect(page.getByRole('region', { name: 'Feedback' })).toHaveCount(0);

  // Pick on the strip goes back to picking and the menu stays open; its link isn't followed.
  await paused.getByRole('button', { name: 'Pick' }).click();
  await expect(picking).toBeVisible();
  await expect(menu).toBeVisible();
  await menu.getByRole('menuitem', { name: 'GitHub', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Feedback' }).getByRole('heading')).toHaveText('Feedback on: menu item "GitHub"');
  await expect(menu).toBeVisible();
  expect(page.context().pages()).toHaveLength(1);
});

test('U switches between picking and using the page, but types a u in a box', async ({ page }) => {
  await openScript(page);
  await startFeedback(page);
  const picking = page.getByRole('status').filter({ hasText: 'U uses the page' });
  const paused = page.getByRole('status').filter({ hasText: 'Feedback paused' });
  await page.keyboard.press('u');
  await expect(paused).toBeVisible();

  // Paused, a click is the page's: the box gets the cursor, and a u typed there is a u.
  const box = page.getByLabel('Dialogue, row 1');
  await box.click();
  await expect(box).toBeFocused();
  await page.keyboard.press('End');
  await page.keyboard.type('u');
  await expect(box).toHaveValue(/u$/);
  await expect(paused).toBeVisible();

  // Out of the box, U picks again; a click then only picks.
  await page.getByRole('button', { name: 'Help and version' }).focus();
  await page.keyboard.press('u');
  await expect(picking).toBeVisible();
  await page.getByLabel('Dialogue, row 2').click();
  await expect(page.getByRole('region', { name: 'Feedback' })).toBeVisible();
  await expect(page.getByLabel('Dialogue, row 2')).not.toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('region', { name: 'Feedback' })).toHaveCount(0);
});

test('the picture covers names and the script in solid grey, but not "In review" or "Saved"', async ({ page }) => {
  const ago = new Date(Date.now() - 3 * 3600000).toISOString();
  const ana = JSON.stringify({ v: 1, who: 'Ana', since: ago, seen: ago, last_written: '', left: ago });
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example, 'Episode 03/.studio/editing/ana_20261101T120000000Z.json': ana });
  const last = page.getByRole('button', { name: 'Ana · 3 h ago' });
  await expect(last).toBeVisible(); // the script is open: a menu opened while it loads can close again
  await startFeedback(page);
  await last.click();
  const panel = page.getByRole('region', { name: 'Feedback' });
  const picture = panel.getByRole('img', { name: 'The part, outlined' });
  await expect(picture).toBeVisible();
  // The colour at the middle of each part, found in the picture of the bar (12 px of margin round it).
  const bar = (await page.locator('header').first().boundingBox())!;
  const spots = await Promise.all([last.locator('[data-hide]'), page.getByText('In review', { exact: true }), page.locator('header .title'),
    page.getByRole('status').filter({ hasText: 'Saved' })].map(async (l) => (await l.boundingBox())!));
  const colours = await picture.evaluate(async (img: HTMLImageElement, { bar, spots }) => {
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const scale = img.naturalWidth / (bar.width + 24);
    // Every pixel down the middle of the part, left to right, but the rounded ends.
    return spots.map((s) => {
      const y = Math.round((s.y - bar.y + 12 + s.height / 2) * scale);
      const xs = [0.25, 0.5, 0.75].map((f) => Math.round((s.x - bar.x + 12 + s.width * f) * scale));
      return xs.map((x) => [...g.getImageData(x, y, 1, 1).data.slice(0, 3)].join(','));
    });
  }, { bar, spots });
  const grey = '163,163,163';
  expect(colours[0]).toEqual([grey, grey, grey]); // Ana's name
  expect(colours[1]).not.toContain(grey); // In review
  expect(colours[2]).toEqual([grey, grey, grey]); // the script's name
  expect(colours[3]).not.toContain(grey); // Saved
});

// How many red pixels the feedback picture has.
const redPixels = (picture: Locator) =>
  picture.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) n++;
    return n;
  });

test('pictures in the picture are covered too', async ({ page }) => {
  const red = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="#ff0000"/></svg>';
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example, 'Episode 03/assets/icons-ingredients.svg': red });
  const shown = page.locator('[data-row]').nth(1).locator('img');
  await expect(shown.first()).toBeVisible();
  await startFeedback(page);
  await page.getByLabel('Dialogue, row 2').click();
  const picture = page.getByRole('region', { name: 'Feedback' }).getByRole('img', { name: 'The part, outlined' });
  await expect(picture).toBeVisible();
  // Not one red pixel: the preview is a grey box.
  const reds = await redPixels(picture);
  expect(reds).toBe(0);
  // And it was there to cover: unticked, the preview shows.
  await page.getByRole('region', { name: 'Feedback' }).getByLabel("Cover the script's words and names").uncheck();
  await expect.poll(() => redPixels(picture)).toBeGreaterThan(0);
});

test('ticking Cover off shows the picture from when the part was picked, not the page as it is now (issue #244)', async ({ page }) => {
  const red = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="#ff0000"/></svg>';
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example, 'Episode 03/assets/icons-ingredients.svg': red });
  const shown = page.locator('[data-row]').nth(1).locator('img');
  await expect(shown.first()).toBeVisible();
  await startFeedback(page);
  await page.getByLabel('Dialogue, row 2').click();
  const panel = page.getByRole('region', { name: 'Feedback' });
  const picture = panel.getByRole('img', { name: 'The part, outlined' });
  await expect(picture).toBeVisible();
  // Wait until both pictures are made, then change the page: the red preview goes.
  await panel.getByLabel("Cover the script's words and names").uncheck();
  await expect.poll(() => redPixels(picture)).toBeGreaterThan(0);
  await panel.getByLabel("Cover the script's words and names").check();
  await shown.first().evaluate((img) => (img.style.visibility = 'hidden'));
  // Unticked again, the picture is still the one from the pick: the red preview is in it.
  await panel.getByLabel("Cover the script's words and names").uncheck();
  await expect(picture).toBeVisible();
  expect(await redPixels(picture)).toBeGreaterThan(0);
});

test('the note starts empty each time, but Pick again before sending keeps it (a bug the user hit)', async ({ page }) => {
  await openScript(page);
  const panel = page.getByRole('region', { name: 'Feedback' });
  const note = panel.getByRole('textbox');

  // Sent, then closed: the next feedback starts empty.
  await startFeedback(page);
  await page.getByRole('button', { name: 'Record row 1' }).click();
  await note.fill('First note.');
  await issueFrom(page, () => panel.getByRole('button', { name: 'Open on GitHub' }).click());
  await panel.getByRole('button', { name: 'Close' }).click();
  await startFeedback(page);
  await page.getByRole('button', { name: 'Record row 1' }).click();
  await expect(note).toHaveValue('');

  // Pick again before sending keeps the note; after copying, it starts empty.
  await note.fill('Second note.');
  await panel.getByRole('button', { name: 'Pick again' }).click();
  await page.getByLabel('Dialogue, row 1').click();
  await expect(note).toHaveValue('Second note.');
  await panel.getByRole('button', { name: 'Copy instead' }).click();
  await expect(panel.getByRole('status')).toContainText('Copied');
  await panel.getByRole('button', { name: 'Pick again' }).click();
  await page.getByRole('button', { name: 'Record row 1' }).click();
  await expect(note).toHaveValue('');

  // Cancelled: gone too.
  await note.fill('Third note.');
  await panel.getByRole('button', { name: 'Cancel' }).click();
  await startFeedback(page);
  await page.getByRole('button', { name: 'Record row 1' }).click();
  await expect(note).toHaveValue('');
});

test("the timeline's preview is pictured itself, not the drawer's bar under it (issue #247)", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('prompter-speed', '20'); // slow, so row 1 (no take) stays on the preview
    // Play needs a take: recording gives a short silent WAV.
    const wav = () => {
      const n = 800, buf = new DataView(new ArrayBuffer(44 + n * 2));
      const text = (at: number, s: string) => [...s].forEach((c, i) => buf.setUint8(at + i, c.charCodeAt(0)));
      text(0, 'RIFF'); buf.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt '); buf.setUint32(16, 16, true);
      buf.setUint16(20, 1, true); buf.setUint16(22, 1, true); buf.setUint32(24, 8000, true); buf.setUint32(28, 16000, true);
      buf.setUint16(32, 2, true); buf.setUint16(34, 16, true); text(36, 'data'); buf.setUint32(40, n * 2, true);
      return new Blob([buf], { type: 'audio/wav' });
    };
    (window as unknown as { studioRecord: () => Promise<{ stop: () => Promise<Blob> }> }).studioRecord = async () => ({ stop: async () => wav() });
  });
  await openScript(page);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  await page.getByRole('button', { name: 'Play from row 1' }).click();
  const preview = page.locator('.preview');
  await expect(preview).toBeVisible();
  await startFeedback(page);
  await preview.locator('.screen').click();
  const panel = page.getByRole('region', { name: 'Feedback' });
  await expect(panel.getByRole('heading')).toHaveText(/^Feedback on: /);
  const picture = panel.getByRole('img', { name: 'The part, outlined' });
  await expect(picture).toBeVisible();
  // The picture is the preview with its 12 px margin, not the drawer's bar the width of the window.
  const box = (await preview.boundingBox())!;
  const size = await picture.evaluate(async (img: HTMLImageElement) => (await img.decode(), [img.naturalWidth, img.naturalHeight]));
  expect(size[0]).toBeLessThanOrEqual(box.width + 26);
  expect(size[1]).toBeGreaterThan(box.height);
  await panel.getByRole('button', { name: 'Cancel' }).click();
  await page.keyboard.press('Escape');
});

// Whether the middle of each spot's words is solid grey in the covered picture of the picked part: the picture is of its
// widest parent that fits the window and 480 px of height (`pictureRoot` in lib/feedbackshot.ts), with 12 px round it.
async function greyAt(picture: Locator, part: Locator, spots: Locator[]) {
  const at = await part.evaluate((el) => {
    let root = el;
    const p0 = el.getBoundingClientRect();
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const r = p.getBoundingClientRect();
      if (r.width > innerWidth + 1 || r.height > 480) break;
      if (p0.left < r.left - 1 || p0.top < r.top - 1 || p0.right > r.right + 1 || p0.bottom > r.bottom + 1) break;
      root = p;
    }
    const r = root.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width };
  });
  // Where each spot's words are (not its padding, which is never covered).
  const boxes = await Promise.all(spots.map((l) => l.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getClientRects()[0];
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  })));
  return picture.evaluate(async (img: HTMLImageElement, { at, boxes }) => {
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const scale = img.naturalWidth / (at.width + 24);
    return boxes.map((s) => {
      const y = Math.round((s.y - at.y + 12 + s.height / 2) * scale);
      return [0.3, 0.5, 0.7].every((f) => {
        const x = Math.round((s.x - at.x + 12 + s.width * f) * scale);
        return [...g.getImageData(x, y, 1, 1).data.slice(0, 3)].join(',') === '163,163,163';
      });
    });
  }, { at, boxes });
}

test('Cover leaves the app\'s own words on buttons in a row, but covers file names and names (issue #257)', async ({ page }) => {
  await openScript(page);
  const row = page.locator('[data-row]').first();
  await page.getByRole('button', { name: 'Flag row 1' }).click();
  await startFeedback(page);
  await page.keyboard.press('u'); // opening ? closes the add menu (#263)
  await row.getByRole('button', { name: /^Add to row \d+'s files$/ }).click();
  await page.getByRole('menuitem', { name: 'Describe what to find' }).click();
  await page.getByRole('button', { name: 'Pick', exact: true }).click(); // U would type in the add box
  await expect(row.getByLabel('Link or description')).toBeVisible();
  const clear = row.getByRole('button', { name: 'Clear', exact: true });
  await clear.click();
  const picture = page.getByRole('region', { name: 'Feedback' }).getByRole('img', { name: 'The part, outlined' });
  await expect(picture).toBeVisible();
  const grey = await greyAt(picture, clear, [clear, row.locator('.drop-hint'), row.locator('.flag-note .by'), row.locator('.chip [data-hide]').first()]);
  expect(grey).toEqual([false, false, true, true]); // Clear, the add box's hint, Sam, a file's name
});

test('Cover leaves "· row 4" on a comment card, but covers who wrote it (issue #257)', async ({ page }) => {
  const id = example.match(/## 4 <!-- id: (\w+) -->/)![1];
  const ben = JSON.stringify({ v: 1, id: 'ben00001', kind: 'comment', who: 'Benedict', when: '2026-11-10T09:02:00Z', row: id, field: 'dialogue', quote: '', text: 'Say where the oxygen goes too.' });
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example, 'Episode 03/.studio/comments/20261110T090200Z_ben00001.json': ben });
  await page.getByRole('button', { name: '1 open comment on row 4' }).click();
  const card = page.getByRole('article', { name: 'Comment by Benedict' });
  await expect(card).toContainText('Benedict · row 4');
  await startFeedback(page);
  await card.locator('.who strong').click();
  const picture = page.getByRole('region', { name: 'Feedback' }).getByRole('img', { name: 'The part, outlined' });
  await expect(picture).toBeVisible();
  expect(await greyAt(picture, card.locator('.who strong'), [card.locator('.who strong'), card.locator('.who > span > span:not(.person-dot)').first(), card.locator('.text .words').first()]))
    .toEqual([true, false, true]); // the name, "· row 4", the comment's words
});

test("a part as big as the window keeps its outline on screen (issue #216)", async ({ page }) => {
  await openScript(page);
  await startFeedback(page);
  await page.keyboard.press('u');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.keyboard.press('u');
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();

  // The Settings backdrop fills the window: its outline used to sit just past every edge.
  await page.mouse.click(6, 400);
  await expect(page.getByRole('region', { name: 'Feedback' }).getByRole('heading')).toHaveText('Feedback on: dialog');
  const view = page.viewportSize()!;
  const ring = (await page.locator('.ring').boundingBox())!;
  expect(ring.x).toBeGreaterThanOrEqual(0);
  expect(ring.y).toBeGreaterThanOrEqual(0);
  expect(ring.x + ring.width).toBeLessThanOrEqual(view.width);
  expect(ring.y + ring.height).toBeLessThanOrEqual(view.height);
  expect(ring.width).toBeGreaterThan(view.width - 40);
});

test("the picture shows the chosen row's blue, as the app does (issue #235)", async ({ page }) => {
  const id = example.match(/## 4 <!-- id: (\w+) -->/)![1];
  const ben = JSON.stringify({ v: 1, id: 'ben00001', kind: 'comment', who: 'Benedict', when: '2026-11-10T09:02:00Z', row: id, field: 'dialogue', quote: '', text: 'Say where the oxygen goes too.' });
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example, 'Episode 03/.studio/comments/20261110T090200Z_ben00001.json': ben });
  const bubble = page.getByRole('button', { name: '1 open comment on row 4' });
  await bubble.click();
  const row = page.locator('.row.talking');
  await expect(row).toHaveCSS('background-color', 'rgb(238, 242, 251)');
  await startFeedback(page);
  // The bubble sticks out of its number cell a little: the picture is still of the whole row, not the cell.
  await bubble.click();
  const picture = page.getByRole('region', { name: 'Feedback' }).getByRole('img', { name: 'The part, outlined' });
  await expect(picture).toBeVisible();
  const box = (await row.boundingBox())!;
  const colour = await picture.evaluate(async (img: HTMLImageElement, box) => {
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const scale = img.naturalWidth / (box.width + 24);
    // An empty spot near the bottom of the row, in the middle (12 px of margin round the row).
    return [...g.getImageData(Math.round((12 + box.width / 2) * scale), Math.round((12 + box.height - 12) * scale), 1, 1).data.slice(0, 3)].join(',');
  }, box);
  expect(colour).toBe('238,242,251');
});

test("Cover hides the timeline's section titles and its words, but keeps its times (issue #334)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await openScript(page);
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const sec = timeline.locator('.sec').first();
  await expect(sec).toBeVisible();
  await startFeedback(page);
  await sec.click();
  const picture = page.getByRole('region', { name: 'Feedback' }).getByRole('img', { name: 'The part, outlined' });
  await expect(picture).toBeVisible();
  const tick = timeline.locator('.ruler span').nth(1);
  expect(await greyAt(picture, sec, [sec.locator('[data-hide]'), sec.locator('.len'), tick]))
    .toEqual([true, false, false]); // the section's title, its length, a time on the ruler
});

test('a part taller than the window, like the page beside the script, is pictured only as far as it shows (AR-10a)', async ({ page }) => {
  await open(page);
  await page.getByLabel('Dialogue, row 1', { exact: true }).hover();
  for (let i = 0; i < 20; i++) await page.mouse.wheel(0, 800);
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toHaveCount(0);
  await startFeedback(page);
  // A spot with no part under it, beside the script: the whole page (all 240 rows) is picked.
  const spot = await page.evaluate(() => {
    for (let x = 2; x < innerWidth; x += 4) if (document.elementFromPoint(x, 400)!.getBoundingClientRect().height > 10 * innerHeight) return x;
    return 0;
  });
  expect(spot).toBeGreaterThan(0);
  await page.mouse.click(spot, 400);
  const picture = page.getByRole('region', { name: 'Feedback' }).getByRole('img', { name: 'The part, outlined' });
  // Drawing all 240 rows took 7 s and was taller than a canvas allows.
  await expect(picture).toBeVisible({ timeout: 3000 });
  const size = await picture.evaluate(async (img: HTMLImageElement) => (await img.decode(), [img.naturalWidth, img.naturalHeight]));
  const scale = size[0] / (1280 + 24);
  expect(size[1] / scale).toBeLessThanOrEqual(700 + 24 + 1);
});

test("the picked part's outline goes with its tab, and comes back with it (TS-1 keeps Write aside)", async ({ page }) => {
  await openScript(page);
  await startFeedback(page);
  await page.getByLabel('Dialogue, row 1').click();
  const panel = page.getByRole('region', { name: 'Feedback' });
  await expect(panel).toBeVisible();
  const ring = page.locator('[data-feedback-ring]');
  await expect(ring).toHaveCount(1);
  // The panel isn't a window: the page's tabs still work, and the row is out of the page while History shows.
  await page.getByRole('button', { name: /^History/ }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toHaveCount(0);
  await expect(ring).toHaveCount(0);
  await expect(panel).toBeVisible();
  await page.getByRole('button', { name: /^Write/ }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(ring).toHaveCount(1);
  const [r, row] = await Promise.all([ring.boundingBox(), page.getByLabel('Dialogue, row 1').boundingBox()]);
  expect(Math.abs(r!.y - row!.y)).toBeLessThan(200);
});

test("in the big example, Feedback starts uncovered and naming the script; other scripts keep their defaults (Kiva, 2026-12-10)", async ({ page }) => {
  const script = '---\ntitle: How the Water Cycle Works\n---\n\n## 1 <!-- id: wc1aa -->\nDialogue:\nEvery drop of water has been on a journey.\n\nOn screen:\nThe planet.\n\nFiles:\n';
  await page.route('**/big-example/files.json', (r) => r.fulfill({ json: { tag: 'big-example-test', files: [{ path: 'Episode 07 - How the Water Cycle Works/script.md', bytes: script.length }] } }));
  await page.route('**/big-example/big-example-test/*', (r) => r.fulfill({ body: script }));
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  const panel = page.getByRole('region', { name: 'Feedback' });
  const cover = panel.getByLabel("Cover the script's words and names");
  const named = panel.getByLabel('Say which script');

  // The small example keeps the usual defaults.
  await startFeedback(page);
  await page.getByLabel('Dialogue, row 1').click();
  await expect(cover).toBeChecked();
  await expect(named).not.toBeChecked();
  await panel.getByRole('button', { name: 'Cancel' }).click();

  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Big example', exact: true }).click();
  await page.getByRole('button', { name: 'Get the big example' }).click();
  await page.locator('#settings-big').getByRole('button', { name: 'Open', exact: true }).click();
  await page.getByText('How the Water Cycle Works').click();
  await expect(page.getByText('Every drop of water has been on a journey.')).toBeVisible();
  await startFeedback(page);
  await page.getByLabel('Dialogue, row 1').click();
  await expect(cover).not.toBeChecked();
  await expect(named).toBeChecked();

  // A tick changed stays for the next pick, until Feedback is closed.
  await cover.check();
  await panel.getByRole('button', { name: 'Pick again' }).click();
  await page.getByLabel('On screen, row 1').click();
  await expect(cover).toBeChecked();
});

test('a click on the picture rings the spot, a drag draws, and the copied picture has both (AP-78)', async ({ page }) => {
  await openScript(page);
  await startFeedback(page);
  await page.getByLabel('Dialogue, row 1').click();
  const panel = page.getByRole('region', { name: 'Feedback' });
  const picture = panel.getByRole('img', { name: 'The part, outlined' });
  await expect(picture).toBeVisible();
  const marks = panel.getByRole('img', { name: 'Marks on the picture' });
  await expect(panel.getByRole('button', { name: 'Undo' })).toHaveCount(0);

  // A click: a ring. Through the locator, which waits for the picture to hold still and to be what is under the
  // pointer (a trial click first, so the box is measured then): a bare mouse click at a place measured as the picture
  // came was lost on CI twice (the ring never came).
  await marks.click({ trial: true });
  const box = (await marks.boundingBox())!;
  await marks.click({ position: { x: 40, y: box.height / 2 } });
  await expect(marks.locator('circle')).toHaveCount(1);
  // Undo and Clear come in without moving the picture: a drag right after the ring started 10 px off (seen live).
  await expect(panel.getByRole('button', { name: 'Undo' })).toBeVisible();
  expect((await marks.boundingBox())!.y).toBe(box.y);
  // A drag: a line.
  await page.mouse.move(box.x + 80, box.y + 10);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(box.x + 80 + i * 10, box.y + 10 + i * 3);
  await page.mouse.up();
  await expect(marks.locator('path')).toHaveCount(1);
  await expect(marks).toHaveAttribute('data-marks', '2');

  // Undo takes the last off; Clear takes them all.
  await panel.getByRole('button', { name: 'Undo' }).click();
  await expect(marks.locator('path')).toHaveCount(0);
  await expect(marks.locator('circle')).toHaveCount(1);

  // The picture copied for GitHub has the ring drawn on, in the app's blue, where it shows.
  await issueFrom(page, () => panel.getByRole('button', { name: 'Open on GitHub' }).click());
  const scale = await picture.evaluate((img: HTMLImageElement) => img.naturalWidth / img.getBoundingClientRect().width);
  const pixel = await page.evaluate(async ([x, y]) => {
    const [item] = await navigator.clipboard.read();
    const bmp = await createImageBitmap(await item.getType('image/png'));
    const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d')!;
    ctx.drawImage(bmp, 0, 0);
    return [...ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data];
  }, [(40 + 18) * scale, (box.height / 2) * scale]);
  // --accent is #2a5bd7.
  expect(pixel[2]).toBeGreaterThan(180);
  expect(pixel[0]).toBeLessThan(120);

  await panel.getByRole('button', { name: 'Clear' }).click();
  await expect(marks.locator('circle, path')).toHaveCount(0);
  await expect(panel.getByRole('button', { name: 'Undo' })).toHaveCount(0);
});

// Comments by Ben on each row, enough that the side panel scrolls (issue #779).
function manyComments(n: number): Record<string, string> {
  const ids = [...example.matchAll(/## \d+ <!-- id: (\w+) -->/g)].map((m) => m[1]);
  const files: Record<string, string> = { 'Episode 03/script.md': example };
  for (let i = 0; i < n; i++) {
    const id = `ben000${String(i).padStart(2, '0')}`;
    const at = `2026-11-10T09:${String(i).padStart(2, '0')}:00Z`;
    files[`Episode 03/.studio/comments/${at.replace(/[-:]/g, '')}_${id}.json`] = JSON.stringify({ v: 1, id, kind: 'comment', who: 'Benedict', when: at, row: ids[i % ids.length], field: 'dialogue', quote: '', text: `Comment number ${i}.` });
  }
  return files;
}

// How alike two pictures are: both made 24 × 48 grey squares, the mean gap between them (0 the same).
const gap = (page: Page, a: string, b: string) => page.evaluate(async ([a, b]) => {
  const grey = async (src: string) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 24;
    c.height = 48;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0, 24, 48);
    const d = g.getImageData(0, 0, 24, 48).data;
    return Array.from({ length: 24 * 48 }, (_, i) => (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3);
  };
  const [x, y] = await Promise.all([grey(a), grey(b)]);
  return x.reduce((s, v, i) => s + Math.abs(v - y[i]), 0) / x.length;
}, [a, b]);

test('a scrolled side panel is pictured where it was scrolled to, not at its top (issue #779)', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await setUp(page, '#/Episode%2003', manyComments(16));
  await page.getByRole('button', { name: /^Open comments/ }).first().click();
  const body = page.locator('aside.panel > .body');
  await expect(body.getByRole('article')).toHaveCount(16);
  const shot = async () => 'data:image/png;base64,' + (await body.screenshot()).toString('base64');
  const top = await shot();
  await body.evaluate((b) => (b.scrollTop = b.scrollHeight));
  const bottom = await shot();
  await startFeedback(page);
  const box = (await body.boundingBox())!;
  await page.mouse.click(box.x + 4, box.y + box.height - 4);
  const panel = page.getByRole('region', { name: 'Feedback' });
  await panel.getByLabel("Cover the script's words and names").uncheck();
  const picture = panel.getByRole('img', { name: 'The part, outlined' });
  await expect(picture).toBeVisible();
  const src = (await picture.getAttribute('src'))!;
  const pic = await page.evaluate(async (s) => {
    const b = await (await fetch(s)).blob();
    return await new Promise<string>((r) => { const f = new FileReader(); f.onload = () => r(f.result as string); f.readAsDataURL(b); });
  }, src);
  expect(await gap(page, pic, bottom)).toBeLessThan(await gap(page, pic, top));
});

test('a picture that comes out blank is drawn again, then given up on (issue #779)', async ({ page }) => {
  // The browser's drawing of the page's copy is skipped, as Edge's once was: the first time only, then every time.
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    (window as unknown as { skips: number }).skips = 1;
    CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      const w = window as unknown as { skips: number };
      if (a[0] instanceof HTMLImageElement && a[0].src.startsWith('data:image/svg+xml') && w.skips > 0) return void w.skips--;
      return (draw as (...a: unknown[]) => void).apply(this, a);
    } as typeof draw;
  });
  await openScript(page);
  await startFeedback(page);
  await page.getByLabel('Dialogue, row 1').click();
  const panel = page.getByRole('region', { name: 'Feedback' });
  await expect(panel.getByRole('img', { name: 'The part, outlined' })).toBeVisible();
  await expect(panel.getByText("The picture couldn't be made.")).toHaveCount(0);

  await page.evaluate(() => ((window as unknown as { skips: number }).skips = 99));
  await panel.getByRole('button', { name: 'Pick again' }).click();
  await page.getByLabel('Dialogue, row 2').click();
  await expect(panel.getByText("The picture couldn't be made.")).toBeVisible();
});

// Kiva's report (issues #846, #849, 2026-12-17): with the timeline's drawer scrolled down to a row's pictures, the
// picture showed the drawer from its top, so the orange outline sat 160 px above the "+ Add" that was clicked.
test("in the timeline's drawer scrolled down, the outline is round the part that was clicked", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await page.setViewportSize({ width: 1280, height: 420 });
  await openScript(page);
  const t = page.getByRole('region', { name: 'Timeline' });
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  // The drawer's last button (TL-2c: the picked row's one line), reached by scrolling the drawer on a short window.
  const add = t.getByRole('button', { name: 'Change it in Full' });
  const body = t.locator('.body');
  await body.evaluate((b) => (b.scrollTop = b.scrollHeight));
  await still(page); // the pick brings its row into view in the script: measure once the page rests
  await body.evaluate((b) => (b.scrollTop = b.scrollHeight));
  expect(await body.evaluate((b) => b.scrollTop)).toBeGreaterThan(40);
  await expect(add).toBeInViewport({ ratio: 1 });
  // The button as the page shows it (taken again while the drawer is still settling and it comes out blank).
  const white = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 8); return c.toDataURL(); });
  let real = '';
  await add.hover(); // the picture is taken with the pointer on it: the Add dropdown is tinted on hover (#846)
  // Taken by the page at the button's own box, fractions kept: the button's own screenshot rounds its box out, 32 or 33
  // px tall as the drawer's scroll lands, and that one row's stretch alone read 7 to 13 against the picture's crop.
  await expect.poll(async () => {
    const clip = (await add.boundingBox())!;
    return gap(page, (real = 'data:image/png;base64,' + (await page.screenshot({ clip })).toString('base64')), white);
  }).toBeGreaterThan(3);
  await startFeedback(page);
  await expect(add).toBeInViewport({ ratio: 1 }); // still where it was measured
  await add.click();
  const panel = page.getByRole('region', { name: 'Feedback' });
  await panel.getByLabel("Cover the script's words and names").uncheck();
  const picture = panel.getByRole('img', { name: 'The part, outlined' });
  await expect(picture).toBeVisible();
  // Where the part is in the picture: its place in the drawn parent (`pictureRoot`), with 12 px round it.
  const at = await add.evaluate((el) => {
    const p0 = el.getBoundingClientRect();
    let root: Element = el;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const r = p.getBoundingClientRect();
      if (r.width > innerWidth + 1 || r.height > 480) break;
      if (p0.left < r.left - 1 || p0.top < r.top - 1 || p0.right > r.right + 1 || p0.bottom > r.bottom + 1) continue;
      root = p;
    }
    const r = root.getBoundingClientRect();
    return { x: p0.x - r.x + 12, y: p0.y - r.y + 12, width: p0.width, height: p0.height, whole: r.width + 24 };
  });
  const src = (await picture.getAttribute('src'))!;
  const crop = await page.evaluate(async ({ src, at }) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const s = img.naturalWidth / at.whole;
    const c = document.createElement('canvas');
    c.width = Math.round(at.width * s);
    c.height = Math.round(at.height * s);
    c.getContext('2d')!.drawImage(img, at.x * s, at.y * s, at.width * s, at.height * s, 0, 0, c.width, c.height);
    return c.toDataURL();
  }, { src, at });
  // The button itself is there (a gap of about 2), not the blank drawer below the lanes (about 16 before the fix).
  const off = await gap(page, crop, real);
  if (off >= 8) { // CI's log prints *-actual.png (tests/screens/README.md): the two pictures, to see what differs
    const { writeFileSync } = await import('node:fs');
    for (const [name, url] of [['crop', crop], ['real', real]]) writeFileSync(test.info().outputPath(`feedback-drawer-${name}-actual.png`), Buffer.from(url.split(',')[1], 'base64'));
    console.log('feedback drawer', JSON.stringify(at), await body.evaluate((b) => [b.scrollTop, b.scrollHeight, b.clientHeight]));
  }
  expect(off).toBeLessThan(8);
  await panel.getByRole('button', { name: 'Cancel' }).click();
  await page.keyboard.press('Escape');
});

// KP-93 (Kiva's pick, 2026-12-23, mock-up https://claude.ai/artifact/PA97WcwKd96JkLF2eLEet7): the strip is a slim pill
// in the bottom-left corner, clear of the timeline: over the open drawer's hint line, never its scroll strip, and above
// the folded timeline's bar. It moves as the drawer opens and folds.
for (const size of [{ width: 1280, height: 800 }, { width: 1024, height: 700 }]) {
  test(`the pill covers neither the timeline's bar nor its scroll strip at ${size.width}×${size.height} (KP-93)`, async ({ page }) => {
    await page.setViewportSize(size);
    await openScript(page);
    await startFeedback(page);
    const pill = page.getByRole('status').filter({ hasText: /^Feedback/ }); // picking or paused
    const apart = async (other: Locator) => {
      const [a, b] = [(await pill.boundingBox())!, (await other.boundingBox())!];
      return a.y + a.height <= b.y || b.y + b.height <= a.y || a.x + a.width <= b.x || b.x + b.width <= a.x;
    };
    const t = page.getByRole('region', { name: 'Timeline' });
    const bar = t.getByRole('button', { name: /^Timeline/ });
    await expect(pill).toContainText('click a part');
    await expect(pill).toBeInViewport({ ratio: 1 });
    await expect.poll(() => apart(bar)).toBe(true);
    await page.keyboard.press('u'); // use the page to open the drawer, then pick again
    await bar.click();
    const scroll = t.getByRole('scrollbar', { name: 'Scroll the timeline' });
    await expect(scroll).toBeVisible();
    await expect.poll(() => apart(scroll), { timeout: 3000 }).toBe(true);
    await expect.poll(() => apart(bar)).toBe(true);
    await expect(pill).toContainText('Feedback paused');
    await expect(pill).toBeInViewport({ ratio: 1 });
    // A timeline that comes later (Review's own, while paused) is kept clear too; its open drawer has the scroll strip
    // at the foot, so the pill goes above it.
    await page.getByRole('button', { name: /^Review/ }).first().click();
    const rt = page.getByRole('region', { name: 'Timeline' });
    const rbar = rt.getByRole('button', { name: /^Timeline/ });
    await expect(rbar).toBeVisible();
    await expect.poll(() => apart(rbar)).toBe(true);
    if ((await rbar.getAttribute('aria-expanded')) !== 'true') await rbar.click();
    const rscroll = rt.getByRole('scrollbar', { name: 'Scroll the timeline' });
    await expect(rscroll).toBeVisible();
    await expect.poll(() => apart(rscroll)).toBe(true);
    await expect.poll(() => apart(rt.getByRole('button', { name: 'Scroll left' }))).toBe(true);
    await expect(pill).toBeInViewport({ ratio: 1 });
  });
}
