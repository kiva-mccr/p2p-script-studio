import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './base';
import { EXAMPLE, readFile, readJsonFiles, setUp } from './folder';

// ME-1: Settings › You. Your name and colour are kept in the folder's people; what you wrote under an earlier name
// shows the new one and stays yours, and no old file is changed.
const PEOPLE = '.studio/people';
const COMMENTS = 'Episode 03/.studio/comments';
const rowId = EXAMPLE.match(/## 1 <!-- id: (\w+) -->/)![1];
const note = (id: string, who: string, more: object = {}) =>
  JSON.stringify({ v: 1, id, kind: 'comment', who, when: '2026-11-09T10:00:00Z', row: rowId, field: 'dialogue', text: 'A made-up remark.', ...more });
const person = (id: string, name: string, more: object = {}) =>
  JSON.stringify({ v: 1, id, name, role: '', email: '', linkedin: '', who: name, when: '2026-11-09T09:00:00.000Z', ...more });
const mine = { [`${COMMENTS}/20261109T100000Z_sam00000.json`]: note('sam00000', 'Sam') };

async function openYou(page: Page) {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings.getByRole('navigation', { name: 'Sections' }).getByRole('button').first()).toHaveAttribute('aria-current', 'true');
  await expect(settings.getByRole('navigation', { name: 'Sections' }).getByRole('button').first()).toHaveText('You');
  return settings;
}
const review = async (page: Page) => {
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByLabel('Mode').getByRole('button', { name: /^Review/ })).toHaveAttribute('aria-current', 'page');
};
const fill = (card: ReturnType<Page['locator']>) => card.locator('.person-dot').first().evaluate((el) => (el as HTMLElement).style.getPropertyValue('--fill'));

test('a new name: what you wrote under the old one shows it and stays yours, and no old file changes', async ({ page, studio }) => {
  await studio.openExample({ ...mine, [`${PEOPLE}/20261109T090000Z_ana00000_aaaaaaaa.json`]: person('ana00000', 'Ana', { was: ['Annie'] }) });
  await review(page);
  await expect(page.getByRole('article', { name: 'Comment by Sam' })).toBeVisible();
  const before = await readFile(page, `${COMMENTS}/20261109T100000Z_sam00000.json`);

  const settings = await openYou(page);
  const name = settings.getByLabel('Name', { exact: true });
  await expect(name).toHaveValue('Sam');
  await expect(settings.getByRole('button', { name: 'Change name' })).toBeDisabled();
  // Someone else's name, today's or an earlier one, can't be taken.
  await name.fill('ana');
  await settings.getByRole('button', { name: 'Change name' }).click();
  await expect(settings.getByRole('alert')).toHaveText('Ana is already someone in this folder. Pick another name.');
  await name.fill('Annie');
  await settings.getByRole('button', { name: 'Change name' }).click();
  await expect(settings.getByRole('alert')).toContainText('Annie was their name before');
  expect((await readJsonFiles(page, PEOPLE)).length).toBe(1);

  await name.fill('  Sam   K ');
  await settings.getByRole('button', { name: 'Change name' }).click();
  // The page loads again as Sam K, in the same script.
  await expect(page.getByRole('dialog', { name: 'Settings' })).toHaveCount(0);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('studio.name'))).toBe('Sam K');
  const kept = (await readJsonFiles(page, PEOPLE)).find((p) => p.name === 'Sam K');
  expect(kept).toMatchObject({ name: 'Sam K', was: ['Sam'], who: 'Sam K' });

  await review(page);
  const card = page.getByRole('article', { name: 'Comment by Sam K' });
  await expect(card).toContainText('Sam K · row 1');
  await expect(card.locator('.person-dot').first()).toHaveText('S');
  await expect(card.getByRole('button', { name: 'Edit' })).toBeVisible(); // still Sam K's own
  expect(await readFile(page, `${COMMENTS}/20261109T100000Z_sam00000.json`)).toBe(before);
  await expect(page.getByRole('dialog', { name: 'Is that you?' })).toHaveCount(0);
});

