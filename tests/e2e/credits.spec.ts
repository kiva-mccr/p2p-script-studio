import { expect, test, type Page } from './base';
import { readFile, readJsonFiles, setUp } from './folder';

// Credits and contacts (AP-31, board 50): people are kept once for the folder (.studio/people/), and each script's
// credits pick from them with a blurb of its own (the script's front matter).
const PEOPLE = '.studio/people';
const row = '## 1 <!-- id: aaaaa -->\nDialogue:\nHello.\n\nOn screen:\n\nFiles:\n';
const jo = { v: 1, id: 'jo000001', name: 'Jo', role: 'Editor', email: '', linkedin: '', who: 'Kiva', when: '2026-11-10T10:00:00.000Z' };
const FILES = {
  'Trailer/script.md': `---\ntitle: Trailer\nauthors: [Kiva]\n---\n\n${row}`,
  'Water Cycle/script.md': `---\ntitle: The Water Cycle\n---\n\n${row}`,
  [`${PEOPLE}/20261110T100000Z_jo000001_aaaaaaaa.json`]: JSON.stringify(jo),
};
const front = async (page: Page, path: string) => (await readFile(page, path)).split('\n---')[0];

async function openCredits(page: Page) {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Credits' }).click();
  return page.getByRole('dialog', { name: 'Credits' });
}

test('credits pick from the folder, someone new joins it, and contact details are shared by every script', async ({ page }) => {
  await setUp(page, '#/Trailer', FILES);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  let box = await openCredits(page);
  await expect(box).toContainText('No credits yet.');
  await expect(box).toContainText('0 people on this script');

  // Someone new: added to the folder and here, and their contact details open.
  await box.getByRole('button', { name: '+ Add a person' }).click();
  await expect(box.getByPlaceholder('name or role')).toBeFocused(); // typing goes straight in (site crawl, 2026-12-18)
  await expect(box.getByRole('list', { name: 'People in the folder' }).getByRole('button')).toHaveText([/Jo\s*Editor\s*On 0 scripts/]);
  await box.getByLabel('Someone new').fill('Priya');
  await box.getByRole('button', { name: 'Add to the folder and here' }).click();
  await box.getByLabel('Email', { exact: true }).fill('priya@example.org');
  await box.getByLabel('LinkedIn', { exact: true }).fill('linkedin.com/in/priya');
  await box.getByRole('button', { name: 'Done', exact: true }).first().click();
  await expect(box.getByText('priya@example.org · linkedin.com/in/priya')).toBeVisible();
  await box.getByLabel('What Priya did on this script').fill('Science reviewer');
  await box.getByLabel('What Priya did on this script').blur();

  // Jo from the folder: their usual role fills the blurb.
  await box.getByRole('button', { name: '+ Add a person' }).click();
  await box.getByLabel('Find').fill('edit');
  await box.getByRole('button', { name: /^Jo/ }).click();
  await expect(box.getByLabel('What Jo did on this script')).toHaveValue('Editor');
  await expect(box).toContainText('2 people on this script');
  await box.locator('.foot').getByRole('button', { name: 'Done' }).click();
  await expect(box).toHaveCount(0);

  await expect.poll(() => front(page, 'Trailer/script.md')).toMatch(
    /credits: \[\{"id":"[a-z0-9]{8}","name":"Priya","role":"Science reviewer"\},\{"id":"jo000001","name":"Jo","role":"Editor"\}\]/);
  // Written once, never edited: Priya's adding, her contact details and her usual role are three new files.
  // Counted only once whole: leaving the page while one is still being written would lose it.
  await expect.poll(async () => (await readJsonFiles(page, PEOPLE)).length).toBe(4);

  // Another script: Priya's usual role (her first blurb) fills in, and her details are the same.
  await page.goto('./#/Water%20Cycle');
  box = await openCredits(page);
  await box.getByRole('button', { name: '+ Add a person' }).click();
  await box.getByRole('button', { name: /^Priya/ }).click();
  await expect(box.getByLabel('What Priya did on this script')).toHaveValue('Science reviewer');
  await expect(box.getByText('priya@example.org · linkedin.com/in/priya')).toBeVisible();
  await box.getByRole('button', { name: 'Remove Priya' }).click();
  await expect(box).toContainText('No credits yet.');
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
});

