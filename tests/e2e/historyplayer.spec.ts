import { expect, test } from './base';
import { EXAMPLE, setUp } from './folder';

// HI-7: a version played beside its changes in History. The microphone is faked as in play.spec.ts: a take is a real
// WAV of 1.5 s with a tone in its middle. Rows with no take pass at the usual reading speed, a few seconds each.
test.beforeEach(async ({ page }) => {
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
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': EXAMPLE });
  // Row 2 is reworded, then both rows are recorded: row 2's take reads the new words, not the old version's.
  await page.getByLabel('Dialogue, row 2').fill('It needs light, water and air.');
  for (const row of [1, 2]) {
    await page.getByRole('button', { name: `Record row ${row}`, exact: true }).click();
    await page.getByRole('button', { name: `Stop recording row ${row}` }).click();
    await expect(page.getByRole('button', { name: `Record row ${row} again` })).toBeVisible();
  }
  await page.getByRole('button', { name: 'History', exact: true }).click();
});

const versions = (page: import('@playwright/test').Page) => page.getByRole('navigation', { name: 'Versions' }).getByRole('button');

test('Play this version plays an old version beside its changes: a changed row silent with its old words, Then and Now, Esc closes', async ({ page }) => {
  const player = page.getByRole('complementary', { name: 'Player' });
  await versions(page).last().click();
  await expect(player).toHaveCount(0);
  await page.getByRole('button', { name: 'Play this version' }).click();
  // Row 1's take reads its words: it plays. Row 2's words have changed since its take: silent, the old words over it.
  await expect(player.locator('.tag')).toHaveText(/^Then · Row 1/);
  await expect(player.locator('.tag')).toHaveText('Then · Row 2 · words changed since, no take', { timeout: 15000 });
  await player.getByRole('button', { name: 'Pause' }).click();
  await expect(player.locator('.tag')).toHaveText('Then · Row 2 · words changed since, no take');
  await expect(player.locator('.cap').last()).toContainText('three simple ingredients');
  // Now: the same row as the script is today, with its take.
  await player.getByRole('button', { name: 'Now', exact: true }).click();
  await expect(player.locator('.tag')).toHaveText('Now · Row 2');
  await expect(player.locator('.cap').last()).toContainText('light, water and air');
  await expect(player.getByRole('button', { name: 'Play', exact: true })).toBeVisible(); // still paused
  await page.keyboard.press('Escape');
  await expect(player).toHaveCount(0);
});

test('the newest version starts on its first changed row, with no Then and Now; another version picked closes the player', async ({ page }) => {
  const player = page.getByRole('complementary', { name: 'Player' });
  await page.getByRole('button', { name: 'Play this version' }).click();
  await expect(player.locator('.tag')).toHaveText(/ · Row 2$/);
  await expect(player).toContainText('The script as it is now');
  await expect(player.getByRole('button', { name: 'Now', exact: true })).toHaveCount(0);
  await versions(page).last().click();
  await expect(player).toHaveCount(0);
  await versions(page).first().click();
  await page.getByRole('button', { name: 'Play this version' }).click();
  // A window over the script pauses it: Space and Esc are the window's then.
  await expect(player.locator('.pp')).toHaveAttribute('aria-label', 'Pause');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Teleprompter' }).click();
  await expect(page.getByRole('dialog', { name: 'Teleprompter' })).toBeVisible();
  await expect(player.locator('.pp')).toHaveAttribute('aria-label', 'Play');
  await page.getByRole('dialog', { name: 'Teleprompter' }).getByRole('button', { name: 'Exit' }).click();
  await expect(page.getByRole('dialog', { name: 'Teleprompter' })).toHaveCount(0);
  await player.getByRole('button', { name: 'Close the player' }).click();
  await expect(player).toHaveCount(0);
});
