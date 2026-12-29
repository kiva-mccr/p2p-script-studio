import { expect, test, type Page } from './base';
import { still, exampleMenu, exampleTag } from './folder';
import { DEMOS, PARTS, TABS, type Demo, type Tab } from '../../src/lib/tour';
import { MEET, TOURS, toursOf } from '../toursteps';

// The guided tour in the example (AP-34, board 53). It plays only after Take the tour (KP-114): these start with it
// taken. Every helper has introduced itself (HP-8), so no intro's card follows a tour here.
test.use({ storageState: { cookies: [], origins: [{ origin: 'http://localhost:4173', localStorage: [{ name: 'tour-taken', value: 'yes' }, { name: 'helpers-met', value: 'dots row-keys wheel-zoom row-hold grip pencils speaker-list join' }] }] } });

async function openExample(page: Page, script = 'How Photosynthesis Works') {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText(script, { exact: true }).click();
}

const card = (page: Page) => page.getByRole('dialog', { name: 'Tour' });

// Every step's part is on the page and on screen: a feature that moved or went away fails here, so the tour is
// updated with it.
test('every tab plays its tour by itself once, each step on screen, then hands over', async ({ page }) => {
  await openExample(page);
  for (const tab of Object.keys(TOURS) as Tab[]) {
    if (tab !== 'write') await page.getByRole('button', { name: new RegExp(`^${TABS[tab]}`) }).first().click();
    const steps = TOURS[tab];
    for (const [i, step] of steps.entries()) {
      await expect(card(page)).toContainText(`${TABS[tab]} · ${i + 1} of ${steps.length}`);
      await expect(card(page).getByRole('heading', { name: step.title })).toBeVisible();
      const part = page.locator(`[data-tour="${step.target}"]`).first();
      await expect(part).toHaveClass(/tour-on/);
      await expect(part).toBeInViewport();
      // …and not under the top bar, which stays up over the page (an Assets step was ringed there, behind the tabs).
      const hidden = await part.evaluate((el) => {
        const bar = document.querySelector('header');
        return !!bar && !bar.contains(el) && el.getBoundingClientRect().top < bar.getBoundingClientRect().bottom;
      });
      expect(hidden, `${tab} step "${step.title}" is under the top bar`).toBe(false);
      await card(page).getByRole('button', { name: 'Next' }).click();
    }
    await expect(card(page).getByRole('heading', { name: 'Your turn' })).toBeVisible();
    await card(page).getByRole('button', { name: 'Start playing' }).click();
    await expect(card(page)).toHaveCount(0);
  }
  // Seen: going back to a tab doesn't play it again, nor does a reload.
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await page.reload();
  await expect(page.getByText('Every leaf you have ever seen is running a tiny factory.')).toBeVisible();
  await page.waitForTimeout(500); // a window: the tour would have shown
  await expect(card(page)).toHaveCount(0);
});

