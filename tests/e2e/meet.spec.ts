import { expect, test, type Page } from './base';
import { MEET, TOURS } from '../toursteps';
import { EXAMPLE, setUp } from './folder';

// HP-9: Meet the helpers, the tour's optional last part (screens/Tour.md): one card per helper that is on, each sign
// ringed, ending on Settings › Helpers; from a tour's last card and the welcome.
const knobs = (...more: { name: string; value: string }[]) => ({ storageState: { cookies: [], origins: [{ origin: 'http://localhost:4173', localStorage: [{ name: 'tour-skipped', value: 'yes' }, { name: 'welcome-seen', value: 'yes' }, ...more] }] } });
test.use(knobs());

async function openExample(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
}

const card = (page: Page) => page.getByRole('dialog', { name: 'Tour' });
const settings = (page: Page) => page.getByRole('dialog', { name: 'Settings' });
const bar = (page: Page) => page.locator('.example');
// Meet the helpers from a tour's last card: History's tour (the example's bar lost its link, KP-77).
async function meetHelpers(page: Page) {
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute('aria-current', 'page');
  await bar(page).getByRole('button', { name: 'Take the tour' }).click();
  await expect(card(page)).toContainText(`History · 1 of ${TOURS.history.length}`);
  for (let i = 0; i < TOURS.history.length; i++) await page.keyboard.press('ArrowRight');
  await card(page).getByRole('button', { name: 'Meet the helpers' }).click();
}
const met = (page: Page) => page.evaluate(() => (localStorage.getItem('helpers-met') ?? '').split(' ').filter(Boolean));
const section = (page: Page, name: string) => settings(page).getByRole('navigation', { name: 'Sections' }).getByRole('button', { name });
// The helpers that start on: every one but the speaker list.
const ON = MEET.filter((step) => step.helper !== 'speaker-list');

test('Meet the helpers from a tour\'s end (Back returns to it): a card for every helper that is on, its sign ringed, then Settings › Helpers', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openExample(page);
  await meetHelpers(page);
  for (const [i, step] of ON.entries()) {
    await expect(card(page)).toContainText(`Helpers · ${i + 1} of ${ON.length}`);
    await expect(card(page).getByRole('heading', { name: step.title })).toBeVisible();
    await expect(card(page)).toContainText(step.text);
    await expect(card(page).getByRole('button')).toHaveText([...(step.demo ? ['Again'] : []), 'Turn this helper off…', 'Back', i === ON.length - 1 ? 'Finish' : 'Next']);
    // The sign itself is on screen, clear of the top bar and the column heads, and the ring is round it.
    const sign = page.locator(step.sign ?? `[data-tour="${step.target}"]`).first();
    await expect(sign).toHaveClass(/tour-on/);
    await expect(sign).toBeVisible();
    await expect(sign).toBeInViewport();
    await expect.poll(async () => {
      const [ring, box] = [await page.locator('.tour .hole').boundingBox(), await sign.boundingBox()];
      return !!ring && !!box && Math.abs(ring.x - (box.x - 6)) <= 4 && Math.abs(ring.y - (box.y - 6)) <= 4;
    }, step.title).toBe(true);
    const covered = await sign.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const top = document.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2).find((at) => !at.closest('.tour'));
      return !(top && (el.contains(top) || top.contains(el)));
    });
    expect(covered, `${step.title}: its sign is under something`).toBe(false);
    // What a card holds up is there for its card only.
    await expect(page.locator('.act-dots')).toHaveCount(step.dots ? 1 : 0);
    await expect(page.getByText('Drop here', { exact: true }).first()).toBeVisible({ visible: !!step.drop });
    // The gesture's pointer, once per card; a card with a demo (TR-2) acts the gesture out instead (tour.spec.ts).
    await expect(page.locator('.tour .pointer')).toHaveCount(step.demo ? 0 : 1);
    await expect(page.locator('.tour .demo')).toHaveCount(step.demo ? 1 : 0);
    await card(page).getByRole('button', { name: i === ON.length - 1 ? 'Finish' : 'Next' }).click();
  }
  // The last stop: Settings › Helpers, nothing lit. Every helper shown is met, so none introduces itself later.
  await expect(card(page)).toHaveCount(0);
  await expect(section(page, 'Helpers')).toHaveAttribute('aria-current', 'true');
  await expect(settings(page).getByRole('heading', { name: 'Help and helpers' })).toBeInViewport();
  await expect(settings(page).locator('.check.lit')).toHaveCount(0);
  expect((await met(page)).sort()).toEqual(ON.map((step) => step.helper).sort());
  await settings(page).getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('.tour-on')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Unfold' })).toBeVisible(); // the timeline is folded again
  await page.getByLabel('Dialogue, row 1').click();
  await page.waitForTimeout(1500); // two looks of the intro: no helper's own card comes
  await expect(page.getByText('Helper · shown once')).toHaveCount(0);
});

