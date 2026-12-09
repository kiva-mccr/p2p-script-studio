import { expect, test } from './base';
import { colourAt, readFile, setUp, webm } from './folder';

// AS-5 (mock-up agreed by the user): ✎ Edit on a video's tile opens a window to cut it, change its speed, mute it,
// play it backwards and crop it (a rectangle, or four corners flattened). The edit is written on the file's line in
// script.md; the file itself is never changed.

const SCRIPT = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nLook at this.\n\nFiles:\n- assets/clip.webm\n';

test('a video is cut, sped up, muted, reversed and flattened, kept on its line, and reset', async ({ page }) => {
  const clip = await webm(page, 3000);
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT, 'Clip/assets/clip.webm': clip });

  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
  await expect(window).toBeVisible();
  // Feedback's Cover (AP-65) hides the file's name, the window's only words from the script (the example's .mp4 has no
  // preview in test Chromium, so cover.spec can't reach this window).
  await expect(window.locator('[data-hide]')).toHaveText(['clip.webm']);
  await expect(window.getByText(/ of [23]\.\d s ·/)).toBeVisible({ timeout: 10000 }); // the file's length, once read

  // The cut, typed; a time past the end is refused in the page.
  await window.getByLabel('Cut from').fill('0:01');
  await window.getByLabel('Cut from').press('Enter');
  await window.getByLabel('Cut to').fill('0:09');
  await window.getByLabel('Cut to').press('Enter');
  await expect(page.getByText(/“0:09” isn't a time in this video/)).toBeVisible();
  await window.getByLabel('Cut to').fill('0:02.5');
  await window.getByLabel('Cut to').press('Enter');
  await expect(window.getByText('1.5 s of')).toBeVisible();

  // Speed, typed as on the timeline's slider; sound, direction and crop.
  await window.getByRole('button', { name: /^Clip speed 1/ }).dblclick();
  await window.getByRole('textbox', { name: 'Clip speed' }).fill('2');
  await window.getByRole('textbox', { name: 'Clip speed' }).press('Enter');
  await window.getByRole('button', { name: 'Muted' }).click();
  await window.getByRole('button', { name: 'Reverse' }).click();
  await window.getByRole('button', { name: 'Flatten' }).click();
  await expect(window.getByRole('button', { name: /Crop’s .* corner/ })).toHaveCount(4);
  // A corner moved with the keys: 1% a press; the magnifier shows while it is placed.
  await window.getByRole('button', { name: 'Crop’s top left corner' }).press('ArrowRight');
  await expect(window.locator('canvas.lens')).toBeVisible();
  // A rectangle remembers its place while the window is open; Flatten comes back as it was left.
  await window.getByRole('button', { name: 'Rectangle' }).click();
  await window.getByRole('button', { name: 'Flatten' }).click();
  // Zoom: + and − around 100%.
  await window.getByRole('button', { name: 'Zoom in' }).click();
  await expect(window.getByRole('group', { name: 'Zoom' })).toContainText('150%');
  await window.getByRole('button', { name: 'Zoom out' }).click();
  await expect(window.getByRole('group', { name: 'Zoom' })).toContainText('100%');
  await expect(window.getByRole('status')).toContainText('On the timeline: 0.8 sThe whole video is');

  // Result shows the picture flattened (drawn through the crop's transform); Whole frame the crop on the picture.
  await window.getByRole('button', { name: 'Result' }).click();
  await expect.poll(() => window.getByLabel('clip.webm, as edited').evaluate((v: HTMLVideoElement) => v.style.transform)).toMatch(/^matrix3d/);
  await expect(window.getByRole('button', { name: /Crop’s .* corner/ })).toHaveCount(0);
  await window.getByRole('button', { name: 'Whole frame' }).click();

  // Played in place, backwards from the cut's end: the playhead turns red and moves, a dotted line where it began;
  // Pause brings it back.
  await window.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(window.locator('.film .head.moving')).toBeVisible();
  await expect(window.locator('.film .began')).toBeVisible();
  await expect(window.getByText(/playing the cut round and round · Pause goes back to 0:02\.5/)).toBeVisible();
  await window.getByRole('button', { name: 'Pause' }).click();
  await expect(window.locator('.film .head.moving')).toHaveCount(0);

  await window.getByRole('button', { name: 'Done' }).click();
  await expect(window).toBeHidden();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 })
    .toContain('- assets/clip.webm (edit: 0:01 to 0:02.5, 2×, muted, reversed, flatten 11% 10% 90% 10% 90% 90% 10% 90%)');

  // The tile says how it's edited.
  for (const badge of ['✂ 0:01–0:02.5', '2×', 'muted', 'reversed', 'flattened']) await expect(tile.locator('.badges')).toContainText(badge);
  await expect(tile.getByRole('button', { name: 'Play clip.webm here, as edited' })).toBeVisible();

  // Opened again it shows the edit; Reset and Esc take it all off the line.
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  await expect(window.getByLabel('Cut from')).toHaveValue('0:01');
  await expect(window.getByRole('button', { name: 'Flatten' })).toHaveAttribute('aria-pressed', 'true');
  await window.getByRole('button', { name: 'Reset to the whole video' }).click();
  await page.keyboard.press('Escape');
  await expect(window).toBeHidden();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toContain('- assets/clip.webm\n');
  await expect(tile.locator('.badges')).toHaveCount(0);
});

