import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { setUp } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');

// The microphones and the recording are faked. `mics` is the browser's device list ([] before it may use the mic); a
// recording notes which mic it was handed in window.usedMic, and says the default stood in when `unplugged`.
async function open(page: Page, mics: { deviceId: string; label: string; groupId: string; kind: string }[], unplugged = false) {
  await page.addInitScript(([mics, unplugged]) => {
    const w = window as unknown as Record<string, unknown>;
    w.studioMics = async () => mics;
    w.studioRecord = async (mic: string) => {
      w.usedMic = mic;
      return { fellBack: unplugged && !!mic, stop: async () => new Blob(['RIFF'], { type: 'audio/wav' }) };
    };
  }, [mics, unplugged] as const);
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
}

async function openSettings(page: Page) {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
}

const dev = (deviceId: string, label: string, groupId: string) => ({ deviceId, label, groupId, kind: 'audioinput' });
// Chrome's list: the default (the MacBook's mic here) is also listed as "default".
const mics = [dev('default', 'Default - MacBook Pro Microphone', 'g2'), dev('yeti', 'Blue Yeti', 'g1'), dev('mbp', 'MacBook Pro Microphone', 'g2')];
const field = (page: Page) => page.getByRole('combobox', { name: 'Microphone' });

async function pickMic(page: Page, name: string) {
  await field(page).click();
  await page.getByRole('option', { name }).click();
}

test('Settings opens at the top, with Done still focused', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await open(page, mics);
  await openSettings(page);
  await expect(page.getByRole('button', { name: 'Done' })).toBeFocused();
  await expect(page.getByRole('heading', { name: 'You', exact: true })).toBeInViewport(); // the first section (ME-1)
  expect(await page.locator('dialog').evaluate((el) => el.scrollTop)).toBe(0);
});

// AP-76: Settings in sections, one long page with the sections' names as a list down the left.
// The list's order (ST-1): what is yours, then a script's top bar from left to right, each group under its name.
const SECTIONS = ['You', 'This computer', 'Script list', 'Side panels', 'Review', 'Assets', 'Voice-over', 'Speaking speed', 'Teleprompter', 'Timeline', 'Print', 'Citationsteam',
  'Help and helpers', 'Keyboard shortcuts', 'Speed sensors', 'Big example'];
const lit = (page: Page) => page.getByRole('navigation', { name: 'Sections' }).locator('[aria-current]');
const section = (page: Page, name: string) => page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name });

test('Settings lists its sections, glides to the one clicked and lights the one in view', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('button')).toHaveText(
    SECTIONS);
  await expect(lit(page)).toHaveText('You');
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings.locator('.foot')).toHaveText(/For the whole team to see, kept in the shared folder\./); // You is the team's (ME-1)
  await expect(page.getByRole('navigation', { name: 'Sections' }).locator('.group')).toHaveText(['The tabs', 'Play and record', 'Print and sources', 'Help and debugging']);
  await expect(settings.locator('.band')).toHaveText(['The tabs', 'Play and record', 'Print and sources', 'Help and debugging']);
  await section(page, 'This computer').click();
  await expect(lit(page)).toHaveText('This computer');
  await expect(settings.getByText('Kept in this browser only.')).toBeVisible();

  // A click glides there and lights it; the foot says whose the section's settings are.
  await section(page, 'Citations').click();
  await expect(lit(page)).toHaveText('Citationsteam');
  await expect(settings.getByRole('heading', { name: 'Citations' })).toBeInViewport();
  await expect(settings.getByText('For the whole team, kept in the wiki.').last()).toBeVisible();
  await expect(settings.locator('.foot')).toHaveText(/For the whole team/);

  // Scrolling through the page moves the light: to the end, then back to the top.
  const body = settings.locator('.body');
  await body.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(lit(page)).toHaveText('Big example');
  await expect(settings.getByRole('heading', { name: 'Big example', exact: true })).toBeInViewport();
  await body.evaluate((el) => el.scrollTo(0, 0));
  await expect(lit(page)).toHaveText('You');

  // The last section is too short to reach the top: a click still lights it.
  await section(page, 'Big example').click();
  await expect(lit(page)).toHaveText('Big example');
  await expect(settings.getByRole('heading', { name: 'Big example', exact: true })).toBeInViewport();
  await section(page, 'Keyboard shortcuts').click();
  await expect(lit(page)).toHaveText('Keyboard shortcuts');
  await expect(settings.getByText('Rows, in Write')).toBeInViewport();
});