test('a colour: one of the eight, or any colour from the picker, kept for everyone and drawn on your dot', async ({ page, studio }) => {
  await studio.openExample(mine);
  await review(page);
  const card = page.getByRole('article', { name: 'Comment by Sam' });
  const settings = await openYou(page);
  const set = settings.getByRole('radiogroup', { name: 'Your colour' });
  await expect(set.getByRole('radio')).toHaveCount(8);

  await set.getByRole('radio', { name: 'Plum' }).click();
  await expect(set.getByRole('radio', { name: 'Plum' })).toBeChecked();
  await expect.poll(async () => (await readJsonFiles(page, PEOPLE)).map((p) => [p.name, p.colour])).toEqual([['Sam', '3']]);
  expect(await fill(card)).toBe('var(--person-3)');

  // Any colour: the picker comes on its own (the page's policy would fail this test on a refusal).
  await set.getByRole('button', { name: 'Any colour' }).click();
  const hex = settings.locator('.picker .text-input input');
  await hex.fill('#ffee00');
  await hex.press('Enter');
  // Two files about Sam in one second sort by their random part: the newest is found by `when`, as the app does.
  const newest = async () => (await readJsonFiles(page, PEOPLE)).sort((a, b) => a.when.localeCompare(b.when)).at(-1);
  await expect.poll(async () => (await newest())?.colour).toBe('#ffee00');
  await expect.poll(() => fill(card)).toBe('#ffee00');
  // A pale colour gets a dark letter.
  expect(await card.locator('.person-dot').first().evaluate((el) => (el as HTMLElement).style.getPropertyValue('--letter'))).toBe('var(--ink)');
  await expect(set.getByRole('radio', { checked: true })).toHaveCount(0);
  // The person's other details are kept beside the colour.
  expect(await newest()).toMatchObject({ name: 'Sam', role: '', email: '' });
});

test('“Is that you?”: this browser has the earlier name of someone in the folder', async ({ page, studio }) => {
  const samK = { [`${PEOPLE}/20261109T090000Z_samk0000_aaaaaaaa.json`]: person('samk0000', 'Sam K', { was: ['Sam'] }) };
  await studio.openExample({ ...mine, ...samK });
  const ask = page.getByRole('dialog', { name: 'Is that you?' });
  await expect(ask).toContainText('Sam is now called Sam K in this folder.');
  // Feedback's Cover hides both names (AP-65): none of the window's shown words is a person's.
  const plan = await page.evaluate(() => (window as unknown as { studioCoverPlan: () => { shown: { text: string; file: string }[] } }).studioCoverPlan());
  expect(plan.shown.filter((w) => /WhoAreYou|PersonDot/.test(w.file)).map((w) => w.text).join(' ')).not.toMatch(/Sam|\bS\b/);
  // A second Sam: the earlier name can't be kept, a name of their own can.
  await ask.getByRole('button', { name: /^I.m someone else$/ }).click();
  await ask.getByLabel('Your name').fill('sam');
  await ask.getByRole('button', { name: 'Use this name' }).click();
  await expect(ask.getByRole('alert')).toContainText('Type a different one.');
  await ask.getByLabel('Your name').fill('Sam K');
  await ask.getByRole('button', { name: 'Use this name' }).click();
  await expect(ask.getByRole('alert')).toContainText('Sam K is already someone in this folder');
  await ask.getByLabel('Your name').fill('Sami');
  await ask.getByRole('button', { name: 'Use this name' }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('studio.name'))).toBe('Sami');
  await expect(page.getByRole('dialog', { name: 'Is that you?' })).toHaveCount(0);
  await review(page);
  const card = page.getByRole('article', { name: 'Comment by Sam K' }); // the first Sam's, never Sami's
  await expect(card.getByRole('button', { name: 'Reply' })).toBeVisible();
  await expect(card.getByRole('button', { name: 'Edit' })).toHaveCount(0);
  expect((await readJsonFiles(page, PEOPLE)).length).toBe(1); // nothing was written
});

