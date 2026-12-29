import { expect, test, type Page } from './base';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { keptCount, listFiles, readFile, readJsonFiles, setUp, writeFile } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const VERSIONS = 'Episode 03/.studio/versions';

const versions = (page: Page) => page.getByRole('navigation', { name: 'Versions' }).getByRole('button');

test('History lists each version with who and what changed', async ({ page, studio }) => {
  await studio.openExample();
  await expect.poll(() => listFiles(page, VERSIONS)).toHaveLength(1); // "History starts here"
  await page.getByLabel('On screen, row 1').fill('Wide shot of a forest.');
  await page.getByRole('button', { name: 'History' }).click();
  await expect(versions(page)).toHaveCount(2);
  await expect(versions(page).first()).toContainText('Edited row 1');
  await expect(versions(page).first()).toContainText(/Sam · Today, /);
  await expect(versions(page).last()).toContainText('History starts here');
  const change = page.getByRole('region', { name: 'Changes' });
  await expect(change).toContainText('Row 1 · On screen');
  await expect(change).toContainText('Slow push-in on a sunlit leaf.');
  await expect(change).toContainText('Wide shot of a forest.');
  await expect(page.getByRole('button', { name: 'Restore this version' })).toHaveCount(0); // the current one
});

test('an earlier version can be restored, and the restore is in History', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel('Dialogue, row 1').fill('A different opening.');
  await page.getByRole('button', { name: 'History' }).click();
  await versions(page).last().click();
  await page.getByRole('button', { name: 'Restore this version' }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('Every leaf you have ever seen is running a tiny factory.');
  expect(await readFile(page, SCRIPT)).toBe(example);
  await page.getByRole('button', { name: 'History' }).click();
  await expect(versions(page)).toHaveCount(3);
  await expect(versions(page).first()).toContainText(/Restored the version from \w{3} \d+, \d{4}/);
});

test('a restore can be undone: the script goes back to what you had (UX-11)', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel('Dialogue, row 1').fill('A different opening.');
  await page.getByRole('button', { name: 'History' }).click();
  await versions(page).last().click();
  await page.getByRole('button', { name: 'Restore this version' }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('Every leaf you have ever seen is running a tiny factory.');
  await expect(page.locator('.toasts')).toContainText(/Restored the version from .*Undo goes back to what you had\./);
  await page.locator('.toasts').getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('A different opening.');
  await expect.poll(() => readFile(page, SCRIPT)).toContain('A different opening.');
});

test('saves inside five minutes share one entry; after five minutes a new one is made', async ({ page, studio }) => {
  await page.clock.install();
  await studio.openExample();
  await page.getByLabel('Dialogue, row 1').fill('One.');
  await expect(page.getByRole('status')).toHaveText('Saved');
  await page.getByLabel('Dialogue, row 1').fill('Two.');
  await expect(page.getByRole('status')).toHaveText('Saved');
  expect(await listFiles(page, VERSIONS)).toHaveLength(1);
  await page.clock.fastForward('05:01');
  await page.getByLabel('Dialogue, row 1').fill('Three.');
  await expect(page.getByRole('status')).toHaveText('Saved');
  await expect.poll(() => listFiles(page, VERSIONS)).toHaveLength(2);
});

test('a change made outside the app gets its own entry', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('link', { name: 'Video Scripts' }).click();
  await writeFile(page, SCRIPT, example.replace('Slow push-in on a sunlit leaf.', 'Typed in Notepad.'), { outside: true });
  await page.getByRole('link', { name: /How Photosynthesis Works/ }).click();
  await page.getByRole('button', { name: 'History' }).click();
  await expect(versions(page).first()).toContainText('Changed outside the app');
  await expect(versions(page).first()).toContainText('Outside the app ·');
  await expect(page.getByRole('region', { name: 'Changes' })).toContainText('Typed in Notepad.');
});

test('a new script starts its History, and the list says who edited last', async ({ page }) => {
  await setUp(page);
  await page.getByRole('button', { name: 'New script' }).click();
  await page.getByLabel('Name of the new script').fill('Trailer');
  await page.getByRole('button', { name: 'Create' }).click();
  await page.getByRole('button', { name: 'History' }).click();
  await expect(versions(page)).toHaveCount(1);
  await expect(versions(page).first()).toContainText('Created the script');
  await page.getByRole('link', { name: 'Video Scripts' }).click();
  await expect(page.getByRole('link', { name: /Trailer/ })).toContainText('Sam · just now');
});

test('versions made in the same second stay in order', async ({ page, studio }) => {
  await studio.openExample();
  await expect.poll(() => listFiles(page, VERSIONS)).toHaveLength(1); // History has started: an edit before that gets no entry of its own
  await page.getByLabel('Dialogue, row 3').fill('First change.');
  await page.getByRole('button', { name: 'History' }).click();
  // History shows once its entry is made; typing before that is rightly part of the same entry (seen under load).
  await expect(versions(page)).toHaveCount(2);
  await page.getByRole('button', { name: 'Write' }).click();
  await page.getByLabel('On screen, row 1').fill('Second change.');
  await page.getByRole('button', { name: 'History' }).click();
  await expect(versions(page)).toHaveCount(3);
  await expect(versions(page).nth(0)).toContainText('Edited row 1');
  await expect(versions(page).nth(1)).toContainText('Edited row 3');
  await expect(versions(page).nth(2)).toContainText('History starts here');
});

