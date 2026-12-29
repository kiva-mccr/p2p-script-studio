import { expect, test } from './base';
import { fakeFolder, exampleMenu, exampleTag } from './folder';

// The example to try (AP-33): a made-up script kept in the browser's private storage, never in the shared folder.

test('the example opens with its pictures, comments and History, and nothing is remembered as the folder', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await expect(exampleTag(page)).toBeVisible();
  await page.getByText('How Photosynthesis Works').click();
  await expect(page.getByText('Every leaf you have ever seen is running a tiny factory.')).toBeVisible();
  await expect(page.locator('img[alt="leaf-closeup.jpg"], img[src^="blob:"]').first()).toBeVisible();
  // Matched by its start: its name can gain a count of what's new (RV-21).
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByText('Could we shoot a real leaf for this instead of stock footage?')).toBeVisible();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByText('Sent for review').first()).toBeVisible();

  // A reload stays in the example; leaving it goes back to the first-time screen at the list.
  await page.reload();
  await expect(exampleTag(page)).toBeVisible();
  await exampleMenu(page, 'Open your scripts folder');
  await expect(page.getByRole('heading', { name: 'Open your scripts folder' })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Open your scripts folder' })).toBeVisible();
});

test('the Example tag stays in the top bar at the top of the window when the script scrolls, its menu at hand (issue #203, RM-1)', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await expect(exampleTag(page)).toHaveText('Example'); // on the list's bar too
  await page.getByText('How Photosynthesis Works').click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  const header = page.locator('header');
  await expect(header.locator('.example-tag')).toBeVisible();
  await page.mouse.wheel(0, 3000);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
  // No strip of its own any more: the top bar is at the very top, and --bar-h is its height alone.
  await expect.poll(async () => (await header.boundingBox())!.y).toBe(0);
  const h = (await header.boundingBox())!;
  expect(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')))).toBe(h.height);
  // The menu says what the strip said, and holds its three buttons.
  await exampleTag(page).click();
  const menu = page.getByRole('menu', { name: 'Example' });
  await expect(menu).toContainText('Try anything: your changes stay in this browser and are never shared.');
  await expect(menu.getByRole('menuitem')).toHaveText(['Take the tour', 'Start over', 'Open your scripts folder']);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(exampleTag(page)).toBeFocused();
  await exampleMenu(page, 'Take the tour');
  await expect(page.getByRole('dialog', { name: 'Tour' })).toBeVisible();
});

test('Write is roomy: a row\'s pictures sit side by side as small tiles, and a click still opens one whole (RM-1)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  const row1 = page.getByLabel('Dialogue, row 1');
  await expect(row1).toBeVisible();
  const tiles = page.getByRole('group', { name: 'Images and files, row 1' }).locator('.shot');
  await expect(tiles).toHaveCount(2);
  await expect.poll(async () => (await tiles.nth(0).boundingBox())?.height ?? 0).toBeLessThanOrEqual(74);
  const [a, b] = [(await tiles.nth(0).boundingBox())!, (await tiles.nth(1).boundingBox())!];
  expect(Math.abs(a.y - b.y)).toBeLessThan(2); // side by side, not stacked
  expect(b.x).toBeGreaterThan(a.x + a.width - 1);
  // The first row starts well up the window (it was 320 px down with the example's strip and the flags' line).
  expect((await row1.boundingBox())!.y).toBeLessThan(200);
  // A click opens the picture whole, in a tab of its own, as before.
  const [tab] = await Promise.all([page.waitForEvent('popup'), tiles.nth(0).getByRole('button', { name: /^Open / }).click()]);
  await expect.poll(() => tab.url()).toMatch(/^blob:/);
});

test('keeps a typed name, but not Guest', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await exampleMenu(page, 'Open your scripts folder');
  await expect(page.getByLabel('Your name')).toHaveValue('');
  await page.getByLabel('Your name').fill('Robin');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await exampleMenu(page, 'Open your scripts folder');
  await expect(page.getByLabel('Your name')).toHaveValue('Robin');
});

