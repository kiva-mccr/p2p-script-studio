import { expect, test, type Page } from './base';
import { readFile } from './folder';

// EQ-1: the two equation helpers (Settings › Helpers), chemistry and units, broken equations marked, colour a term.
const SCRIPT = 'Episode 03/script.md';
const cell = (page: Page) => page.getByLabel('Dialogue, row 1');
// A click where a drawn equation shows, as a person clicks: the text box over it takes the click.
async function clickOn(page: Page, at: ReturnType<Page['locator']>) {
  await at.scrollIntoViewIfNeeded();
  const box = (await at.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}
const helpersOff = (page: Page, off: string) => page.addInitScript((off) => localStorage.setItem('helpers-off', off), off);

test('visually: ∑ Equation puts in an empty one with no pop-up, MathLive edits it, and script.md keeps plain $…$', async ({ page, studio }) => {
  await studio.openExample();
  await cell(page).click();
  await page.keyboard.press('End');
  await page.getByRole('button', { name: '∑ Equation' }).click();
  await expect(page.getByRole('menu')).toHaveCount(0); // EQ-3: no samples pop-up
  await expect(cell(page)).toHaveValue('Every leaf you have ever seen is running a tiny factory. $ $');
  const field = page.locator('math-field');
  await expect(field).toBeFocused(); // the visual field takes the focus
  await field.evaluate((f: HTMLElement & { value: string }) => {
    f.value = '\\ce{6CO2 + 6H2O -> C6H12O6 + 6O2}';
    f.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(cell(page)).toHaveValue(/ \$\\ce\{6CO2 \+ 6H2O -> C6H12O6 \+ 6O2\}\$$/);
  await page.keyboard.press('Escape'); // back to the words, after the equation
  await expect(cell(page)).toBeFocused();
  await expect(field).toHaveCount(0);
  await page.getByLabel('On screen, row 1').click();
  await expect(page.locator('.row').first().locator('.shown .math .katex')).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Saved');
  expect(await readFile(page, SCRIPT)).toContain('tiny factory. $\\ce{6CO2 + 6H2O -> C6H12O6 + 6O2}$');

  // A click on the drawn equation opens it in the field again; a colour paints it, saved as \textcolor.
  await clickOn(page, page.locator('.row').first().locator('.shown .math'));
  await expect(field).toBeFocused();
  await page.getByRole('button', { name: 'Colour: Blue' }).click();
  await expect(cell(page)).toHaveValue(/\$\\textcolor\{#2a5bd7\}\{\\ce\{6CO2 \+ 6H2O ?-> ?C6H12O6 \+ 6O2\}\}\$$/);
});

test('helper off: code with a live preview, MathLive never loaded, ∑ Equation adds an empty one', async ({ page, studio }) => {
  await helpersOff(page, 'visual-equations');
  await studio.openExample();
  await cell(page).click();
  await page.keyboard.press('End');
  await page.getByRole('button', { name: '∑ Equation' }).click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(cell(page)).toHaveValue('Every leaf you have ever seen is running a tiny factory. $ $');
  await page.keyboard.type('\\pu{9.81 m/s^2}'); // types over the selected space
  const peek = page.getByRole('group', { name: 'Equation' });
  await expect(peek.locator('.katex')).toBeVisible();
  await expect(peek).toContainText('The equation you are in');

  // Colour a term in code: the selected code takes the colour.
  await cell(page).evaluate((el: HTMLTextAreaElement) => {
    const at = el.value.indexOf('9.81');
    el.setSelectionRange(at, at + 4);
    el.dispatchEvent(new Event('select'));
  });
  await page.getByRole('button', { name: 'Colour: Green' }).click();
  await expect(cell(page)).toHaveValue(/\$\\pu\{\\textcolor\{#0f766e\}\{9\.81\} m\/s\^2\}\$$/);
  await page.getByLabel('On screen, row 1').click();
  await expect(page.locator('.peek')).toHaveCount(0);
  expect(await page.evaluate(() => !!customElements.get('math-field'))).toBe(false);
});

test('a broken equation gets a red wavy line in Write and Review says why', async ({ page, studio }) => {
  await helpersOff(page, 'visual-equations');
  await studio.openExample();
  await cell(page).click();
  await page.keyboard.press('End');
  await page.keyboard.type(' $\\frac{a}{b$');
  await page.keyboard.press('ArrowLeft'); // back inside the equation
  await expect(page.locator('.peek .math.bad')).toHaveAttribute('data-why', 'a brace is missing'); // already while typing
  await page.getByLabel('On screen, row 1').click();
  const bad = page.locator('.row').first().locator('.shown .math.bad');
  await expect(bad).toHaveText('\\frac{a}{b');
  await expect(bad).toHaveAttribute('title', "This equation can't be read: a brace is missing");
  await expect(page.getByRole('status')).toHaveText('Saved');
  await page.getByRole('button', { name: /^Review/ }).click();
  const shown = page.getByLabel('Dialogue, row 1').locator('.math.bad');
  await expect(shown).toHaveAttribute('data-why', 'a brace is missing');
  expect(await shown.evaluate((el) => getComputedStyle(el, '::after').content)).toBe('" (a brace is missing)"');
});

test('Settings › Helpers: the equation helper switches, and its pictures work', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const visual = settings.getByRole('checkbox', { name: /Type equations visually/ });
  await expect(visual).toBeChecked();
  await expect(settings.getByRole('checkbox', { name: /Start equations from a sample/ })).toHaveCount(0); // went in EQ-3

  // The Off picture: a click on its equation shows the preview, not MathLive.
  const off = settings.getByRole('group', { name: 'Type equations visually off: try it' });
  await clickOn(page, off.locator('.shown .math').first());
  await expect(off.getByRole('group', { name: 'Equation' }).locator('.katex')).toBeVisible();
  await expect(off.locator('math-field')).toHaveCount(0);
  // The On picture: MathLive's field.
  const on = settings.getByRole('group', { name: 'Type equations visually on: try it' });
  await clickOn(page, on.locator('.shown .math').first());
  await expect(on.locator('math-field')).toBeFocused();

  await visual.uncheck();
  expect(await page.evaluate(() => localStorage.getItem('helpers-off'))).toBe('visual-equations');
  await off.locator('.tag').dblclick(); // a double-click on a picture's ground switches to it
  await expect(visual).not.toBeChecked();
  await on.locator('.tag').dblclick();
  await expect(visual).toBeChecked();
});

test('visually: a colour from the box, Ctrl+Z stays in the field, ∑ Equation never types over selected words', async ({ page, studio }) => {
  await studio.openExample();
  await cell(page).click();
  await page.keyboard.press('End');
  await page.keyboard.type(' $E=mc^2$');
  await page.keyboard.press('ArrowLeft'); // in the equation, the box still focused
  await expect(page.locator('math-field')).toBeVisible();
  await page.getByRole('button', { name: 'Colour: Purple' }).click();
  await expect(cell(page)).toHaveValue(/ \$\\textcolor\{#6b3fa0\}\{E=mc\^2\}\$$/);

  // In the field, Ctrl+Z is MathLive's: Write's undo doesn't take the equation away under it.
  await page.locator('math-field').click();
  await expect(page.locator('math-field')).toBeFocused(); // MathLive takes the focus a moment after the press: keys sent sooner went to the box
  await page.keyboard.press('Control+z');
  await expect(cell(page)).toHaveValue(/ \$.*E=mc\^2.*\$$/);
  await page.keyboard.press('Escape');

  // Words selected: no ∑ Equation chip over the toolbar's Bold (KP-112); the caret after them brings it back.
  const select = (a: number, b: number) =>
    cell(page).evaluate((el: HTMLTextAreaElement, [a, b]) => {
      el.setSelectionRange(a, b);
      el.dispatchEvent(new Event('select'));
    }, [a, b]);
  await select(0, 5); // "Every"
  await expect(page.getByRole('button', { name: 'Bold' })).toBeVisible();
  await expect(page.getByRole('button', { name: '∑ Equation' })).toBeHidden();
  await select(5, 5);
  await page.getByRole('button', { name: '∑ Equation' }).click();
  await expect(cell(page)).toHaveValue(/^Every \$ \$ leaf/);
});

test("an equation's code from a script never runs or links in MathLive's field (SE-3)", async ({ page, studio }) => {
  await studio.openExample();
  await cell(page).click();
  await page.keyboard.press('End');
  await page.keyboard.type(' $\\href{javascript:window.pwned=1}{x}\\htmlData{onerror=window.pwned=1}{y}\\cssId{z}{w}$');
  await page.keyboard.press('ArrowLeft');
  const field = page.locator('math-field');
  await expect(field).toBeVisible();
  await field.click();
  const inside = await field.evaluate((f) => f.shadowRoot?.innerHTML ?? '');
  expect(inside).not.toMatch(/javascript:|onerror=|<img|<a /);
  expect(await page.evaluate(() => (window as unknown as { pwned?: number }).pwned)).toBeUndefined();
});

// EQ-3: MathLive's ☰ menu closes like the app's other menus, and its keyboard never covers the equation.
const menuItem = (page: Page) => page.locator('math-field').getByRole('menuitem').first();
async function openMenu(page: Page) {
  await page.locator('math-field [part=menu-toggle]').click();
  await expect(menuItem(page)).toBeVisible();
}
test("MathLive's ☰ menu closes on Esc, a second tap on ☰ and a click in the equation, which stays open", async ({ page, studio }) => {
  await studio.openExample();
  await cell(page).click();
  await page.keyboard.press('End');
  await page.getByRole('button', { name: '∑ Equation' }).click();
  const field = page.locator('math-field');
  await expect(field).toBeFocused();

  await openMenu(page);
  await page.keyboard.press('Escape');
  await expect(menuItem(page)).toBeHidden();
  await expect(field).toBeFocused(); // Esc closed the menu only, not the equation

  await openMenu(page);
  await page.locator('math-field [part=menu-toggle]').click();
  await expect(menuItem(page)).toBeHidden();

  await openMenu(page);
  const box = (await field.boundingBox())!;
  await page.mouse.click(box.x + 20, box.y + box.height / 2);
  await expect(menuItem(page)).toBeHidden();
  await expect(field).toBeVisible();

  await openMenu(page);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape'); // a second Esc leaves the equation, as before
  await expect(field).toHaveCount(0);
  await expect(cell(page)).toBeFocused();
});

test("MathLive's keyboard on the last row: the script scrolls up until the equation is above it", async ({ page, studio }) => {
  await studio.openExample();
  const last = page.getByLabel(/^Dialogue, row \d+$/).last();
  await last.click();
  await page.keyboard.press('End');
  await page.getByRole('button', { name: '∑ Equation' }).click();
  const field = page.locator('math-field');
  await expect(field).toBeFocused();
  await page.locator('math-field [part=virtual-keyboard-toggle]').click();
  const plate = page.locator('.MLK__plate');
  await expect(plate).toBeVisible();
  await expect(async () => {
    const keys = (await plate.boundingBox())!;
    const at = (await field.boundingBox())!;
    expect(keys.height).toBeGreaterThan(100);
    expect(at.y + at.height).toBeLessThanOrEqual(page.viewportSize()!.height - keys.height);
    expect(at.y).toBeGreaterThanOrEqual(0);
  }).toPass();
});
