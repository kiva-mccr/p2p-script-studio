import { expect, test } from './base';
import { bmp, readFile, setUp, webm } from './folder';

// AS-7 (mock-up agreed by the user, 2026-12-08): the Edit window copies chosen parts of another edited video's edit.

const SCRIPT = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nOne.\n\nFiles:\n- assets/drone.webm (edit: 0:00.5 to 0:02, 2×, muted, crop 10% 20% 50% 50%)\n\n'
  + '## 2 <!-- id: b -->\nDialogue:\nTwo.\n\nFiles:\n- assets/street.webm\n';

test('another video’s crop and speed are copied, not its sound or cut; Undo puts them back', async ({ page }) => {
  const clip = await webm(page, 3000);
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT, 'Clip/assets/drone.webm': clip, 'Clip/assets/street.webm': clip });

  // The first video is the only edited one, so its own window offers nothing to copy.
  const first = page.getByRole('group', { name: 'Images and files, row 1' });
  await first.locator('.shot').hover();
  await first.getByRole('button', { name: 'Edit drone.webm' }).click();
  await expect(page.getByRole('dialog', { name: /Edit drone\.webm/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy from another video' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  const tile = page.getByRole('group', { name: 'Images and files, row 2' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit street.webm' }).click();
  const window = page.getByRole('dialog', { name: /Edit street\.webm/ });
  await expect(window.getByText(/ of [23]\.\d s ·/)).toBeVisible({ timeout: 10000 });

  await window.getByRole('button', { name: 'Copy from another video' }).click();
  const from = window.getByRole('group', { name: 'Copy from another video' });
  await expect(from.getByRole('button', { name: /drone\.webm · row 1/ })).toContainText('✂ 0:00.5–0:02 · 2× · muted · cropped');
  // What it changed, each ticked but the cut.
  await expect(from.getByLabel('Crop')).toBeChecked();
  await expect(from.getByLabel('Speed')).toBeChecked();
  await expect(from.getByLabel('Sound')).toBeChecked();
  await expect(from.getByLabel('Cut')).not.toBeChecked();
  await expect(from.getByLabel('Direction')).toHaveCount(0);
  await from.getByLabel('Sound').uncheck();
  await from.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(from).toBeHidden();
  await expect(window.getByText('Copied crop and speed from drone.webm.')).toBeVisible();
  await expect(window.getByRole('button', { name: 'Rectangle' })).toHaveAttribute('aria-pressed', 'true');
  await expect(window.getByRole('button', { name: 'On', exact: true })).toHaveAttribute('aria-pressed', 'true');

  // Undo puts back what was there; copied again, with the cut this time, and Esc closes the panel, not the window.
  await window.getByRole('button', { name: 'Undo' }).click();
  await expect(window.getByRole('button', { name: 'None' })).toHaveAttribute('aria-pressed', 'true');
  await window.getByRole('button', { name: 'Copy from another video' }).click();
  await page.keyboard.press('Escape');
  await expect(from).toBeHidden();
  await expect(window).toBeVisible();
  await window.getByRole('button', { name: 'Copy from another video' }).click();
  await from.getByLabel('Sound').uncheck();
  await from.getByLabel('Cut').check();
  await from.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(window.getByText('Copied crop, speed and cut from drone.webm.')).toBeVisible();

  await window.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 })
    .toContain('- assets/street.webm (edit: 0:00.5 to 0:02, 2×, crop 10% 20% 50% 50%)');
});

// AS-7b (Kiva's picks, 2026-12-16): a picture's Edit window copies another picture's turn and crop the same way; the
// script's videos aren't offered to it.
test('another picture’s turn and crop are copied; videos aren’t offered', async ({ page }) => {
  const pic = 'base64:' + bmp(320, 180).toString('base64');
  const row = (n: number, file: string) => `## ${n} <!-- id: r${n} -->\nDialogue:\nLook.\n\nFiles:\n- ${file}\n`;
  const script = `# Clip\n\n${row(1, 'assets/a.bmp (edit: turned right, crop 10% 20% 50% 50%)')}\n${row(2, 'assets/clip.webm (edit: 2×)')}\n${row(3, 'assets/b.bmp')}`;
  await setUp(page, '#/Clip', { 'Clip/script.md': script, 'Clip/assets/a.bmp': pic, 'Clip/assets/b.bmp': pic, 'Clip/assets/clip.webm': await webm(page, 600) });

  const tile = page.getByRole('group', { name: 'Images and files, row 3' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit b.bmp' }).click();
  const window = page.getByRole('dialog', { name: /Edit b\.bmp/ });
  await expect(window.getByRole('status')).toContainText('The whole picture: 320 × 180 px');
  await window.getByRole('button', { name: 'Copy from another picture' }).click();
  const from = window.getByRole('group', { name: 'Copy from another picture' });
  await expect(from.getByRole('button', { name: /a\.bmp · row 1/ })).toContainText('turned right · cropped');
  await expect(from.getByRole('button', { name: /clip\.webm/ })).toHaveCount(0);
  await expect(from.getByLabel('Turn')).toBeChecked();
  await expect(from.getByLabel('Crop')).toBeChecked();
  await from.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(window.getByText('Copied turn and crop from a.bmp.')).toBeVisible();
  await expect(window.locator('.sum')).toContainText('Used as: 90 × 160 px');
  await window.getByRole('button', { name: 'Undo' }).click();
  await expect(window.locator('.sum')).toContainText('The whole picture: 320 × 180 px');
  await window.getByRole('button', { name: 'Copy from another picture' }).click();
  await from.getByLabel('Turn').uncheck();
  await from.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(window.getByText('Copied crop from a.bmp.')).toBeVisible();
  await window.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toContain('- assets/b.bmp (edit: crop 10% 20% 50% 50%)');
});