test('a tour\'s last card offers it; Back on the first helper returns to that card, on its tab', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('tour-skipped'));
  await openExample(page);
  await expect(card(page)).toContainText('Write · 1 of');
  await page.getByRole('button', { name: 'Skip tour' }).click();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await bar(page).getByRole('button', { name: 'Take the tour' }).click();
  await expect(card(page)).toContainText(`History · 1 of ${TOURS.history.length}`);
  for (let i = 0; i < TOURS.history.length; i++) await page.keyboard.press('ArrowRight');
  await expect(card(page).getByRole('heading', { name: 'Your turn' })).toBeVisible();
  await expect(card(page).getByRole('button')).toHaveText(['Meet the helpers', 'Back', 'Start playing']);
  await card(page).getByRole('button', { name: 'Meet the helpers' }).click();
  // It plays on Write.
  await expect(card(page)).toContainText(`Helpers · 1 of ${ON.length}`);
  await expect(page.getByRole('button', { name: /^Write/ }).first()).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('ArrowRight');
  await expect(card(page)).toContainText('Helpers · 2 of');
  await page.keyboard.press('ArrowLeft');
  await card(page).getByRole('button', { name: 'Back' }).click();
  await expect(card(page)).toContainText('History tour');
  await expect(card(page).getByRole('heading', { name: 'Your turn' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.act-dots')).toHaveCount(0);
  // Esc in the helpers part leaves it without skipping the tours.
  await card(page).getByRole('button', { name: 'Meet the helpers' }).click();
  await expect(card(page)).toContainText('Helpers · 1 of');
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('tour-seen'))).toContain('history');
});

test('Turn this helper off… opens Settings at that helper; closed, the same card is back, or the next once it is off', async ({ page }) => {
  await openExample(page);
  await meetHelpers(page);
  // The helpers part starts once Write's rows are drawn: a key pressed before its first card shows is lost.
  await expect(card(page)).toContainText(`Helpers · 1 of ${ON.length}`);
  await page.keyboard.press('ArrowRight');
  await expect(card(page).getByRole('heading', { name: '⋯ means there is a menu' })).toBeVisible();
  await card(page).getByRole('button', { name: 'Turn this helper off…' }).click();
  await expect(card(page)).toHaveCount(0);
  await expect(page.locator('.act-dots')).toHaveCount(0); // not left over the window
  const tick = settings(page).getByRole('checkbox', { name: /⋯ on things that have a menu/ });
  await expect(tick).toBeInViewport();
  await expect(settings(page).locator('.check.lit').nth(1)).toContainText('⋯');
  // Settings scrolls with the wheel while the tour waits behind it.
  const body = settings(page).locator('.body');
  const before = await body.evaluate((el) => el.scrollTop);
  await tick.hover();
  await page.mouse.wheel(0, 200);
  await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(before);
  await settings(page).getByRole('button', { name: 'Done' }).click();
  await expect(card(page)).toContainText(`Helpers · 2 of ${ON.length}`);
  await expect(card(page).getByRole('heading', { name: '⋯ means there is a menu' })).toBeVisible();
  await expect(page.locator('.act-dots')).toHaveCount(1);
  // Switched off there: its card is gone, the next helper's is in its place and the count is one less.
  await card(page).getByRole('button', { name: 'Turn this helper off…' }).click();
  await tick.uncheck();
  await page.keyboard.press('Escape');
  await expect(card(page)).toContainText(`Helpers · 2 of ${ON.length - 1}`);
  await expect(card(page).getByRole('heading', { name: 'Keys for the row you are in' })).toBeVisible();
  await expect(page.locator('.act-dots')).toHaveCount(0);
});

