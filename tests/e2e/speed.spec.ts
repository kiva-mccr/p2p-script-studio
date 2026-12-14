import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { setUp } from './folder';

// Playback speed (AU-15): the slider in the timeline bar's View panel (SB-24) and the typed value; every ▶ plays at it.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const files = { 'Episode 03/script.md': example };

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));

const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const slider = (page: Page) => timeline(page).getByRole('slider');
const value = (page: Page) => timeline(page).getByRole('button', { name: /^Playback speed/ });
const badge = (page: Page) => page.locator('header .play .rate');
const view = (page: Page) => timeline(page).getByRole('button', { name: /^View/ });
const openView = (page: Page) => view(page).click();
// Move the slider to a place (0 to 8), as a drag does: pointer down, input, then pointer up (left out if `held`).
const slideTo = (page: Page, place: number, held = false) =>
  slider(page).evaluate((el: HTMLInputElement, [place, held]) => {
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    el.value = String(place);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    if (!held) {
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }, [place, held] as const);

test('the slider stops at each speed, the value never changes width, and the speed is kept in this browser', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  await expect(view(page)).toHaveText('View');
  await openView(page);
  await expect(value(page)).toHaveText('1.00×');
  await expect(badge(page)).toHaveCount(0);
  const width = await value(page).evaluate((el) => el.getBoundingClientRect().width);
  await slideTo(page, 6.3); // nearest stop: 2×
  await expect(value(page)).toHaveText('2.00×');
  await expect(slider(page)).toHaveAttribute('aria-valuetext', '2.00×');
  await expect(badge(page)).toHaveText('2.00×');
  expect(await value(page).evaluate((el) => el.getBoundingClientRect().width)).toBe(width);
  await page.reload();
  await expect(view(page)).toHaveText('View · 2.00×'); // folded, the button names a speed other than 1×
  await openView(page);
  await expect(value(page)).toHaveText('2.00×');
  await expect(badge(page)).toHaveText('2.00×');
});

test("while the slider is held the top bar's badge waits, then shows the speed let go at", async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  await openView(page);
  await slideTo(page, 5, true); // 1.5×, still held
  await expect(value(page)).toHaveText('1.50×');
  await expect(badge(page)).toHaveCount(0);
  await slideTo(page, 3, true); // back through 1×
  await slideTo(page, 7); // 3×, let go
  await expect(badge(page)).toHaveText('3.00×');
});

test('a double-click on the value types a speed: Enter keeps it, Esc and a wrong one put the last back', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  await openView(page);
  await value(page).dblclick();
  const box = timeline(page).getByRole('textbox', { name: 'Playback speed' });
  await expect(box).toBeFocused();
  await box.fill('1.3');
  await box.press('Enter');
  await expect(value(page)).toHaveText('1.30×');
  await expect(badge(page)).toHaveText('1.30×');
  await value(page).dblclick();
  await box.fill('9');
  await box.press('Enter');
  await expect(value(page)).toHaveText('1.30×');
  await expect(page.getByText('Speeds go from 0.25× to 4.00×.')).toBeVisible();
  await value(page).dblclick();
  await box.fill('2');
  await box.press('Escape'); // drops what was typed; the panel stays open
  await expect(value(page)).toHaveText('1.30×');
});

test('the script plays at the speed: the time shown runs four times as fast', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('play-speed', '4'));
  await setUp(page, '#/Episode%2003', files);
  await expect(view(page)).toHaveText('View · 4.00×');
  await page.getByRole('button', { name: 'Play the script' }).click();
  const started = Date.now();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toContainText(/0:0[4-9] \//, { timeout: 5000 });
  expect(Date.now() - started).toBeLessThan(2500); // 4 s of script; at 1× it would take 4 s
});

test("a take plays at the speed (stretched, at the voice's pitch): at 2× it's over in a quarter of the time it takes at 0.5×", async ({ page }) => {
  await page.addInitScript(() => {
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
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.getByRole('button', { name: 'Record row 1 again' })).toBeVisible();
  const takeTime = async (place: number) => {
    await openView(page); // Play's click closed it
    await slideTo(page, place);
    await page.getByRole('button', { name: 'Play from row 1' }).click();
    await expect(page.locator('.row.here').getByLabel('Dialogue, row 1')).toBeVisible();
    const started = Date.now();
    await expect(page.locator('.row.here').getByLabel('Dialogue, row 2')).toBeVisible({ timeout: 10000 });
    const took = Date.now() - started;
    await page.keyboard.press('Escape'); // pauses (SB-25: no Stop)
    return took;
  };
  const slow = await takeTime(1); // 0.5×
  const fast = await takeTime(6); // 2×
  expect(fast).toBeLessThan(slow * 0.5);
});

test('dragged with the mouse, the slider sits only on its stops, never jumping between the mouse and a stop (issue #422)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  await openView(page);
  const box = (await slider(page).boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 7 + (box.width - 14) * 3 / 8, y); // on the 1× thumb
  await page.mouse.down();
  const places: number[] = [];
  for (let x = box.x + box.width * 0.37; x < box.x + box.width * 0.9; x += 3) {
    await page.mouse.move(x, y);
    places.push(await slider(page).evaluate((el: HTMLInputElement) => Number(el.value)));
  }
  await page.mouse.up();
  expect(places.filter((p) => !Number.isInteger(p))).toEqual([]);
  expect(new Set(places).size).toBeGreaterThan(3); // it moved through several stops
});

// SB-31 (Kiva's pick A, mock-up https://claude.ai/artifact/D1xFmugzG1XtM9xbbAMBM8): away from 1×, a bubble beside the
// timeline's length says how long the script takes to watch; it follows the slider, held too, and goes at 1×.
test("away from 1× a bubble beside the timeline's length says how long it takes to watch", async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const sum = timeline(page).locator('.sum'), bubble = timeline(page).locator('.watch');
  await expect(sum).toHaveText(/^\d+:\d\d$/);
  await expect(bubble).toHaveCount(0);
  // The length shown is rounded to the second, so the bubble may be off by up to half a second over the speed.
  const secs = (text: string) => text.split(':').reduce((a, n) => a * 60 + Number(n), 0);
  const at = (rate: number) => expect.poll(async () => {
    const [time, x] = ((await bubble.textContent()) ?? '').split(' at ');
    return x === `${rate.toFixed(2)}×` && Math.abs(secs(time) - secs((await sum.textContent())!) / rate) <= 0.5 / rate + 0.5;
  }).toBe(true);
  await openView(page);
  await slideTo(page, 6); // 2×
  await at(2);
  await slideTo(page, 0, true); // 0.25×, still held: the bubble follows
  await at(0.25);
  await slideTo(page, 3); // back to 1×
  await expect(bubble).toHaveCount(0);
  await slideTo(page, 8); // 4×, kept after a reload, folded too
  await page.reload();
  await at(4);
});
