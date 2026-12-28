import { expect, test, type Page } from './base';
import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { listFiles, readFile, readJsonFiles, setUp, writeFile } from './folder';
import { lines } from './livebox';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const COMMENTS = 'Episode 03/.studio/comments';

async function openReview(page: Page, files: Record<string, string> = {}) {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example, ...files });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Review/ }).click();
}

// Selects `text` inside a cell, as a person dragging over it would.
// The quotes marked in the script (CSS highlights).
const marked = (page: Page) =>
  page.evaluate(() => [...(CSS.highlights.get('comment') ?? []), ...(CSS.highlights.get('comment-on') ?? [])].map((r) => { const g = document.createRange(); g.setStart(r.startContainer, r.startOffset); g.setEnd(r.endContainer, r.endOffset); return g.toString(); }));

// Tried again until the text is drawn: under load the cell can still be redrawing (seen once in 1,000 runs).
async function selectText(page: Page, cell: string, text: string) {
  await expect.poll(() => page.getByLabel(cell).evaluate((el, text) => {
    const node = [...el.childNodes].find((n) => n.textContent?.includes(text));
    if (!node) return false;
    const at = node.textContent!.indexOf(text);
    const range = document.createRange();
    range.setStart(node.firstChild ?? node, at);
    range.setEnd(node.firstChild ?? node, at + text.length);
    getSelection()!.removeAllRanges();
    getSelection()!.addRange(range);
    el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    return true;
  }, text)).toBe(true);
}

// Selecting words opens the comment box on them at once (RV-31).
const newComment = (page: Page) => page.getByRole('form', { name: 'New comment' });
async function commentOn(page: Page, cell: string, text: string) {
  await selectText(page, cell, text);
  await expect(newComment(page).locator('blockquote')).toHaveText(text);
}
const drafted = (page: Page) => page.evaluate(() => [...(CSS.highlights.get('comment-draft') ?? [])].map((r) => { const g = document.createRange(); g.setStart(r.startContainer, r.startOffset); g.setEnd(r.endContainer, r.endOffset); return g.toString(); }));

test('selecting words opens the box at once; a blank one goes away and is never saved (RV-31)', async ({ page }) => {
  await openReview(page);
  const box = newComment(page).getByLabel('Comment', { exact: true });
  await selectText(page, 'Dialogue, row 1', 'tiny factory');
  await expect(newComment(page)).toContainText('Comment on row 1 · Dialogue');
  await expect(newComment(page).locator('blockquote')).toHaveText('tiny factory');
  // The words stay selected, so Ctrl+C still copies them, and they are marked while the box is open.
  expect(await page.evaluate(() => getSelection()!.toString())).toBe('tiny factory');
  await expect(box).not.toBeFocused();
  await expect.poll(() => drafted(page)).toEqual(['tiny factory']);
  // Esc puts a blank box away; so does a click in the script that selects nothing, or anywhere else.
  await page.keyboard.press('Escape');
  await expect(newComment(page)).toHaveCount(0);
  await expect.poll(() => drafted(page)).toEqual([]);
  await selectText(page, 'Dialogue, row 1', 'tiny factory');
  await page.getByLabel('Dialogue, row 2').click();
  await expect(newComment(page)).toHaveCount(0);
  await selectText(page, 'Dialogue, row 1', 'tiny factory');
  await page.getByRole('heading', { name: 'Open · 0' }).click();
  await expect(newComment(page)).toHaveCount(0);
  // A double-click selects a word and opens the box on it too.
  await page.getByLabel('Dialogue, row 1').getByText(/tiny factory/).dblclick({ position: { x: 5, y: 5 } });
  await expect(newComment(page)).toContainText('Comment on row 1 · Dialogue');
  await expect(newComment(page).locator('blockquote')).toHaveText('Every');
  // The first letter typed goes into the box; with words in it, it stays through Esc and clicks elsewhere.
  await page.keyboard.type('Nice');
  await expect(box).toBeFocused();
  await expect.poll(() => lines(box)).toBe('Nice');
  await page.keyboard.press('Escape');
  await page.getByLabel('Dialogue, row 2').click();
  await page.getByRole('heading', { name: 'Open · 0' }).click();
  await expect.poll(() => lines(box)).toBe('Nice');
  // Selecting other words opens a fresh box; the started one folds (RV-32, tested below). A blank box moves instead.
  await newComment(page).getByRole('button', { name: 'Cancel' }).click();
  await selectText(page, 'Dialogue, row 1', 'tiny factory');
  await selectText(page, 'On screen, row 1', 'sunlit leaf');
  await expect(newComment(page)).toContainText('Comment on row 1 · On screen');
  await expect.poll(() => drafted(page)).toEqual(['sunlit leaf']);
  await newComment(page).getByRole('button', { name: 'Cancel' }).click();
  // Suggest a change with the words left as they are is blank too.
  await selectText(page, 'Dialogue, row 1', 'tiny factory');
  await newComment(page).getByRole('button', { name: 'Suggest a change' }).click();
  await page.getByRole('heading', { name: 'Open · 0' }).click();
  await expect(newComment(page)).toHaveCount(0);
  // A selection across two cells opens nothing.
  await page.evaluate(() => {
    const [a, b] = [document.querySelector('[aria-label="Dialogue, row 1"]')!, document.querySelector('[aria-label="On screen, row 1"]')!];
    const range = document.createRange();
    range.setStart(a.firstChild!, 0);
    range.setEnd(b.firstChild!, 3);
    getSelection()!.removeAllRanges();
    getSelection()!.addRange(range);
    a.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  });
  await expect(newComment(page)).toHaveCount(0);
  expect(await readJsonFiles(page, COMMENTS)).toEqual([]);
});

test('select text to comment on it; the comment is saved as its own file', async ({ page }) => {
  await openReview(page);
  await commentOn(page, 'On screen, row 1', 'sunlit leaf');
  const form = page.getByRole('form', { name: 'New comment' });
  await expect(form).toContainText('Comment on row 1 · On screen');
  await form.getByRole('button', { name: 'Add comment' }).click();
  await expect(form.getByRole('alert')).toHaveText('Write a comment first.');
  await form.getByLabel('Comment', { exact: true }).fill('Could we shoot a real leaf?');
  await form.getByRole('button', { name: 'Add comment' }).click();
  await expect(form).toHaveCount(0);
  const card = page.getByRole('article', { name: 'Comment by Sam' });
  await expect(card).toContainText('Sam · row 1');
  await expect(card).toContainText('Could we shoot a real leaf?');
  await expect.poll(() => marked(page)).toEqual(['sunlit leaf']);
  await expect(page.getByRole('heading', { name: 'Open · 1' })).toBeVisible();
  expect(await readJsonFiles(page, COMMENTS)).toMatchObject([{
    kind: 'comment', who: 'Sam', field: 'on_screen', quote: 'sunlit leaf', text: 'Could we shoot a real leaf?',
  }]);
});

