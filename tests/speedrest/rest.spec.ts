import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '../e2e/base';
import { open, SCRIPT, TEXT } from '../e2e/long';
import { setUp } from '../e2e/folder';
import { TABS, TOURS, type Tab } from '../../src/lib/tour';

// AR-10 (the user, 2026-12-10: go as a one-off run): the screens the speed session (tests/speed) doesn't reach,
// measured once on the 240-row script at full speed and with the processor slowed 4×: the wiki (pages and its
// calculator), Feedback, the tour, the script list, the Planning panel and Find. Each area's readings (name and ms)
// go to speed-rest/<area>/<rate>x-1.json for `scripts/speed.ts sum`. Run by `npm run speed:rest`, never on a PR.
const RATES = [1, 4];
const OUT = 'speed-rest';
type Win = { sensors: { readings(): { name: string; ms: number; input: string; data: unknown }[] } };

// The example's wiki (docs/example/wiki), its calculator in wiki/assets where pages look for it.
function exampleWiki(): Record<string, string> {
  const files: Record<string, string> = {};
  const walk = (dir: string, to: string) => {
    for (const name of readdirSync(dir)) {
      const from = join(dir, name);
      if (statSync(from).isDirectory()) walk(from, `${to}/${name}`);
      else files[name.endsWith('.html') ? `wiki/assets/${name}` : `${to}/${name}`] = readFileSync(from, 'utf8');
    }
  };
  walk('docs/example/wiki', 'wiki');
  return files;
}
const EXAMPLE = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const PLAN = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/plan.md', 'utf8');
const LONG_DIR = SCRIPT.split('/')[0];

