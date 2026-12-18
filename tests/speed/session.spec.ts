import { writeFileSync, mkdirSync } from 'node:fs';
import { expect, test, type Page } from '../e2e/base';
import { open, ROWS } from '../e2e/long';

// The speed session (the user, 2026-12-09: "we need to be taking data for the sensor speeds to see what effect the
// code is having"): one fixed session on the made-up 240-row script with the sensors on, at full speed and with the
// processor slowed 4×, three times each. Each run's readings (name and ms only) go to speed-results/, and
// scripts/speed.ts sums them up. Run by `npm run speed` (the Speed workflow), never by `npm run e2e`.
const RATES = [1, 4];
const RUNS = 3;
const OUT = 'speed-results';
// With SPEED_MAIN_DIR (a pull request's run), main's build is served on 4174 beside this one and the two take turns
// on the same machine, so the comparison isn't thrown off by GitHub giving each run a different computer.
const SIDES = process.env.SPEED_MAIN_DIR ? ['main', 'this'] : ['this'];
const URLS: Record<string, string> = { this: 'http://localhost:4173/', main: 'http://localhost:4174/' };
type Win = { sensors: { readings(): { name: string; ms: number; at: number }[] } };

// The page frozen while the script opens and settles (AR-10d, Kiva's pick, 2026-12-10), which no sensor of its own
// covers: every freeze from "open script" starting until a second after it ends, added up, as one reading a run.
function openFreezes(readings: { name: string; ms: number; at: number }[]): { name: string; ms: number }[] {
  const open = readings.find((r) => r.name === 'open script');
  if (!open) return [];
  const end = open.at + open.ms + 1000;
  const ms = readings.filter((r) => r.name === 'freeze' && r.at >= open.at && r.at < end).reduce((sum, r) => sum + r.ms, 0);
  return [{ name: 'open: freezes', ms: Math.round(ms) }];
}

// The microphone is faked as in play.spec.ts: every take is the same 1.5 s WAV with a tone in its middle.
async function fakeMicrophone(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('sensors', 'on'); // on from the first line, so startup and the first reads count
    const wav = () => {
      const rate = 8000, n = rate * 1.5, buf = new DataView(new ArrayBuffer(44 + n * 2));
      const text = (at: number, s: string) => [...s].forEach((c, i) => buf.setUint8(at + i, c.charCodeAt(0)));
      text(0, 'RIFF'); buf.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt '); buf.setUint32(16, 16, true);
      buf.setUint16(20, 1, true); buf.setUint16(22, 1, true); buf.setUint32(24, rate, true); buf.setUint32(28, rate * 2, true);
      buf.setUint16(32, 2, true); buf.setUint16(34, 16, true); text(36, 'data'); buf.setUint32(40, n * 2, true);
      for (let i = 0.2 * rate; i < 1.3 * rate; i++) buf.setInt16(44 + i * 2, Math.round(8000 * Math.sin(i / 3)), true);
      return new Blob([buf], { type: 'audio/wav' });
    };
    (window as unknown as { studioRecord: () => Promise<{ stop: () => Promise<Blob> }> }).studioRecord = async () => ({ stop: async () => wav() });
  });
}

async function session(page: Page) {
  await open(page);
  // Takes on the first three rows, so Play has something to hear.
  for (const row of [1, 2, 3]) {
    await page.getByRole('button', { name: `Record row ${row}`, exact: true }).click();
    await page.getByRole('button', { name: `Stop recording row ${row}` }).click();
    await expect(page.getByRole('button', { name: `Record row ${row} again` })).toBeVisible();
  }
  // Type a sentence, and let it save.
  await page.getByLabel('Dialogue, row 5', { exact: true }).click();
  await page.keyboard.press('End');
  await page.keyboard.type(' And the leaf keeps the sugar for the night.', { delay: 40 });
  await page.waitForTimeout(2500);
  // Scroll to the bottom and back, a wheel turn at a time.
  await page.getByLabel('Dialogue, row 5', { exact: true }).hover();
  const atEnd = () => page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2);
  let turns = 0;
  for (; turns < 300 && !(await atEnd()); turns++) { await page.mouse.wheel(0, 800); await page.waitForTimeout(50); }
  await expect(page.getByLabel(`Dialogue, row ${ROWS}`, { exact: true })).toBeInViewport();
  // Back up until the top (KP-53): the rows above are drawn at their real heights on the way, so the same number of
  // turns can stop short, Write then keeps that place, and row 1 isn't drawn when the session comes back to it.
  const atTop = () => page.evaluate(() => scrollY === 0);
  for (let i = 0; i < 300 && !(await atTop()); i++) { await page.mouse.wheel(0, -800); await page.waitForTimeout(50); }
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeInViewport();
  // Every tab, then back to Write.
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.locator('p.cell[aria-label="Dialogue, row 1"]')).toBeVisible();
  await page.getByRole('button', { name: 'History' }).click();
  await expect(page.getByText('Reading History…')).toHaveCount(0);
  await page.getByRole('button', { name: 'Assets' }).click();
  await page.getByRole('button', { name: 'Write' }).click();
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  // Play the first rows, then pause.
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 2', { exact: true })).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Pause the script' }).click();
  // Find a word near the end, and the Settings window.
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Find and replace' }).click();
  await page.getByLabel('Find', { exact: true }).fill('chlorophyll');
  await expect(page.getByRole('search').getByRole('status')).toContainText('1');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  // Export: three formats, then back.
  await page.getByRole('button', { name: 'Export / Share' }).click();
  for (const format of ['Final Draft (.fdx)', 'Fountain (.fountain)', 'Subtitles (.srt, .vtt)']) {
    await page.getByRole('button', { name: format }).click();
    await expect(page.getByRole('button', { name: format })).toHaveAttribute('aria-pressed', 'true');
  }
  await page.getByRole('button', { name: 'Back to the script' }).click();
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  await page.waitForTimeout(1000);
}

for (const rate of RATES) {
  for (let run = 1; run <= RUNS; run++) {
    // Turn about: main first on odd runs, this first on even ones, so neither always gets the warmer machine.
    for (const side of run % 2 ? SIDES : [...SIDES].reverse()) {
      test.describe(() => {
        test.use({ baseURL: URLS[side] });
        test(`${side}: the session at ${rate}× slower, run ${run}`, async ({ page }) => {
          test.setTimeout(rate * 120_000);
          const cdp = await page.context().newCDPSession(page);
          await cdp.send('Emulation.setCPUThrottlingRate', { rate });
          await fakeMicrophone(page);
          await session(page);
          const all = await page.evaluate(() => (window as unknown as Win).sensors.readings().map((r) => ({ name: r.name, ms: r.ms, at: r.at })));
          const readings = [...all.map(({ name, ms }) => ({ name, ms })), ...openFreezes(all)];
          mkdirSync(`${OUT}/${side}`, { recursive: true });
          writeFileSync(`${OUT}/${side}/${rate}x-${run}.json`, JSON.stringify(readings));
          expect(readings.length).toBeGreaterThan(0);
        });
      });
    }
  }
}