test('“Is that you?”: the same person on another computer takes the new name with one press', async ({ page, studio }) => {
  await studio.openExample({ ...mine, [`${PEOPLE}/20261109T090000Z_samk0000_aaaaaaaa.json`]: person('samk0000', 'Sam K', { was: ['Sam'], colour: '5' }) });
  const ask = page.getByRole('dialog', { name: 'Is that you?' });
  await ask.getByRole('button', { name: /^I.m Sam K$/ }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('studio.name'))).toBe('Sam K');
  await review(page);
  const card = page.getByRole('article', { name: 'Comment by Sam K' });
  await expect(card.getByRole('button', { name: 'Edit' })).toBeVisible();
  expect(await fill(card)).toBe('var(--person-5)');
});

// ME-1b: a made-up photo, 900 by 300: red on the left, green in the middle, blue on the right.
const photo = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 300;
    const pen = canvas.getContext('2d')!;
    ['#ff0000', '#00ff00', '#0000ff'].forEach((colour, i) => ((pen.fillStyle = colour), pen.fillRect(i * 300, 0, 300, 300)));
    return canvas.toDataURL('image/png').split(',')[1];
  });
// The colour in the middle of a kept picture, and its size.
const middleOf = (page: Page, picture: string) =>
  page.evaluate(async (address) => {
    const bitmap = await createImageBitmap(await (await fetch(address)).blob());
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const pen = canvas.getContext('2d')!;
    pen.drawImage(bitmap, 0, 0);
    const [r, g, b] = pen.getImageData(bitmap.width / 2, bitmap.height / 2, 1, 1).data;
    return { side: [bitmap.width, bitmap.height], colour: r > 200 ? 'red' : g > 200 ? 'green' : b > 200 ? 'blue' : 'other' };
  }, picture);