test('In a narrow window the list of sections sits above them', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 800 });
  await open(page, mics);
  await openSettings(page);
  const nav = (await page.getByRole('navigation', { name: 'Sections' }).boundingBox())!;
  const body = (await page.locator('.window .body').boundingBox())!;
  expect(nav.y + nav.height).toBeLessThanOrEqual(body.y + 1);
  await section(page, 'This computer').click();
  await expect(lit(page)).toHaveText('This computer');
});

test('Settings picks the microphone, takes record with it, and the browser remembers it', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  // AU-5: no "Default" entry, the default mic is marked "(default)" on its row and picked until another is.
  await expect(field(page)).toHaveText('MacBook Pro Microphone (default)');
  await field(page).click();
  await expect(page.getByRole('listbox', { name: 'Microphone' }).getByRole('option')).toHaveText(['Blue Yeti', 'MacBook Pro Microphone (default)']);
  await expect(page.getByRole('option', { name: 'MacBook Pro Microphone (default)' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('option', { name: 'Blue Yeti' }).click();
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(field(page)).toHaveText('Blue Yeti');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { usedMic: string }).usedMic)).toBe('yeti');
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();

  await page.reload();
  await openSettings(page);
  await expect(field(page)).toHaveText('Blue Yeti');
  // Picking the "(default)" row follows the computer's default again.
  await pickMic(page, 'MacBook Pro Microphone (default)');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { usedMic: string }).usedMic)).toBe('');
});

test('the microphone list works from the keyboard, and Esc closes only the list', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await field(page).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(field(page)).toHaveText('Blue Yeti');
  await expect(field(page)).toBeFocused();
});

test('before Chrome may use the mic, one row stands for the default, with why', async ({ page }) => {
  await open(page, []);
  await openSettings(page);
  await expect(field(page)).toHaveText("Computer's microphone (default)");
  await field(page).click();
  await expect(page.getByRole('listbox', { name: 'Microphone' }).getByRole('option')).toHaveText(["Computer's microphone (default)"]);
  await expect(page.getByRole('dialog')).toContainText('The names of your microphones show once Chrome may use the mic');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('an unplugged mic still records, with the default, and says so in the page', async ({ page }) => {
  await open(page, mics, true);
  await openSettings(page);
  await pickMic(page, 'Blue Yeti');
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText("Blue Yeti isn't plugged in, so this take is recorded with the default microphone.");
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.getByRole('button', { name: 'Record row 1 again' })).toBeVisible();
});

test('a picked mic that is unplugged stays in the list, marked "(unplugged)"', async ({ page }) => {
  await page.addInitScript(() => (localStorage.setItem('mic', 'rode'), localStorage.setItem('mic-name', 'Rode NT-USB')));
  await open(page, mics);
  await openSettings(page);
  await expect(field(page)).toHaveText('Rode NT-USB (unplugged)');
  await field(page).click();
  await expect(page.getByRole('listbox', { name: 'Microphone' }).getByRole('option')).toHaveText(['Blue Yeti', 'MacBook Pro Microphone (default)', 'Rode NT-USB (unplugged)']);
});

// Settings from the script list too (the gear beside ?, Kiva's pick, 2026-12-10): the same window and sections.
test('the gear on the script list opens Settings, with every section', async ({ page }) => {
  await setUp(page, '', { 'Episode 03/script.md': example });
  await page.getByRole('button', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings).toBeVisible();
  await expect(settings.getByRole('navigation', { name: 'Sections' }).getByRole('button')).toHaveText(
    SECTIONS);
  await expect(settings.getByLabel('Words a minute')).toBeVisible();
  await settings.getByRole('button', { name: 'Done' }).click();
  await expect(settings).toHaveCount(0);
  await expect(page.locator('a.row')).toHaveCount(1);
});

// PF-23: Settings is fetched when first opened; a failed fetch closes it and says so.
test('Settings from the list is fetched when opened; a failed fetch closes it and says so, and nothing is stuck (PF-23)', async ({ page }) => {
  await setUp(page, '', { 'Episode 03/script.md': example });
  await expect(page.locator('a.row')).toHaveCount(1);
  await page.route('**/assets/Settings-*.js', (route) => route.abort());
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByText("That part of the app couldn't be fetched.")).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toHaveCount(0);
  // Nothing is left half open: the gear asks again (whether the browser fetches again or keeps its failed answer
  // until the page loads again is the browser's own: lib/lazy.md), and the notice goes on that press.
  await page.unroute('**/assets/Settings-*.js');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('dialog', { name: 'Settings' }).or(page.getByText("That part of the app couldn't be fetched."))).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  await expect(page.getByText("That part of the app couldn't be fetched.")).toHaveCount(0);
});