// BX-24c (Kiva 2026-12-29: "different smaller examples for different things or parts of the tutorial"): each small
// example is named with its part on the list, plays only its own cards, and its last card names the next part.
for (const [n, script, next] of [[2, 'Follow One Raindrop', 'Why Is the Sky Blue?'], [3, 'Why Is the Sky Blue?', 'the whole tour']] as const) {
  test(`Part ${n} of the tour plays its own cards on ${script}`, async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Open the example' }).click();
    for (const { what } of Object.values(PARTS)) await expect(page.getByText(what, { exact: true })).toBeVisible();
    await page.getByText(script, { exact: true }).click();
    for (const [tab, steps] of Object.entries(toursOf(n)) as [Tab, (typeof TOURS)[Tab]][]) {
      if (tab !== 'write') await page.getByRole('button', { name: new RegExp(`^${TABS[tab]}`) }).first().click();
      for (const [i, step] of steps.entries()) {
        await expect(card(page)).toContainText(`${TABS[tab]} · ${i + 1} of ${steps.length}`);
        await expect(card(page).getByRole('heading', { name: step.title })).toBeVisible();
        const part = page.locator(`[data-tour="${step.target}"]`).first();
        await expect(part).toHaveClass(/tour-on/);
        await expect(part).toBeInViewport();
        await card(page).getByRole('button', { name: 'Next' }).click();
      }
      await expect(card(page).getByRole('heading', { name: 'Your turn' })).toBeVisible();
      if (tab === Object.keys(toursOf(n)).at(-1)) await expect(card(page)).toContainText(next);
      await card(page).getByRole('button', { name: 'Start playing' }).click();
      await expect(card(page)).toHaveCount(0);
    }
    // A tab this part has no cards for plays none by itself; Take the tour there starts the part on Write.
    await page.getByRole('button', { name: 'History', exact: true }).click();
    await expect(page.getByRole('navigation', { name: 'Versions' })).toBeVisible();
    await page.waitForTimeout(500); // a window: a tour would have shown
    await expect(card(page)).toHaveCount(0);
    await exampleMenu(page, 'Take the tour');
    await expect(card(page)).toContainText('Write · 1 of');
  });
}

test('Part 3 on the Short once unpublished starts at once on the exports, and never offers the helpers', async ({ page }) => {
  await openExample(page, 'Why Is the Sky Blue?');
  await expect(card(page)).toContainText('Write · 1 of 3');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Unpublish to edit' }).click();
  await expect(page.getByText('Published, so the script is locked.')).toHaveCount(0);
  await exampleMenu(page, 'Take the tour');
  await expect(card(page)).toContainText('Write · 1 of 1', { timeout: 2000 });
  await expect(card(page).getByRole('heading', { name: 'Export for what comes next' })).toBeVisible();
  await card(page).getByRole('button', { name: 'Next' }).click();
  await expect(card(page).getByRole('heading', { name: 'Your turn' })).toBeVisible();
  await expect(card(page).getByRole('button', { name: 'Meet the helpers' })).toHaveCount(0);
});

test('Skip tour stops the tours on every tab, and Take the tour plays one again', async ({ page }) => {
  await openExample(page);
  await expect(card(page)).toBeVisible();
  // While a step shows, the page behind can't be clicked.
  await page.getByRole('button', { name: /^Review/ }).first().click({ force: true });
  await expect(card(page)).toContainText('Write · 1 of');
  await page.keyboard.press('ArrowRight');
  await expect(card(page)).toContainText('Write · 2 of');
  await page.keyboard.press('ArrowLeft');
  await expect(card(page)).toContainText('Write · 1 of');
  await card(page).getByRole('button', { name: 'Skip tour' }).click();
  await expect(card(page)).toHaveCount(0);
  for (const tab of ['Review', 'Assets', 'History']) {
    await page.getByRole('button', { name: new RegExp(`^${tab}`) }).first().click();
    await page.waitForTimeout(500); // a window: the tour would have shown
    await expect(card(page)).toHaveCount(0);
  }
  await exampleMenu(page, 'Take the tour');
  await expect(card(page)).toContainText('History · 1 of');
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
});