test('a picture: centred by itself, placed by dragging and the wheel with the whole photo and thirds lines, and removed', async ({ page, studio }) => {
  await studio.openExample(mine);
  await review(page);
  const dot = page.getByRole('article', { name: 'Comment by Sam' }).locator('.person-dot').first();
  await expect(dot).toHaveText('S');
  const settings = await openYou(page);
  const newest = async () => (await readJsonFiles(page, PEOPLE)).sort((a, b) => a.when.localeCompare(b.when)).at(-1);
  await expect(settings.getByRole('button', { name: 'Place it…' })).toHaveCount(0);

  // A file that is no picture is said so, and nothing is kept.
  await settings.getByLabel('A photo of you').setInputFiles({ name: 'me.heic', mimeType: 'image/heic', buffer: Buffer.from('not a picture') });
  await expect(settings.getByRole('alert')).toContainText("couldn't be read as a picture");
  expect(await readJsonFiles(page, PEOPLE)).toEqual([]);

  // Chosen: the middle square at once, small, in the folder's people, and in the dot beside the comment.
  await settings.getByLabel('A photo of you').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: Buffer.from(await photo(page), 'base64') });
  await expect.poll(async () => typeof (await newest())?.picture).toBe('string');
  const centred = (await newest())!.picture as string;
  expect(centred).toMatch(/^data:image\/jpeg;base64,/);
  expect(centred.length).toBeLessThan(20_000);
  expect(await middleOf(page, centred)).toEqual({ side: [128, 128], colour: 'green' });
  await expect(dot.locator('img')).toHaveAttribute('src', centred);
  await expect(settings.getByRole('alert')).toHaveCount(0);

  // Place it: the whole photo with the circle and its thirds lines; the wheel zooms, Centre again puts it back.
  await settings.getByRole('button', { name: 'Place it…' }).click();
  const stage = settings.getByLabel('Your photo: drag to move it, scroll to zoom');
  await expect(stage.locator('.svelte-easy-crop-area.svelte-easy-crop-round.svelte-easy-crop-grid')).toBeVisible();
  const zoom = settings.getByRole('slider', { name: 'Zoom' });
  await expect(zoom).toHaveValue('1');
  await stage.hover();
  await page.mouse.wheel(0, -400);
  await expect.poll(async () => Number(await zoom.inputValue())).toBeGreaterThan(1.2);
  await settings.getByRole('button', { name: 'Centre again' }).click();
  await expect(zoom).toHaveValue('1');
  // Dragged to the right, the photo's left end sits in the circle.
  await stage.scrollIntoViewIfNeeded(); // pressing Centre again moved the list
  const box = (await stage.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 400, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  // The slider after a drag: zoomed in, dragged to an end, zoomed out again, the photo still fills the circle.
  const fills = () => stage.evaluate((el) => {
    const photo = el.querySelector('img')!.getBoundingClientRect();
    const ring = el.querySelector('.svelte-easy-crop-area')!.getBoundingClientRect();
    return photo.left <= ring.left + 1 && photo.right >= ring.right - 1 && photo.top <= ring.top + 1 && photo.bottom >= ring.bottom - 1;
  });
  await zoom.fill('4');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 900, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  await zoom.fill('1');
  expect(await fills()).toBe(true);
  // The placing view's own words show in Feedback's picture; the photo is a picture, and every picture is covered.
  const plan = await page.evaluate(() => (window as unknown as { studioCoverPlan: () => { shown: { text: string; file: string }[] } }).studioCoverPlan());
  expect(plan.shown.filter((w) => /PlacePicture/.test(w.file)).map((w) => w.text).join(' ')).toMatch(/Zoom.*Centre again.*Keep it like this/s);
  await settings.getByRole('button', { name: 'Keep it like this' }).click();
  await expect.poll(async () => (await newest())?.picture).not.toBe(centred);
  expect(await middleOf(page, (await newest())!.picture as string)).toEqual({ side: [128, 128], colour: 'red' });
  await expect(stage).toHaveCount(0);

  // Removed: the letter is back, and the person's colour and name are kept.
  await settings.getByRole('button', { name: 'Remove' }).click();
  await expect(dot).toHaveText('S');
  await expect.poll(async () => (await newest())?.picture).toBeUndefined();
  expect(await newest()).toMatchObject({ name: 'Sam' });
});

test('People: someone with a picture shows it and is not offered for removal; a picture that can’t be drawn gives the letter', async ({ page }) => {
  const dot = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  await setUp(page, '', { 'Episode 03/script.md': EXAMPLE,
    [`${PEOPLE}/20261109T090000Z_lee00000_aaaaaaaa.json`]: person('lee00000', 'Lee', { picture: dot }),
    [`${PEOPLE}/20261109T090000Z_bo000000_aaaaaaaa.json`]: person('bo000000', 'Bo', { picture: 'data:image/png;base64,AAAA' }),
    [`${PEOPLE}/20261109T090000Z_cy000000_aaaaaaaa.json`]: person('cy000000', 'Cy') });
  await page.getByRole('button', { name: 'People' }).click();
  const box = page.getByRole('dialog', { name: 'People' });
  await expect(box.getByRole('button', { name: /Lee/ }).locator('.person-dot img')).toHaveAttribute('src', dot);
  await expect(box.getByRole('button', { name: /Bo/ }).locator('.person-dot')).toHaveText('B');
  await box.getByRole('button', { name: /Cy/ }).click();
  await expect(box.getByRole('button', { name: 'Remove from the folder' })).toBeVisible();
  await box.getByRole('button', { name: /Lee/ }).click();
  await expect(box.getByLabel('Email', { exact: true })).toBeVisible();
  await expect(box.getByRole('button', { name: 'Remove from the folder' })).toHaveCount(0);
  // Contact details saved from this window keep the picture.
  await box.getByLabel('Email', { exact: true }).fill('lee@example.org');
  await box.locator('.contact').getByRole('button', { name: 'Done' }).click();
  await expect.poll(async () => (await readJsonFiles(page, PEOPLE)).filter((p) => p.name === 'Lee').map((p) => [p.email, p.picture]).sort()).toEqual([['', dot], ['lee@example.org', dot]]);
});