// AR-7: Settings › Helpers. Each helper has a switch and two working pictures, Off and On.
test('Helpers: the pencils switch off and on, by the tick box or a double-click on a picture, and both pictures work', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await section(page, 'Helpers').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const tick = settings.getByRole('checkbox', { name: /Pencils beside names you can edit/ });
  const off = settings.getByRole('group', { name: 'Pencils off: try it' });
  const on = settings.getByRole('group', { name: 'Pencils on: try it' });
  const noPencils = () => page.evaluate(() => document.documentElement.classList.contains('no-pencils'));
  await expect(tick).toBeChecked();
  await expect(on).toContainText('On · in use');
  await expect(off.getByRole('button', { name: /^Rename/ })).toHaveCount(0);

  // Off's picture: no pencil, and a double-click on the name edits it. Esc drops the edit and Settings stays open.
  await off.getByText('River notes').dblclick();
  await off.getByRole('textbox', { name: 'New name' }).fill('Bed notes');
  await off.getByRole('textbox', { name: 'New name' }).press('Enter');
  await expect(off.getByText('Bed notes')).toBeVisible();
  await off.getByText('Shorter cut').dblclick();
  await off.getByRole('textbox', { name: 'New name' }).fill('Never kept');
  await off.getByRole('textbox', { name: 'New name' }).press('Escape');
  await expect(off.getByText('Shorter cut')).toBeVisible();
  await off.getByText('Shorter cut').focus(); // by keyboard too, with no pencil (CR-12)
  await page.keyboard.press('F2');
  await off.getByRole('textbox', { name: 'New name' }).press('Escape');
  await expect(tick).toBeChecked(); // editing a name in a picture never switched the helper
  // On's picture: the pencil edits too.
  await on.getByRole('button', { name: 'Rename Shorter cut' }).click();
  await on.getByRole('textbox', { name: 'New name' }).fill('Short one');
  await on.getByRole('textbox', { name: 'New name' }).press('Enter');
  await expect(on.getByText('Short one')).toBeVisible();

  // A double-click on a picture switches to it; the tick box follows, and the choice is kept.
  await off.locator('.tag').dblclick();
  await expect(tick).not.toBeChecked();
  await expect(off).toContainText('Off · in use');
  expect(await noPencils()).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('helpers-off'))).toBe('pencils');
  await page.reload();
  expect(await noPencils()).toBe(true);
  await openSettings(page);
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('checkbox', { name: /Pencils beside names you can edit/ }).check();
  expect(await noPencils()).toBe(false);
});