test('comment on a whole row, reply, resolve and reopen', async ({ page }) => {
  await openReview(page);
  await page.getByRole('button', { name: 'Comment on row 3' }).click();
  await page.getByLabel('Comment', { exact: true }).fill('Is this too fast?');
  await page.getByRole('form', { name: 'New comment' }).getByRole('button', { name: 'Add comment' }).click();
  const card = page.getByRole('article', { name: 'Comment by Sam' });
  await card.getByRole('button', { name: 'Reply' }).click();
  // Typed before the box has the cursor, the words can go nowhere (as KP-58): in the box first, then sent.
  const reply = card.getByLabel('Reply');
  await reply.click();
  await expect(reply).toBeFocused();
  await reply.fill('A little.');
  await expect.poll(() => lines(reply)).toBe('A little.');
  await card.getByRole('button', { name: 'Reply' }).click();
  await expect(card).toContainText('A little.');
  await card.getByRole('button', { name: 'Resolve' }).click();
  await expect(page.getByRole('heading', { name: 'Open · 0' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Review/ })).toHaveText('Review');
  await page.getByRole('button', { name: /Resolved · 1/ }).click();
  // KP-71: as Resolved opens it grows, and the card resolved a moment ago is still sliding out of the open list above
  // it, so the card moves. A press begun on Reopen then ended on the card, and was no click (1 run in 60 under load).
  await expect(card.getByRole('button', { name: 'Reopen' })).toBeVisible();
  await page.getByRole('complementary', { name: 'Comments' }).evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {})))); // (or cancelled)
  await card.getByRole('button', { name: 'Reopen' }).click();
  await expect(page.getByRole('heading', { name: 'Open · 1' })).toBeVisible();
  expect(await listFiles(page, COMMENTS)).toHaveLength(4); // comment, reply, resolve, reopen: never edited
});