const AREAS: Record<string, (page: Page) => Promise<void>> = {
  // The list of 31 scripts: open, For me and back, the Wiki, People and Files windows, then a script.
  async list(page) {
    const more = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`Episode ${String(i + 10).padStart(2, '0')}/script.md`, EXAMPLE]));
    await page.setViewportSize({ width: 1280, height: 700 });
    await setUp(page, '', { [SCRIPT]: TEXT, ...more });
    await expect(page.getByRole('group', { name: 'Show' })).toBeVisible();
    await page.getByRole('button', { name: /^For me/ }).click();
    await page.getByRole('button', { name: /^All/ }).click();
    for (const name of ['Wiki', 'People', 'Files']) {
      await page.getByRole('button', { name, exact: true }).click();
      await page.waitForTimeout(800);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    }
    await page.getByText('A Long One').first().click();
    await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  },
  // The wiki in Write's side panel: the list, search, a page with its calculator, a [[link]], back, a source.
  async wiki(page) {
    await open(page, exampleWiki());
    await page.getByRole('button', { name: 'Open the wiki' }).click();
    const wiki = page.getByRole('complementary', { name: 'Wiki' });
    await expect(wiki.getByText(/\d+ pages? · \d+ sources?/)).toBeVisible();
    await wiki.getByLabel('Search the wiki').pressSequentially('chloroplast', { delay: 40 });
    await wiki.getByLabel('Search the wiki').fill('');
    await wiki.getByRole('button', { name: /^Style guide/ }).click();
    await expect(wiki.getByRole('heading', { name: 'Style guide', level: 2 })).toBeVisible();
    const calc = wiki.frameLocator('iframe[title="reading-time.html"]');
    await expect(calc.locator('input').first()).toBeVisible();
    await calc.locator('input').first().pressSequentially('450', { delay: 60 });
    await wiki.getByRole('link', { name: 'Glossary' }).first().click();
    await expect(wiki.getByRole('heading', { name: 'Glossary', level: 2 })).toBeVisible();
    await wiki.getByRole('button', { name: '‹ Wiki' }).click();
    await wiki.getByRole('button', { name: /Recording: tips/ }).click();
    await expect(wiki.getByRole('img').first()).toBeVisible();
    await wiki.getByRole('button', { name: '‹ Wiki' }).click();
    await wiki.getByRole('button', { name: /How Leaves Make Food/ }).click();
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Open the wiki wide' }).click();
    await page.getByRole('button', { name: 'Narrow the wiki' }).click();
  },
  // The Planning panel beside the long script: open it, edit the plan, tick, click away, close.
  async planning(page) {
    await open(page, { [`${LONG_DIR}/plan.md`]: PLAN });
    await page.getByRole('button', { name: 'Open planning' }).click();
    await page.getByRole('group', { name: 'The plan, click or Enter to edit' }).click();
    const notes = page.getByLabel('Planning notes');
    await notes.press('Control+End');
    await notes.pressSequentially('\n- [ ] Check the long script reads well', { delay: 40 });
    await page.waitForTimeout(2000);
    await page.getByLabel('Dialogue, row 1', { exact: true }).click();
    await page.getByRole('checkbox').first().click();
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Close planning' }).click();
  },
  // Find on the long script: a word on nearly every row typed a letter at a time, through its matches, a rare word,
  // then Replace all.
  async find(page) {
    await open(page);
    await page.getByRole('button', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Find and replace' }).click();
    const box = page.getByLabel('Find', { exact: true });
    await box.pressSequentially('sugar', { delay: 60 });
    await expect(page.getByRole('search').getByRole('status')).toContainText(/\d/);
    for (let i = 0; i < 5; i++) await box.press('Enter');
    await page.getByRole('button', { name: 'Whole words' }).click();
    await box.fill('');
    await box.pressSequentially('chlorophyll', { delay: 60 });
    await box.press('Enter');
    await expect(page.getByLabel(`Dialogue, row 200`, { exact: true })).toBeInViewport();
    await box.fill('sugar');
    await page.getByLabel('Replace with').fill('glucose');
    await page.getByRole('button', { name: 'Replace all' }).click();
    await expect(page.getByRole('search').getByRole('status')).toContainText(/no|0/i);
    await page.waitForTimeout(2500);
    await page.keyboard.press('Escape');
  },
  // Feedback on the long script: pick a row on screen in the middle of the script, its pictures, the note; then pick the
  // page beside the script (taller than the window), then off. AR-10a's first reading clicked a row that was above the
  // window, so the page itself was picked and drawn whole.
  async feedback(page) {
    await page.context().route('https://github.com/**', (r) => r.fulfill({ body: 'GitHub' }));
    await open(page);
    await page.getByLabel(`Dialogue, row 1`, { exact: true }).hover();
    for (let i = 0; i < 20; i++) await page.mouse.wheel(0, 800);
    await page.getByRole('button', { name: 'Help and version' }).click();
    await page.getByRole('menuitem', { name: 'Feedback…' }).click();
    const at = await page.evaluate(() => {
      const r = [...document.querySelectorAll('[data-row] textarea')].map((e) => e.getBoundingClientRect()).find((b) => b.top > 150 && b.top < innerHeight - 200)!;
      return { x: r.x, y: r.y };
    });
    for (let x = 0; x < 10; x++) await page.mouse.move(at.x + 20 + x * 40, at.y + 10 + x * 5);
    await page.mouse.click(at.x + 30, at.y + 10);
    const panel = page.getByRole('region', { name: 'Feedback' });
    await expect(panel.getByRole('heading')).toContainText('Dialogue');
    await expect(panel.getByRole('img', { name: 'The part, outlined' })).toBeVisible({ timeout: 30000 });
    await panel.getByRole('textbox').pressSequentially('Hard to read at this size.', { delay: 40 });
    await panel.getByLabel("Cover the script's words and names").uncheck();
    await expect(panel.getByRole('img', { name: 'The part, outlined' })).toBeVisible({ timeout: 30000 });
    await panel.getByRole('button', { name: 'Pick again' }).click();
    const beside = await page.evaluate(() => {
      for (let x = 2; x < innerWidth; x += 4) if (document.elementFromPoint(x, 400)!.getBoundingClientRect().height > 10 * innerHeight) return x;
      return 0;
    });
    await page.mouse.click(beside, 400);
    await expect(panel.getByRole('img', { name: 'The part, outlined' })).toBeVisible({ timeout: 30000 });
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
  },
  // The tour in the example: every tab's steps, one after another.
  async tour(page) {
    await page.addInitScript(() => localStorage.removeItem('tour-skipped'));
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto('./');
    await page.getByRole('button', { name: 'Open the example' }).click();
    await page.getByText('How Photosynthesis Works').click();
    const card = page.getByRole('dialog', { name: 'Tour' });
    for (const tab of Object.keys(TOURS) as Tab[]) {
      if (tab !== 'write') await page.getByRole('button', { name: new RegExp(`^${TABS[tab]}`) }).first().click();
      for (const [i] of TOURS[tab].entries()) {
        await expect(card).toContainText(`${TABS[tab]} · ${i + 1} of ${TOURS[tab].length}`);
        await card.getByRole('button', { name: 'Next' }).click();
      }
      await card.getByRole('button', { name: 'Start playing' }).click();
      await expect(card).toHaveCount(0);
    }
  },
};

for (const rate of RATES) {
  for (const [area, run] of Object.entries(AREAS)) {
    test(`${area} at ${rate}× slower`, async ({ page }) => {
      test.setTimeout(rate * 120_000);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate });
      await page.addInitScript(() => localStorage.setItem('sensors', 'on'));
      await run(page);
      await page.waitForTimeout(1000);
      const readings = await page.evaluate(() => (window as unknown as Win).sensors.readings().map((r) => ({ name: r.name, ms: r.ms, input: r.input, data: r.data })));
      mkdirSync(`${OUT}/${area}`, { recursive: true });
      writeFileSync(`${OUT}/${area}/${rate}x-1.json`, JSON.stringify(readings));
      expect(readings.length).toBeGreaterThan(0);
    });
  }
}
