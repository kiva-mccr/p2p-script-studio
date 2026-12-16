import { expect, test, type Locator, type Page } from './base';
import { readFile, setUp } from './folder';

// Clip unification step 4 (Kiva's pick 2026-12-16): a clip on top's timing, Speed | Length | Fit its turn. Fit its
// turn lasts until the next clip in its place starts, else its row's end.
const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${fill}"/></svg>`;
const text = `# Inset

## 1 <!-- id: r1 -->
Dialogue:
One two three four five six seven eight nine ten eleven twelve.

Files:
- assets/sun.svg
- assets/face.svg (timeline)
- assets/moon.svg (timeline)

Timeline: inset assets/face.svg from 1 s for 1 s top left small, inset assets/moon.svg from 3 s for 1 s top left small

## 2 <!-- id: r2 -->
Dialogue:
Thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one.

Files:
- assets/sea.svg
`;
const files = { 'Inset/script.md': text, 'Inset/assets/sun.svg': svg('#b5651d'), 'Inset/assets/face.svg': svg('#2a5bd7'), 'Inset/assets/moon.svg': svg('#777777'), 'Inset/assets/sea.svg': svg('#1e6b45') };

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));
const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const script = (page: Page) => expect.poll(() => readFile(page, 'Inset/script.md'), { timeout: 15000 });
const stack = (page: Page) => timeline(page).locator('[data-open]');
async function opened(page: Page, clip: Locator) {
  await clip.click();
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await clip.hover();
  await clip.click();
  await expect(clip).toHaveAttribute('aria-pressed', 'false');
}

test('a clip on top fits its turn: to the next clip in its place, else its row’s end; Length types one', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  const face = t.getByRole('button', { name: /^Inset face\.svg, 1 s in, for 1 s/ });
  await opened(page, face);
  await face.click();
  const timing = t.getByRole('group', { name: 'Timing' });
  // A picture has no speed.
  await expect(timing.getByRole('button', { name: 'Speed' })).toBeDisabled();
  await timing.getByRole('button', { name: 'Fit its turn' }).click();
  await script(page).toContain('- assets/face.svg (edit: fit turn) (timeline)');
  await script(page).toContain('Timeline: place on top left small: assets/face.svg from 1 s then assets/moon.svg');
  // Until moon starts, 2 s later.
  await expect(t.getByRole('button', { name: /^Inset face\.svg, 1 s in, for 2 s/ })).toBeVisible();
  await expect(t.getByText('where the next clip in its place starts')).toBeVisible();
  // Length: exactly what is typed; the fit goes.
  await timing.getByRole('button', { name: 'Length' }).click();
  await t.getByLabel('Length in seconds').fill('1.5');
  await t.getByLabel('Length in seconds').press('Enter');
  await script(page).toContain('Timeline: place on top left small: assets/face.svg from 1 s for 1.5 s');
  await script(page).not.toContain('fit turn');
});
