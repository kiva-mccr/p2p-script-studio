import { expect, pickLayout, test, type Page, toFull } from './base';

// TL-1 (Kiva's picks 2026-12-17): the timeline as the drawer, filling the window with the preview beside the tracks
// (Full), or filling it with a big preview above them. TL-3 (Kiva's Go 2026-12-22): the big one is Full's preview grown
// by its ⤢, remembered; the switch and the ` key are Drawer · Full · Storyboard. One timeline, kept in step.
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));

const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const layoutButton = (page: Page, name: string) => timeline(page).getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name, exact: true });
const box = async (page: Page, selector: string) => (await timeline(page).locator(selector).first().boundingBox())!;

async function fills(page: Page) {
  const b = (await timeline(page).boundingBox())!, v = page.viewportSize()!;
  return Math.abs(b.x) < 1 && Math.abs(b.y) < 1 && Math.abs(b.width - v.width) < 1 && Math.abs(b.height - v.height) < 1;
}

test('the switch moves between the drawer and full, where ⤢ grows the preview; Fold only in the drawer', async ({ page, studio }) => {
  await studio.openExample();
  const t = timeline(page);
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await expect(layoutButton(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
  expect(await fills(page)).toBe(false);
  // Three choices: Big preview is no longer one of them.
  await expect(t.getByRole('group', { name: 'Timeline layout' }).getByRole('button')).toHaveText(['Drawer', 'Full', 'Storyboard']);

  await layoutButton(page, 'Full').click();
  await expect(layoutButton(page, 'Full')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => fills(page)).toBe(true);
  await expect(t.getByRole('button', { name: 'Fold', exact: true })).toHaveCount(0);
  // Beside: the preview right of the tracks, and bigger than the drawer's.
  const tracks = await box(page, '.scroll'), preview = await box(page, '.preview.docked');
  expect(preview.x).toBeGreaterThan(tracks.x + tracks.width - 1);
  expect(preview.width).toBeGreaterThan(300);

  await t.locator('.preview.docked').getByRole('button', { name: 'Make the preview big' }).click();
  await expect(layoutButton(page, 'Full')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => fills(page)).toBe(true);
  // Above: the preview over the tracks, which take the whole width.
  const tracks2 = await box(page, '.scroll'), preview2 = await box(page, '.preview.docked');
  expect(preview2.y + preview2.height).toBeLessThan(tracks2.y);
  expect(preview2.width).toBeGreaterThan(preview.width);
  expect(tracks2.width).toBeGreaterThan(tracks.width);

  await layoutButton(page, 'Drawer').click();
  await expect.poll(() => fills(page)).toBe(false);
  await expect(t.getByRole('button', { name: 'Fold', exact: true })).toBeVisible();
});

// Kiva 2026-12-18: the bar's blue arrow did nothing while filling the window; now it goes back to the drawer.
for (const name of ['Full', 'Big preview', 'Storyboard']) {
  test(`in ${name}, the bar's arrow goes back to the drawer`, async ({ page, studio }) => {
    await studio.openExample();
    const t = timeline(page);
    await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
    await pickLayout(page, name);
    await expect.poll(() => fills(page)).toBe(true);
    await t.locator('.foldbar .chev').click();
    await expect(layoutButton(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => fills(page)).toBe(false);
    // Still open, not folded: the drawer's own click folds it, as before.
    await expect(t.locator('.foldbar')).toHaveAttribute('aria-expanded', 'true');
    await t.locator('.foldbar .chev').click();
    await expect(t.locator('.foldbar')).toHaveAttribute('aria-expanded', 'false');
  });
}

// Kiva 2026-12-19: the script's own scrollbar showed beside the timeline while the script was hidden.
for (const name of ['Full', 'Big preview', 'Storyboard']) {
  test(`in ${name}, the script behind has no scrollbar and stays still`, async ({ page, studio }) => {
    await studio.openExample();
    const t = timeline(page);
    await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
    const bar = page.locator('.glide-track.glide-page.glide-y');
    const html = () => page.evaluate(() => getComputedStyle(document.documentElement).overflowY);
    expect(await html()).toBe('visible');
    await page.evaluate(() => scrollTo(0, 200));
    await expect(bar).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await pickLayout(page, name);
    await expect.poll(() => fills(page)).toBe(true);
    expect(await html()).toBe('hidden');
    await expect(bar).toBeHidden();
    // The keys and the wheel no longer scroll the script behind.
    const y = await page.evaluate(() => scrollY);
    await page.keyboard.press('End');
    await page.mouse.move(5, 5);
    await page.mouse.wheel(0, 600);
    expect(await page.evaluate(() => scrollY)).toBe(y);
    // Back in the drawer the page scrolls again (to the playhead's row, as before).
    await layoutButton(page, 'Drawer').click();
    await expect.poll(() => fills(page)).toBe(false);
    expect(await html()).toBe('visible');
    await expect(bar).toBeVisible();
  });
}

test('the ` key steps through the layouts, never while typing; Esc goes back, after a menu on top', async ({ page, studio }) => {
  await studio.openExample();
  const t = timeline(page);
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();

  // Typing in the script types the `.
  const dialogue = page.getByLabel('Dialogue, row 1');
  await dialogue.click();
  await page.keyboard.press('End');
  await page.keyboard.press('Backquote');
  await expect(dialogue).toHaveValue(/`$/);
  await expect(layoutButton(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');

  // Not typing: Drawer → Full → Storyboard → Drawer (TL-3, Kiva's pick "Three steps only").
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await page.keyboard.press('Backquote');
  await expect(layoutButton(page, 'Full')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Backquote');
  await expect(layoutButton(page, 'Storyboard')).toHaveAttribute('aria-pressed', 'true'); // BD-2
  await page.keyboard.press('Backquote');
  await expect(layoutButton(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');

  // Esc closes View's panel first, then the full timeline.
  await page.keyboard.press('Backquote');
  await t.getByRole('button', { name: /^View/ }).click();
  await expect(t.getByRole('group', { name: 'View', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(t.getByRole('group', { name: 'View', exact: true })).toHaveCount(0);
  await expect(layoutButton(page, 'Full')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(layoutButton(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
});

test('the layouts stay in step: zoom, the picked row and the playhead carry over; back in the drawer the script shows its row', async ({ page, studio }) => {
  await studio.openExample();
  const t = timeline(page);
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await t.getByRole('button', { name: 'Zoom in' }).click();
  await t.getByRole('button', { name: /^Row 3 · / }).click();
  await toFull(page);
  await expect(t.locator('.panel strong')).toHaveText(/^Row 3 · /);
  const zoomed = await t.locator('.tracks').getAttribute('style');

  await layoutButton(page, 'Full').click();
  await expect(t.locator('.panel strong')).toHaveText(/^Row 3 · /);
  expect(await t.locator('.tracks').getAttribute('style')).toBe(zoomed);
  // The playhead moved here (Play from the row) stays where it is.
  await t.getByRole('button', { name: /^Row 4 · / }).click();
  await pickLayout(page, 'Big preview');
  await expect(t.locator('.panel strong')).toHaveText(/^Row 4 · /);
  expect(await t.locator('.tracks').getAttribute('style')).toBe(zoomed);

  // Back in the drawer, the row the playhead is on is in view in the script.
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await layoutButton(page, 'Drawer').click();
  await expect(page.locator('.row').nth(3)).toBeInViewport();
});

// Kiva, 2026-12-17: "Drawer, Full, Big doesn't have the preview open as intended": a preview closed (✕) or made big
// (⤢) in the drawer, kept in this browser, left Full and Big preview with no preview beside or above the tracks.
// TL-3: Full's own ⤢ is the one way to grow it there; the drawer's floating big one never shows.
for (const [kept, value] of [['timeline-preview', 'closed'], ['timeline-preview-big', '1']]) {
  test(`Full and Big preview always show the preview, even with it ${value === 'closed' ? 'closed' : 'big'} in the drawer`, async ({ page, studio }) => {
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [kept, value]);
    await studio.openExample();
    const t = timeline(page);
    await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
    await expect(t.locator('.preview.docked')).toHaveCount(0);
    for (const layout of ['Full', 'Big preview']) {
      await pickLayout(page, layout);
      await expect(t.locator('.preview.docked')).toBeVisible();
      await expect(t.locator('.preview.big')).toHaveCount(0);
      // Always there: no ✕ and no Show preview; one ⤢, its own.
      await expect(t.getByRole('button', { name: 'Close the preview' })).toHaveCount(0);
      await expect(t.getByRole('button', { name: /^Make the preview/ })).toHaveCount(1);
      await expect(t.getByRole('button', { name: 'Show preview' })).toHaveCount(0);
    }
    // Back in the drawer, the preview is as it was left.
    await layoutButton(page, 'Drawer').click();
    await expect(t.locator('.preview.docked')).toHaveCount(0);
    expect(await page.evaluate((k) => localStorage.getItem(k), kept)).toBe(value);
  });
}

// TL-2b: a script with no clips on top yet keeps the room's header in Full, with its Add, so the first clip moves nothing.
test('filling the window, a script with no clips on top shows the room with Add; the drawer shows none', async ({ page, studio }) => {
  await studio.openExample();
  const t = timeline(page), room = t.getByRole('group', { name: 'Clips on top' });
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await expect(room.getByRole('button', { name: 'Add' })).toBeHidden();
  await layoutButton(page, 'Full').click();
  await expect(room.getByText('Clips on top')).toBeVisible();
  await expect(room.getByRole('button', { name: 'Add' })).toBeVisible();
  // Esc is the layout's: nothing of the room's is picked.
  await page.keyboard.press('Escape');
  await expect(layoutButton(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
  await expect(room.getByRole('button', { name: 'Add' })).toBeHidden();
});

// TL-3 (Kiva's picks 2026-12-22): grown is remembered in this browser; Esc makes it small first, then goes back to the
// drawer; the ` key steps past it (Full grown → Storyboard → Drawer → Full, still grown).
test('Full\'s grown preview is remembered, Esc makes it small first, and the ` key never steps through it', async ({ page, studio }) => {
  await studio.openExample();
  const t = timeline(page), grow = (label: string) => t.locator('.preview.docked').getByRole('button', { name: label });
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await layoutButton(page, 'Full').click();
  await grow('Make the preview big').click();
  await expect(t).toHaveClass(/\bbig\b/);
  expect(await page.evaluate(() => localStorage.getItem('timeline-full-grown'))).toBe('1');

  // Esc: small first, then the drawer.
  await page.keyboard.press('Escape');
  await expect(grow('Make the preview big')).toBeVisible();
  await expect(t).not.toHaveClass(/\bbig\b/);
  await expect(layoutButton(page, 'Full')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(layoutButton(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');

  // Grown again, then the ` key: Storyboard, Drawer, Full, which opens grown.
  await layoutButton(page, 'Full').click();
  await grow('Make the preview big').click();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.());
  for (const next of ['Storyboard', 'Drawer', 'Full']) {
    await page.keyboard.press('Backquote');
    await expect(layoutButton(page, next)).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(t).toHaveClass(/\bbig\b/);

  // Remembered after a reload, in Full only: the drawer is as it was.
  await page.reload();
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await expect(layoutButton(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
  await expect(t.locator('.preview.big')).toHaveCount(0);
  await layoutButton(page, 'Full').click();
  await expect(grow('Make the preview small')).toBeVisible();
});