test('the tour only shows in the example', async ({ page }) => {
  await openExample(page);
  await expect(card(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await exampleMenu(page, 'Open your scripts folder');
  await expect(exampleTag(page)).toHaveCount(0);
});

// The timeline's step opens its drawer to talk about it, and leaving the step folds it again, if it was folded.
test('the timeline step unfolds the drawer, and folds it again after', async ({ page }) => {
  await openExample(page, 'Follow One Raindrop');
  const steps = toursOf(2).write;
  const at = steps.findIndex((s) => s.target === 'timeline');
  const last = steps.findLastIndex((s) => s.target === 'timeline'); // two steps on it since KP-80; the drawer stays open between
  const bar = page.locator('[data-tour="timeline"] .foldbar');
  await expect(card(page)).toContainText('Write · 1 of');
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  for (let i = 0; i < at; i++) await page.keyboard.press('ArrowRight');
  await expect(card(page).getByRole('heading', { name: steps[at].title })).toBeVisible();
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
  for (let i = at; i < last; i++) {
    await page.keyboard.press('ArrowRight');
    await expect(card(page).getByRole('heading', { name: steps[i + 1].title })).toBeVisible();
    await expect(bar).toHaveAttribute('aria-expanded', 'true');
  }
  await page.keyboard.press('ArrowRight');
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowLeft');
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
  // Skipping on the step folds it too, and the tour never changes what this browser remembers.
  await page.keyboard.press('Escape');
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => localStorage.getItem('timeline-open'))).not.toBe('1');
  // Already open, it stays open.
  await bar.click();
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
  await exampleMenu(page, 'Take the tour');
  await expect(card(page)).toContainText('Write · 1 of');
  for (let i = 0; i < at; i++) await page.keyboard.press('ArrowRight');
  await expect(card(page).getByRole('heading', { name: steps[at].title })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(card(page).getByRole('heading', { name: steps[at + 1].title })).toBeVisible();
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
});

// The wiki's step shows the side panel's Wiki tab, and leaving it puts the panel back as it was.
test('the wiki step shows the Wiki tab, and puts the panel back after', async ({ page }) => {
  await openExample(page);
  const steps = TOURS.write;
  const at = steps.findIndex((s) => s.wiki);
  await expect(card(page)).toContainText('Write · 1 of');
  const wasOpen = await page.getByRole('complementary', { name: 'Wiki' }).count();
  expect(wasOpen).toBe(0);
  for (let i = 0; i < at; i++) await page.keyboard.press('ArrowRight');
  await expect(card(page).getByRole('heading', { name: steps[at].title })).toBeVisible();
  const wiki = page.getByRole('complementary', { name: 'Wiki' });
  await expect(wiki).toHaveClass(/tour-on/);
  await expect(wiki.getByText('Recording: tips & checks')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(card(page).getByRole('heading', { name: steps[at + 1].title })).toBeVisible();
  await expect(wiki).toHaveCount(0);
  await page.keyboard.press('ArrowLeft');
  await expect(wiki).toBeVisible();
  // Skipping on the step puts it back too.
  await page.keyboard.press('Escape');
  await expect(wiki).toHaveCount(0);
});

// Issue #202: Write's tour ends by opening the ? menu, then showing Feedback mode in use (its strip, and the orange
// outline on a row), so everyone knows it's there. Both go when the step is left, and the tour's keys keep working.
test('the last steps open the ? menu, then show Feedback mode, and put both away after', async ({ page }) => {
  await openExample(page);
  const steps = TOURS.write;
  const menuAt = steps.findIndex((s) => s.show === 'menu');
  const menu = page.getByRole('menu', { name: 'Help and version' });
  const strip = page.locator('[data-tour-clear]');
  await expect(card(page)).toContainText('Write · 1 of');
  for (let i = 0; i < menuAt; i++) await page.keyboard.press('ArrowRight');
  await expect(card(page).getByRole('heading', { name: steps[menuAt].title })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Feedback…' })).toBeVisible();
  await expect(menu).toHaveClass(/tour-on/);
  // Keys pressed fast past the timeline's step: it woke after its drawer slid open and ringed the timeline instead.
  await page.waitForTimeout(400); // a window: the timeline step would have woken
  await expect(page.locator('[data-tour="timeline"]')).not.toHaveClass(/tour-on/);
  await expect(menu).toHaveClass(/tour-on/);
  await card(page).getByRole('button', { name: 'Next' }).click();
  await expect(card(page).getByRole('heading', { name: steps[menuAt + 1].title })).toBeVisible();
  await expect(menu).toHaveCount(0);
  await expect(strip).toContainText('click a part');
  await expect(strip).toBeInViewport();
  // The outline is round a row on screen, as if the pointer were over it.
  const ring = page.locator('[data-feedback-ring]');
  await expect(ring).toHaveCount(1);
  await expect(ring).toBeInViewport();
  // Issue #328: the outlined row is lit (inside the tour's hole), and the card sits above or below it, never under
  // the outline, and clear of the strip.
  await expect(ring).toHaveAttribute('data-tour', 'feedback');
  // The ring and card glide to the step: measured until they settle (a fixed 300 ms wait measured mid-glide on a
  // loaded CI runner).
  const box = async (sel: string) => (await page.locator(sel).boundingBox())!;
  await expect.poll(async () => {
    const r = await box('[data-feedback-ring]'), hole = await box('.tour .hole'), c = await box('.tour [role="dialog"]');
    const s = await box('[data-tour-clear]');
    return {
      ringInHole: hole.x <= r.x && hole.y <= r.y && hole.x + hole.width >= r.x + r.width && hole.y + hole.height >= r.y + r.height,
      cardClearOfRing: c.y >= r.y + r.height || c.y + c.height <= r.y,
      cardAboveStrip: c.y + c.height <= s.y,
    };
  }).toEqual({ ringInHole: true, cardClearOfRing: true, cardAboveStrip: true });
  // Nothing is caught: the tour's Back still works, and Feedback mode goes with the step.
  await card(page).getByRole('button', { name: 'Back' }).click();
  await expect(strip).toHaveCount(0);
  await expect(ring).toHaveCount(0);
  await expect(menu).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(card(page).getByRole('heading', { name: 'Your turn' })).toBeVisible();
  await expect(strip).toHaveCount(0);
  await expect(menu).toHaveCount(0);
  await card(page).getByRole('button', { name: 'Start playing' }).click();
  // Skipping on a step puts it away too.
  await exampleMenu(page, 'Take the tour');
  await expect(card(page)).toContainText('Write · 1 of');
  for (let i = 0; i < menuAt + 1; i++) await page.keyboard.press('ArrowRight');
  await expect(strip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
  await expect(strip).toHaveCount(0);
  // The real Feedback… still starts the real mode.
  await page.getByRole('button', { name: 'Help and version' }).click();
  await page.getByRole('menuitem', { name: 'Feedback…' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'click a part' })).toBeVisible();
});

// Issue #208: the ring stays on its part. In a 1920 × 911 window (the user's) it is round each step's part, all of
// it inside the window (the drawer's lower edge was drawn off screen), and it follows a part that moves without the
// page changing size.
test('the ring sits round each part, inside the window, and follows a part that moves', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 911 });
  await openExample(page);
  const ring = () => page.locator('.tour .hole').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return [r.left, r.top, r.right, r.bottom].map(Math.round);
  });
  const part = () => page.evaluate(() => {
    // A part marked data-tour-pieces is ringed round its pieces only; Feedback's outline with no room round it.
    const on = [...document.querySelectorAll('.tour-on')];
    const all = (on.length > 1 ? on.filter((el) => !el.hasAttribute('data-tour-pieces')) : on).map((el) => el.getBoundingClientRect());
    const plain = !!document.querySelector('.tour .hole.plain');
    const pad = plain ? 0 : 6, e = plain ? 0 : 3;
    const v = document.documentElement;
    return [Math.max(Math.min(...all.map((r) => r.left)) - pad, e), Math.max(Math.min(...all.map((r) => r.top)) - pad, e),
      Math.min(Math.max(...all.map((r) => r.right)) + pad, v.clientWidth - e), Math.min(Math.max(...all.map((r) => r.bottom)) + pad, v.clientHeight - e)].map(Math.round);
  });
  const steps = TOURS.write;
  for (const [i, step] of steps.entries()) {
    await expect(card(page)).toContainText(`Write · ${i + 1} of ${steps.length}`);
    await expect(card(page).getByRole('heading', { name: step.title })).toBeVisible();
    await expect.poll(async () => JSON.stringify(await ring()) === JSON.stringify(await part()), { message: step.title }).toBe(true);
    const [left, top, right, bottom] = await ring();
    expect(left >= 3 && top >= 3 && right <= 1917 && bottom <= 908, `${step.title}: ring inside the window`).toBe(true);
    if (i === 0) {
      // The row moves 40 px right; the page keeps its size.
      await page.locator('[data-tour="row"]').first().evaluate((el) => ((el as HTMLElement).style.translate = '40px 0'));
      await expect.poll(async () => (await ring())[0]).toBe(left + 40);
      await page.locator('[data-tour="row"]').first().evaluate((el) => ((el as HTMLElement).style.translate = ''));
    }
    await card(page).getByRole('button', { name: 'Next' }).click();
  }
});