// AR-7c: the file grip's pictures work too: the file carries to the other row, and out of the rows it comes off.
test('Helpers: the file grip\'s pictures carry a file, light the other row when on, and refill when emptied', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await section(page, 'Helpers').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const tick = settings.getByRole('checkbox', { name: /A grip on files/ });
  const off = settings.getByRole('group', { name: 'File grip off: try it' });
  const on = settings.getByRole('group', { name: 'File grip on: try it' });
  await on.scrollIntoViewIfNeeded();
  await expect(tick).toBeChecked();
  await expect(on.locator('.grip')).toHaveCount(1);
  await expect(off.locator('.grip')).toHaveCount(0);
  const middle = async (of: import('@playwright/test').Locator) => {
    const box = (await of.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const carry = async (pic: typeof on, to: { x: number; y: number }, during?: () => Promise<void>) => {
    const from = await middle(pic.locator('.tile').first());
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 8, from.y + 8, { steps: 3 });
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await during?.();
    await page.mouse.up();
  };

  // On: row 2 lights up while the file is carried, and takes it.
  const second = await middle(on.locator('.cell').nth(1));
  await carry(on, second, async () => {
    await expect(on.locator('.cell').nth(1)).toHaveClass(/target/);
    await expect(on.locator('.cell').nth(1)).toHaveClass(/taking/);
  });
  await expect(on.locator('.tile')).toHaveCount(2);
  await expect(on).toContainText('The file is used in row 2 too.');
  // Off: the same carry works, with no sign.
  await carry(off, await middle(off.locator('.cell').nth(1)), async () => {
    await expect(off.locator('.cell').nth(1)).not.toHaveClass(/target/);
  });
  await expect(off.locator('.tile')).toHaveCount(2);
  // Out of the rows a red bin shows; let go there and the file comes off. With none left, one comes back.
  const out = { x: second.x, y: (await on.boundingBox())!.y - 30 };
  await carry(on, out, () => expect(settings.locator('.bin')).toHaveAttribute('aria-label', 'Take off row 1'));
  await expect(on.locator('.tile')).toHaveCount(1);
  await carry(on, out);
  await expect(on.locator('.tile')).toHaveCount(0);
  await expect(on).toContainText('Taken off row');
  await expect(on.locator('.tile')).toHaveCount(1); // after about a second and a half
  await expect(on).toContainText('A fresh one is back in row 1');
  await expect(tick).toBeChecked(); // carrying never switched the helper
  // A double-click on the Off picture's ground switches the helper off, and the app's files lose their grip.
  await off.locator('.tag').dblclick();
  await expect(tick).not.toBeChecked();
  expect(await page.evaluate(() => document.documentElement.classList.contains('no-grip'))).toBe(true);
});

// AR-7d: the join signs' pictures work: the filled dot carries onto another and lands there, in both; On shows the
// signs (it grows under the pointer, the note, the line, the glowing dots), Off only the ring that follows.
test('Helpers: the join signs\' pictures carry the filled dot back and forth, with the signs only when on', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await section(page, 'Helpers').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const tick = settings.getByRole('checkbox', { name: /Signs for joining versions/ });
  const off = settings.getByRole('group', { name: 'Join signs off: try it' });
  const on = settings.getByRole('group', { name: 'Join signs on: try it' });
  await on.scrollIntoViewIfNeeded();
  await expect(tick).toBeChecked();
  const middle = async (of: import('@playwright/test').Locator) => {
    const box = (await of.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const carry = async (pic: typeof on, to: string, during?: () => Promise<void>) => {
    const from = await middle(pic.getByRole('button', { name: /the filled dot/ }));
    const at = await middle(pic.getByRole('button', { name: to, exact: true }));
    await page.mouse.move(from.x, from.y);
    await during?.(); // resting on the filled dot
    await page.mouse.down();
    await page.mouse.move(at.x, at.y, { steps: 8 });
    await expect(pic.locator('.carried')).toBeVisible();
    return { up: () => page.mouse.up() };
  };

  // On: resting on the filled dot it grows and the note shows; carried, a line follows and the other dots glow.
  let held = await carry(on, 'v4', async () => {
    await expect(on.getByText('Drag the ring to go to a save')).toBeVisible();
    await expect.poll(() => on.locator('.dot.base').evaluate((d) => d.getBoundingClientRect().width)).toBeGreaterThan(20);
    await expect(on.locator('.dot.base')).toHaveCSS('cursor', 'grab');
  });
  await expect(on.locator('line')).toHaveCount(1);
  await expect(on.locator('.dot.target')).toHaveCount(3);
  await held.up();
  await expect(on.getByRole('button', { name: 'v4, the filled dot' })).toBeVisible();
  await expect(on).toContainText('Joined at v4.');
  // And back.
  held = await carry(on, 'v1');
  await held.up();
  await expect(on.getByRole('button', { name: 'v1, the filled dot' })).toBeVisible();

  // Off: the same carry works with only the ring: no note, no growing, no line, no glow.
  held = await carry(off, 'v2', async () => {
    await expect(off.getByText('Drag the ring to go to a save')).toHaveCount(0);
    expect(await off.locator('.dot.base').evaluate((d) => d.getBoundingClientRect().width)).toBe(18);
  });
  await expect(off.locator('line')).toHaveCount(0);
  await expect(off.locator('.dot.target')).toHaveCount(0);
  await held.up();
  await expect(off.getByRole('button', { name: 'v2, the filled dot' })).toBeVisible();
  await expect(tick).toBeChecked(); // carrying never switched the helper
  await off.locator('.tag').dblclick();
  await expect(tick).not.toBeChecked();
  expect(await page.evaluate(() => document.documentElement.classList.contains('no-join'))).toBe(true);
});

// HP-1: the ⋯ helper's pictures. Each is as it says, whatever the switch: the On picture shows a ⋯ on its things, the
// Off picture never does, and a right-click opens a thing's menu in both.
test('Helpers: the ⋯ pictures show the dots only in On, and the menu opens in both', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await section(page, 'Helpers').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const tick = settings.getByRole('checkbox', { name: /A ⋯ on things that have a menu/ });
  const off = settings.getByRole('group', { name: 'Menu dots off: try it' });
  const on = settings.getByRole('group', { name: 'Menu dots on: try it' });
  const dots = page.locator('.act-dots');
  const menu = page.getByRole('menu', { name: 'Actions' });
  await on.scrollIntoViewIfNeeded();
  await expect(tick).toBeChecked();

  await on.locator('.card').hover();
  await expect(dots).toBeVisible();
  await dots.click();
  await expect(menu.getByRole('menuitem')).toHaveText(['Reply', 'Resolve']);
  await expect(menu).toContainText('Shift+right-click');
  await menu.getByRole('menuitem', { name: 'Resolve' }).click();
  await expect(on).toContainText('“Resolve” picked on the comment.');

  await off.locator('.card').hover();
  await expect(dots).toHaveCount(0);
  await off.locator('.file').click({ button: 'right' });
  await expect(menu.getByRole('menuitem')).toHaveText(['Open', 'Rename', 'Remove']);
  await expect(menu).not.toContainText('Shift+right-click');
  await page.keyboard.press('Escape');
  await expect(settings).toBeVisible(); // Esc closed the menu, not Settings

  // A double-click on the Off picture's ground switches the helper off; the On picture still shows its ⋯.
  await off.locator('.tag').dblclick();
  await expect(tick).not.toBeChecked();
  await on.locator('.row').hover({ position: { x: 10, y: 6 } });
  await expect(dots).toBeVisible();
});