test('History then Write straight away stays in Write, once the save History waits for is done', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel('Dialogue, row 3').fill('A change.');
  await page.getByRole('button', { name: 'History' }).click();
  await page.getByRole('button', { name: 'Write' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  await page.waitForTimeout(500); // a window: History doesn't come late
  await expect(page.getByLabel('Dialogue, row 3')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Write' })).toHaveAttribute('aria-current', 'page');
});

test('an official version is published by name, and the small saves before it fold away', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel('On screen, row 1').fill('Wide shot of a forest.');
  await page.getByRole('button', { name: 'History' }).click();
  await page.getByRole('button', { name: 'Publish official version' }).click();
  const form = page.getByRole('form', { name: 'Publish official version' });
  await form.getByRole('button', { name: 'Publish w1' }).click();
  await expect(form.getByRole('alert')).toHaveText('Give it a name first.');
  await form.getByLabel('Name it').fill('First draft');
  await form.getByRole('button', { name: 'Publish w1' }).click();
  await expect(form).toHaveCount(0);
  await expect(versions(page).first()).toContainText('w1First draft');
  await expect(versions(page).first()).toContainText(/Published by S\s+Sam ·/); // his dot's letter, then his name (ME-1)
  await expect(page.getByRole('heading', { name: 'w1 · First draft' })).toBeVisible();
  const fold = page.getByRole('button', { name: '2 changes before w1' });
  await expect(fold).toHaveAttribute('aria-expanded', 'false');
  await expect(versions(page)).toHaveCount(2); // w1 and the folded line
  await fold.click();
  await expect(versions(page).getByText('History starts here')).toBeVisible();
  // Files made in the same second sort by their random id, so the official one is found by its kind.
  const saved = await readJsonFiles(page, VERSIONS);
  expect(saved.filter((v) => v.kind === 'official')).toMatchObject([{ note: 'First draft', who: 'Sam', series: 'w' }]);
});

test('the next official version is compared with the one before it', async ({ page, studio }) => {
  await studio.openExample();
  const publish = async (name: string) => {
    await page.getByRole('button', { name: 'History' }).click();
    await page.getByRole('button', { name: 'Publish official version' }).click();
    await page.getByLabel('Name it').fill(name);
    await page.getByRole('button', { name: /^Publish w\d$/ }).click();
    await expect(page.getByRole('heading', { name: new RegExp(`· ${name}$`) })).toBeVisible();
    await page.getByRole('button', { name: 'Write' }).click();
  };
  await publish('First draft');
  await page.getByLabel('On screen, row 1').fill('Wide shot of a forest.');
  await page.getByRole('button', { name: 'History' }).click();
  await expect(page.getByRole('button', { name: '1 change since w1' })).toBeVisible();
  // It opens where you are, on your newest save, not on the newest official version (#780).
  await expect(page.getByRole('heading', { name: 'Edited row 1', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Timeline' }).getByRole('heading')).toHaveText('You are at the newest save');
  await page.getByRole('button', { name: 'Write' }).click();
  await publish('Sent to the narrator');
  await page.getByRole('button', { name: 'History' }).click();
  await expect(page.getByText(/changes compared with w1/)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Changes' })).toContainText('Wide shot of a forest.');
});

test('Send for review makes the next official version, r1, r2 …, and none when nothing changed since (RV-9, #240)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example.replace('status: in review', 'status: draft') });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  const panel = page.getByRole('region', { name: 'Send for review' });
  const send = async () => {
    await page.getByRole('button', { name: 'Send for review' }).click();
    await panel.getByRole('button', { name: 'Send for review' }).click();
    await expect(page.getByText('In review', { exact: true })).toBeVisible();
  };
  const backToDraft = async () => {
    await page.getByRole('button', { name: /^Review/ }).click();
    await page.getByRole('button', { name: 'Send back to writer' }).click();
    await page.getByRole('region', { name: 'Send back to writer' }).getByRole('button', { name: 'Send back to writer' }).click();
    await page.getByRole('button', { name: 'Write', exact: true }).click();
  };
  const officials = async () => (await readJsonFiles(page, VERSIONS))
    .filter((v) => v.kind === 'official' || v.official);

  // A first send: r1, named "Sent for review", with the note.
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(panel).toContainText('It becomes r1 in History.');
  await panel.getByLabel('A note for the reviewers').fill('Check row 1.');
  await panel.getByRole('button', { name: 'Send for review' }).click();
  await expect.poll(officials).toMatchObject([{ kind: 'review', official: true, series: 'r', note: 'Sent for review', message: 'Check row 1.' }]);

  // Sent back, then sent again with no changes: still r1, no new version.
  await backToDraft();
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(panel).toContainText('Still r1: nothing has changed since it.');
  await panel.getByRole('button', { name: 'Send for review' }).click();
  await expect(page.getByText('In review', { exact: true })).toBeVisible();
  expect(await officials()).toHaveLength(1);

  // Published by hand, then sent with no changes: no duplicate either.
  await backToDraft();
  await page.getByLabel('On screen, row 1').fill('Wide shot of a forest.');
  await page.getByRole('button', { name: 'History' }).click();
  await page.getByRole('button', { name: 'Publish official version' }).click();
  await page.getByLabel('Name it').fill('For the narrator');
  await page.getByRole('button', { name: 'Publish w1' }).click();
  await expect(page.getByRole('heading', { name: 'w1 · For the narrator' })).toBeVisible();
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(panel).toContainText('Still w1');
  await panel.getByRole('button', { name: 'Send for review' }).click();
  await expect(page.getByText('In review', { exact: true })).toBeVisible();
  expect(await officials()).toHaveLength(2);

  // Changed, then sent: r2 (each letter counts on its own), one line in History, compared with w1.
  await backToDraft();
  await page.getByLabel('On screen, row 1').fill('Wide shot of a meadow.');
  await send();
  await expect.poll(async () => (await officials()).length).toBe(3);
  await page.getByRole('button', { name: 'History' }).click();
  await expect(versions(page).first()).toContainText('r2Sent for review');
  await expect(versions(page).first()).not.toContainText('Published by');
  await expect(page.getByRole('heading', { name: 'r2 · Sent for review' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Changes' })).toContainText('compared with w1');
  await expect(versions(page).getByText('Sent for review (still w1)')).toBeVisible();
});

test('a change shows the comments that led to it, and a version the ones nothing changed yet (RV-6, UI-6)', async ({ page }) => {
  const absorb = example.replace('chloroplasts catch the light', 'chloroplasts absorb the light');
  const fade = absorb.replace('slide in one at a time', 'fade in one at a time');
  const COMMENTS = 'Episode 03/.studio/comments';
  const version = (id: string, parent: string, when: string, text: string) => ({
    [`${VERSIONS}/${when.replace(/[-:]/g, '')}_${id}.json`]: JSON.stringify({ v: 1, id, parents: parent ? [parent] : [], who: 'Jo', when, kind: 'edit', note: '', sha256: createHash('sha256').update(text).digest('hex'), text }),
  });
  const note = (id: string, when: string, fields: object) => ({
    [`${COMMENTS}/${when.replace(/[-:]/g, '').replace(/\.\d+/, '')}_${id}.json`]: JSON.stringify({ v: 1, id, when, ...fields }),
  });
  await setUp(page, '#/Episode%2003', {
    [SCRIPT]: fade,
    ...version('one00000', '', '2026-11-09T10:00:00Z', example),
    ...version('two00000', 'one00000', '2026-11-09T11:00:00Z', absorb),
    ...version('three000', 'two00000', '2026-11-09T12:00:00Z', fade),
    ...note('cmnt0001', '2026-11-09T10:30:00.000Z', { kind: 'comment', who: 'Ana', row: 't1q7c', field: 'dialogue', quote: 'catch', text: '“Absorb” is more [accurate](#row/t1q7c).' }),
    ...note('rply0001', '2026-11-09T10:50:00.000Z', { kind: 'reply', who: 'Jo', about: 'cmnt0001', text: '> chloroplasts catch the light\n> — [Row 3 · Dialogue](#row/t1q7c)\n[Changed](#row/t1q7c), thanks.' }),
    ...note('rslv0001', '2026-11-09T11:01:00.000Z', { kind: 'resolve', who: 'Jo', about: 'cmnt0001' }),
    ...note('sugg0001', '2026-11-09T11:10:00.000Z', { kind: 'suggestion', who: 'Ana', row: 'p8x2m', field: 'on_screen', quote: 'slide in', replace: 'fade in' }),
    ...note('acpt0001', '2026-11-09T11:59:00.000Z', { kind: 'accept', who: 'Jo', about: 'sugg0001' }),
    ...note('open0001', '2026-11-09T12:30:00.000Z', { kind: 'comment', who: 'Ana', row: 'k3f9a', field: 'on_screen', quote: '', text: 'Could we shoot a [real leaf](#row/k3f9a)?' }),
  });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: 'History' }).click();
  await expect(versions(page)).toHaveCount(3);
  await expect(versions(page).nth(0)).toContainText(/Jo · Nov 9, 12:00 pm · 2 comments/);
  await expect(versions(page).nth(1)).toContainText('· 1 comment');
  await expect(versions(page).nth(2)).not.toContainText('comment');

  // The newest: Ana's accepted suggestion under the change it made, and her open comment at the bottom.
  const changes = page.getByRole('region', { name: 'Changes' });
  await expect(changes.locator('.change')).toHaveCount(1);
  await expect(changes.locator('.change .where')).toHaveText('Row 2 · On screen');
  // UI-6: only the changed words are marked, in one line, and the suggestion is one line under it.
  await expect(changes.locator('.change del')).toHaveText('slide');
  await expect(changes.locator('.change ins')).toHaveText('fade');
  await expect(changes.locator('.change .old')).toHaveCount(0);
  await expect(changes.getByRole('group', { name: 'Suggestion by Ana' })).toContainText('Ana’s suggestion, accepted by Jo');
  // The comments nothing changed for yet are one link, opened on a click.
  const rest = page.getByRole('region', { name: 'Comments with no change yet' });
  await expect(rest).toHaveCount(0);
  await changes.getByRole('button', { name: '1 comment not acted on yet' }).click();
  await expect(rest.getByRole('group')).toHaveCount(1);
  await expect(rest).toContainText('Ana · row 1, On screen');
  await expect(rest).toContainText('Open');
  await expect(rest).toContainText('Could we shoot a real leaf?'); // a row link (RL-1) shows as its words, not its Markdown

  // The one before: the comment that led to the change, its reply folded away; resolved, so no Open in Review.
  await versions(page).nth(1).click();
  const comment = changes.getByRole('group', { name: 'Comment by Ana' });
  await expect(comment).toContainText('Ana commented, resolved by Jo');
  await expect(comment).toContainText('“Absorb” is more accurate.');
  await expect(comment).not.toContainText('Changed, thanks.');
  await comment.getByRole('button', { name: '1 reply' }).click();
  await expect(comment).toContainText('Changed, thanks.');
  // A quote of the script in it (KP-100) is drawn as Write's Comments draw it: no `>`, its row a link under it.
  await expect(comment.locator('.quote.words')).toHaveText('chloroplasts catch the light');
  await expect(comment).not.toContainText('>');
  await expect(comment.getByRole('button', { name: 'Row 3 · Dialogue' })).toBeVisible();
  await expect(comment.getByRole('button', { name: 'Open in Review' })).toHaveCount(0);
  await expect(changes.getByRole('button', { name: /not acted on yet/ })).toHaveCount(0);

  // Open in Review goes to that comment's card.
  await versions(page).nth(0).click();
  await rest.getByRole('button', { name: 'Open in Review' }).click();
  await expect(page.locator('article[data-id="open0001"]')).toHaveClass(/active/);

  // A quote's row link (KP-100) takes Write to that row.
  await page.getByRole('button', { name: 'History' }).click();
  await versions(page).nth(1).click();
  await comment.getByRole('button', { name: '1 reply' }).click();
  await comment.getByRole('button', { name: 'Row 3 · Dialogue' }).click();
  await expect(page.getByLabel('Dialogue, row 3')).toBeInViewport();
});

test('a long History shows the newest 50, then older ones as you scroll, and is remembered (HI-3)', async ({ page }) => {
  const files: Record<string, string> = { [SCRIPT]: example };
  const sha256 = createHash('sha256').update(example).digest('hex');
  for (let i = 0; i < 120; i++) {
    const id = `v${String(i).padStart(7, '0')}`;
    const when = new Date(Date.UTC(2026, 10, 1) + i * 60_000).toISOString().replace(/\.\d+Z$/, 'Z');
    const parents = i ? [`v${String(i - 1).padStart(7, '0')}`] : [];
    files[`${VERSIONS}/${when.replace(/[-:]/g, '')}_${id}.json`] = JSON.stringify({ v: 1, id, parents, who: 'Jo', when, kind: i ? 'edit' : 'restart', note: '', sha256, text: example });
  }
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'History' }).click();
  await expect(versions(page)).toHaveCount(50);
  await expect(page.getByText('Showing the newest 50 of 120 versions.')).toBeVisible();
  await page.getByRole('button', { name: 'Show 50 older' }).click();
  await expect(page.getByRole('button', { name: /older$/ })).toHaveCount(0);
  await expect(page.getByText(/Older ones load as you scroll\./)).toBeVisible();
  await versions(page).nth(99).scrollIntoViewIfNeeded();
  await expect(versions(page)).toHaveCount(120);
  await expect(versions(page).last()).toContainText('History starts here');
  await expect(page.getByText(/Showing the newest/)).toHaveCount(0);
  // Kept in this browser, so the next visit reads only new files.
  expect(await keptCount(page, 'history')).toBe(120);

  // A later visit finds them by name (PF-2): no version file is opened, not even to look at its size and time.
  await page.addInitScript(() => {
    const getFile = FileSystemFileHandle.prototype.getFile;
    (window as unknown as { opened: string[] }).opened = [];
    FileSystemFileHandle.prototype.getFile = function () {
      if (/_v\d{7}\.json$/.test(this.name)) (window as unknown as { opened: string[] }).opened.push(this.name);
      return getFile.call(this);
    };
  });
  await page.reload();
  await page.getByRole('button', { name: 'History' }).click();
  await expect(page.getByText('Showing the newest 50 of 120 versions.')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { opened: string[] }).opened)).toEqual([]);
});

test('a short History has no Show older', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: 'History' }).click();
  await expect(versions(page)).toHaveCount(1);
  await expect(page.getByRole('button', { name: /older$/ })).toHaveCount(0);
});