test('words pasted from a row into a new comment are a link to that row, shown on hover (RL-1)', async ({ page }) => {
  await openReview(page);
  await page.getByRole('button', { name: 'Comment on row 3' }).click();
  const box = page.getByLabel('Comment', { exact: true });
  await box.click();
  await page.keyboard.type('Match ');
  await box.evaluate((el) => {
    const data = new DataTransfer();
    data.setData('text/plain', 'running a tiny factory');
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await page.getByRole('form', { name: 'New comment' }).getByRole('button', { name: 'Add comment' }).click();
  const card = page.getByRole('article', { name: 'Comment by Sam' });
  await card.getByRole('button', { name: /^running a tiny factory\s· row 1$/ }).hover();
  await expect(page.locator('.row-peek')).toContainText('Slow push-in on a sunlit leaf.');
  const [saved] = await readJsonFiles(page, COMMENTS);
  expect(saved.text).toMatch(/^Match \[running a tiny factory\]\(#row\/k3f9a\)$/);
});

test('someone else’s comment appears, and one on changed text says so', async ({ page }) => {
  const ana = { v: 1, id: 'ana00000', kind: 'comment', who: 'Ana', when: '2026-11-09T10:00:00Z', row: '', field: 'on_screen', quote: 'a plastic tree', text: 'Real leaf?' };
  const rowId = example.match(/## 1 <!-- id: (\w+) -->/)![1];
  await openReview(page, { [`${COMMENTS}/20261109T100000Z_ana00000.json`]: JSON.stringify({ ...ana, row: rowId }) });
  const card = page.getByRole('article', { name: 'Comment by Ana' });
  await expect(card).toContainText('Ana · row 1');
  await expect(card).toContainText('On text that has since changed: “a plastic tree”');
  await writeFile(page, `${COMMENTS}/20261109T100100Z_lee00000.json`,
    JSON.stringify({ ...ana, id: 'lee00000', who: 'Lee', quote: 'sunlit', row: rowId, text: 'Morning light?' }));
  await expect(page.getByRole('article', { name: 'Comment by Lee' })).toBeVisible({ timeout: 10000 });
  await expect.poll(() => marked(page)).toEqual(['sunlit']);
});

test('what you type is kept: Comment ↔ Suggest a change, and selecting other words; Cancel clears it (UX-9)', async ({ page }) => {
  await openReview(page);
  const form = page.getByRole('form', { name: 'New comment' });
  await commentOn(page, 'Dialogue, row 3', 'catch');
  // KP-58 (twice in CI, never here in 300 runs slowed up to 6×): the box read "" after the switch back. Typed into a
  // box that hasn't the cursor yet, the words can go nowhere; and once in, they are seen there before the switch, so
  // a fail at the switch back is the app's.
  const comment = form.getByLabel('Comment', { exact: true });
  await comment.click();
  await expect(comment).toBeFocused();
  await comment.fill('Too technical?');
  await expect.poll(() => lines(comment)).toBe('Too technical?');
  await form.getByRole('button', { name: 'Suggest a change' }).click();
  await expect(form.getByLabel('Replace with')).toHaveValue('catch');
  await form.getByLabel('Replace with').fill('grab');
  await form.getByRole('button', { name: 'Comment', exact: true }).click();
  await expect.poll(() => lines(form.getByLabel('Comment', { exact: true }))).toBe('Too technical?');
  await form.getByRole('button', { name: 'Suggest a change' }).click();
  await expect(form.getByLabel('Replace with')).toHaveValue('grab');
  // Other words: a fresh box (RV-32); the started one keeps both, back through Continue.
  await commentOn(page, 'Dialogue, row 1', 'tiny factory');
  await expect.poll(() => lines(form.getByLabel('Comment', { exact: true }))).toBe('');
  await form.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('group', { name: 'Your draft, row 3' }).getByRole('button', { name: 'Continue' }).click();
  await expect(form.getByLabel('Replace with')).toHaveValue('grab');
  await form.getByRole('button', { name: 'Comment', exact: true }).click();
  await expect.poll(() => lines(form.getByLabel('Comment', { exact: true }))).toBe('Too technical?');
  await form.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('group', { name: /^Your draft/ })).toHaveCount(0);
  // Sent: the next comment starts empty.
  await commentOn(page, 'Dialogue, row 1', 'tiny factory');
  await form.getByLabel('Comment', { exact: true }).fill('Nice.');
  await form.getByRole('button', { name: 'Add comment' }).click();
  await expect(form).toHaveCount(0);
  await commentOn(page, 'Dialogue, row 3', 'catch');
  await expect.poll(() => lines(form.getByLabel('Comment', { exact: true }))).toBe('');
});

async function suggestOn(page: Page, cell: string, text: string, replace: string) {
  await commentOn(page, cell, text);
  const form = page.getByRole('form', { name: 'New comment' });
  await form.getByRole('button', { name: 'Suggest a change' }).click();
  await expect(form.getByLabel('Replace with')).toHaveValue(text);
  await form.getByRole('button', { name: 'Add suggestion' }).click();
  await expect(form.getByRole('alert')).toHaveText('Change the text first.');
  await form.getByLabel('Replace with').fill(replace);
  await form.getByRole('button', { name: 'Add suggestion' }).click();
  await expect(form).toHaveCount(0);
}

test('suggest a change; accepting updates the script, and Undo puts it back', async ({ page }) => {
  await openReview(page);
  await suggestOn(page, 'Dialogue, row 3', 'catch', 'absorb');
  const card = page.getByRole('article', { name: 'Suggestion by Sam' });
  await expect(card).toContainText('Sam · row 3');
  await expect(card).toContainText('Replace “catch” with “absorb”.');
  await expect(page.getByRole('heading', { name: 'Open · 1' })).toBeVisible();
  await card.getByRole('button', { name: 'Accept' }).click();
  await expect(card).toContainText('Accepted. The script is updated.');
  await expect(page.getByLabel('Dialogue, row 3')).toContainText('chloroplasts absorb the light');
  await expect(page.getByRole('heading', { name: 'Open · 0' })).toBeVisible();
  await expect.poll(() => readFile(page, SCRIPT)).toContain('chloroplasts absorb the light');
  await card.getByRole('button', { name: 'Undo' }).click();
  await expect(card.getByRole('button', { name: 'Accept' })).toBeVisible();
  await expect(page.getByLabel('Dialogue, row 3')).toContainText('chloroplasts catch the light');
  await expect.poll(() => readFile(page, SCRIPT)).toBe(example);
});

test('a suggestion that puts back words an accepted one changed says so; Pick from before lists earlier wordings (CM-8)', async ({ page }) => {
  const text = example;
  const base = JSON.stringify({ v: 1, id: 'base0000', parents: [], who: 'Kiva', when: '2026-11-09T10:00:00Z', kind: 'edit', note: '', sha256: createHash('sha256').update(text).digest('hex'), text });
  await openReview(page, { 'Episode 03/.studio/versions/20261109T100000Z_base0000.json': base });
  await suggestOn(page, 'Dialogue, row 3', 'catch', 'absorb');
  const card = page.getByRole('article', { name: 'Suggestion by Sam' });
  await card.getByRole('button', { name: 'Accept' }).click();
  await expect(page.getByLabel('Dialogue, row 3')).toContainText('chloroplasts absorb the light');
  await expect.poll(async () => (await readJsonFiles(page, 'Episode 03/.studio/versions')).some((v) => v.text.includes('absorb the light'))).toBe(true);
  // A new suggestion on the new words: putting "catch" back says so, however much is selected; other words don't.
  await commentOn(page, 'Dialogue, row 3', 'chloroplasts absorb');
  const form = newComment(page);
  await form.getByRole('button', { name: 'Suggest a change' }).click();
  const warn = form.getByRole('status').filter({ hasText: 'This puts back' });
  await expect(warn).toHaveCount(0);
  await form.getByLabel('Replace with').fill('chloroplasts take');
  await expect(warn).toHaveCount(0);
  await form.getByLabel('Replace with').fill('chloroplasts catch');
  await expect(warn).toContainText('This puts back “catch”, which Sam’s suggestion of just now changed to “absorb” (accepted by Sam).');
  // See it brings the earlier card into view and picks it; Add suggestion still works.
  await warn.getByRole('button', { name: 'See it' }).click();
  await expect(card).toBeInViewport();
  // Pick from before: History's wordings of the selected words, the words now last; a pick fills the box.
  await form.getByLabel('Replace with').fill('chloroplasts absorb');
  await form.getByRole('button', { name: 'Pick from before' }).click();
  const picks = form.getByRole('list', { name: 'Earlier wordings' }).getByRole('button');
  await expect(picks).toHaveCount(2);
  await expect(picks.nth(0)).toContainText('chloroplasts catch');
  await expect(picks.nth(0)).toContainText('Kiva');
  await expect(picks.nth(1)).toContainText('now');
  await picks.nth(0).click();
  await expect(form.getByLabel('Replace with')).toHaveValue('chloroplasts catch');
  await expect(warn).toBeVisible();
  await form.getByRole('button', { name: 'Add suggestion' }).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByRole('article', { name: 'Suggestion by Sam' }).filter({ hasText: 'with “chloroplasts catch”' })).toBeVisible();
});

test('Pick from before lists the open draft’s own wordings after switching to another suggestion (KP-62)', async ({ page }) => {
  const text = example.replace('running a tiny factory', 'running a small factory').replace('chloroplasts catch', 'chloroplasts grab');
  const base = JSON.stringify({ v: 1, id: 'base0000', parents: [], who: 'Kiva', when: '2026-11-09T10:00:00Z', kind: 'edit', note: '', sha256: createHash('sha256').update(text).digest('hex'), text });
  await openReview(page, { 'Episode 03/.studio/versions/20261109T100000Z_base0000.json': base });
  const form = newComment(page);
  // A suggestion started on row 3, then one on row 1 with its earlier wordings open.
  await commentOn(page, 'Dialogue, row 3', 'chloroplasts catch');
  await form.getByRole('button', { name: 'Suggest a change' }).click();
  await form.getByLabel('Replace with').fill('chloroplasts take');
  await commentOn(page, 'Dialogue, row 1', 'tiny factory');
  await form.getByRole('button', { name: 'Suggest a change' }).click();
  await form.getByRole('button', { name: 'Pick from before' }).click();
  const picks = form.getByRole('list', { name: 'Earlier wordings' }).getByRole('button');
  await expect(picks.nth(0)).toContainText('small factory');
  // Back to row 3's draft: the list is row 3's, never row 1's.
  await page.getByRole('group', { name: 'Your draft, row 3' }).getByRole('button', { name: 'Continue' }).click();
  await expect(form.getByLabel('Replace with')).toHaveValue('chloroplasts take');
  await expect(form.getByRole('button', { name: 'Pick from before' })).toHaveAttribute('aria-expanded', 'false');
  await form.getByRole('button', { name: 'Pick from before' }).click();
  await expect(picks.nth(0)).toContainText('chloroplasts grab');
  await expect(form.getByText('small factory')).toHaveCount(0);
});

test('a suggestion can carry a reason, folded to one line on its card (#242)', async ({ page }) => {
  await openReview(page);
  await commentOn(page, 'Dialogue, row 3', 'catch');
  const form = page.getByRole('form', { name: 'New comment' });
  await form.getByRole('button', { name: 'Suggest a change' }).click();
  await form.getByLabel('Replace with').fill('absorb');
  await expect(form.getByLabel('Why (optional)')).toHaveCount(0);
  await form.getByRole('button', { name: '+ Add a reason' }).click();
  await expect(form.getByLabel('Why (optional)')).toBeFocused();
  const reason = 'Plants take in light rather than grab it; "catch" made the kids picture hands. '.repeat(3).trim();
  await form.getByLabel('Why (optional)').fill(reason);
  await form.getByRole('button', { name: 'Add suggestion' }).click();
  await expect(form).toHaveCount(0);

  const card = page.getByRole('article', { name: 'Suggestion by Sam' });
  const why = card.getByRole('button', { name: /^Why:/ });
  await expect(why).toHaveAttribute('aria-expanded', 'false');
  // AR-1d: the long folded reason keeps the comments beside the script, not wrapped under it.
  const scriptBox = await page.locator('.review > .script').boundingBox();
  const cardBox = await card.boundingBox();
  expect(cardBox!.x).toBeGreaterThan(scriptBox!.x + scriptBox!.width);
  expect(cardBox!.y).toBeLessThan(scriptBox!.y + scriptBox!.height);
  const line = await why.evaluate((el) => el.getBoundingClientRect().height);
  await why.click();
  await expect(why).toHaveAttribute('aria-expanded', 'true');
  expect(await why.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(line * 1.5);
  await why.click();
  await expect(why).toHaveAttribute('aria-expanded', 'false');

  // Saved as the suggestion's text; one without a reason has no Why.
  await expect.poll(async () => (await readJsonFiles(page, COMMENTS)).find((n) => n.kind === 'suggestion')?.text).toBe(reason);
  await suggestOn(page, 'Dialogue, row 1', 'tiny factory', 'small factory');
  await expect(page.getByRole('article', { name: 'Suggestion by Sam' })).toHaveCount(2);
  await expect(page.getByRole('button', { name: /^Why:/ })).toHaveCount(1);
});

test('an equation in a suggestion\'s reason shows drawn, not as its code (KP-21)', async ({ page }) => {
  await openReview(page);
  await commentOn(page, 'Dialogue, row 3', 'catch');
  const form = page.getByRole('form', { name: 'New comment' });
  await form.getByRole('button', { name: 'Suggest a change' }).click();
  await form.getByLabel('Replace with').fill('absorb');
  await form.getByRole('button', { name: '+ Add a reason' }).click();
  await form.getByLabel('Why (optional)').fill('The area grows as $x^2$ here.');
  await form.getByRole('button', { name: 'Add suggestion' }).click();
  const why = page.getByRole('article', { name: 'Suggestion by Sam' }).getByRole('button', { name: /^Why:/ });
  await expect(why.locator('.math .katex')).toBeVisible();
  await expect(why).not.toContainText('$x^2$');
});

test('rejecting keeps the original; a suggestion whose words are replaced is resolved (RV-24)', async ({ page }) => {
  await openReview(page);
  await suggestOn(page, 'On screen, row 2', 'slide in one at a time', 'pop in, timed to each word');
  const card = page.getByRole('article', { name: 'Suggestion by Sam' });
  await card.getByRole('button', { name: 'Reject' }).click();
  await expect(card).toContainText('Rejected. The original stays.');
  await expect(page.getByLabel('On screen, row 2')).toContainText('slide in one at a time');
  await card.getByRole('button', { name: 'Undo' }).click();
  // Meanwhile the words were changed in Write.
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await page.getByLabel('On screen, row 2').fill('Icons appear.');
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('heading', { name: 'Open · 0' })).toBeVisible();
  await page.getByRole('button', { name: /Resolved · 1/ }).click();
  await expect(card).toContainText('The words it was on were changed:');
  await expect(card).toContainText('Resolved when the words were replaced');
  await expect(card.getByRole('button', { name: 'Accept' })).toHaveCount(0);
  await expect(card.getByRole('button', { name: 'Reopen' })).toBeVisible();
});

// The example's files, so none is missing and nothing is left open before Approve.
const ALL_FILES = Object.fromEntries(readdirSync('docs/example/Episode 03 - How Photosynthesis Works/assets').map((f) => [`Episode 03/assets/${f}`, 'x']));

test('approve, send for review again, and send back to the writer; each is in History', async ({ page }) => {
  await openReview(page, ALL_FILES); // the example is "in review"
  // Hovering Approve says what it makes (#240).
  await page.getByRole('button', { name: 'Approve' }).hover();
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveAttribute('title', 'It becomes ap1 in History.');
  await page.getByRole('button', { name: 'Approve' }).click(); // nothing open: approved at once
  await expect(page.getByRole('region', { name: 'Still open' })).toHaveCount(0);
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
  // The pill says how long, and who on hover (#230).
  const pill = page.locator('header .state');
  await expect(pill.locator('.age')).toHaveText('just now'); // "Approved just now" (KP-78)
  await expect(pill).toHaveAttribute('title', /^Approved by Sam, \w+day, \w{3} \d+, \d+:\d\d [ap]m$/);
  await expect.poll(() => readFile(page, SCRIPT)).toContain('status: approved\n');
  await expect(page.getByRole('button', { name: 'Send for review', exact: true })).toHaveCount(0); // only Write sends it
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await page.getByRole('button', { name: 'Send for review' }).click();
  await page.getByRole('region', { name: 'Send for review' }).getByRole('button', { name: 'Send for review' }).click(); // no note
  await expect(page.getByText('In review', { exact: true })).toBeVisible(); // Write shows where it stands
  await expect(pill.locator('.age')).toHaveCount(0); // not "In review for just now" (KP-78)
  await expect(pill).toHaveAttribute('title', /^Sent for review by Sam, /);
  await page.getByRole('button', { name: /^Review/ }).click();
  await page.getByRole('button', { name: 'Send back to writer' }).click();
  await page.getByRole('region', { name: 'Send back to writer' }).getByRole('button', { name: 'Send back to writer' }).click(); // no note
  await expect(page.getByRole('button', { name: 'Send for review', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Send for review' })).toBeVisible();
  await expect.poll(() => readFile(page, SCRIPT)).toContain('status: draft\n');
  await page.getByRole('button', { name: 'History' }).click();
  const versions = page.getByRole('navigation', { name: 'Versions' }).getByRole('button');
  // The approval made ap1 (#240); the send after it made none, nothing having changed (RV-9). The send back folds.
  await expect(versions.nth(1)).toContainText('Sent for review (still ap1)');
  await expect(versions.filter({ hasText: 'ap1Approved' })).toHaveCount(1);
  await versions.nth(0).click(); // 1 change since sent for review
  await expect(versions.nth(1)).toContainText('Sent back to writer');
});

test('a note for the reviewers with Send for review: shown at the top of Review and kept in History (RV-8)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example.replace('status: in review', 'status: draft') });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  const panel = page.getByRole('region', { name: 'Send for review' });
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(panel.getByLabel('A note for the reviewers')).toBeFocused();
  await panel.getByLabel('A note for the reviewers').fill('Rows 2 and 3 are new.\nIs the CO2 line clear?');
  // Cancel and Esc close it without sending, and keep what was typed.
  await panel.getByRole('button', { name: 'Cancel' }).click();
  await expect(panel).toHaveCount(0);
  await page.getByRole('button', { name: 'Send for review' }).click();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  expect(await readFile(page, SCRIPT)).toContain('status: draft\n');
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(panel.getByLabel('A note for the reviewers')).toHaveValue('Rows 2 and 3 are new.\nIs the CO2 line clear?');
  await panel.getByRole('button', { name: 'Send for review' }).click();
  await expect(page.getByText('In review', { exact: true })).toBeVisible();
  // The reviewer sees it at the top of Review, and can fold it away.
  await page.getByRole('button', { name: /^Review/ }).click();
  const note = page.getByRole('note', { name: 'Note from Sam' });
  await expect(note).toContainText('Sam sent this');
  await expect(note).toContainText('Rows 2 and 3 are new.\nIs the CO2 line clear?');
  await note.getByRole('button', { name: 'Hide' }).click();
  await expect(note).toHaveCount(0);
  await page.getByRole('button', { name: "Sam's note" }).click();
  await expect(note).toBeVisible();
  // History keeps it with "Sent for review", in the same entry.
  await page.getByRole('button', { name: 'History' }).click();
  const newest = page.getByRole('navigation', { name: 'Versions' }).getByRole('button').nth(0);
  await expect(newest).toContainText('Sent for review');
  await expect(newest).toContainText('Rows 2 and 3 are new.\nIs the CO2 line clear?');
  const kept = await readJsonFiles(page, 'Episode 03/.studio/versions');
  expect(kept.filter((v) => v.message).map((v) => [v.note, v.message])).toEqual([['Sent for review', 'Rows 2 and 3 are new.\nIs the CO2 line clear?']]);
  // Once sent back, Review no longer shows it.
  await page.getByRole('button', { name: /^Review/ }).click();
  await page.getByRole('button', { name: 'Send back to writer' }).click();
  await page.getByRole('region', { name: 'Send back to writer' }).getByRole('button', { name: 'Send back to writer' }).click(); // no note
  await expect(note).toHaveCount(0);
  await expect(page.getByRole('button', { name: "Sam's note" })).toHaveCount(0);
  // An empty note sends too, and shows nothing in Review.
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(panel.getByLabel('A note for the reviewers')).toHaveValue('');
  await panel.getByRole('button', { name: 'Send for review' }).click();
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('button', { name: 'Approve' })).toBeVisible();
  await expect(note).toHaveCount(0);
});

test('Approve lists what is still open first, jumps to it, and never blocks (RV-5)', async ({ page }) => {
  const rowId = example.match(/## 1 <!-- id: (\w+) -->/)![1];
  const ana = { v: 1, id: 'ana00000', kind: 'comment', who: 'Ana', when: '2026-11-09T10:00:00Z', row: rowId, field: 'on_screen', quote: 'sunlit', text: `Morning [light](#row/${rowId})?` }; // a row link (RL-1) shows as its words
  await openReview(page, { [`${COMMENTS}/20261109T100000Z_ana00000.json`]: JSON.stringify(ana) }); // the example's files are missing
  await page.getByRole('button', { name: 'Approve' }).click();
  const panel = page.getByRole('region', { name: 'Still open' });
  await expect(panel).toContainText('2 things are still open');
  await expect(panel).toContainText('It becomes ap1 in History.'); // #240
  await expect(panel.getByRole('button').nth(0)).toContainText('Comment · Ana · row 1Morning light?');
  await expect(panel.getByRole('button').nth(1)).toContainText('10 files missingleaf-closeup.jpg, leaf-push-in.mp4, icons-ingredients.svg');
  // A line jumps to that comment, and the panel closes.
  await panel.getByRole('button', { name: /Comment · Ana/ }).click();
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole('article', { name: 'Comment by Ana' })).toHaveClass(/active/);
  // Keep reviewing and Esc close it; nothing changes.
  await page.getByRole('button', { name: 'Approve' }).click();
  await panel.getByRole('button', { name: 'Keep reviewing' }).click();
  await expect(panel).toHaveCount(0);
  await page.getByRole('button', { name: 'Approve' }).click();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  expect(await readFile(page, SCRIPT)).toContain('status: in review\n');
  // The missing files line opens Assets.
  await page.getByRole('button', { name: 'Approve' }).click();
  await panel.getByRole('button', { name: /files missing/ }).click();
  await expect(page.getByRole('region', { name: 'Assets' })).toBeVisible();
  // Approve anyway approves, and History says how much was left open.
  await page.getByRole('button', { name: /^Review/ }).click();
  await page.getByRole('button', { name: 'Approve' }).click();
  await panel.getByRole('button', { name: 'Approve anyway' }).click();
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
  await expect.poll(() => readFile(page, SCRIPT)).toContain('status: approved\n');
  await page.getByRole('button', { name: 'History' }).click();
  await expect(page.getByRole('navigation', { name: 'Versions' }).getByRole('button').nth(0)).toContainText('ap1Approved, 2 still open');
});

test('edit and delete your own comment, reply and suggestion, with Undo; never someone else’s (RV-7)', async ({ page }) => {
  const rowId = example.match(/## 1 <!-- id: (\w+) -->/)![1];
  const ana = { v: 1, id: 'ana00000', kind: 'comment', who: 'Ana', when: '2026-11-09T10:00:00Z', row: rowId, field: 'on_screen', quote: 'sunlit', text: 'Real leaf?' };
  await openReview(page, { [`${COMMENTS}/20261109T100000Z_ana00000.json`]: JSON.stringify(ana) });
  const anaCard = page.getByRole('article', { name: 'Comment by Ana' });
  await expect(anaCard.getByRole('button', { name: 'Edit' })).toHaveCount(0);
  await expect(anaCard.getByRole('button', { name: 'Delete' })).toHaveCount(0);

  // Your reply on Ana's comment.
  await anaCard.getByRole('button', { name: 'Reply' }).click();
  await anaCard.getByLabel('Reply').fill('Yse.');
  await anaCard.getByRole('button', { name: 'Reply' }).click();
  await anaCard.getByRole('button', { name: 'Edit' }).click();
  await expect.poll(() => lines(anaCard.getByLabel('Edit reply'))).toBe('Yse.');
  await anaCard.getByLabel('Edit reply').fill('Yes.');
  await anaCard.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(anaCard).toContainText('Yes.');
  await expect(anaCard).toContainText('edited');
  await anaCard.getByRole('button', { name: 'Delete' }).click();
  await expect(anaCard).toContainText('Reply deleted.');
  await anaCard.getByRole('button', { name: 'Undo' }).click();
  await expect(anaCard).toContainText('Yes.');

  // Your comment: an empty edit is refused, Esc cancels, Delete leaves Undo, and the open count follows.
  await page.getByRole('button', { name: 'Comment on row 3' }).click();
  await page.getByLabel('Comment', { exact: true }).fill('Too fsat?');
  await page.getByRole('form', { name: 'New comment' }).getByRole('button', { name: 'Add comment' }).click();
  const mine = page.getByRole('article', { name: 'Comment by Sam' });
  await mine.getByRole('button', { name: 'Edit' }).click();
  await mine.getByLabel('Edit comment').fill(' ');
  await mine.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(mine.getByRole('alert')).toHaveText('Write something first, or Delete it.');
  await mine.getByLabel('Edit comment').press('Escape');
  await expect(mine).toContainText('Too fsat?');
  await mine.getByRole('button', { name: 'Edit' }).click();
  await mine.getByLabel('Edit comment').fill('Too fast?');
  await mine.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(mine).toContainText('Too fast?');
  await expect(page.getByRole('heading', { name: 'Open · 2' })).toBeVisible();
  await mine.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Comment deleted.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Open · 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(mine).toContainText('Too fast?');

  // Your suggestion: Edit changes the new words; once accepted, Edit and Delete go away.
  await suggestOn(page, 'Dialogue, row 3', 'catch', 'grab');
  const suggestion = page.getByRole('article', { name: 'Suggestion by Sam' });
  await suggestion.getByRole('button', { name: 'Edit' }).click();
  await suggestion.getByLabel('Replace with').fill('absorb');
  await suggestion.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(suggestion).toContainText('Replace “catch” with “absorb”.');
  await suggestion.getByRole('button', { name: 'Accept' }).click();
  await expect(page.getByLabel('Dialogue, row 3')).toContainText('chloroplasts absorb the light');
  await expect(suggestion.getByRole('button', { name: 'Edit' })).toHaveCount(0);

  // Each change is a new file; nothing was rewritten.
  const files = await readJsonFiles(page, COMMENTS);
  expect(files.filter((f) => f.kind === 'edit').map((f) => f.text ?? f.replace).sort()).toEqual(['Too fast?', 'Yes.', 'absorb']);
  expect(files.filter((f) => f.kind === 'delete')).toHaveLength(2);
  expect(files.filter((f) => f.kind === 'undelete')).toHaveLength(2);
  expect(files.find((f) => f.kind === 'reply').text).toBe('Yse.');
});

test('rows changed since the last review are marked; the reviewer can show the edits, or fold the rest (RV-4, RM-2)', async ({ page }) => {
  // When Ana sent it back: row 3 said "grab", row 4 wasn't written yet, and a row after row 2 has since gone.
  const before = example
    .replace('chloroplasts catch the light', 'chloroplasts grab the light')
    .replace(/## 4 <!-- id: b6n0w -->[\s\S]*?(?=# Wrap-up)/, '')
    .replace('# Inside the leaf', '## 6 <!-- id: gone1 -->\nDialogue:\nChlorophyll is what makes leaves green.\n\n# Inside the leaf');
  const sentBack = JSON.stringify({ v: 1, id: 'back0000', parents: [], who: 'Ana', when: '2026-11-10T09:12:00Z', kind: 'review', note: 'Sent back to writer', sha256: '', text: before });
  await openReview(page, { ...ALL_FILES, 'Episode 03/.studio/versions/20261110T091200Z_back0000.json': sentBack });
  const bar = page.getByRole('group', { name: "What's changed" });
  await expect(bar).toContainText('2 rows changed · 1 row removed since Ana');
  await expect(bar.locator('.what')).toHaveAttribute('title', /^Ana sent it back · /);
  await expect(page.getByText('Changed', { exact: true })).toHaveCount(1);
  await expect(page.getByText('New', { exact: true })).toHaveCount(1);
  await expect(page.getByText('Chlorophyll is what makes leaves green.')).toBeVisible();
  // Show the edits: the old words struck through above the new, only in the field that changed.
  await expect(page.getByLabel('Dialogue before, row 3')).toHaveCount(0);
  await bar.getByLabel('Show edits').check();
  await expect(page.getByLabel('Dialogue before, row 3')).toContainText('chloroplasts grab the light');
  await expect(page.getByLabel('On screen before, row 3')).toHaveCount(0);
  // Only changed rows: each run of unchanged rows is one line.
  await bar.getByLabel('Only changed').check();
  await expect(page.getByText('Rows 1–2 unchanged')).toBeVisible();
  await expect(page.getByText('Row 5 unchanged')).toBeVisible();
  await expect(page.getByLabel('Dialogue, row 1')).toHaveCount(0);
  await expect(page.getByLabel('Dialogue, row 4')).toBeVisible();
  // The marks can't be turned off any more (RM-2: the What's changed tick went); Show edits is remembered, Only changed isn't.
  await expect(bar.getByRole('checkbox')).toHaveCount(2);
  await page.reload();
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(bar.getByLabel('Show edits')).toBeChecked();
  await expect(bar.getByLabel('Only changed')).not.toBeChecked();
  await expect(page.getByLabel('Dialogue before, row 3')).toBeVisible();
  // Approving ends the review: the marks start again from here, and nothing stays folded with its tick gone.
  await bar.getByLabel('Only changed').check();
  await expect(page.getByText('Rows 1–2 unchanged')).toBeVisible();
  await page.getByRole('button', { name: 'Approve' }).click();
  // Nothing changed since: the strip has no What's changed part.
  await expect(bar).toHaveCount(0);
  await expect(page.getByText('Changed', { exact: true })).toHaveCount(0);
  await expect(page.getByText(/^Rows? .* unchanged$/)).toHaveCount(0);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
});

test('a first review marks nothing (RV-4)', async ({ page }) => {
  await openReview(page);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(page.getByRole('group', { name: "What's changed" })).toHaveCount(0);
});

test('columns fold in Review, apart from Write, and picking a comment opens its column (RV-23)', async ({ page }) => {
  await openReview(page);
  await commentOn(page, 'On screen, row 1', 'sunlit leaf');
  const form = page.getByRole('form', { name: 'New comment' });
  await form.getByLabel('Comment', { exact: true }).fill('Could we shoot a real leaf?');
  await form.getByRole('button', { name: 'Add comment' }).click();
  // All three open at first; fold two and the dialogue takes the width, with a dot where a folded column has something.
  await page.getByRole('button', { name: 'Fold On screen away' }).click();
  await page.getByRole('button', { name: 'Fold Images & files away' }).click();
  await expect(page.getByLabel('On screen, row 1')).toHaveCount(0);
  await expect(page.getByLabel('Images & files, row 1')).toHaveCount(0);
  await expect(page.getByTitle('On screen has something here').first()).toBeVisible();
  expect((await page.getByLabel('Dialogue, row 1').boundingBox())!.width).toBeGreaterThan(600);
  await expect(page.getByRole('button', { name: 'Fold Dialogue away' })).toHaveCount(0);
  // Picking the card opens On screen again, with its words marked; Images & files stays folded. Clicked on its words:
  // the card's middle can be its Resolve button, which resolved it (seen under load).
  await page.getByRole('article', { name: 'Comment by Sam' }).getByText('Could we shoot a real leaf?').click();
  await expect(page.getByLabel('On screen, row 1')).toBeVisible();
  await expect.poll(() => marked(page)).toEqual(['sunlit leaf']);
  await expect(page.getByRole('button', { name: 'Show Images & files' })).toBeVisible();
  // Remembered in this browser; Write keeps its own folds, all open.
  await page.reload();
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('button', { name: 'Show Images & files' })).toBeVisible();
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(page.getByLabel('On screen, row 1')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Fold Images & files away' })).toBeVisible();
});

test('the top bar is one line at 1280, in Write and in Review, with who was here shown', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const ago = new Date(Date.now() - 12 * 60000).toISOString();
  const sentAt = new Date(Date.now() - 3 * 24 * 3600000);
  const sent = JSON.stringify({ v: 1, id: 'sent0000', parents: [], who: 'Priya', when: sentAt.toISOString(), kind: 'review', note: 'Sent for review', sha256: '', text: example });
  await openReview(page, { ...ALL_FILES, 'Episode 03/.studio/editing/priya_20261101T120000000Z.json':
    JSON.stringify({ v: 1, who: 'Priya', since: ago, seen: ago, last_written: '', left: ago }), // in review: Send back and Approve
    [`Episode 03/.studio/versions/${sentAt.toISOString().replace(/[-:]|\.\d+/g, '')}_sent0000.json`]: sent });
  await expect(page.getByRole('button', { name: 'Priya · 12 min ago' })).toBeVisible();
  const bar = page.locator('header').filter({ has: page.getByRole('navigation', { name: 'Mode' }) });
  const line = async () => (await bar.boundingBox())!.height;
  const one = await line();
  expect(one).toBeLessThan(80);
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(page.getByText('In review', { exact: true })).toBeVisible();
  await expect(page.locator('header .state .age')).toHaveText('for 3 days'); // how long fits too (#230), in words (KP-78)
  expect(await line()).toBe(one);
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(page.locator('header .state .age')).toBeHidden(); // and goes first when the window is narrow
});

test('the top bar stays up on a long script, with no links beside the state (UX-4, UX-13)', async ({ page }) => {
  await openReview(page, ALL_FILES); // the example is "in review"
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(page.getByText('In review', { exact: true })).toBeVisible();
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 100000); // as you would: a script's scrollTo could be pulled back while Write settles (UX-3)
  const bar = page.locator('header').filter({ has: page.getByRole('navigation', { name: 'Mode' }) });
  await expect.poll(async () => (await bar.boundingBox())?.y).toBe(0); // still at the top of the window
  const height = (await bar.boundingBox())!.height;
  const heads = page.locator('.table .head');
  await expect.poll(async () => Math.round((await heads.boundingBox())?.y ?? -1)).toBe(Math.round(height)); // the column names sit under it
  await expect(page.getByRole('button', { name: 'Approve in Review' })).toHaveCount(0); // "In review" says enough (the user)
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('button', { name: 'Approve', exact: true })).toBeVisible();
  await expect(page.getByText('Draft', { exact: true })).toHaveCount(0);
  // Ctrl+F in Review opens Find and replace in Write.
  await page.keyboard.press('Control+f');
  await expect(page.getByRole('button', { name: 'Write', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('textbox', { name: 'Find' })).toBeFocused();
});

// Heights of what `open` puts on the page, frame by frame, from the click on `button` (both in the page, so no gap).
const growth = (page: Page, button: string, open: string) => page.evaluate(([button, open]) => new Promise<number[]>((done) => {
  const heights: number[] = [];
  (document.querySelector(`button[aria-label="${button}"]`) as HTMLElement).click();
  const t0 = performance.now();
  const frame = () => {
    const el = document.querySelector(open) as HTMLElement | null;
    if (el) heights.push(el.getBoundingClientRect().height);
    if (performance.now() - t0 < 600) requestAnimationFrame(frame);
    else done(heights);
  };
  requestAnimationFrame(frame);
}), [button, open]);

test('what opens grows into place instead of jumping in, unless motion is reduced (issue #214)', async ({ page }) => {
  await openReview(page);
  await expect(page.getByRole('button', { name: 'Comment on row 3' })).toBeVisible();
  const heights = await growth(page, 'Comment on row 3', 'form[aria-label="New comment"]');
  const full = heights.at(-1)!;
  expect(full).toBeGreaterThan(100);
  expect(heights[0]).toBeLessThan(full * 0.8); // it starts small…
  expect(heights.filter((h) => h > heights[0] && h < full).length).toBeGreaterThan(0); // …and passes through sizes between
  await page.getByRole('form', { name: 'New comment' }).getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('form', { name: 'New comment' })).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  const still = await growth(page, 'Comment on row 3', 'form[aria-label="New comment"]');
  expect(still[0]).toBe(still.at(-1));
});

// RV-30: the comments scroll on their own, under a pinned new comment box and "Open · n", beside the script and
// under it (Planning open, no room beside it) too.
test('the comments scroll on their own, beside the script and under it (RV-30)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const rowId = example.match(/## 3 <!-- id: (\w+) -->/)![1];
  const notes: Record<string, string> = {};
  for (let i = 0; i < 12; i++) {
    const id = `ana${String(i).padStart(5, '0')}`, when = `2026-11-09T10:${String(i).padStart(2, '0')}:00Z`;
    notes[`${COMMENTS}/${when.replace(/[-:]/g, '')}_${id}.json`] = JSON.stringify(
      { v: 1, id, kind: 'comment', who: 'Ana', when, row: rowId, field: 'dialogue', quote: '', text: `Note ${i + 1}: ${'a longer thought about this line, '.repeat(3)}` });
  }
  await openReview(page, notes);
  const aside = page.getByRole('complementary', { name: 'Comments' });
  const heading = aside.getByRole('heading', { name: 'Open · 12' });
  const list = aside.locator('.list');
  await expect(heading).toBeVisible();
  // The column ends inside the window, and only its list scrolls.
  const box = (await aside.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(800);
  await expect.poll(() => list.evaluate((el) => el.scrollHeight > el.clientHeight + 200)).toBe(true);
  // The wheel over the cards scrolls them, not the page; "Open · 12" stays.
  const at = (await list.boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.wheel(0, 5000);
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(200);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(aside.getByRole('article').last()).toBeInViewport();
  await expect(heading).toBeInViewport();
  // The wheel over the script scrolls the page; the column stays in view.
  await page.getByLabel('Dialogue, row 1').hover();
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  await expect(heading).toBeInViewport();
  // A new comment opens pinned above the scrolled list.
  await page.getByRole('button', { name: 'Comment on row 3' }).click();
  await expect(aside.getByRole('form', { name: 'New comment' })).toBeInViewport();
  await expect(heading).toBeInViewport();
  await aside.getByRole('button', { name: 'Cancel' }).click();
  // Planning open: no room beside the script, so the comments go under it, and still scroll on their own.
  await page.getByRole('button', { name: 'Open planning' }).click();
  await expect.poll(async () => (await aside.boundingBox())!.x).toBeLessThan(100);
  await aside.scrollIntoViewIfNeeded();
  await expect.poll(() => list.evaluate((el) => el.scrollHeight > el.clientHeight + 200)).toBe(true);
  expect((await aside.boundingBox())!.height).toBeLessThanOrEqual(800);
});

// A click on a card takes the script to its row (Kiva, 2026-12-02), as in Write; its buttons only pick it.
test('a click on a comment card brings its row into view; its Reply button does not move the page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 520 });
  const rowId = example.match(/## 1 <!-- id: (\w+) -->/)![1];
  await openReview(page, { [`${COMMENTS}/20261109T100000Z_ana00000.json`]: JSON.stringify(
    { v: 1, id: 'ana00000', kind: 'comment', who: 'Ana', when: '2026-11-09T10:00:00Z', row: rowId, field: 'dialogue', quote: '', text: 'Slower here?' }) });
  const card = page.getByRole('article', { name: 'Comment by Ana' });
  await expect(card).toBeVisible();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(page.getByLabel('Dialogue, row 1')).not.toBeInViewport();
  const y = await page.evaluate(() => scrollY);
  await card.getByRole('button', { name: 'Reply' }).click();
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await card.getByText('Slower here?').click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeInViewport();
});

test('a comment on words an earlier comment changed warns, with the earlier wordings; a pick makes it a suggestion (#787)', async ({ page }) => {
  const now = example.replace('running a tiny factory', 'running a food factory');
  const version = (id: string, when: string, text: string) => [`Episode 03/.studio/versions/${when.replace(/[-:]/g, '')}_${id}.json`,
    JSON.stringify({ v: 1, id, parents: [], who: 'Kiva', when, kind: 'edit', note: '', sha256: createHash('sha256').update(text).digest('hex'), text })];
  const comment = (o: Record<string, string>) => [`${COMMENTS}/${o.when.replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')}_${o.id}.json`, JSON.stringify({ v: 1, ...o })];
  const row1 = example.match(/## 1 <!-- id: (\w+) -->/)![1];
  await openReview(page, Object.fromEntries([
    [SCRIPT, now],
    version('base0000', '2026-11-09T10:00:00Z', example),
    version('food0000', '2026-11-10T10:00:00Z', now),
    comment({ id: 'ana00001', kind: 'comment', who: 'Ana', when: '2026-11-09T11:00:00.000Z', row: row1, field: 'dialogue', quote: 'factory', text: '“Tiny” reads as cute.', line: 'Every leaf you have ever seen is running a tiny factory.' }),
    comment({ id: 'res00001', kind: 'resolve', who: 'Kiva', when: '2026-11-10T10:01:00.000Z', about: 'ana00001', was: 'Every leaf you have ever seen is running a tiny factory.', now: 'Every leaf you have ever seen is running a food factory.' }),
  ]));
  const form = newComment(page);
  const warn = form.getByRole('status').filter({ hasText: 'This may undo' });
  // Words the change didn't bring in: no warning.
  await commentOn(page, 'Dialogue, row 1', 'Every leaf');
  await expect(warn).toHaveCount(0);
  await form.getByRole('button', { name: 'Cancel' }).click();
  // On the new words: whose comment, what changed, See it, and the earlier wordings inside the same box.
  await commentOn(page, 'Dialogue, row 1', 'food factory');
  await expect(warn).toContainText('This may undo Ana’s comment of');
  await expect(warn).toContainText('the line changed from “tiny” to “food” for it.');
  const picks = warn.getByRole('list', { name: 'Earlier wordings' }).getByRole('button');
  await expect(picks).toHaveCount(2);
  await expect(picks.nth(0)).toContainText('tiny factory');
  await expect(picks.nth(1)).toContainText('now');
  await expect(picks.nth(1)).toBeDisabled();
  // It never blocks; a pick turns the comment into a suggestion of those words, what was typed becoming its reason.
  await form.getByLabel('Comment', { exact: true }).fill('Can we go back? Tiny was friendlier.');
  await picks.nth(0).click();
  await expect(form.getByLabel('Replace with')).toHaveValue('tiny factory');
  await expect(form.locator('.why')).toContainText('Can we go back? Tiny was friendlier.');
  await form.getByRole('button', { name: 'Add suggestion' }).click();
  await expect(form).toHaveCount(0);
  await expect.poll(async () => (await readJsonFiles(page, COMMENTS)).find((n) => n.kind === 'suggestion')).toMatchObject({ quote: 'food factory', replace: 'tiny factory', text: 'Can we go back? Tiny was friendlier.' });
});