// HP-2: the row keys' pictures. The keys really work in both; the grey line shows only in On, under the row with the cursor.
test('Helpers: the row keys\' pictures add, move and delete a row, with the line of keys only when on', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await section(page, 'Helpers').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const tick = settings.getByRole('checkbox', { name: /Keys under the row you are typing in/ });
  const off = settings.getByRole('group', { name: 'Row keys off: try it' });
  const on = settings.getByRole('group', { name: 'Row keys on: try it' });
  await on.scrollIntoViewIfNeeded();
  await expect(tick).toBeChecked();

  await on.getByLabel('Row 2, keys shown').click();
  await expect(on.locator('.row-keys').nth(1)).toBeVisible();
  await expect(on.locator('.row-keys').nth(0)).toBeHidden();
  // The whole line fits its picture, and Settings got no wider for it.
  const [line, pic] = [(await on.locator('.row-keys').nth(1).boundingBox())!, (await on.boundingBox())!];
  expect(line.x + line.width).toBeLessThanOrEqual(pic.x + pic.width - 10);
  expect(await on.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press('Control+Enter');
  await expect(on.locator('textarea')).toHaveCount(4);
  await expect(on.getByLabel('Row 3, keys shown')).toBeFocused();
  await page.keyboard.type('New words');
  await page.keyboard.press('Alt+ArrowUp');
  await expect(on.getByLabel('Row 2, keys shown')).toHaveValue('New words');
  await expect(on.getByLabel('Row 2, keys shown')).toBeFocused();
  await expect(on).toContainText('Row moved up.');
  await page.keyboard.press('Control+Shift+Backspace');
  await expect(on.locator('textarea')).toHaveCount(3);

  await off.getByLabel('Row 1, no keys shown').click();
  await expect(off.locator('.row-keys').first()).toBeHidden();
  await page.keyboard.press('Control+ArrowDown');
  await expect(off.getByLabel('Row 2, no keys shown')).toBeFocused();
  await expect(tick).toBeChecked(); // the keys never switched the helper, and Settings is still open
  await expect(settings).toBeVisible();

  // Switched off, the On picture still shows its line.
  await tick.uncheck();
  await on.getByLabel('Row 1, keys shown').click();
  await expect(on.locator('.row-keys').first()).toBeVisible();
});

