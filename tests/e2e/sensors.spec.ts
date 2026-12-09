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