test('a rectangle crop snaps to half the picture while dragged, and the magnifier shows a corner close up', async ({ page }) => {
  const clip = await webm(page, 1000);
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT, 'Clip/assets/clip.webm': clip });
  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
  await expect(window.getByText(/ of \d\.\d s ·/)).toBeVisible({ timeout: 10000 });
  await window.getByRole('button', { name: 'Rectangle' }).click();
  // The bottom right corner dragged to just short of the picture's middle: the box snaps to half its width and height.
  const box = (await window.locator('svg.crop').boundingBox())!;
  const corner = window.getByRole('button', { name: 'Crop’s bottom right corner' });
  const at = (await corner.boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.595, box.y + box.height * 0.595, { steps: 5 });
  await expect(window.locator('canvas.lens')).toBeVisible();
  await expect(window.locator('.tag')).toHaveText('½ width · ½ height');
  // Guides while dragging: where the corner can snap, the half sizes (blue, from the fixed corner) lit.
  await expect(window.locator('.guides line.size.lit')).toHaveCount(2);
  await page.mouse.up();
  await expect(window.locator('.guides')).toHaveCount(0);
  await expect(window.locator('canvas.lens')).toHaveCount(0);
  await window.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toContain('(edit: crop 10% 10% 50% 50%)');
});

test('round 2: plays in place, round the cut, with every control live; keys; no scroll bars at 100%', async ({ page }) => {
  const clip = await webm(page, 3000);
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT, 'Clip/assets/clip.webm': clip });
  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
  await expect(window.getByText(/ of \d\.\d s ·/)).toBeVisible({ timeout: 10000 });
  const video = window.locator('.frame video');
  const now = () => video.evaluate((v: HTMLVideoElement) => v.currentTime);

  // I and O set the cut at the playhead; → steps a frame.
  await window.locator('.film').click({ position: { x: 5, y: 10 } });
  await page.keyboard.press('i');
  await page.keyboard.press('ArrowRight');
  await expect.poll(now).toBeGreaterThan(0);
  const film = (await window.locator('.film').boundingBox())!;
  await window.locator('.film').click({ position: { x: film.width * 0.6, y: 10 } });
  await page.keyboard.press('o');
  await expect(window.getByLabel('Cut to')).not.toHaveValue(/0:03/);

  // A rectangle dragged right to the picture's edge makes no scroll bars at 100%.
  await window.getByRole('button', { name: 'Rectangle' }).click();
  const box = (await window.locator('svg.crop').boundingBox())!;
  const corner = (await window.getByRole('button', { name: 'Crop’s bottom right corner' }).boundingBox())!;
  await page.mouse.move(corner.x + corner.width / 2, corner.y + corner.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width + 30, box.y + box.height + 30, { steps: 4 });
  await page.mouse.up();
  const view = window.locator('.view');
  expect(await view.evaluate((v) => [v.scrollWidth > v.clientWidth, v.scrollHeight > v.clientHeight])).toEqual([false, false]);

  // Space plays from the playhead; the speed changes while it plays; it goes round the cut; Space pauses and the
  // playhead comes back to where it started.
  await window.locator('.film').click({ position: { x: film.width * 0.3, y: 10 } });
  const began = await now();
  await page.keyboard.press(' ');
  await expect(window.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused && v.playbackRate)).toBe(1);
  await window.getByRole('button', { name: /^Clip speed 1/ }).dblclick();
  await window.getByRole('textbox', { name: 'Clip speed' }).fill('4');
  await window.getByRole('textbox', { name: 'Clip speed' }).press('Enter');
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.playbackRate)).toBe(4);
  await expect(window.getByRole('button', { name: 'Pause' })).toBeVisible(); // still playing
  // Round the cut: it comes back near the start (0 to about 1.8 s) without stopping.
  await expect.poll(now, { timeout: 8000 }).toBeLessThan(began);
  await expect(window.getByRole('button', { name: 'Pause' })).toBeVisible();
  await window.locator('h2').click();
  await page.keyboard.press(' ');
  await expect(window.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect.poll(now).toBeCloseTo(began, 1);
});