test.describe('with other switches', () => {
  test.use(knobs({ name: 'helpers-off', value: 'pencils wheel-zoom' }, { name: 'helpers-on', value: 'speaker-list' }));
  test('a helper switched off has no card, and the speaker list, switched on, has one', async ({ page }) => {
    await openExample(page);
    await meetHelpers(page);
    const titles: string[] = [];
    for (let i = 0; i < MEET.length - 2; i++) {
      await expect(card(page)).toContainText(`Helpers · ${i + 1} of ${MEET.length - 2}`);
      titles.push(await card(page).getByRole('heading').innerText());
      if (titles[i] === 'Pick the speaker from a list') await expect(page.locator('.speaker .opens.tour-on').first()).toBeInViewport();
      await page.keyboard.press('ArrowRight');
    }
    expect(titles).toEqual(MEET.filter((step) => step.helper !== 'pencils' && step.helper !== 'wheel-zoom').map((step) => step.title));
    await expect(section(page, 'Helpers')).toHaveAttribute('aria-current', 'true');
  });
});

test.describe('with every helper off', () => {
  test.use(knobs({ name: 'helpers-all-off', value: 'yes' }));
  test('there is no card: it goes straight to Settings › Helpers', async ({ page }) => {
    await openExample(page);
    await meetHelpers(page);
    await expect(section(page, 'Helpers')).toHaveAttribute('aria-current', 'true');
    await expect(card(page)).toHaveCount(0);
  });
});

test.describe('on the first open', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('Meet the helpers on the welcome opens the example at its script and plays the helpers part, not the tour', async ({ page }) => {
    await page.goto('./');
    const welcome = page.getByRole('region', { name: 'Welcome' });
    await expect(welcome.getByRole('button')).toHaveText(['', 'Take the tour', 'Meet the helpers', 'Turn helpers off']);
    await welcome.getByRole('button', { name: 'Meet the helpers' }).click();
    await expect(card(page)).toContainText(`Helpers · 1 of ${ON.length}`);
    await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
    await expect(welcome).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(card(page)).toHaveCount(0);
    await page.waitForTimeout(500); // a window: Write's tour would have started
    await expect(card(page)).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('tour-skipped'))).toBeNull();
  });
});

// TR-4 (the user's pick): the ? menu's Meet the helpers plays on the script that is open, the team's too; Join's card
// shows History itself and the replies card a picture of the list; Settings › Helpers plays them again; the ? menu's
// Take the tour opens the example.
test.describe('in the team\'s folder', () => {
  test.use(knobs({ name: 'local-folder', value: 'skipped' }));
  test('the ? menu plays the helpers on your own script, Settings plays them again, and Take the tour opens the example', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await setUp(page, '#/Ep', { 'Ep/script.md': EXAMPLE.replace('status: in review', 'status: draft') });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  const help = async (item: string) => {
    await page.getByRole('button', { name: 'Help and version' }).click();
    await page.getByRole('menuitem', { name: item }).click();
  };
  await help('Meet the helpers');
  await expect(card(page)).toContainText(`Helpers · 1 of ${ON.length}`);
  await expect(bar(page)).toHaveCount(0); // still the team's script, not the example
  const join = ON.findIndex((step) => step.helper === 'join');
  for (let i = 0; i < join; i++) await page.keyboard.press('ArrowRight');
  await expect(card(page).getByRole('heading', { name: 'Join versions in History' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.signs .base.tour-on')).toBeInViewport();
  await page.keyboard.press('ArrowRight');
  await expect(card(page).getByRole('heading', { name: 'Where replies to you show' })).toBeVisible();
  await expect(card(page).locator('.peek .replies')).toBeVisible(); // a picture: inert, hidden from screen readers
  await expect(page.getByRole('button', { name: /^Write/ }).first()).toHaveAttribute('aria-current', 'page');
  await card(page).getByRole('button', { name: 'Finish' }).click();
  await expect(section(page, 'Helpers')).toHaveAttribute('aria-current', 'true');
  await settings(page).getByRole('button', { name: 'Meet the helpers' }).click();
  await expect(settings(page)).toHaveCount(0);
  await expect(card(page)).toContainText(`Helpers · 1 of ${ON.length}`);
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
  await help('Take the tour');
  await expect(card(page)).toContainText('Write · 1 of');
  await expect(bar(page)).toBeVisible();
});
});