// Kiva: the ring round Play, share and export (and Review's Approve or send back) was as wide as the bar's empty middle.
test('the actions step rings only the buttons, in Write and in Review', async ({ page }) => {
  await openExample(page);
  for (const tab of ['write', 'review'] as Tab[]) {
    if (tab === 'review') {
      await page.getByRole('button', { name: /^Review/ }).first().click();
      await exampleMenu(page, 'Take the tour'); // Esc on Write's tour skipped them all
    }
    const at = TOURS[tab].findIndex((s) => s.target === 'actions');
    await expect(card(page)).toContainText(`${TABS[tab]} · 1 of`);
    for (let i = 0; i < at; i++) await page.keyboard.press('ArrowRight');
    await expect(card(page).getByRole('heading', { name: TOURS[tab][at].title })).toBeVisible();
    // The ring slides 0.2 s once the step has measured its target: under load a fixed wait caught it still on the
    // step before, so wait for it to arrive on the buttons and for its slide to end.
    const ring = page.locator('.tour .hole');
    const first = page.locator('[data-tour="actions"] > [data-tour-piece]').first();
    await expect.poll(async () => (await ring.boundingBox())!.x - (await first.boundingBox())!.x).toBeGreaterThan(-10);
    await ring.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const hole = (await ring.boundingBox())!;
    const pieces = await page.locator('[data-tour="actions"] > [data-tour-piece]').evaluateAll((els) => {
      const rs = els.map((el) => el.getBoundingClientRect());
      return { left: Math.min(...rs.map((r) => r.left)), right: Math.max(...rs.map((r) => r.right)) };
    });
    expect(hole.x).toBeGreaterThan(pieces.left - 10);
    expect(hole.x + hole.width).toBeLessThan(pieces.right + 10);
    // Who was here is outside it (the ring's 6 px of room may touch its edge).
    const presence = (await page.getByRole('button', { name: 'Ana · 3 h ago' }).boundingBox())!;
    expect(presence.x + presence.width).toBeLessThan(hole.x + 7);
    await page.keyboard.press('Escape');
  }
});