test('opening a script reads only its recent History; saving and History still work (PF-11)', async ({ page }) => {
  const files: Record<string, string> = { [SCRIPT]: example };
  const sha256 = createHash('sha256').update(example).digest('hex');
  const id = (i: number) => `v${String(i).padStart(7, '0')}`;
  const review: Record<number, string> = { 100: 'Sent for review', 105: 'Sent back to writer' };
  for (let i = 0; i < 120; i++) {
    const when = new Date(Date.UTC(2026, 10, 1) + i * 60_000).toISOString().replace(/\.\d+Z$/, 'Z');
    const kind = review[i] ? 'review' : i ? 'edit' : 'restart';
    files[`${VERSIONS}/${when.replace(/[-:]/g, '')}_${id(i)}.json`] = JSON.stringify({ v: 1, id: id(i), parents: i ? [id(i - 1)] : [], who: 'Jo', when, kind, note: review[i] ?? '', sha256, text: example });
  }
  await page.addInitScript(() => {
    const getFile = FileSystemFileHandle.prototype.getFile;
    (window as unknown as { opened: string[] }).opened = [];
    FileSystemFileHandle.prototype.getFile = function () {
      if (/_v\d{7}\.json$/.test(this.name)) (window as unknown as { opened: string[] }).opened.push(this.name);
      return getFile.call(this);
    };
  });
  await setUp(page, '#/Episode%2003', files);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByLabel('On screen, row 1').fill('Wide shot of a forest.');
  await expect(page.getByRole('status')).toHaveText('Saved');
  const opened = await page.evaluate(() => (window as unknown as { opened: string[] }).opened);
  expect(opened.length).toBeLessThan(50);
  expect(opened.some((name) => /_v00000[0-6]\d\.json$/.test(name))).toBe(false);

  await page.getByRole('button', { name: 'History' }).click();
  await expect(versions(page).first()).toContainText('Edited row 1');
  await expect(page.getByText('Showing the newest 50 of 121 versions.')).toBeVisible();
  const mine = (await readJsonFiles<{ id: string; parents: string[]; who: string }>(page, VERSIONS)).filter((v) => v.who === 'Sam');
  expect(mine.map((v) => v.parents)).toEqual([[id(119)]]);
  await page.getByRole('button', { name: 'Show 50 older' }).click();
  await versions(page).nth(99).scrollIntoViewIfNeeded();
  await expect(versions(page)).toHaveCount(121);
  await expect(versions(page).last()).toContainText('History starts here');
});

