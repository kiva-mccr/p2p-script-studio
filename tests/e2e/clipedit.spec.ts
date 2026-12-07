import { expect, test } from './base';
import { readFile, setUp, webm } from './folder';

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

  // Played as edited: the edited player shows in the stage.
  await window.getByRole('button', { name: 'Play as edited' }).click();
  await expect(window.getByLabel('clip.webm, as edited')).toBeAttached();
  // A red bar follows it along the filmstrip, backwards from the cut's end; stopped, it goes.
  const bar = window.locator('.film .playing');
  await expect(bar).toBeVisible();
  await window.getByRole('button', { name: 'Stop' }).click();
  await expect(bar).toHaveCount(0);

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
  await page.mouse.up();
  await expect(window.locator('canvas.lens')).toHaveCount(0);
  await window.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toContain('(edit: crop 10% 10% 50% 50%)');
});

test('the timeline plays an edited video as edited', async ({ page }) => {
  const clip = await webm(page, 3000);
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Clip', {
    'Clip/script.md': SCRIPT.replace('assets/clip.webm', 'assets/clip.webm (edit: 0:01 to 0:02, crop 10% 10% 50% 50%)'),
    'Clip/assets/clip.webm': clip,
  });
  await page.getByRole('button', { name: 'Play the script' }).click();
  const shown = page.locator('.cut video');
  await expect(shown).toBeAttached({ timeout: 10000 });
  // Cropped: drawn larger than its box and moved, starting at the cut's start.
  await expect.poll(() => shown.evaluate((v: HTMLVideoElement) => v.style.transform)).toMatch(/^matrix3d/);
  await expect.poll(() => shown.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThanOrEqual(0.9);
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