// Kiva: scrolling while the tour showed caused lots of issues. The tour scrolls each part into view itself.
test('the page does not scroll while the tour shows, and does again after', async ({ page }) => {
  await openExample(page);
  await expect(card(page)).toContainText('Write · 1 of');
  await still(page); // the tour's own scroll to its part is done
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 600);
  await page.keyboard.press('PageDown');
  await page.waitForTimeout(300); // a window: the page stays
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await page.keyboard.press('Escape');
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
});

// Kiva saw a blue flash over the whole window going from the ? step to Feedback's: the ring's shadow, losing its blue
// part, grew to fill the window as it slid. It keeps both parts now (the blue see-through) and only the box slides.
test('the Feedback step keeps the same shadow parts, so nothing flashes, and lights its outline edge to edge', async ({ page }) => {
  await openExample(page);
  const steps = TOURS.write;
  const at = steps.findIndex((s) => s.show === 'feedback');
  await expect(card(page)).toContainText('Write · 1 of');
  for (let i = 0; i < at; i++) await page.keyboard.press('ArrowRight');
  await expect(card(page).getByRole('heading', { name: steps[at].title })).toBeVisible();
  const hole = page.locator('.tour .hole');
  await expect(hole).toHaveClass(/plain/);
  const { shadow, transition } = await hole.evaluate((el) => {
    el.classList.add('glide'); // as while it slides from the step before
    const css = getComputedStyle(el);
    return { shadow: css.boxShadow, transition: css.transitionProperty };
  });
  expect(shadow.split(/,(?![^(]*\))/)).toHaveLength(2);
  expect(shadow).toContain('rgba(0, 0, 0, 0)');
  expect(transition).not.toContain('all');
  expect(transition).not.toContain('box-shadow');
  // Once the box has slid there: no 6 px of white room round it.
  const ringed = page.locator('[data-tour="feedback"]');
  const room = async () => {
    const [ring, box] = [(await ringed.boundingBox())!, (await hole.boundingBox())!];
    return Math.abs(box.y - ring.y) <= 3 && Math.abs(box.height - ring.height) <= 6;
  };
  await expect.poll(room).toBe(true);
  const ring = (await ringed.boundingBox())!;
  // The step plays through: the pointer lands on the row, then the sample Feedback box shows beside it.
  await expect(page.getByRole('region', { name: 'Feedback, a sample' })).toHaveClass(/shown/);
  await expect(page.locator('.panel.demo .picture.shot img')).toBeVisible(); // the row's real picture, words covered (TR-5)
  const pointer = (await page.locator('svg.pointer').boundingBox())!;
  expect(pointer.y).toBeGreaterThan(ring.y);
  expect(pointer.y).toBeLessThan(ring.y + ring.height);
  // The tour's card stays clear of it.
  const sample = (await page.getByRole('region', { name: 'Feedback, a sample' }).boundingBox())!;
  const c = (await card(page).boundingBox())!;
  expect(c.x + c.width <= sample.x || c.x >= sample.x + sample.width || c.y + c.height <= sample.y || c.y >= sample.y + sample.height).toBe(true);
});