test('the whole cut slides along the video, its length kept, by dragging the box or with the arrows', async ({ page }) => {
  // Kiva, 2026-12-08 (mock-up agreed, pick A): grab the yellow box anywhere; a click that doesn't move stays a click.
  const clip = await webm(page, 3000);
  await setUp(page, '#/Clip', {
    'Clip/script.md': SCRIPT.replace('assets/clip.webm', 'assets/clip.webm (edit: 0:00.5 to 0:01.5)'),
    'Clip/assets/clip.webm': clip,
  });
  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
  await expect(window.getByText(/ of \d\.\d s ·/)).toBeVisible({ timeout: 10000 });
  const raw = Number((await window.getByText(/ of \d\.\d s ·/).textContent())!.match(/of (\d\.\d) s/)![1]);
  const film = (await window.locator('.film').boundingBox())!;
  const cut = window.getByRole('slider', { name: /^The cut/ });
  const box = (await cut.boundingBox())!;
  const secs = async (name: string) => {
    const [m, s] = (await window.getByLabel(name).inputValue()).split(':').map(Number);
    return m * 60 + s;
  };

  // A click inside the box only moves the playhead.
  await cut.click({ position: { x: box.width * 0.75, y: 10 } });
  await expect(window.getByLabel('Cut from')).toHaveValue('0:00.5');
  await expect(window.getByLabel('Cut to')).toHaveValue('0:01.5');

  // Dragged a third of the strip to the right: a third of the video later, the same length; the tag reads both ends.
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + film.width / 3, y, { steps: 6 });
  await expect(window.locator('.tag')).toHaveText(/^0:0\d(\.\d+)? to 0:0\d(\.\d+)?$/);
  await page.mouse.up();
  const from = await secs('Cut from');
  expect(from).toBeCloseTo(0.5 + raw / 3, 0);
  expect((await secs('Cut to')) - from).toBeCloseTo(1, 1);
  await expect(window.locator('.tag')).not.toHaveText(/ to /);

  // Dragged past the end it stops there, still a second long.
  const moved = (await cut.boundingBox())!;
  await page.mouse.move(moved.x + moved.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(film.x + film.width + 100, y, { steps: 6 });
  await page.mouse.up();
  const end = await secs('Cut to');
  expect(Math.abs(end - raw)).toBeLessThan(0.1); // the length shown is rounded to a tenth
  expect(await secs('Cut from')).toBeCloseTo(end - 1, 1);

  // ← slides it 0.1 s, Shift+← a second; the arrows don't step the playhead's frame meanwhile.
  await cut.focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  expect(await secs('Cut from')).toBeCloseTo(end - 2.1, 1);
  expect(await secs('Cut to')).toBeCloseTo(end - 1.1, 1);

  // Kept on its line as a cut of the same length.
  await window.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toMatch(/- assets\/clip\.webm \(edit: 0:0\d\.\d+ to 0:0\d\.\d+\)/);
  const line = (await readFile(page, 'Clip/script.md')).match(/edit: 0:(\S+) to 0:(\S+)\)/)!;
  expect(Number(line[2]) - Number(line[1])).toBeCloseTo(1, 1);
});

