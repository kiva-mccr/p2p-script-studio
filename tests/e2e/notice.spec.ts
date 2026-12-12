import { expect, test } from './base';

// AR-8: a message has one look wherever it shows (screens/Notice.md): a box with an edge coloured by its kind.
const edge = (el: Element) => getComputedStyle(el).borderLeftColor;

test('a problem in a window and an Undo offer at the bottom share the one look', async ({ page, studio }) => {
  await studio.openExample();
  const token = (name: string) => page.evaluate((n) => {
    const probe = document.createElement('i');
    probe.style.color = `var(${n})`;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, name);

  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Voice-over (.mp3, .wav)' }).click();
  const problem = page.getByRole('alert');
  await expect(problem).toContainText('No voice-over has been recorded yet');
  await expect(problem).toHaveClass(/notice problem/);
  expect(await problem.evaluate(edge)).toBe(await token('--danger'));
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Delete row 1' }).click();
  const undo = page.locator('.toasts [data-undo]');
  await expect(undo).toContainText('Row 1 deleted.');
  await expect(undo).toHaveClass(/notice note/);
  await expect(undo).toHaveAttribute('aria-live', 'polite'); // no role: the top bar's Saved stays the one status
  expect(await undo.evaluate(edge)).toBe(await token('--muted'));
  await undo.getByRole('button', { name: 'Undo' }).click();
  await expect(undo).toHaveCount(0);
});