// A made-up History: who made what from what, oldest first; script.md is the newest one's text.
function historyFiles(list: { id: string; parents: string[]; who?: string; text: string; more?: object }[]): Record<string, string> {
  const files: Record<string, string> = { [SCRIPT]: list.at(-1)!.text };
  list.forEach(({ id, parents, who = 'Sam', text, more }, i) => {
    const when = new Date(Date.UTC(2026, 10, 1) + i * 60_000).toISOString().replace(/\.\d+Z$/, 'Z');
    const sha256 = createHash('sha256').update(text).digest('hex');
    files[`${VERSIONS}/${when.replace(/[-:]/g, '')}_${id}.json`] = JSON.stringify({ v: 1, id, parents, who, when, kind: i ? 'edit' : 'restart', note: '', sha256, text, ...more });
  });
  return files;
}

test('History draws its versions as a timeline: lines, pills, and saves on the same row as one dot (HI-4a)', async ({ page }) => {
  const one = example.replace('Slow push-in on a sunlit leaf.', 'Wide shot of a forest.');
  const apart = example.replace('They turn it into sugar', 'They make sugar');
  const both = one.replace('They turn it into sugar', 'They make sugar');
  const last = both.replace('Wide shot of a forest.', 'Wide shot of a forest at dawn.');
  await setUp(page, '#/Episode%2003', historyFiles([
    { id: 'aaaaaaa0', parents: [], text: example },
    { id: 'aaaaaaa1', parents: ['aaaaaaa0'], text: one },
    { id: 'aaaaaaa2', parents: ['aaaaaaa0'], who: 'Ana', text: apart }, // saved at the same time, from the same version
    { id: 'aaaaaaa3', parents: ['aaaaaaa1', 'aaaaaaa2'], text: both, more: { kind: 'merge', note: 'Merged two saves' } },
    { id: 'aaaaaaa4', parents: ['aaaaaaa3'], text: both, more: { kind: 'official', note: 'First draft', series: 'w' } },
    { id: 'aaaaaaa5', parents: ['aaaaaaa4'], text: last },
    { id: 'aaaaaaa6', parents: ['aaaaaaa5'], text: last.replace('at dawn', 'at dusk') }, // row 1 again: the same dot
  ]));
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const dots = timeline.locator('[data-dot]');
  await expect(dots).toHaveCount(6);
  await expect(timeline).toContainText('Main line · reviewed');
  await expect(timeline).toContainText('Working line');
  await expect(timeline).toContainText('Saved apart · closed'); // the merge took it in
  // History opens where you are (#780): the newest save is the base, and "You are here" is on it.
  await expect(dots.last()).toHaveAttribute('aria-current', 'true');
  await expect(timeline.getByText('You are here')).toBeVisible();
  // A pill picked stands out: a thick border in its line's colour (option C, 2026-12-09); the newest save is marked.
  await timeline.getByRole('button', { name: 'Version: w1 · First draft' }).click(); // lit
  await dots.last().click(); // the base turned off: the pill is the base
  await expect(timeline.getByRole('button', { name: 'Version: w1 · First draft' })).toHaveAttribute('aria-current', 'true');
  await expect(timeline.getByRole('button', { name: 'Version: w1 · First draft' }).locator('.version-tag')).toHaveCSS('border-top-width', '3px');
  await expect(timeline.getByText('You are here')).toBeVisible(); // it stays on the newest save
  await expect(timeline.getByText('Row 4', { exact: true })).toHaveCount(2); // Ana's save, and the merge that took it in
  // Two saves on the same row are one dot (the user's pick): either one lights it.
  await expect(dots.last()).toHaveAccessibleName('Version: Edited row 1 · 2 saves');
  await page.getByRole('button', { name: '2 changes since w1' }).click();
  await versions(page).nth(2).click(); // the older of the two saves, in the list
  await expect(page.getByRole('region', { name: 'Changes' })).toContainText('Wide shot of a forest at dawn.');
  await expect(dots.last()).toHaveAttribute('aria-current', 'true');
  await expect(timeline.getByRole('button', { name: 'Version: w1 · First draft' }).locator('.version-tag')).toHaveCSS('border-top-width', '0px');
});

