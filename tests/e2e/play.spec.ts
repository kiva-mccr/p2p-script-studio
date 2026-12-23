import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { setUp } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');

// The microphone is faked as in voice.spec.ts: a take is a real WAV of 1.5 s with a tone in its middle, so the
// crop finds about a second to play. (All silence played for as long as the quick test "recorded", a tenth of a
// second, over before a busy machine's test saw the row playing.) Rows with no take are read fast (the
// teleprompter's speed), so the test doesn't wait long.
async function openWithTakes(page: Page, taken: number[], extra: Record<string, string> = {}) {
  await page.addInitScript(() => {
    localStorage.setItem('prompter-speed', '400');
    const wav = () => {
      const rate = 8000, n = rate * 1.5, buf = new DataView(new ArrayBuffer(44 + n * 2));
      const text = (at: number, s: string) => [...s].forEach((c, i) => buf.setUint8(at + i, c.charCodeAt(0)));
      text(0, 'RIFF'); buf.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt '); buf.setUint32(16, 16, true);
      buf.setUint16(20, 1, true); buf.setUint16(22, 1, true); buf.setUint32(24, rate, true); buf.setUint32(28, rate * 2, true);
      buf.setUint16(32, 2, true); buf.setUint16(34, 16, true); text(36, 'data'); buf.setUint32(40, n * 2, true);
      for (let i = 0.2 * rate; i < 1.3 * rate; i++) buf.setInt16(44 + i * 2, Math.round(8000 * Math.sin(i / 3)), true);
      return new Blob([buf], { type: 'audio/wav' });
    };
    (window as unknown as { studioRecord: () => Promise<{ stop: () => Promise<Blob> }> }).studioRecord = async () => ({
      stop: async () => wav(),
    });
  });
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example, ...extra });
  for (const row of taken) {
    await page.getByRole('button', { name: `Record row ${row}`, exact: true }).click();
    await page.getByRole('button', { name: `Stop recording row ${row}` }).click();
    await expect(page.getByRole('button', { name: `Record row ${row} again` })).toBeVisible();
  }
}

const playing = (page: Page) => page.locator('.row.here');