// HP-3: the Drop here pictures. The made-up file can be dropped on a row in both; every cell lights only in On.
test('Helpers: the Drop here pictures take the made-up file, and every row lights only when on', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await section(page, 'Helpers').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const tick = settings.getByRole('checkbox', { name: /Drop here.* on every row while a file is dragged/ });
  const off = settings.getByRole('group', { name: 'Drop here off: try it' });
  const on = settings.getByRole('group', { name: 'Drop here on: try it' });
  await on.scrollIntoViewIfNeeded();
  await expect(tick).toBeChecked();
  await expect(on.getByText('Drop here', { exact: true }).first()).toBeHidden();

  // A real mouse drag of the made-up file, held over row 2.
  async function carry(pic: import('@playwright/test').Locator) {
    const from = (await pic.getByRole('img', { name: 'A made-up file to drag' }).boundingBox())!;
    const to = (await pic.locator('.cell').nth(1).boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2 + 8, from.y + from.height / 2 + 8, { steps: 3 });
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 6 });
  }
  await carry(on);
  await expect(on.locator('.rows')).toHaveClass(/lit/);
  await expect(on.getByText('Drop here', { exact: true })).toHaveCount(3);
  await expect(on.getByText('Drop here', { exact: true }).first()).toBeVisible();
  await expect(on.locator('.cell').nth(1)).toHaveClass(/over/);
  await expect(off.locator('.rows')).not.toHaveClass(/lit/);
  await page.mouse.up();
  await expect(on.locator('.cell').nth(1)).toContainText('harbour.jpg');
  await expect(on.locator('.rows')).not.toHaveClass(/lit/);
  await expect(on).toContainText('harbour.jpg added to row 2.');

  await carry(off);
  await expect(off.locator('.cell').nth(1)).toHaveClass(/over/);
  await expect(off.locator('.rows')).not.toHaveClass(/lit/);
  await expect(off.getByText('Drop here', { exact: true }).first()).toBeHidden();
  await page.mouse.up();
  await expect(off.locator('.cell').nth(1)).toContainText('harbour.jpg');
  await expect(tick).toBeChecked();

  // A double-click on the Off picture's ground switches the helper off.
  await off.locator('.tag').dblclick();
  await expect(tick).not.toBeChecked();
});

// HP-4: the Hold to move pictures. A row moves by its grip or a held press in both; the faint grip and the words only in On.
test('Helpers: the Hold to move pictures move a row, with the faint grip and the words only when on', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await section(page, 'Helpers').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const tick = settings.getByRole('checkbox', { name: /Hold to move.*faint grip on every row/ });
  const off = settings.getByRole('group', { name: 'Hold to move off: try it' });
  const on = settings.getByRole('group', { name: 'Hold to move on: try it' });
  await on.scrollIntoViewIfNeeded();
  await expect(tick).toBeChecked();
  const lines = (pic: import('@playwright/test').Locator) => pic.locator('.line:not([data-dnd-placeholder])');
  await expect(lines(on).nth(1).locator('.grip')).toHaveCSS('opacity', '0.3');
  await expect(lines(off).nth(1).locator('.grip')).toHaveCSS('opacity', '0');

  // A held press on a row of the On picture: the ring and its words, then the row follows to the third place.
  const first = (await lines(on).nth(0).boundingBox())!;
  const third = (await lines(on).nth(2).boundingBox())!;
  await page.mouse.move(first.x + 140, first.y + first.height / 2);
  await page.mouse.down();
  await expect(page.locator('.ring')).toHaveCount(1);
  await expect(page.locator('.hold-words')).toHaveText('Hold to move');
  await expect(lines(on).nth(0)).toHaveClass(/carried/);
  await page.mouse.move(first.x + 140, third.y + third.height / 2, { steps: 10 });
  await expect(lines(on).nth(2)).toContainText('The river starts as snow.');
  await page.mouse.up();
  await expect(lines(on).nth(2)).toContainText('The river starts as snow.');
  await expect(on).toContainText('Moved.');

  // The Off picture: the same hold, with no words, though the helper is on.
  const one = (await lines(off).nth(0).boundingBox())!;
  await page.mouse.move(one.x + 140, one.y + one.height / 2);
  await page.mouse.down();
  await expect(page.locator('.ring')).toHaveCount(1);
  await expect(page.locator('.hold-words')).toHaveCount(0);
  await expect(lines(off).nth(0)).toHaveClass(/carried/);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(off).toContainText('Put back.');
  await expect(settings).toBeVisible(); // Esc called off the carry, not Settings
  await expect(tick).toBeChecked();

  await off.locator('.tag').dblclick();
  await expect(tick).not.toBeChecked();
});