test('the timeline plays an edited video as edited', async ({ page }) => {
  const clip = await webm(page, 3000);
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Clip', {
    // (The cut runs nearly 2 s: with 1 s the clip had ended, paused, before a loaded machine got to look at it.)
    'Clip/script.md': SCRIPT.replace('assets/clip.webm', 'assets/clip.webm (edit: 0:01 to 0:02.9, crop 10% 10% 50% 50%)'),
    'Clip/assets/clip.webm': clip,
  });
  await page.getByRole('button', { name: 'Play the script' }).click();
  const shown = page.locator('.cut video');
  await expect(shown).toBeAttached({ timeout: 10000 });
  // Cropped: drawn larger than its box and moved, starting at the cut's start.
  await expect.poll(() => shown.evaluate((v: HTMLVideoElement) => v.style.transform)).toMatch(/^matrix3d/);
  await expect.poll(() => shown.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThanOrEqual(0.9);
  // The muted preview playing doesn't pause the script (one sound at a time is for sounds; Kiva, 2026-12-08).
  await expect.poll(() => shown.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false);
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
});

// PB-11: the timeline's preview draws a video on its canvas as the edit crops it. A clip red on the left and blue on
// the right: whole, both show; cropped to its right half, all blue; flattened from its left half, all red (a half is
// narrower than the screen, so the colours are read either side of the middle).
test("the timeline's preview draws a video whole, cropped and flattened", async ({ page }) => {
  const clip = await webm(page, 1500, true);
  const row = (n: number, edit: string) => `## ${n} <!-- id: r${n} -->\nDialogue:\nLook at this one for a moment or two.\n\nFiles:\n- assets/clip.webm${edit}\n`;
  const script = `# Clip\n\n${row(1, '')}\n${row(2, ' (edit: crop 50% 0% 50% 100%)')}\n${row(3, ' (edit: flatten 0% 0% 50% 0% 50% 100% 0% 100%)')}`;
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Clip', { 'Clip/script.md': script, 'Clip/assets/clip.webm': clip });
  const t = page.getByRole('region', { name: 'Timeline' });
  const screen = t.locator('.preview .screen');
  const sides = async () => (await colourAt(page, screen, [[0.4, 0.6], [0.6, 0.6]])).map(([r, , b]) => (r > 150 && b < 80 ? 'red' : b > 150 && r < 80 ? 'blue' : 'other'));
  for (const [n, want] of [[1, ['red', 'blue']], [2, ['blue', 'blue']], [3, ['red', 'red']]] as const) {
    await t.getByRole('button', { name: new RegExp(`^Row ${n} · `) }).click();
    await expect(t.getByRole('img', { name: `Preview: Row ${n}` })).toBeVisible();
    await expect.poll(sides, { timeout: 10000 }).toEqual(want).catch(async (e) => {
      console.log('DIAG', n, JSON.stringify(await colourAt(page, screen, [[0.4, 0.6], [0.6, 0.6], [0.5, 0.5]])), await t.locator('.preview .shots').evaluate((el) => JSON.stringify([...el.querySelectorAll('.layer')].map((l) => [l.getAttribute('data-ready'), (l as HTMLElement).style.zIndex, l.querySelector('.cut')?.getAttribute('data-drawn'), (l.querySelector('video') as HTMLVideoElement | null)?.readyState, (l.querySelector('video') as HTMLVideoElement | null)?.currentTime, (l.querySelector('video') as HTMLVideoElement | null)?.seeking])) + (el.querySelector('canvas') as HTMLElement)?.dataset.mix));
      await page.screenshot({ path: `/tmp/scratch/diag${n}.png` });
      throw e;
    });
  }
});

test('the video export plays an edited clip flattened, backwards and at its speed', async ({ page }) => {
  test.setTimeout(90_000);
  const clip = await webm(page, 3000);
  await setUp(page, '#/Clip', {
    'Clip/script.md': SCRIPT.replace('assets/clip.webm', 'assets/clip.webm (edit: 0:00.5 to 0:02.5, 0.5×, reversed, flatten 10% 10% 90% 5% 95% 95% 5% 90%)'),
    'Clip/assets/clip.webm': clip,
  });
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  await page.getByLabel('720p').check();
  const text = await page.getByRole('region', { name: 'Preview' }).locator('.caption').first().textContent();
  const [m, s] = text!.match(/· (\d+):(\d\d) ·/)!.slice(1).map(Number);
  expect(m * 60 + s).toBeGreaterThanOrEqual(3); // 2 s of the file at half speed: the clip runs 4 s, past the row's reading time
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 80_000 }), page.getByRole('button', { name: 'Save video' }).click()]);
  expect((await download.path()) && download.suggestedFilename()).toMatch(/^Clip\.(mp4|webm)$/);
  await expect(page.getByRole('region', { name: 'Preview' }).locator('video')).toBeVisible();
});