test('pressing Play lets go of the comment being read, so only the playing row is lit (#186)', async ({ page }) => {
  const row4 = example.match(/## 4 <!-- id: (\w+) -->/)![1];
  const ben = { v: 1, id: 'ben00001', kind: 'comment', who: 'Ben', when: '2026-11-10T09:02:00Z', row: row4, field: 'dialogue', quote: '', text: 'Say where the oxygen goes too.' };
  await openWithTakes(page, [1], { 'Episode 03/.studio/comments/20261110T090200Z_ben00001.json': JSON.stringify(ben) });
  await page.getByRole('button', { name: '1 open comment on row 4' }).click();
  await expect(page.locator('.row.talking').getByLabel('Dialogue, row 4')).toBeVisible();
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(playing(page).getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(page.locator('.row.talking')).toHaveCount(0);
  await expect(page.locator('.row.here, .row.lit, .row.talking')).toHaveCount(1);
});

test('Play goes through the rows in order: a take is heard, a row with none waits its read time', async ({ page }) => {
  await openWithTakes(page, [1, 3]);
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(playing(page).getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toHaveText(/^\s*0:0\d \/ 0:\d\d\s*$/);
  await expect(page.getByRole('button', { name: 'Pause row 1' })).toBeVisible();
  await expect(playing(page).getByLabel('Dialogue, row 2')).toBeVisible();
  await expect(playing(page).getByRole('status')).toContainText('No take yet · waiting its read time, 0:0');
  await expect(playing(page).getByLabel('Dialogue, row 3')).toBeVisible({ timeout: 10000 });
  await expect(playing(page).getByLabel('Dialogue, row 5')).toBeVisible({ timeout: 15000 });
  // The end of the last row stops it.
  await expect(page.getByRole('button', { name: 'Play the script' })).toBeVisible({ timeout: 10000 });
  await expect(playing(page)).toHaveCount(0);
});

test('pause and carry on, play from a row; Esc pauses, and there is no Stop (SB-25)', async ({ page }) => {
  await openWithTakes(page, [1]);
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  await expect(playing(page).getByLabel('Dialogue, row 2')).toBeVisible();
  await page.getByRole('button', { name: 'Pause the script' }).click();
  const paused = page.getByRole('button', { name: 'Carry on playing the script' });
  const time = await paused.textContent();
  await page.waitForTimeout(600); // a window: paused, the clock stands
  await expect(paused).toHaveText(time!);
  await paused.click();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
  await expect(playing(page)).toHaveCount(1); // paused where it was
  await expect(page.getByRole('button', { name: 'Stop playing' })).toHaveCount(0);
});

test('Space pauses and Esc pauses, but not while typing', async ({ page }) => {
  await openWithTakes(page, [1]);
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  await page.getByLabel('Dialogue, row 4').click();
  await page.keyboard.type(' ');
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible(); // typed, not paused
  // Leave the text field (not by clicking main's corner: the sticky bar covers it while the page follows the rows).
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press(' ');
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
  await page.keyboard.press(' ');
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
});

test('Play is offered in Write and Review before any take (SB-22); recording stops it', async ({ page }) => {
  await openWithTakes(page, []);
  await expect(page.getByRole('button', { name: 'Play the script' })).toBeVisible();
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  await expect(playing(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  await expect(playing(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Record row 3', exact: true }).click();
  await expect(playing(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Stop recording row 3' }).click();
  await page.getByRole('button', { name: 'Assets' }).click();
  await expect(page.getByRole('button', { name: 'Play the script' })).toHaveCount(0);
});

test('the page follows the row being played, and the top bar stays in view', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await openWithTakes(page, [1]);
  await page.getByRole('button', { name: 'Play from row 5' }).click();
  await expect(playing(page).getByLabel('Dialogue, row 5')).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeInViewport();
});

test('a row number turns into ▶ under the mouse, and shows ❚❚ while its row plays (AU-7)', async ({ page }) => {
  await openWithTakes(page, [1]);
  const from = page.getByRole('button', { name: 'Play from row 3' });
  await expect(from.locator('.n')).toBeVisible();
  await expect(from.locator('.go')).toBeHidden();
  await page.getByLabel('Dialogue, row 3').hover(); // anywhere on the row, not only the number
  await expect(from.locator('.go')).toBeVisible();
  await expect(from.locator('.n')).toBeHidden();
  await from.click();
  await expect(playing(page).getByLabel('Dialogue, row 3')).toBeVisible();
  const pause = page.getByRole('button', { name: 'Pause at row 3' });
  await pause.click();
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
  // Paused on its row, its number carries on (AU-13), shown without the mouse on it.
  const carry = page.getByRole('button', { name: 'Carry on at row 3' });
  await expect(carry.locator('.go')).toBeVisible();
  await carry.click();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await expect(playing(page).getByLabel('Dialogue, row 3')).toBeVisible();
});

test('Review plays the takes without the recording tools (AU-9)', async ({ page }) => {
  await openWithTakes(page, [1]);
  await page.getByRole('button', { name: /^Review/ }).click();
  const row1 = page.locator('.row').filter({ has: page.getByLabel('Dialogue, row 1') });
  await expect(row1.locator('.take .about')).toContainText(/\d+ wpm · Sam, \w{3} \d+/);
  // Only listening: no mic, no deleting the take, no rows of other takes.
  await expect(page.getByRole('button', { name: /^Record row/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Delete the take/ })).toHaveCount(0);
  await expect(page.locator('.take')).toHaveCount(1);
  // A take alone.
  await page.getByRole('button', { name: 'Play row 1' }).click();
  await expect(page.getByRole('button', { name: 'Pause row 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play row 1' })).toBeVisible({ timeout: 5000 });
  // Play the script from a row: the row is tinted, a row with no take waits its read time.
  const from = page.getByRole('button', { name: 'Play from row 2' });
  await expect(from.locator('.go')).toBeHidden();
  await page.getByLabel('Dialogue, row 2').hover();
  await expect(from.locator('.go')).toBeVisible();
  await from.click();
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 2')).toBeVisible();
  await expect(page.locator('.row.here').getByRole('status')).toContainText('No take yet · waiting its read time, 0:0');
  await expect(page.getByRole('button', { name: 'Pause at row 2' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause the script' }).click();
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 2')).toBeVisible(); // paused there
  // Row 1's number plays from it, where the take is.
  await page.getByRole('button', { name: 'Play from row 1' }).click();
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause row 1' })).toBeVisible();
});

test('an outdated take shows Outdated in Review, with no × to hide it (AU-9)', async ({ page }) => {
  await openWithTakes(page, [1]);
  await page.getByLabel('Dialogue, row 1').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Changed.');
  await expect(page.locator('.old')).toContainText('Outdated');
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.locator('.old')).toHaveText('Outdated');
  await expect(page.getByRole('button', { name: /hide Outdated/ })).toHaveCount(0);
});

test('scrolling yourself while it plays stops the page following; Back to row goes back (UX-12)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await openWithTakes(page, [1]); // row 5 has no take: it waits its read time, a few seconds (row 3, before RM-1's shorter rows, was in view at the top)
  await page.getByRole('button', { name: 'Play from row 5' }).click();
  await expect(playing(page).getByLabel('Dialogue, row 5')).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300); // followed
  await page.getByRole('button', { name: 'Pause the script' }).click(); // paused, so the test isn't racing the take
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, -5000); // you scroll back to the top
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.getByRole('button', { name: 'Carry on playing the script' }).click();
  await expect(page.getByRole('button', { name: 'Back to row 5' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause the script' }).click();
  expect(await page.evaluate(() => scrollY)).toBe(0); // the page stayed where you are
  await page.getByRole('button', { name: 'Back to row 5' }).click();
  await expect(playing(page).getByLabel('Dialogue, row 5')).toBeInViewport();
  await expect(page.getByRole('button', { name: /Back to row/ })).toHaveCount(0);
});

// #210 (with #226, board 85): playing in Review, the comments have their own sort (Line unless changed while playing)
// and follow the row being played, its cards lit; stopped, the list goes back to the sort it had.
test('playing in Review, the comments follow the row in Line order, then go back', async ({ page }) => {
  const ids = [...example.matchAll(/## \d+ <!-- id: (\w+) -->/g)].map((m) => m[1]);
  const notes: Record<string, string> = {};
  ids.forEach((row, r) => [0, 1, 2].forEach((k) => {
    const id = `ben${r}${k}0000`.slice(0, 8), when = `2026-11-10T09:${String(50 - r * 3 - k).padStart(2, '0')}:00Z`;
    notes[`Episode 03/.studio/comments/${when.replace(/[-:]/g, '')}_${id}.json`] = JSON.stringify(
      { v: 1, id, kind: 'comment', who: 'Ben', when, row, field: 'dialogue', quote: '', text: `Row ${r + 1}, note ${k + 1}: ${'a longer thought about this line, '.repeat(4)}` });
  }));
  await openWithTakes(page, [1], notes);
  await page.getByRole('button', { name: /^Review/ }).click();
  const comments = page.getByRole('complementary', { name: 'Comments' });
  const sort = comments.getByRole('group', { name: 'Sort comments' });
  await sort.getByRole('button', { name: 'Time' }).click();
  await page.getByLabel('Dialogue, row 5').hover();
  await page.getByRole('button', { name: 'Play from row 5' }).click();
  // Line order while playing; row 5's cards lit and brought into view in the list.
  await expect(sort.getByRole('button', { name: 'Line' })).toHaveAttribute('aria-pressed', 'true');
  await expect(comments.locator('.slot.now')).toHaveCount(3);
  await expect(comments.locator('.slot.now').first()).toContainText('Row 5, note 1');
  await expect(comments.locator('.slot.now').first()).toBeInViewport();
  await expect(comments.locator('.slot').first()).not.toBeInViewport();
  // Stopped: Time again, nothing lit.
  await page.keyboard.press('Escape');
  await expect(sort.getByRole('button', { name: 'Time' })).toHaveAttribute('aria-pressed', 'true');
  await expect(comments.locator('.slot.now')).toHaveCount(0);
  expect(await page.evaluate(() => [localStorage.getItem('comment-sort'), localStorage.getItem('comment-sort-playing')])).toEqual(['time', null]);
});

// AU-13 (one player): a take's ▶ plays that take alone through the script's player, shown in the top bar; at its
// end it waits paused, and carrying on goes to the next row.
test("a take's ▶ plays just that row through the one player, then waits (AU-13)", async ({ page }) => {
  await openWithTakes(page, [1]);
  await page.getByRole('button', { name: 'Play row 1' }).click();
  const top = page.getByRole('button', { name: 'Pause the script' });
  await expect(top).toContainText('Row 1 only');
  await expect(playing(page).getByLabel('Dialogue, row 1')).toBeVisible();
  // The end of the take: paused there, still on row 1.
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible({ timeout: 5000 });
  await expect(playing(page).getByLabel('Dialogue, row 1')).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press(' ');
  await expect(playing(page).getByLabel('Dialogue, row 2')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause the script' })).not.toContainText('only');
  await page.keyboard.press('Escape');
});

test('Space starts playing from the top when stopped (AU-13)', async ({ page }) => {
  await openWithTakes(page, [1]);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press(' ');
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await expect(playing(page).getByLabel('Dialogue, row 1')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
});

// AU-13: a click on a line (not in its text) puts the playhead there: stopped or paused it waits there, playing it
// plays on from that line's start. Clicking into the text to type doesn't move it.
test('a click on a line moves the playhead there, playing or not (AU-13)', async ({ page }) => {
  await openWithTakes(page, [1]);
  const line = (n: number) => page.locator('.row').filter({ has: page.getByLabel(`Dialogue, row ${n}`) });
  await line(3).click({ position: { x: 4, y: 4 } });
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
  await expect(playing(page).getByLabel('Dialogue, row 3')).toBeVisible();
  await page.getByRole('button', { name: 'Carry on playing the script' }).click();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await line(4).click({ position: { x: 4, y: 4 } });
  await expect(playing(page).getByLabel('Dialogue, row 4')).toBeVisible();
  await page.getByRole('button', { name: 'Pause the script' }).click(); // it was still playing
  await page.getByLabel('Dialogue, row 2').click();
  await expect(playing(page).getByLabel('Dialogue, row 4')).toBeVisible(); // typing there doesn't move it
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press('Escape');
});

test('with the sensors on, Play records each take starting, the gap from row to row and how far a take drifts', async ({ page }) => {
  await openWithTakes(page, [1, 3]);
  type Read = { name: string; ms: number; data: Record<string, unknown> };
  await page.evaluate(() => (window as unknown as { sensors: { on(): void } }).sensors.on());
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(playing(page).getByLabel('Dialogue, row 4')).toBeVisible({ timeout: 15000 });
  const readings = await page.evaluate(() => (window as unknown as { sensors: { readings(): Read[] } }).sensors.readings());
  const named = (name: string) => readings.filter((r) => r.name === name);
  expect(named('play: take').length).toBeGreaterThanOrEqual(2);
  expect(named('play: row gap').length).toBeGreaterThanOrEqual(3);
  expect(named('play: drift').length).toBeGreaterThan(0);
  expect(named('play: drift').every((r) => typeof r.data.drift === 'number' && r.ms === Math.abs(r.data.drift as number))).toBe(true);
});

test('a row set longer than its take plays on in silence after it; set shorter, the take is cut (SB-30)', async ({ page }) => {
  const longer = example.replace('Timeline: clip runs', 'Timeline: clip runs, lasts 4 s');
  // Row 1's take is about a second; set by hand to 4 s, row 1 is still playing well after the take has ended.
  await openWithTakes(page, [1], { 'Episode 03/script.md': longer });
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(playing(page).getByLabel('Dialogue, row 1')).toBeVisible();
  const started = Date.now();
  await page.waitForTimeout(2500); // past the take's end: the time itself is what is tested
  await expect(playing(page).getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(playing(page).getByLabel('Dialogue, row 2')).toBeVisible({ timeout: 10000 });
  expect(Date.now() - started).toBeGreaterThan(3000);
});

test('a row set shorter than its take moves on at its length, the rest of the take unheard (SB-30)', async ({ page }) => {
  // Row 1 at a fifth of a second: without the cut, its take of about a second would keep it playing.
  await openWithTakes(page, [1], { 'Episode 03/script.md': example.replace('Timeline: clip runs', 'Timeline: clip runs, lasts 0.2 s') });
  // The clock is read in the page the moment row 2 becomes the playing row: read from the test after the wait for
  // it, a loaded runner had moved on to 0:01 by then (seen twice on PR 793's CI).
  const atRow2 = page.evaluate(
    () =>
      new Promise<string>((done) => {
        const look = () => {
          if (!document.querySelector('.row.here [aria-label="Dialogue, row 2"]')) return false;
          done(document.querySelector('[aria-label="Pause the script"]')?.textContent ?? '');
          return true;
        };
        const watch = new MutationObserver(() => look() && watch.disconnect());
        watch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
      }),
  );
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(playing(page).getByLabel('Dialogue, row 2')).toBeVisible({ timeout: 10000 });
  expect(await atRow2).toMatch(/^\s*0:00 \//);
});