// HP-5: the speaker helper starts off, so its Off picture is the one in use. Both pictures open the app's own list and
// take a letter; the ▾ and "Type a letter to pick" only in On.
test('Helpers: the speaker pictures pick from the list or by a letter, with the ▾ and the first line only when on', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await section(page, 'Helpers').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const tick = settings.getByRole('checkbox', { name: /A ▾ on the speaker/ });
  const off = settings.getByRole('group', { name: 'Speaker arrow off: try it' });
  const on = settings.getByRole('group', { name: 'Speaker arrow on: try it' });
  await on.scrollIntoViewIfNeeded();
  await expect(tick).not.toBeChecked();
  await expect(off.locator('.tag')).toHaveText('Off · how it starts · in use');
  const list = page.getByRole('menu', { name: 'Who says this row' });

  // Off: no ▾, no first line; the list and a letter work.
  const offChip = off.getByRole('button', { name: /^Speaker, row 1:/ });
  await expect(offChip).toHaveText('Mira');
  await offChip.click();
  await expect(list.getByRole('menuitemradio')).toHaveCount(4);
  await expect(list.locator('.act-head')).toHaveCount(0);
  await list.getByRole('menuitemradio', { name: 'Bea' }).click();
  await expect(offChip).toHaveText('Bea');
  await expect(off).toContainText('Row 1 is now read by Bea.');
  await page.keyboard.press('n');
  await expect(offChip).toHaveText('Narrator');

  // On: the ▾ and the first line, whatever the switch says.
  const onChip = on.getByRole('button', { name: /^Speaker, row 2:/ });
  await expect(onChip).toHaveText('Tomas');
  await onChip.click();
  await expect(list.locator('.act-head')).toHaveText('Type a letter to pick');
  await page.keyboard.press('Escape');
  await expect(settings).toBeVisible(); // Esc closed only the list
  await page.keyboard.press('m');
  await expect(onChip).toHaveText('Mira');

  // A double-click on the On picture's ground switches the helper on, and it is kept as switched on.
  await on.locator('.tag').dblclick();
  await expect(tick).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('helpers-on'))).toBe('speaker-list');
  await tick.uncheck();
  expect(await page.evaluate(() => localStorage.getItem('helpers-on'))).toBe('');
});

// HP-5: the wheel words' pictures. The wheel zooms and − + step in both; the words only in On.
test('Helpers: the wheel pictures zoom by the wheel and by − +, with the words only when on', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await section(page, 'Helpers').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const tick = settings.getByRole('checkbox', { name: /Wheel zooms · Shift\+wheel scrolls/ });
  const off = settings.getByRole('group', { name: 'Wheel words off: try it' });
  const on = settings.getByRole('group', { name: 'Wheel words on: try it' });
  await on.scrollIntoViewIfNeeded();
  await expect(tick).toBeChecked();
  await expect(on.locator('.words')).toHaveText('Wheel zooms · Shift+wheel scrolls');
  await expect(off.locator('.words')).toHaveText('');
  // The words show whole and never widen their picture (they once pushed it past the pane's edge).
  expect((await on.boundingBox())!.width).toBeCloseTo((await off.boundingBox())!.width, 0);
  expect(await on.locator('.words').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

  for (const pic of [off, on]) {
    const tracks = pic.getByRole('group', { name: 'Tracks' });
    const width = () => tracks.evaluate((el) => el.scrollWidth);
    const whole = await width();
    // Sent in the page: a real wheel just after the scroll into view would carry on scrolling Settings (the brake).
    await tracks.evaluate((el) => el.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true })));
    await expect(pic).toContainText('Zoom 200%.');
    await page.waitForTimeout(500); // past the pass-through window (PASS, 400 ms): to the other picture this wheel was one elsewhere
    expect(await width()).toBeGreaterThan(whole * 1.8);
    await pic.getByRole('button', { name: 'Zoom out' }).click();
    await expect(pic).toContainText('Zoom 100%.');
    await expect(pic.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
  }

  await off.locator('.tag').dblclick();
  await expect(tick).not.toBeChecked();
});