// AR-10k: the first step shows at once, and a later step's part is looked for only when its step comes. One still
// missing then (here taken off the page) is left out after a moment, and the count drops by one.
test('a later part missing when its step comes is left out, and the count drops', async ({ page }) => {
  await openExample(page);
  const steps = TOURS.write;
  const at = steps.findIndex((s) => s.target === 'presence');
  await expect(card(page)).toContainText(`Write · 1 of ${steps.length}`);
  for (let i = 1; i < at; i++) await card(page).getByRole('button', { name: 'Next' }).click();
  await expect(card(page)).toContainText(`Write · ${at} of ${steps.length}`);
  await page.locator('[data-tour="presence"]').evaluate((el) => el.remove());
  await card(page).getByRole('button', { name: 'Next' }).click();
  await expect(card(page)).toContainText(`Write · ${at + 1} of ${steps.length - 1}`);
  await expect(card(page).getByRole('heading', { name: steps[at + 1].title })).toBeVisible();
  await card(page).getByRole('button', { name: 'Back' }).click();
  await expect(card(page).getByRole('heading', { name: steps[at - 1].title })).toBeVisible();
});

// TR-2: a card that explains a gesture shows it. A ghost pointer acts it out once on a copy drawn over the page (never
// on the script), ↻ Again plays it once more, and with reduced motion its end is shown still, with nothing moving.
const END: Record<Demo, string[]> = { select: ['.words', '.box'], hold: ['.copy'], drag: ['.copy'], wheel: ['.window'], menu: ['.act-menu'], drop: ['.copy'], fold: ['.spot'] };