test('a save that only changed how the video looks is a tick, with a note on hover (HI-5)', async ({ page }) => {
  const VIDEO = '- assets/leaf-push-in.mp4';
  const words = example.replace('Slow push-in on a sunlit leaf.', 'Wide shot of a forest.');
  const cut = words.replace(VIDEO, `${VIDEO} (edit: 0:01 to 0:03)`);
  const muted = words.replace(VIDEO, `${VIDEO} (edit: 0:01 to 0:03, muted)`);
  const upright = muted.replace('---\n', '---\nshape: upright\n');
  const last = upright.replace('Wide shot of a forest.', 'Wide shot of a forest at dawn.');
  await setUp(page, '#/Episode%2003', historyFiles([
    { id: 'aaaaaaa0', parents: [], text: example },
    { id: 'aaaaaaa1', parents: ['aaaaaaa0'], text: words },
    { id: 'aaaaaaa2', parents: ['aaaaaaa1'], text: cut },
    { id: 'aaaaaaa3', parents: ['aaaaaaa2'], who: 'Ana', text: muted },
    { id: 'aaaaaaa4', parents: ['aaaaaaa3'], text: upright },
    { id: 'aaaaaaa5', parents: ['aaaaaaa4'], text: last },
  ]));
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const dots = timeline.locator('[data-dot]');
  // Every style save is a mark of its own, though rows 1's saves would have shared a dot.
  await expect(dots).toHaveCount(6);
  await expect(timeline.locator('.mark.tick')).toHaveCount(3);
  await expect(timeline).toContainText('A tick is a save that only changed how the video looks.');
  // The list says what each one did.
  await expect(versions(page).nth(1)).toContainText('Changed the shape to upright');
  await expect(versions(page).nth(2)).toContainText('Muted the video in row 1');
  await expect(versions(page).nth(3)).toContainText('Cut the video in row 1');
  // A tick takes far less room than a dot, and has no label under it.
  const x = async (k: number) => (await dots.nth(k).boundingBox())!.x + (await dots.nth(k).boundingBox())!.width / 2;
  expect(await x(3) - await x(2)).toBeLessThan((await x(1) - await x(0)) / 3);
  await expect(timeline.getByText('Row 1', { exact: true })).toHaveCount(2); // the two saves of words
  // Its note shows only while the pointer is on it.
  const note = timeline.getByText(/Muted the video in row 1 · Ana · /);
  await expect(note).toBeHidden();
  await dots.nth(3).hover();
  await expect(note).toBeVisible();
  // A click lights it, as a click on a dot does; picked in the list, it is the base.
  await dots.nth(3).click();
  await expect(dots.nth(3)).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Back to my newest save' }).click();
  await versions(page).nth(2).click();
  await expect(dots.nth(3)).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('region', { name: 'Changes' })).toContainText('(edit: 0:01 to 0:03, muted)');
  // As the base its note still shows, beside the join helper's (AR-7d).
  await dots.nth(3).hover();
  await expect(note).toBeVisible();
  await expect(timeline.getByText('Drag the ring to go to a save')).toBeVisible();
  // Picked, a tick stays a bar (HI-5a, option C): its ring clears the dot 18 px before it, lit or the base.
  const reach = (k: number) => dots.nth(k).locator('.mark').evaluate((m) => {
    const r = m.getBoundingClientRect();
    const out = Math.max(0, ...[...getComputedStyle(m).boxShadow.matchAll(/0px 0px 0px ([\d.]+)px/g)].map((x) => Number(x[1])));
    return { left: r.left - out, right: r.right + out, tall: r.height };
  });
  await versions(page).nth(3).click();
  await expect(dots.nth(2)).toHaveAttribute('aria-current', 'true');
  expect((await reach(2)).left).toBeGreaterThanOrEqual((await reach(1)).right - 0.5);
  const base = await reach(2);
  expect(base.tall).toBeLessThanOrEqual(30);
  // Lit beside the base, it is a shorter bar, and still clears the tick before it.
  await dots.nth(3).click();
  await expect(dots.nth(3)).toHaveAttribute('aria-pressed', 'true');
  expect((await reach(3)).left).toBeGreaterThanOrEqual((await reach(2)).right - 0.5);
  expect((await reach(3)).tall).toBeLessThan(base.tall);
});

// The history the joining tests share: Sam's line, and Ana's save apart that was never merged.
function twoLines() {
  const mine = example.replace('Slow push-in on a sunlit leaf.', 'Wide shot of a forest.');
  // Ana's words carry a tag: script files are untrusted (SE-3), and it must show as words
  const anas = example.replace('They turn it into sugar', 'They make sugar <img src=x onerror="window.planted=1">').replace('Slow push-in on a sunlit leaf.', 'A single leaf, backlit.');
  return { mine, anas, files: historyFiles([
    { id: 'aaaaaaa0', parents: [], text: example },
    { id: 'aaaaaaa1', parents: ['aaaaaaa0'], who: 'Ana', text: anas },
    { id: 'aaaaaaa2', parents: ['aaaaaaa0'], text: mine },
  ]) };
}

test('a click lights a dot, the first lit is the base, and Back to my newest save returns (HI-4b, #780)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', twoLines().files);
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const dot = (name: string) => timeline.getByRole('button', { name: `Version: ${name}` });
  const mine = dot('Edited row 1');
  const anas = dot('Edited rows 1 and 4');
  await expect(timeline.getByRole('heading')).toHaveText('You are at the newest save');
  await expect(mine).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('button', { name: 'Back to my newest save' })).toBeDisabled();
  // A second dot is lit to take from; the base stays where it was.
  await anas.click();
  await expect(anas).toHaveAttribute('aria-pressed', 'true');
  await expect(mine).toHaveAttribute('aria-current', 'true');
  await expect(timeline.getByRole('heading')).toHaveText('Joining into the newest save');
  await expect(timeline).toContainText('1 dot to take from. Take a cell in the rows below to join.');
  await expect(timeline.getByText('new', { exact: true })).toBeVisible(); // the join, previewed in dashes
  // The base turned off: the next lit dot is the base, and its changes show.
  await mine.click();
  await expect(anas).toHaveAttribute('aria-current', 'true');
  await expect(mine).toHaveAttribute('aria-pressed', 'false');
  // The version shown stands out: its dot is twice the size of the others (option A, 2026-12-09).
  const size = (b: typeof mine) => b.locator('.mark').evaluate((m) => m.getBoundingClientRect().width);
  expect(await size(anas)).toBe(22);
  expect(await size(mine)).toBe(12);
  // Looking is not moving (#780): the headline says both, and "You are here" stays on this person's newest save.
  await expect(timeline.getByRole('heading')).toHaveText('Looking at Edited rows 1 and 4 · you are in Working line');
  const here = timeline.getByText('You are here');
  const nearMine = async () => {
    const [a, b] = [await here.boundingBox(), await mine.boundingBox()];
    return Math.abs(a!.x + a!.width / 2 - (b!.x + b!.width / 2)) < 120 && Math.abs(a!.y - b!.y) < 80;
  };
  expect(await nearMine()).toBe(true);
  await expect(page.getByRole('region', { name: 'Changes' })).toContainText('They make sugar');
  // The last lit dot stays lit.
  await anas.click();
  await expect(anas).toHaveAttribute('aria-current', 'true');
  // Back to my newest save: this person's newest save, alone, in one click.
  await mine.click(); // lit beside the base
  await expect(mine).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Back to my newest save' }).click();
  await expect(mine).toHaveAttribute('aria-current', 'true');
  await expect(anas).toHaveAttribute('aria-pressed', 'false');
  await expect(timeline.getByRole('heading')).toHaveText('You are at the newest save');
  await expect(page.getByRole('button', { name: 'Back to my newest save' })).toBeDisabled();
  expect(await nearMine()).toBe(true);
});