test('edits are kept for the next visit, and Start over puts it back, with Undo', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  await page.getByLabel('Dialogue, row 1').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Kept.');
  await expect(page.getByRole('status')).toHaveText('Saved');

  await exampleMenu(page, 'Open your scripts folder');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  const row1 = page.getByLabel('Dialogue, row 1');
  await expect(row1).toHaveValue('Every leaf you have ever seen is running a tiny factory. Kept.');

  await exampleMenu(page, 'Start over');
  await expect(page.getByText('The example is back as new.')).toBeVisible();
  await expect(row1).toHaveValue('Every leaf you have ever seen is running a tiny factory.');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(row1).toHaveValue('Every leaf you have ever seen is running a tiny factory. Kept.');
});

test('the offer folds to one line, and stays folded on the next visit', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Minimize' }).click();
  await expect(page.getByRole('button', { name: 'Open the example' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Open the example' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Try it with an example' }).click();
  await expect(page.getByRole('button', { name: 'Open the example' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Open the example' })).toBeVisible();
});

test('the real folder is still opened as before, and the example never shows in it', async ({ page }) => {
  await fakeFolder(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await exampleMenu(page, 'Open your scripts folder');
  await page.getByLabel('Your name').fill('Sam');
  await page.getByRole('button', { name: 'Choose folder' }).click();
  await expect(page.getByText('Video Scripts')).toBeVisible();
  await expect(page.getByText('How Photosynthesis Works')).toHaveCount(0);
  await expect(exampleTag(page)).toHaveCount(0);
});

test('the example shows every kind of file the app previews, and a take on every row', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  await expect(page.getByRole('button', { name: 'Play leaf-push-in.mp4 here' })).toBeVisible(); // a still, no player yet
  await expect(page.getByRole('button', { name: 'Play music-bed.mp3' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open storyboard-p4.pdf' })).toContainText('Page 1 of 1');
  await expect(page.getByRole('button', { name: 'Open cell-micrograph.tif' })).toBeVisible();
  // Word: its page 1 as it looks (EX-32)
  await expect(page.getByRole('button', { name: 'Open glucose-notes.docx' })).toContainText(/Page 1 of \d/, { timeout: 20000 });
  await expect(page.getByText('Park shot list (made up)')).toBeVisible(); // text
  await expect(page.getByRole('button', { name: 'Open lesson-slides.pptx' })).toContainText('Slide 1 of 1', { timeout: 20000 }); // AS-38b: its slide 1
  // Every row has a take, read from the current words, so none is Outdated and the whole script is recorded.
  // Kiva narrates; Ana is the second voice, on row 4 (#221).
  await expect(page.getByText(/wpm · Kiva/)).toHaveCount(4);
  await expect(page.getByText(/wpm · Ana/)).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Speaker, row 4: Ana. Click to change' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Speaker, row 1: Narrator. Click to change' })).toBeVisible();
  await expect(page.getByText('Outdated')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Play the script' })).toBeVisible();
});

test('the example shows off the recent features: timeline, a send back, a held comment, sorting and who was here (AP-47)', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  // Sam's version: holds and placeholders as bars, a picture only for the timeline, and the timeline itself.
  await expect(page.getByRole('button', { name: 'Hold after row 2, 2 seconds' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Placeholder after row 4, 3 seconds' })).toBeVisible();
  await expect(page.getByRole('button', { name: / on the timeline$/ }).first()).toBeVisible();
  await expect(page.getByRole('region', { name: 'Timeline' })).toHaveCount(1);
  // Ana left three hours ago.
  await expect(page.getByRole('button', { name: 'Ana · 3 h ago' })).toBeVisible();
  // Review counts the four rows Sam changed since Ana sent it back, and marks them.
  await expect(page.getByRole('button', { name: /^Review/ })).toContainText('4');
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByText('Zoom slowed down, and there\'s a timeline under the script for the filmmakers.')).toBeVisible();
  await expect(page.getByText('4 rows changed')).toBeVisible();
  // Three open comments in a different order by line, time and type; Leo's is on hold.
  const aside = page.getByRole('complementary', { name: 'Comments' });
  await expect(aside.getByRole('button', { name: 'On hold · 1' })).toBeVisible();
  const order = async () => (await aside.locator('article').allTextContents()).map((t) =>
    t.includes('real leaf') ? 'leaf' : t.includes('everyday') ? 'everyday' : t.includes('slow down') ? 'slow' : '?').join(' ');
  await expect.poll(order).toBe('leaf everyday slow');
  const sort = aside.getByRole('group', { name: 'Sort comments' });
  await sort.getByRole('button', { name: 'Time' }).click();
  await expect.poll(order).toBe('slow everyday leaf');
  await sort.getByRole('button', { name: 'Type' }).click();
  await expect.poll(order).toBe('everyday leaf slow');
});

test('the example has contacts, credits, a plan, a flag, an equation, a file on a comment, resolved ones and two more scripts', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  // Three scripts, each at its own stage (BX-24).
  await expect(page.locator('a.row')).toHaveCount(3);
  await expect(page.locator('a.row').filter({ hasText: 'How Photosynthesis Works' })).toContainText('In review');
  await expect(page.locator('a.row').filter({ hasText: 'Follow One Raindrop' })).toContainText('Approved');
  await expect(page.locator('a.row').filter({ hasText: 'Why Is the Sky Blue?' })).toContainText('Published');
  // Its made-up dates carry through to Last edited, as History has them (KP-81), not the moment it was made here.
  await expect(page.locator('a.row').filter({ hasText: 'How Photosynthesis Works' }).locator('.when')).toHaveText(/^Sam · Nov 11/);
  await page.getByText('How Photosynthesis Works').click();
  await expect(page.getByRole('group', { name: 'Flags' })).toContainText('2 flagged');
  await expect(page.locator('.katex').first()).toBeVisible();
  await page.getByRole('button', { name: 'Open planning' }).click();
  await expect(page.getByLabel('Planning notes')).toContainText('Learning goals');
  // The credits, with each person's made-up contact details.
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Credits' }).click();
  const credits = page.getByRole('dialog', { name: 'Credits' });
  await expect(credits.getByLabel('What Maya did on this script')).toHaveValue('Animator');
  await expect(credits.getByText('jordan@example.org')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^Review/ }).click();
  const aside = page.getByRole('complementary', { name: 'Comments' });
  await expect(aside.getByText('leaf-from-my-garden.jpg')).toBeVisible();
  await expect(aside.getByRole('button', { name: 'Resolved · 2' })).toBeVisible();
});

test('several people show wherever several can be: notes for the writer, a missing shot, who was here (#213)', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  // Ana was here last; Leo the day before.
  await page.getByRole('button', { name: 'Ana · 3 h ago' }).click();
  await expect(page.getByRole('region', { name: 'Who has been here' }).locator('.person b')).toHaveText(['Ana', 'Leo']);
  await page.getByRole('button', { name: 'Ana · 3 h ago' }).click();
  // Sam sent it; Ana has added her note for the writer, waiting for whoever sends it back.
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('note', { name: 'Note from Sam' })).toBeVisible();
  await page.getByRole('button', { name: 'Send back to writer' }).click();
  const back = page.getByRole('region', { name: 'Send back to writer' });
  await expect(back.getByRole('note', { name: "Ana's note" })).toContainText('Happy with the science.');
  await page.keyboard.press('Escape');
  // The first send back carried Ana's message and Leo's note.
  // It is among the saves between the two sends, folded under r2 (BX-15a).
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await page.getByRole('button', { name: /changes since r1/ }).click();
  await expect(page.getByText('Leo: My class tried it')).toBeVisible();
  // Two people on the park shot, one on the real leaf.
  await page.getByRole('button', { name: /^Assets/ }).click();
  const finds = page.getByRole('region', { name: 'Assets' }).locator('li.find');
  await expect(finds.filter({ hasText: 'Park b-roll' }).locator('.person')).toHaveText(['Jordan', 'Leo']);
  await expect(finds.filter({ hasText: 'A real leaf' }).locator('.person')).toHaveText(['Jordan']);
});

test('the example shows the wiki, citations on a picture and a page, a flag to source, a reason, and a file no row uses', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  // Marks are numbered in order of use: row 3's picture credit, row 4's wiki page, row 5's source.
  await expect(page.getByRole('button', { name: 'Credit [1]' })).toBeVisible();
  // The wiki: four pages (one in a folder, its title more than a file name can hold; one a lesson, Sam's from the
  // resolved zoom comment), a picture, and seven sources: two are this script's, five the other two's (BX-24).
  await page.getByRole('button', { name: 'Open the wiki' }).click();
  const wiki = page.getByRole('complementary', { name: 'Wiki' });
  await expect(wiki.getByText('3 pages · 1 lesson · 7 sources')).toBeVisible();
  await expect(wiki.getByRole('button', { name: /Give a new idea a few seconds on screen/ })).toBeVisible();
  await wiki.getByRole('button', { name: /Recording: tips & checks/ }).click();
  await expect(wiki.getByRole('heading', { name: 'Recording: tips & checks', level: 2 })).toBeVisible();
  await expect(wiki.locator('img[alt="mic-setup.svg"], figure img').first()).toBeVisible();
  expect(await wiki.locator('img[alt="mic-setup.svg"], figure img').first().evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  // The Style guide: Ana's major version, and row 4 cites its Chemical formulas.
  await wiki.getByRole('button', { name: '‹ Wiki' }).click();
  await wiki.getByRole('button', { name: /^Style guide/ }).click();
  await wiki.getByRole('button', { name: 'More for this page' }).click();
  await expect(page.getByRole('menuitem', { name: 'Versions · 1' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(wiki.getByText(/Cited in:.*row 4/)).toBeVisible();
  // Two flags, one a fact to source on row 2.
  await expect(page.getByRole('group', { name: 'Flags' })).toContainText('2 flagged');
  // Ana's suggestion has a reason.
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('complementary', { name: 'Comments' }).getByText('Why:')).toBeVisible();
  // An old photo no row names waits in Assets to be moved out.
  await page.getByRole('button', { name: /^Assets/ }).click();
  const unused = page.getByRole('region', { name: 'Not used in any row' });
  await expect(unused).toContainText('1 file');
  await expect(unused).toContainText('leaf-closeup-old.jpg');
});

// BX-24 (Kiva 2026-12-29: "different smaller examples for different things or parts of the tutorial").
test('Follow One Raindrop opens approved with its clips on the timeline, nothing missing and one shot to find', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('Follow One Raindrop').click();
  await expect(page.getByRole('banner').getByText('Approved', { exact: true })).toBeVisible();
  await expect(page.locator('[data-row]')).toHaveCount(5);
  await expect(page.getByText('Outdated')).toHaveCount(0);
  await page.getByRole('button', { name: /^Assets/ }).click();
  const assets = page.getByRole('region', { name: 'Assets' });
  await expect(assets.locator('li.find')).toHaveCount(1);
  await expect(assets.getByText(/missing/i)).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Not used in any row' })).toContainText('misty-forest-old.jpg');
});

test('Why Is the Sky Blue? opens published, with its video page', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('Why Is the Sky Blue?', { exact: true }).click();
  await expect(page.getByRole('banner').getByText('Published', { exact: true })).toBeVisible();
  await expect(page.locator('[data-row]')).toHaveCount(6);
  await expect(page.getByText('Outdated')).toHaveCount(0);
});

test("the photosynthesis example's review has a rejected suggestion two reviewers disagreed on, and Maya's line joined back", async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  await page.getByRole('button', { name: /^Review/ }).click();
  const aside = page.getByRole('complementary', { name: 'Comments' });
  await aside.getByRole('button', { name: 'Resolved · 2' }).click();
  await expect(aside.getByText('makes oxygen sound like rubbish')).toBeVisible();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await page.getByRole('button', { name: /changes since r1/ }).click(); // folded under r2 (BX-15a)
  await expect(page.getByRole('navigation', { name: 'Versions' }).getByText('Joined lines')).toBeVisible();
});

// Found in the review of BX-24b: a tab left open over a deploy can't fetch the example's own pieces.
for (const [what, blocked] of [['its words', /examplefiles/], ['one of its pictures', /leaf-closeup/]] as const) {
  test(`an example that cannot fetch ${what} leaves nothing behind, and opens whole on the next try`, async ({ page }) => {
    await page.route(blocked, (route) => route.abort());
    await page.goto('./');
    const failed = page.waitForEvent('requestfailed', (request) => blocked.test(request.url()));
    await page.getByRole('button', { name: 'Open the example' }).click();
    await failed;
    await expect.poll(() => page.evaluate(async () => {
      const names: string[] = [];
      for await (const name of (await navigator.storage.getDirectory()).keys()) names.push(name);
      return names.includes('Example');
    })).toBe(false);
    await page.unroute(blocked);
    await page.reload();
    await page.getByRole('button', { name: 'Open the example' }).click();
    await expect(page.locator('a.row')).toHaveCount(3);
  });
}