// A phone's photo (the user, 2026-12-13: a .jpg "loaded but wouldn't save"): whatever the file is called, however big.
test('a picture from a phone: read once into memory, by what is inside and not by its name', async ({ page, studio }) => {
  await studio.openExample(mine);
  const settings = await openYou(page);
  const file = settings.getByLabel('A photo of you');
  const newest = async () => (await readJsonFiles(page, PEOPLE)).sort((a, b) => a.when.localeCompare(b.when)).at(-1);
  // The chooser offers only what can be dealt with, not "every picture".
  expect(await file.getAttribute('accept')).toBe('.jpg,.jpeg,.jfif,.png,.webp,.gif,.bmp,.avif,.heic,.heif');

  // A big JPEG, named as phones and Windows name them, with no type given.
  const jpeg = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 4000;
    canvas.height = 3000;
    const pen = canvas.getContext('2d')!;
    ['#ff0000', '#00ff00', '#0000ff'].forEach((colour, i) => ((pen.fillStyle = colour), pen.fillRect(i * 1334, 0, 1334, 3000)));
    return canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
  });
  for (const name of ['IMG_20261212_184502.JPG', 'download.jfif', 'no ending']) {
    await file.setInputFiles({ name, mimeType: '', buffer: Buffer.from(jpeg, 'base64') });
    await expect.poll(async () => typeof (await newest())?.picture, { message: name }).toBe('string');
    expect(await middleOf(page, (await newest())!.picture as string), name).toEqual({ side: [128, 128], colour: 'green' });
    await expect(settings.getByRole('alert')).toHaveCount(0);
    await settings.getByRole('button', { name: 'Remove' }).click();
    await expect.poll(async () => (await newest())?.picture).toBeUndefined();
  }

  // Placing works from the copy in memory (1,600 px at most), never from the file again.
  await file.setInputFiles({ name: 'me.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpeg, 'base64') });
  await settings.getByRole('button', { name: 'Place it…' }).click();
  const stage = settings.getByLabel('Your photo: drag to move it, scroll to zoom');
  await expect(stage.locator('.svelte-easy-crop-area')).toBeVisible();
  expect(await stage.locator('img').evaluate((img: HTMLImageElement) => [img.src.slice(0, 5), img.naturalWidth, img.naturalHeight])).toEqual(['blob:', 1600, 1200]);
  await settings.getByRole('button', { name: 'Keep it like this' }).click();
  await expect(stage).toHaveCount(0);

  // An iPhone's HEIC converts by itself, even under a .jpg name (a made-up picture: red, green, blue).
  const before = (await newest())!.picture;
  await file.setInputFiles({ name: 'IMG_0042.jpg', mimeType: 'image/jpeg', buffer: readFileSync(new URL('./fixtures/made-up.heic', import.meta.url)) });
  await expect.poll(async () => (await newest())!.picture, { timeout: 20_000 }).not.toBe(before);
  expect(await middleOf(page, (await newest())!.picture as string)).toEqual({ side: [128, 128], colour: 'green' });
  await expect(settings.getByRole('alert')).toHaveCount(0);

  // A HEIC that can't be converted (cut short) is said in words, and the picture before stays.
  const kept = (await newest())!.picture;
  await file.setInputFiles({ name: 'IMG_0043.HEIC', mimeType: '', buffer: Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypheic'), Buffer.alloc(64)]) });
  await expect(settings.getByRole('alert')).toContainText("HEIC photo (an iPhone's own format) couldn't be converted");
  expect((await newest())!.picture).toBe(kept);
});