test('the base ring can be dragged onto another dot (HI-4b)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', twoLines().files);
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const mine = timeline.getByRole('button', { name: 'Version: Edited row 1' });
  const first = timeline.getByRole('button', { name: 'Version: History starts here' });
  const anas = timeline.getByRole('button', { name: 'Version: Edited rows 1 and 4' });
  await anas.click();
  const [from, to] = [(await mine.boundingBox())!, (await first.boundingBox())!];
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  // The join helper (AR-7d), on until switched off: resting on the base it grows and says what it does.
  await expect(timeline.getByText('Drag the ring to go to a save')).toBeVisible();
  await expect.poll(() => mine.locator('.mark').evaluate((m) => m.getBoundingClientRect().width)).toBeGreaterThan(30);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 5 });
  await expect(timeline.locator('.carried')).toBeVisible(); // a ring follows the pointer
  await expect(timeline.locator('svg.follow line')).toHaveCount(1); // and, with the helper, a line from the base
  await expect(timeline.getByText('Drag the ring to go to a save')).toHaveCount(0);
  await page.mouse.up();
  // That dot is the base, the old base is dark, the other lit dot stays.
  await expect(first).toHaveAttribute('aria-current', 'true');
  await expect(mine).toHaveAttribute('aria-pressed', 'false');
  await expect(anas).toHaveAttribute('aria-pressed', 'true');
  // From an older dot a join starts a new branch (HI-4c): previewed on a line of its own.
  await expect(timeline.getByRole('heading')).toHaveText('Joining from History starts here into a new branch');
  await expect(timeline.getByText('new', { exact: true })).toBeVisible();
  await expect(timeline.getByText('New branch', { exact: true })).toBeVisible();
});

test('Join Lines takes cells from another line into the script, as a version made from both (HI-4b)', async ({ page }) => {
  const { files } = twoLines();
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const join = page.getByRole('button', { name: 'Join Lines' });
  // Nothing lit to take from: the button says so.
  await join.click();
  await expect(page.getByRole('status').filter({ hasText: 'Nothing to join yet. Click a dot, then take a cell in the rows below.' })).toBeVisible();
  await timeline.getByRole('button', { name: 'Version: Edited rows 1 and 4' }).click();
  const rowsToJoin = page.getByRole('region', { name: 'Rows to join' });
  await expect(rowsToJoin).toContainText('Rows 1, 4 differ.');
  await expect(rowsToJoin.getByRole('group')).toHaveCount(2); // only the rows that differ
  await expect(rowsToJoin).toContainText('<img src=x');
  expect(await rowsToJoin.locator('img').count()).toBe(0);
  expect(await page.evaluate(() => (window as unknown as { planted?: number }).planted)).toBeUndefined();
  await join.click();
  await expect(page.getByRole('status').filter({ hasText: 'Nothing to join yet. Take a cell in the rows below first.' })).toBeVisible();
  // Ana's Dialogue for row 4 is taken; row 1 keeps the base's.
  const anas = rowsToJoin.getByRole('button', { name: 'Take Dialogue of row 4 from Ana · Edited rows 1 and 4' });
  await anas.click();
  await expect(anas).toHaveAttribute('aria-pressed', 'true');
  await expect(timeline).toContainText('1 cell taken. Join Lines puts it into the script.');
  // Turned off and on again, the dot's pick comes back.
  const dot = timeline.getByRole('button', { name: 'Version: Edited rows 1 and 4' });
  await dot.click();
  await dot.click();
  await expect(anas).toHaveAttribute('aria-pressed', 'true');
  await join.click();
  await expect(page.getByLabel('Dialogue, row 4')).toHaveValue(/They make sugar/);
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Wide shot of a forest.');
  await expect.poll(async () => (await readFile(page, SCRIPT)).includes('They make sugar')).toBe(true);
  const made = (await readJsonFiles(page, VERSIONS)).find((v) => v.kind === 'merge');
  expect(made).toMatchObject({ note: 'Joined lines', who: 'Sam' });
  expect(made.parents).toContain('aaaaaaa1');
  expect(made.parents).toHaveLength(2);
  // Undo goes back to what was there.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('Dialogue, row 4')).toHaveValue(/They turn it into sugar/);
});

test('Join Lines works on versions holding one row id twice, saved before ids were mended (KP-23, KP-30)', async ({ page, studio }) => {
  const twice = (text: string) => text.replace('<!-- id: t1q7c -->', '<!-- id: p8x2m -->');
  const { anas, mine } = twoLines();
  await studio.open(historyFiles([
    { id: 'aaaaaaa0', parents: [], text: twice(example) },
    { id: 'aaaaaaa1', parents: ['aaaaaaa0'], who: 'Ana', text: twice(anas).replace('leaf to cell to chloroplast', 'cell to chloroplast') },
    { id: 'aaaaaaa2', parents: ['aaaaaaa0'], text: twice(mine) },
  ]));
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute('aria-current', 'page');
  // Each dot says only the rows its save changed, the copy told apart from row 2 (KP-30)
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline.getByRole('button', { name: 'Version: Edited row 1', exact: true })).toBeVisible();
  await timeline.getByRole('button', { name: 'Version: Edited rows 1, 3 and 4', exact: true }).click();
  const rowsToJoin = page.getByRole('region', { name: 'Rows to join' });
  // Row 3, the copy, is told apart from row 2 in every version: only it differs, not row 2 too.
  await expect(rowsToJoin).toContainText('Rows 1, 3, 4 differ.');
  await rowsToJoin.getByRole('button', { name: /^Take On screen of row 3 from Ana/ }).click();
  await rowsToJoin.getByRole('button', { name: /^Take Dialogue of row 4 from Ana/ }).click();
  await page.getByRole('button', { name: 'Join Lines' }).click();
  await expect(page.getByLabel('Dialogue, row 4')).toHaveValue(/They make sugar/);
  await expect(page.getByLabel('On screen, row 3')).toHaveValue('Animated zoom: cell to chloroplast.');
  await expect(page.getByLabel('On screen, row 2')).not.toHaveValue('Animated zoom: cell to chloroplast.');
});