test('Helpers: the row Add pictures open the Add menu when on and unfold the + Add form when off (AS-19)', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await section(page, 'Helpers').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const tick = settings.getByRole('checkbox', { name: /The Add menu on a row's images and files/ });
  const off = settings.getByRole('group', { name: 'Row Add menu off: try it' });
  const on = settings.getByRole('group', { name: 'Row Add menu on: try it' });
  await on.scrollIntoViewIfNeeded();
  await expect(tick).toBeChecked();
  await on.getByRole('button', { name: 'Add to the made-up row' }).click();
  await page.getByRole('menu', { name: 'Add' }).getByRole('menuitem', { name: 'Paste a link' }).click();
  await expect(on).toContainText('“Paste a link” picked.');
  await off.getByRole('button', { name: '+ Add' }).click();
  await off.getByRole('button', { name: 'Reuse a file…' }).click();
  await expect(off).toContainText('“Reuse a file…” picked.');
  await off.locator('.tag').dblclick();
  await expect(tick).not.toBeChecked();
});

test('Helpers: the wiki page pictures show the Add menu or a row of buttons, and the ⋯ or links (WK-2)', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await section(page, 'Helpers').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const addOff = settings.getByRole('group', { name: 'Wiki Add menu off: try it' });
  const addOn = settings.getByRole('group', { name: 'Wiki Add menu on: try it' });
  const dotsOn = settings.getByRole('group', { name: 'Wiki ⋯ menu on: try it' });
  const dotsTick = settings.getByRole('checkbox', { name: /A ⋯ menu on a wiki page/ });
  await addOn.scrollIntoViewIfNeeded();
  await expect(settings.getByRole('checkbox', { name: /The Add menu on a wiki page/ })).toBeChecked();
  await expect(dotsTick).toBeChecked(); // on to begin with (Kiva: "I like the 3 dots")
  await expect(addOn.getByRole('button', { name: 'Add to the made-up page' })).toBeVisible();
  await addOff.getByRole('button', { name: 'Reuse a file…' }).click();
  await expect(addOff).toContainText('“Reuse a file…” picked.');
  await dotsOn.getByRole('button', { name: 'More for the made-up page' }).click();
  await page.getByRole('menu', { name: 'More', exact: true }).getByRole('menuitem', { name: 'Save as a major version' }).click();
  await expect(dotsOn).toContainText('“Save as a major version” picked.');
  await settings.getByRole('group', { name: 'Wiki ⋯ menu off: try it' }).locator('.tag').dblclick();
  await expect(dotsTick).not.toBeChecked();
});

// HP-6: Learning mode's pictures. The menu opens in both; the ⋯ fades at the third use only in On, and Start again brings it back.
test('Helpers: Learning mode\'s pictures count the menu\'s uses, and the ⋯ fades at the third only when on', async ({ page }) => {
  await open(page, mics);
  await openSettings(page);
  await section(page, 'Helpers').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const tick = settings.getByRole('checkbox', { name: /^Learning mode/ });
  const off = settings.getByRole('group', { name: 'Learning mode off: try it' });
  const on = settings.getByRole('group', { name: 'Learning mode on: try it' });
  const dots = page.locator('.act-dots');
  const menu = page.getByRole('menu', { name: 'Actions' });
  await expect(tick).toBeChecked();
  await expect(on.locator('.tag')).toHaveText('On · in use');

  for (const pic of [off, on]) {
    for (let i = 1; i <= 3; i++) {
      await pic.locator('.row').hover();
      await expect(dots).toBeVisible();
      await dots.click();
      await menu.getByRole('menuitem', { name: 'Move up' }).click();
      await expect(pic.locator('.count')).toContainText(`Menu used ${i} time`);
      await page.mouse.move(0, 0);
    }
    await pic.locator('.row').hover();
    if (pic === off) await expect(dots).toBeVisible();
    else {
      await expect(dots).toHaveCount(0);
      await expect(on).toContainText('The ⋯ has faded');
      await on.locator('.row').click({ button: 'right' }); // the menu itself stays
      await expect(menu.getByRole('menuitem')).toHaveCount(3);
      await page.keyboard.press('Escape');
      await on.getByRole('button', { name: 'Start again' }).click();
      await on.locator('.row').hover();
      await expect(dots).toBeVisible();
    }
  }
  // A picture's menu is not use: nothing was counted.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('learning')!).uses)).toEqual({});

  await off.locator('.tag').dblclick();
  await expect(tick).not.toBeChecked();
});