test('People on the script list: how to reach everyone, the scripts that credit them, and removing someone no script credits', async ({ page }) => {
  const credited = `---\ntitle: Trailer\ncredits: [{"id":"jo000001","name":"Jo","role":"Cut the trailer"}]\n---\n\n${row}`;
  // Two changes to Lee in one second: the newer (by its time, not its file name) counts.
  const lee = { ...jo, id: 'lee00001', name: 'Lee', role: 'Animator', email: 'lee@example.org', linkedin: 'linkedin.com/in/lee', when: '2026-11-10T10:00:01.500Z' };
  const leeBefore = { ...lee, email: 'old@example.org', when: '2026-11-10T10:00:01.200Z' };
  await setUp(page, '', { ...FILES, 'Trailer/script.md': credited, [`${PEOPLE}/20261110T100001Z_lee00001_00000000.json`]: JSON.stringify(lee),
    [`${PEOPLE}/20261110T100001Z_lee00001_zzzzzzzz.json`]: JSON.stringify(leeBefore) });
  await page.getByRole('button', { name: 'People' }).click();
  const box = page.getByRole('dialog', { name: 'People' });
  await expect(box.locator('.name')).toHaveText([/Jo\s*On 1 script$/, /Lee\s*On 0 scripts/]);
  await expect(box.getByRole('link', { name: 'lee@example.org' })).toHaveAttribute('href', 'mailto:lee@example.org');
  await expect(box.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://linkedin.com/in/lee');

  // Jo: the script that credits them, and new contact details saved for the whole folder.
  await box.getByRole('button', { name: /^Jo/ }).click();
  await expect(box.getByText('Credited on Trailer')).toBeVisible();
  await expect(box.getByRole('button', { name: 'Remove from the folder' })).toHaveCount(0);
  await box.getByLabel('Email', { exact: true }).fill('jo@example.org');
  await box.locator('.contact').getByRole('button', { name: 'Done' }).click();
  await expect(box.getByRole('link', { name: 'jo@example.org' })).toBeVisible();

  // Lee: no script credits them, so they can be taken out.
  await box.getByRole('button', { name: /^Lee/ }).click();
  await box.getByRole('button', { name: 'Remove from the folder' }).click();
  await expect(box.locator('.name')).toHaveText([/Jo/]);
  await box.getByRole('button', { name: 'Undo' }).click(); // UX-13: Undo puts them back
  await expect(box.locator('.name')).toHaveText([/Jo/, /Lee/]);
  await box.getByRole('button', { name: /^Lee/ }).click();
  await box.getByRole('button', { name: 'Remove from the folder' }).click();
  await expect(box.locator('.name')).toHaveText([/Jo/]);
  await box.locator('.foot').getByRole('button', { name: 'Done' }).click();

  await page.getByRole('button', { name: 'People' }).click();
  await expect(box.locator('.name')).toHaveText([/Jo/]);
  await expect(box.getByRole('link', { name: 'jo@example.org' })).toBeVisible();
});

test('People shows everyone at once, and which scripts credit them once those are read (AR-10g)', async ({ page }) => {
  const credited = `---\ntitle: Trailer\ncredits: [{"id":"jo000001","name":"Jo","role":"Cut the trailer"}]\n---\n\n${row}`;
  await setUp(page, '', { ...FILES, 'Trailer/script.md': credited });
  await expect(page.getByText('The Water Cycle')).toBeVisible();
  // Every script.md read waits from here until `release()`.
  await page.evaluate(() => {
    const getFile = FileSystemFileHandle.prototype.getFile;
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    (window as unknown as { release: () => void }).release = release;
    FileSystemFileHandle.prototype.getFile = async function () {
      if (this.name === 'script.md') await held;
      return getFile.call(this);
    };
  });
  await page.getByRole('button', { name: 'People' }).click();
  const box = page.getByRole('dialog', { name: 'People' });
  await expect(box.locator('.name b')).toHaveText([/^Jo$/]); // the name itself: her dot's letter comes before it (ME-1)
  await box.getByRole('button', { name: /^Jo/ }).click();
  await expect(box.getByText('Finding the scripts that credit Jo…')).toBeVisible();
  await expect(box.getByRole('button', { name: 'Remove from the folder' })).toHaveCount(0); // not until it's known
  await page.evaluate(() => (window as unknown as { release: () => void }).release());
  await expect(box.getByText('Credited on Trailer')).toBeVisible();
  await expect(box.locator('.name')).toHaveText([/^JJo\s*On 1 script$/]); // her dot's letter, her name, the count
});

test('the credits print after the rows, go on the screenplay title page, and one switch leaves them out', async ({ page }) => {
  const credited = `---\ntitle: Trailer\ncredits: [{"id":"jo000001","name":"Jo","role":"Cut the trailer"}]\n---\n\n${row}`;
  await setUp(page, '#/Trailer', { ...FILES, 'Trailer/script.md': credited });
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Print…' }).click();
  const preview = page.getByRole('region', { name: 'Preview' });
  await expect(preview.locator('.credits')).toHaveText(/Credits\s*Jo\s*Cut the trailer/);
  const sw = page.getByLabel('Credits after the rows');
  await sw.uncheck();
  await expect(preview.locator('.credits')).toHaveCount(0);
  await page.getByRole('button', { name: 'Fountain (.fountain)' }).click();
  await expect(page.getByLabel('Credits on the title page')).not.toBeChecked();
  await expect(preview.locator('pre')).not.toContainText('Credits:');
  await page.getByLabel('Credits on the title page').check();
  await expect(preview.locator('pre')).toContainText('Credits:\n    Jo, Cut the trailer\n');
});

test('contact details have Copy, and Write or Open once a box has something in it (#224, AP-55)', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await setUp(page, '', FILES);
  await page.getByRole('button', { name: 'People' }).click();
  const box = page.getByRole('dialog', { name: 'People' });
  await box.getByRole('button', { name: /^Jo/ }).click();
  const contact = box.locator('.contact');
  await expect(contact.getByRole('link')).toHaveCount(0); // nothing to copy or open yet
  await expect(contact.getByRole('button', { name: /^Copy/ })).toHaveCount(0);

  await contact.getByLabel('Email', { exact: true }).fill(' jo@example.org ');
  await expect(contact.getByRole('link', { name: 'Write an email' })).toHaveAttribute('href', 'mailto:jo@example.org');
  await expect(contact.getByRole('link', { name: 'Write an email' })).toHaveAttribute('target', '_blank');
  // The copy icon sits inside the box, with no word on it (the user, 2026-12-09).
  await expect(contact.locator('.box').filter({ has: page.getByLabel('Email', { exact: true }) }).getByRole('button', { name: 'Copy Email' })).toHaveText('');
  await contact.getByRole('button', { name: 'Copy Email' }).click();
  await expect(contact.getByRole('button', { name: 'Email: Copied' })).toHaveAttribute('title', 'Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('jo@example.org');
  await expect(contact.getByRole('button', { name: 'Copy Email' })).toHaveAttribute('title', 'Copy'); // back after a moment

  await contact.getByLabel('LinkedIn', { exact: true }).fill('linkedin.com/in/jo');
  await expect(contact.getByRole('link', { name: 'Open the LinkedIn page' })).toHaveAttribute('href', 'https://linkedin.com/in/jo');
  await contact.getByRole('button', { name: 'Copy LinkedIn' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('linkedin.com/in/jo');

  await contact.getByLabel('Email', { exact: true }).fill('');
  await expect(contact.getByRole('link', { name: 'Write an email' })).toHaveCount(0);
});

// Pictures in Credits (the user, 2026-12-19): each person's dot; a click on it adds a picture for someone who has none,
// or changes one a helper added. A picture someone chose for themselves is never replaced: their dot is no button.
test('credits show each person’s dot, and a picture can be added for someone without one, never over their own', async ({ page }) => {
  const own = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
  const ana = { ...jo, id: 'ana00001', name: 'Ana', role: 'Writer', who: 'Ana', picture: own };
  await setUp(page, '#/Trailer', {
    ...FILES,
    'Trailer/script.md': `---\ntitle: Trailer\ncredits: [{"id":"jo000001","name":"Jo","role":"Editor"},{"id":"ana00001","name":"Ana","role":"Writer"},{"id":"sam00001","name":"Sam","role":"Narrator"}]\n---\n\n${row}`,
    [`${PEOPLE}/20261110T100000Z_ana00001_aaaaaaaa.json`]: JSON.stringify(ana),
    // You (Sam), with a picture of your own: still yours to change from here.
    [`${PEOPLE}/20261110T100000Z_sam00001_aaaaaaaa.json`]: JSON.stringify({ ...ana, id: 'sam00001', name: 'Sam', who: 'Sam' }),
  });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  const box = await openCredits(page);
  await expect(box.locator('.credit .person-dot')).toHaveCount(3);
  await expect(box.locator('.credit .person-dot img')).toHaveCount(2); // Ana's own and yours
  await expect(box.getByRole('button', { name: 'Change a picture of Sam' })).toBeVisible();
  await expect(box.getByRole('button', { name: /picture of Ana/ })).toHaveCount(0);
  await expect(box.getByTitle("Ana's own picture: only they can change it")).toBeVisible();

  // Jo has none: their dot adds one, kept small in the folder with who added it.
  await box.getByRole('button', { name: 'Add a picture of Jo' }).click();
  const photo = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 200;
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#00ff00';
    pen.fillRect(0, 0, 300, 200);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await box.getByLabel('A photo of Jo').setInputFiles({ name: 'jo.png', mimeType: 'image/png', buffer: Buffer.from(photo, 'base64') });
  const newestJo = async () => (await readJsonFiles(page, PEOPLE)).filter((p) => p.id === 'jo000001').sort((a, b) => String(a.when).localeCompare(String(b.when))).at(-1);
  await expect.poll(async () => (await newestJo())?.pictureBy).toBe('Sam');
  expect(String((await newestJo())?.picture)).toMatch(/^data:image\/jpeg;base64,/);
  await expect(box.locator('.credit .person-dot img')).toHaveCount(3);
  await expect(box.getByRole('button', { name: 'Change a picture of Jo' })).toBeVisible();
  await expect(box.getByRole('button', { name: 'Place it…' })).toBeVisible();

  // A helper's picture can be taken away again: Jo's letter comes back.
  await box.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect.poll(async () => (await newestJo())?.picture).toBeUndefined();
  await expect(box.locator('.credit .person-dot img')).toHaveCount(2);
  // Ana's own picture was never written over.
  expect((await readJsonFiles(page, PEOPLE)).filter((p) => p.id === 'ana00001')).toHaveLength(1);
});