// Join Lines plays the join first (agreed 2026-12-10): the line taken from glides into the base's, the new dot pops.
// `glided` notes whether the glide was ever drawn, so the still case can be told apart.
for (const still of [false, true]) {
  test(`Join Lines ${still ? 'with less motion asked for joins at once' : 'glides the line taken from into the new dot first'} (the join animation)`, async ({ page }) => {
    if (still) await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      new MutationObserver(() => {
        if (document.querySelector('svg.glide path')) (window as unknown as { glided: boolean }).glided = true;
      }).observe(document, { childList: true, subtree: true });
    });
    await setUp(page, '#/Episode%2003', twoLines().files);
    await page.getByRole('button', { name: 'History', exact: true }).click();
    const timeline = page.getByRole('region', { name: 'Timeline' });
    await timeline.getByRole('button', { name: 'Version: Edited rows 1 and 4' }).click();
    await page.getByRole('region', { name: 'Rows to join' }).getByRole('button', { name: 'Take Dialogue of row 4 from Ana · Edited rows 1 and 4' }).click();
    await expect(timeline).toContainText('new');
    await page.getByRole('button', { name: 'Join Lines' }).click();
    if (!still) {
      const glide = timeline.locator('svg.glide path');
      await expect(glide).toHaveCount(1);
      expect(await glide.evaluate((e) => getComputedStyle(e).animationName)).toMatch(/rise/);
      await expect(timeline).toContainText('joined');
    }
    await expect(page.getByLabel('Dialogue, row 4')).toHaveValue(/They make sugar/);
    expect(await page.evaluate(() => (window as unknown as { glided?: boolean }).glided ?? false)).toBe(!still);
  });
}

test('a long History draws its newest 40 dots and says so (HI-4a)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', historyFiles(Array.from({ length: 70 }, (_, i) => ({
    id: `v${String(i).padStart(7, '0')}`, parents: i ? [`v${String(i - 1).padStart(7, '0')}`] : [], who: 'Jo',
    // each save changes the other of two rows, so none folds into the one before
    text: example.replace('Slow push-in on a sunlit leaf.', `Shot ${Math.floor(i / 2)}.`).replace('They turn it into sugar', `They make sugar ${Math.ceil(i / 2)}`),
  }))));
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline.locator('[data-dot]')).toHaveCount(40);
  await expect(timeline).toContainText('Older versions are in the list.');
  // Nothing spills: the box is no wider than its place on the page.
  expect(await timeline.locator('.view').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

// HI-8 (option B of the mock-up, Kiva 2026-12-14: "every single point have a piece of text below it feels crowded"):
// a dot's label shows only where it has room, the rest while the pointer is on the dot; a lit dot's clears its ring.
test('History\'s timeline labels only the dots with room, and shows the rest on hover', async ({ page }) => {
  await setUp(page, '#/Episode%2003', historyFiles(Array.from({ length: 70 }, (_, i) => ({
    id: `v${String(i).padStart(7, '0')}`, parents: i ? [`v${String(i - 1).padStart(7, '0')}`] : [], who: 'Jo',
    text: example.replace('Slow push-in on a sunlit leaf.', `Shot ${Math.floor(i / 2)}.`).replace('They turn it into sugar', `They make sugar ${Math.ceil(i / 2)}`),
  }))));
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline.locator('[data-dot]')).toHaveCount(40);
  const boxes = () => timeline.locator('.label').evaluateAll((els) => els.map((e) => e.firstElementChild!.getBoundingClientRect()).map((r) => [r.left, r.right, r.top]));
  // Fewer labels than dots, and none touches another on its line.
  const seen = await boxes();
  expect(seen.length).toBeGreaterThan(3);
  expect(seen.length).toBeLessThan(20);
  const sorted = [...seen].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < sorted.length; i++) if (sorted[i][2] === sorted[i - 1][2]) expect(sorted[i][0]).toBeGreaterThan(sorted[i - 1][1]);
  // The newest dot (the base, ringed) keeps its label, below the ring.
  const newest = timeline.locator('[data-dot="39"]');
  const ring = await newest.locator('.mark').evaluate((m) => m.getBoundingClientRect().bottom + 9);
  const under = timeline.locator('.label.lit');
  await expect(under).toHaveCount(1);
  expect((await under.locator('span').boundingBox())!.y).toBeGreaterThanOrEqual(ring);
  // A dot without room shows its label while pointed at, and hides it again after.
  const count = seen.length;
  await timeline.locator('[data-dot="38"]').hover();
  await expect(timeline.locator('.label.peek')).toHaveCount(1);
  await expect(timeline.locator('.label')).toHaveCount(count + 1);
  await page.mouse.move(0, 0);
  await expect(timeline.locator('.label')).toHaveCount(count);
});

// Kiva, 2026-12-11: the timeline moves like a map. The wheel zooms smoothly round the pointer, a drag on its empty
// space moves it any way, − + Fit glide; places spread by the zoom, dots and text grow only by its cube root.
test('History\'s timeline zooms with the wheel, moves when dragged, and Fit puts it back', async ({ page }) => {
  await setUp(page, '#/Episode%2003', historyFiles(Array.from({ length: 70 }, (_, i) => ({
    id: `v${String(i).padStart(7, '0')}`, parents: i ? [`v${String(i - 1).padStart(7, '0')}`] : [], who: 'Jo',
    text: example.replace('Slow push-in on a sunlit leaf.', `Shot ${Math.floor(i / 2)}.`).replace('They turn it into sugar', `They make sugar ${Math.ceil(i / 2)}`),
  }))));
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const view = timeline.locator('.view');
  const box = timeline.locator('.box');
  const zoom = () => box.evaluate((b) => new DOMMatrix(getComputedStyle(b).transform));
  await expect(timeline.locator('[data-dot]')).toHaveCount(40);
  const labels = await timeline.locator('.label').count(); // the squeezed older dots have none
  const dot = timeline.locator('[data-dot="5"]');
  const before = (await dot.boundingBox())!;
  const mark = () => timeline.locator('[data-dot="35"] .mark').evaluate((m) => m.getBoundingClientRect().width);
  const size = await mark();
  // The wheel just under dot 5 zooms round the pointer: dot 5 stays where it was, its neighbours spread.
  const v = (await view.boundingBox())!;
  await page.mouse.move(before.x + before.width / 2, before.y + before.height + 4);
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, -200);
  await expect.poll(async () => (await zoom()).a).toBeGreaterThan(2);
  const after = (await dot.boundingBox())!;
  expect(Math.abs(after.x + after.width / 2 - (before.x + before.width / 2))).toBeLessThan(4);
  const k = (await zoom()).a;
  // Dots grow by the cube root of the zoom, not the zoom.
  expect((await mark()) / size).toBeCloseTo(Math.cbrt(k), 1);
  await expect.poll(() => timeline.locator('.label').count()).toBeGreaterThan(labels); // the older dots have room for theirs
  // A click on a dot still lights it, zoomed in.
  await expect(dot).toHaveAttribute('aria-pressed', 'false');
  await dot.click();
  await expect(dot).toHaveAttribute('aria-pressed', 'true');
  // A drag on the empty space moves it, left and up.
  const { e, f } = await zoom();
  await page.mouse.move(v.x + v.width / 2, v.y + 100);
  await page.mouse.down();
  await page.mouse.move(v.x + v.width / 2 - 150, v.y + 60, { steps: 6 });
  await page.mouse.up();
  const moved = await zoom();
  expect(moved.e).toBeCloseTo(e - 150, 0);
  expect(moved.f).toBeCloseTo(f - 40, 0);
  // Fit glides back to it all; − is greyed there.
  await timeline.getByRole('button', { name: 'Fit' }).click();
  await expect.poll(async () => (await zoom()).a).toBe(1);
  await expect(timeline.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
  await expect(timeline.getByRole('button', { name: 'Fit' })).toBeDisabled(); // back in the middle, where it opened
  expect((await zoom()).f).toBeGreaterThan(0);
  await timeline.getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(async () => (await zoom()).a).toBe(2);
});