// Shows the card that carries a gesture's demo: in Review's tour, or in Meet the helpers.
async function toDemo(page: Page, demo: Demo) {
  await openExample(page);
  await expect(card(page)).toContainText('Write · 1 of');
  await page.keyboard.press('Escape');
  const title = [...TOURS.review, ...MEET].find((step) => step.demo === demo)!.title;
  if (TOURS.review.some((step) => step.demo === demo)) {
    await page.getByRole('button', { name: /^Review/ }).first().click();
    await expect(page.getByRole('button', { name: /^Review/ }).first()).toHaveAttribute('aria-current', 'page');
    await exampleMenu(page, 'Take the tour');
  } else {
    // Meet the helpers from History's tour's last card (the example's bar lost its link, KP-77).
    await page.getByRole('button', { name: 'History', exact: true }).click();
    await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute('aria-current', 'page');
    await exampleMenu(page, 'Take the tour');
    await expect(card(page)).toContainText('History · 1 of');
    for (let i = 0; i < TOURS.history.length; i++) await page.keyboard.press('ArrowRight');
    await card(page).getByRole('button', { name: 'Meet the helpers' }).click();
  }
  const heading = card(page).getByRole('heading');
  await expect(heading).toBeVisible();
  while ((await heading.textContent()) !== title) {
    const was = await heading.textContent();
    await card(page).getByRole('button', { name: 'Next' }).click();
    await expect(heading).not.toHaveText(was!);
  }
  return page.locator(`.tour .demo[data-demo="${demo}"]`);
}

// What a demo must leave as it was: the rows in their order, the words selected (none), how wide the timeline is
// drawn (its zoom), and nothing to save. (What is inside a row isn't compared: its pictures are still coming in.)
const pageNow = (page: Page) => page.evaluate(() => ({
  rows: [...document.querySelectorAll('main [data-row]:not([data-field])')].map((row) => row.getAttribute('data-row')).join(),
  picked: String(getSelection()),
  zoom: document.querySelector<HTMLElement>('[data-tour="timeline"] .tracks, [data-tour="review-timeline"] .tracks')?.style.width ?? '',
  saved: !!document.querySelector('header')?.textContent?.includes('Saved'),
}));

for (const demo of DEMOS) {
  test(`the ${demo} card acts its gesture out once on a copy, and ↻ Again plays it again`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const shown = await toDemo(page, demo);
    await expect(shown).toHaveAttribute('data-done', 'false');
    const before = await pageNow(page);
    await expect(shown.locator('.ghost')).toBeVisible();
    await expect(shown).toHaveAttribute('data-done', 'true');
    for (const part of END[demo]) await expect(shown.locator(part)).toBeVisible();
    // The card is clear of where the gesture played.
    const [c, kept] = [(await card(page).boundingBox())!, (await shown.locator('.keep').boundingBox())!];
    expect(c.x + c.width <= kept.x || c.x >= kept.x + kept.width || c.y + c.height <= kept.y || c.y >= kept.y + kept.height, 'the card is over the demo').toBe(true);
    await card(page).getByRole('button', { name: 'Again' }).click();
    await expect(shown).toHaveAttribute('data-done', 'false');
    await expect(shown.locator('.ghost')).toBeVisible();
    await expect(shown).toHaveAttribute('data-done', 'true');
    // A copy: it carries none of the marks the page finds its parts by, and the page itself is as it was.
    await expect(shown).toHaveAttribute('inert', '');
    await expect(page.locator('.tour').locator('[data-row], [data-tour], [id], [aria-label]:not([role="dialog"])')).toHaveCount(0);
    expect(await pageNow(page)).toEqual(before);
    await page.keyboard.press('Escape');
    await expect(page.locator('.demo')).toHaveCount(0);
    expect(await pageNow(page)).toEqual({ ...before, zoom: demo === 'wheel' ? expect.any(String) : before.zoom }); // the drawer folds again
    // Fold presses the page's own ‹ (TR-5): the column is open again once the card has gone.
    await expect(page.locator('main button.unfold')).toHaveCount(0);
  });
}

