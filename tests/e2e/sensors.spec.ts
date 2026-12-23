import { expect, test } from './base';
import { readFile, setUp } from './folder';

// The sensors built into the code (lib/sense.ts): off unless turned on from the console, then every sensed function
// and action leaves a reading with its time, what it ran inside, what the person did and the conditions.
const SCRIPT = 'Episode 03/script.md';
const text = `---
title: How Plants Eat
status: draft
authors: [Sam]
---

# Glucose basics

## 1 <!-- id: aaaa1 -->
Dialogue:
Every leaf makes glucose.

On screen:
The word GLUCOSE fades in.

Files:
`;
type Sensors = { sensors: { on(keep?: boolean): void; readings(): { name: string; path: string; input: string; waits: boolean; data: Record<string, unknown> }[]; csv(): string; summary(): { path: string }[] } };

test('off, nothing is recorded; on, typing and saving leave readings that say what ran, after what, and never the words', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: text });
  const box = page.getByLabel('Dialogue, row 1');
  await box.click();
  await page.keyboard.type(' Quietly');
  expect(await page.evaluate(() => (window as unknown as Sensors).sensors.readings().length)).toBe(0);

  await page.evaluate(() => (window as unknown as Sensors).sensors.on());
  await page.keyboard.type(' zebra');
  await expect.poll(() => readFile(page, SCRIPT)).toContain('zebra');
  const read = await page.evaluate(() => {
    const { sensors } = window as unknown as Sensors;
    return { readings: sensors.readings(), csv: sensors.csv(), paths: sensors.summary().map((s) => s.path) };
  });
  const named = (name: string) => read.readings.filter((r) => r.name === name);
  expect(named('edited').length).toBeGreaterThan(0);
  expect(named('edited')[0]).toMatchObject({ input: expect.stringMatching(/keydown|input/), data: { blocks: 2, tab: 'write', timelineOpen: false } });
  expect(named('input to frame').length).toBeGreaterThan(0);
  expect(named('save')[0]).toMatchObject({ waits: true });
  expect(read.paths).toContain('save > writeScript');
  expect(named('writeFile').every((r) => typeof r.data.bytes === 'number' && ['md', 'json', ''].includes(r.data.file as string))).toBe(true);
  expect(read.csv.split('\n')[0]).toContain('blocks');
  expect(read.csv).not.toMatch(/zebra|glucose|Plants|Episode/i);
});

test('Settings > Speed sensors: the switch records for this page only, and Download saves the table', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: text });
  const openSettings = async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Settings' }).click();
  };
  await openSettings();
  const sw = page.getByRole('checkbox', { name: /Record how long things take/ });
  // Their own section in Help and debugging (ST-2), no longer in This computer.
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Speed sensors' }).click();
  await expect(page.locator('#settings-sensors').getByRole('checkbox', { name: /Record how long things take/ })).toBeVisible();
  await expect(page.locator('#settings-computer').getByRole('checkbox')).toHaveCount(0);
  await expect(sw).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Download' })).toHaveCount(0);
  await sw.check();
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByLabel('Dialogue, row 1').click();
  await page.keyboard.type(' zebra');

  await openSettings();
  await expect(sw).toBeChecked();
  await expect(page.getByText(/\d+ readings/)).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^speed-sensors-\d{8}T\d{4}\.csv$/);
  const csv = (await (await import('node:fs/promises')).readFile(await download.path(), 'utf8'));
  expect(csv.split('\n')[0]).toContain('path,name,at,ms,self');
  expect(csv).toContain('"edited"');
  expect(csv).not.toMatch(/zebra|glucose|Plants|Episode/i);

  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByRole('button', { name: 'Download' })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('sensors'))).toBeNull();

  // Nothing is saved: a reload turns the switch off again (the user, 2026-12-09).
  await page.reload();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await openSettings();
  await expect(sw).not.toBeChecked();

  // A flag left from before (or set by the speed readings) turns them on for one load only, and is removed.
  await page.evaluate(() => localStorage.setItem('sensors', 'on'));
  await page.reload();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('sensors'))).toBeNull();
  await openSettings();
  await expect(sw).toBeChecked();
});