// KP-15: the box clips, so the browser can't scroll to a dot reached with the keyboard; the drawing glides to it,
// the zoom kept.
for (const still of [false, true]) test(`zoomed in, a dot reached with Tab out of view is brought into it${still ? ', at once with less motion' : ''}`, async ({ page, studio }) => {
  if (still) await page.emulateMedia({ reducedMotion: 'reduce' });
  await studio.open(historyFiles(Array.from({ length: 70 }, (_, i) => ({
    id: `v${String(i).padStart(7, '0')}`, parents: i ? [`v${String(i - 1).padStart(7, '0')}`] : [], who: 'Jo',
    text: example.replace('Slow push-in on a sunlit leaf.', `Shot ${Math.floor(i / 2)}.`).replace('They turn it into sugar', `They make sugar ${Math.ceil(i / 2)}`),
  }))));
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute('aria-current', 'page');
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const view = timeline.locator('.view');
  const zoom = () => timeline.locator('.box').evaluate((b) => new DOMMatrix(getComputedStyle(b).transform).a);
  for (const k of [2, 4, 8]) {
    await timeline.getByRole('button', { name: 'Zoom in' }).click();
    await expect.poll(zoom).toBe(k);
  }
  const inside = async (n: number) => {
    const [v, d] = [(await view.boundingBox())!, (await timeline.locator(`[data-dot="${n}"]`).boundingBox())!];
    return d.x >= v.x && d.x + d.width <= v.x + v.width && d.y >= v.y && d.y + d.height <= v.y + v.height;
  };
  expect(await inside(0)).toBe(false);
  // Focus on dot 1 (it may be out of view too), then the keyboard to dot 0.
  await timeline.locator('[data-dot="1"]').focus();
  await page.keyboard.press('Shift+Tab');
  await expect(timeline.locator('[data-dot="0"]')).toBeFocused();
  expect(await zoom()).toBe(8); // on the way too: d3-zoom's own glide would zoom out and back
  if (still) expect(await inside(0)).toBe(true);
  await expect.poll(() => inside(0)).toBe(true);
  expect(await zoom()).toBe(8);
});

// The base's ring is still carried onto another dot when zoomed in: the drawing's own place is the pointer's over k.
test('zoomed in, the base still drags onto another dot', async ({ page }) => {
  await setUp(page, '#/Episode%2003', twoLines().files);
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const mine = timeline.getByRole('button', { name: 'Version: Edited row 1' });
  const first = timeline.getByRole('button', { name: 'Version: History starts here' });
  // The wheel zooms over a dot too, round it.
  const at = (await mine.boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.wheel(0, -200);
  await expect.poll(() => timeline.locator('.box').evaluate((b) => new DOMMatrix(getComputedStyle(b).transform).a)).toBeGreaterThan(1.2);
  const [from, to] = [(await mine.boundingBox())!, (await first.boundingBox())!];
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 5 });
  const ring = (await timeline.locator('.carried').boundingBox())!;
  expect(Math.abs(ring.x + ring.width / 2 - (to.x + to.width / 2))).toBeLessThan(3);
  await page.mouse.up();
  await expect(first).toHaveAttribute('aria-current', 'true');
});

// AR-7d: with the join helper off the base drags the same, with only the ring: no note, no growing, no line.
test('with the join helper off, the base still drags onto another dot, with no signs', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('helpers-off', 'join'));
  await setUp(page, '#/Episode%2003', twoLines().files);
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const mine = timeline.getByRole('button', { name: 'Version: Edited row 1' });
  const first = timeline.getByRole('button', { name: 'Version: History starts here' });
  const [from, to] = [(await mine.boundingBox())!, (await first.boundingBox())!];
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await expect(timeline.getByText('Drag the ring to go to a save')).toHaveCount(0);
  expect(await mine.locator('.mark').evaluate((m) => m.getBoundingClientRect().width)).toBe(22);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 5 });
  await expect(timeline.locator('.carried')).toBeVisible();
  await expect(timeline.locator('svg.follow')).toHaveCount(0);
  await page.mouse.up();
  await expect(first).toHaveAttribute('aria-current', 'true');
});

test('a version’s notes show their formatting, and anything else stays text (KP-33)', async ({ page, studio }) => {
  const sent = example.replace('Slow push-in on a sunlit leaf.', 'Wide shot of a forest.');
  await studio.open(historyFiles([
    { id: 'aaaaaaa0', parents: [], text: example },
    { id: 'aaaaaaa1', parents: ['aaaaaaa0'], text: sent, more: { kind: 'review', note: 'Sent for review', message: 'Look at **row 3** <b>please</b>',
      notes: [{ id: 'n1', by: 'Ana', made: '2026-11-01T00:01:00Z', text: '*Fine* by me' }] } },
  ]));
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute('aria-current', 'page');
  const entry = versions(page).first();
  await expect(entry.locator('.message strong')).toHaveText('row 3');
  await expect(entry.locator('.message em')).toHaveText('Fine');
  await expect(entry).toContainText('Look at row 3 <b>please</b>'); // the marks drawn, a tag typed shown as typed
  await expect(entry).not.toContainText('**');
});

test('a button that can\'t be pressed looks it: Back to my newest save at the newest save (site crawl, 2026-12-18)', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').first().click();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const back = page.getByRole('button', { name: 'Back to my newest save' });
  await expect(back).toBeDisabled();
  await expect(back).toHaveCSS('opacity', '0.4');
  await expect(back).toHaveCSS('cursor', 'default');
  await expect(page.getByRole('button', { name: 'Split Off', exact: true })).toHaveCSS('opacity', '1');
});

test('leaving Write gives the preview\'s drawing context back once, with no WebGL warning (site crawl, 2026-12-18)', async ({ page }) => {
  const warned: string[] = [];
  page.on('console', (m) => /context already lost/i.test(m.text()) && warned.push(m.text()));
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').first().click();
  await expect(page.getByRole('button', { name: 'Play leaf-push-in.mp4 here' })).toBeVisible();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Split Off', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Split Off', exact: true })).toBeVisible();
  expect(warned).toEqual([]);
});