// TR-5 (Kiva's asks): the comment box ends with a comment typed in it, its line blinking; the ⋯ menu lists the row's
// own actions; the folded column's › is marked while the card shows.
test('the comment is typed in the box, its line blinking', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const select = await toDemo(page, 'select');
  await expect(select.locator('.field')).toHaveText('Could this be said more simply?');
  await expect(select.locator('.caret')).toBeVisible();
});

test('the fold folds the page\'s own column and marks its ›', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const fold = await toDemo(page, 'fold');
  await expect(fold.locator('.spot')).toBeVisible();
  await expect(page.locator('main button.unfold[aria-label="Show On screen"]')).toBeVisible();
  await card(page).getByRole('button', { name: 'Next' }).click();
  await expect(page.locator('main button.unfold')).toHaveCount(0);
});

test('the ⋯ opens a drawing of the row\'s own menu', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const menu = await toDemo(page, 'menu');
  await expect(menu.locator('.act-menu .act').first()).toBeVisible();
  expect(await menu.locator('.act-menu .act').count()).toBeGreaterThan(2);
});

// TR-6 (the user: "the tour of history doesn't even include the graph"): History's tour starts on the drawing, rings
// the yellow ring, and ends on Split Off.
test('History\'s tour shows the drawing, the ring and Split Off', async ({ page }) => {
  await openExample(page);
  await expect(card(page)).toContainText('Write · 1 of');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await exampleMenu(page, 'Take the tour');
  await expect(card(page).getByRole('heading', { name: 'The timeline of saves' })).toBeVisible();
  await expect(page.locator('[data-tour="tree"].tour-on')).toBeVisible();
  await card(page).getByRole('button', { name: 'Next' }).click();
  await expect(card(page).getByRole('heading', { name: 'The yellow ring' })).toBeVisible();
  await expect(page.locator('.dot.base[data-tour="ring"].tour-on')).toBeVisible();
  while (!(await card(page).getByRole('heading', { name: 'Split Off' }).isVisible())) await card(page).getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('button', { name: 'Split Off', exact: true })).toHaveClass(/tour-on/);
});

// TR-5 (Kiva: "Watching it play doesn't show it's playing"): the card plays the script with the sound off, and the
// player stops and the sound is as it was once the card goes.
test('Watching it play plays the script without sound, and stops after', async ({ page }) => {
  await openExample(page, 'Follow One Raindrop');
  const at = toursOf(2).write.findIndex((s) => s.title === 'Watching it play');
  await expect(card(page)).toContainText('Write · 1 of');
  for (let i = 0; i < at; i++) await card(page).getByRole('button', { name: 'Next' }).click();
  await expect(card(page).getByRole('heading', { name: 'Watching it play' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sound on' })).toBeVisible();
  await card(page).getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('button', { name: 'Play the script' })).toBeVisible();
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  for (const demo of DEMOS) {
    test(`the ${demo} card shows the gesture's end, still`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      const shown = await toDemo(page, demo);
      await expect(shown).toHaveAttribute('data-done', 'true');
      for (const part of END[demo]) await expect(shown.locator(part)).toBeVisible();
      await expect(shown.locator('.ghost')).toHaveCount(0);
      await expect(card(page).getByRole('button', { name: 'Again' })).toHaveCount(0);
      expect(await shown.evaluate((el) => el.getAnimations({ subtree: true }).length), 'something in the demo is moving').toBe(0);
      await still(page); // the page has stopped moving under the tour (pictures coming in): the still follows its part
      const was = await shown.locator(END[demo].at(-1)!).boundingBox();
      await page.waitForTimeout(600); // a window: a gesture playing would have moved its copy
      expect(await shown.locator(END[demo].at(-1)!).boundingBox()).toEqual(was);
    });
  }
});