test('every tab and window says how long it took to show, and file reads, folder listings and scrolling are timed', async ({ page }) => {
  const long = text + Array.from({ length: 40 }, (_, i) => `\n## ${i + 2} <!-- id: row${i} -->\nDialogue:\nA leaf, again.\n\nOn screen:\n\nFiles:\n`).join('');
  await setUp(page, '#/Episode%2003', { [SCRIPT]: long });
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  await page.evaluate(() => (window as unknown as Sensors).sensors.on());
  // Each tab shown before the next click: "Reading History…" isn't there yet just after the click either, and a click
  // on Assets in the same moment left History never drawn, so it had no reading (failed twice in CI, 2026-12-09).
  const tab = async (name: string) => {
    const button = page.getByRole('navigation', { name: 'Mode' }).getByRole('button', { name });
    await button.click();
    await expect(button).toHaveAttribute('aria-current', 'page');
  };
  await tab('History');
  await expect(page.getByText('Reading History…')).toHaveCount(0);
  await tab('Assets');
  await tab('Write');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByLabel('Dialogue, row 1', { exact: true }).hover();
  await page.mouse.wheel(0, 600);
  const named = async (name: string) => (await page.evaluate(() => (window as unknown as Sensors).sensors.readings())).filter((r) => r.name === name);
  for (const name of ['tab: History', 'tab: Assets', 'tab: Write', 'window: Settings', 'readFile', 'listFolder', 'scroll frame']) {
    await expect.poll(async () => (await named(name)).length, name).toBeGreaterThan(0);
  }
  expect((await named('tab: History'))[0]).toMatchObject({ input: 'click', waits: true, data: { tab: expect.any(String) } });
  expect((await named('readFile')).every((r) => (r.data.failed || typeof r.data.bytes === 'number') && /^[a-z0-9]*$/.test(r.data.file as string))).toBe(true);
  expect((await named('listFolder')).every((r) => r.data.failed || typeof r.data.entries === 'number')).toBe(true);
  const csv = await page.evaluate(() => (window as unknown as Sensors).sensors.csv());
  expect(csv).not.toMatch(/glucose|Plants|Episode/i);
});

test('a wiki page, its calculator, the side panel and Feedback\'s picture each say how long they took (AR-10)', async ({ page }) => {
  await page.context().route('https://github.com/**', (r) => r.fulfill({ body: 'GitHub' }));
  const calc = '<!doctype html><html><body><output>1 min</output></body></html>';
  await setUp(page, '#/Episode%2003', { [SCRIPT]: text, 'wiki/Style guide.md': '# Style guide\n\n![[time.html]]\n', 'wiki/assets/time.html': calc });
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  await page.evaluate(() => (window as unknown as Sensors).sensors.on());
  await page.getByRole('button', { name: 'Open the wiki' }).click();
  await page.getByRole('complementary', { name: 'Wiki' }).getByRole('button', { name: /^Style guide/ }).click();
  await page.getByRole('button', { name: 'Help and version' }).click();
  await page.getByRole('menuitem', { name: 'Feedback…' }).click();
  await page.getByLabel('Dialogue, row 1', { exact: true }).click();
  await expect(page.getByRole('region', { name: 'Feedback' }).getByRole('img', { name: 'The part, outlined' })).toBeVisible();
  const named = async (name: string) => (await page.evaluate(() => (window as unknown as Sensors).sensors.readings())).filter((r) => r.name === name);
  for (const name of ['panel: side', 'wiki: page', 'wiki: calculator', 'feedback: picture']) {
    await expect.poll(async () => (await named(name)).length, name).toBeGreaterThan(0);
  }
  expect((await named('feedback: picture')).map((r) => r.data.covered).sort()).toEqual([false, true]);
});
