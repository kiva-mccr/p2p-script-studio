// The README's moving picture (scripts/readmedemo.md): records someone writing, reviewing and editing the big example
// on the live website, as a loop that ends on Start over, then encodes it as an animated WebP with ffmpeg.
// node --experimental-strip-types scripts/readmedemo.ts   (needs ffmpeg with libwebp; takes about 3 minutes)
import { chromium, type Locator, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SITE = 'https://p2p-script-studio.kivamccr.xyz/';
const OUT = 'docs/readme/demo.webp';
const SIZE = { width: 1280, height: 760 };
const dir = mkdtempSync(join(tmpdir(), 'readmedemo-'));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: SIZE, recordVideo: { dir, size: SIZE } });
await ctx.addInitScript(() => {
  for (const [k, v] of [['tour-skipped', 'yes'], ['welcome-seen', 'yes'], ['local-folder', 'skipped'], ['helpers-all-off', 'yes']]) localStorage.setItem(k, v);
  // A headless browser draws no pointer: this one follows the mouse.
  addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('div');
    c.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;left:-40px;top:-40px;transition:transform .08s';
    c.innerHTML = '<svg viewBox="0 0 18 18" width="18" height="18"><path d="M2 1l13 7-6 1.6L6.5 16z" fill="#111" stroke="#fff" stroke-width="1.2"/></svg>';
    document.documentElement.appendChild(c);
    addEventListener('mousemove', (e) => { c.style.left = `${e.clientX - 2}px`; c.style.top = `${e.clientY - 1}px`; }, true);
    addEventListener('mousedown', () => (c.style.transform = 'scale(.8)'), true);
    addEventListener('mouseup', () => (c.style.transform = ''), true);
  });
});
const page = await ctx.newPage();
const t0 = Date.now();
const now = () => (Date.now() - t0) / 1000;
const wait = (ms: number) => page.waitForTimeout(ms);

// Glides the pointer to the middle of `loc`, and clicks there unless told not to.
async function go(loc: Locator, click = true) {
  await loc.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
  const b = (await loc.boundingBox({ timeout: 4000 }))!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 25 });
  await wait(250);
  if (click) await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
}
async function type(p: Page, label: string, words: string, delay = 85) {
  await go(p.getByLabel(label, { exact: true }));
  await p.keyboard.press('Control+End');
  await wait(300);
  await p.keyboard.type(words, { delay });
}
// Start over, then the script at the top, as every loop begins and ends.
async function startOver() {
  await go(page.getByRole('button', { name: 'Start over' }).first());
  await page.getByLabel('Dialogue, row 1', { exact: true }).waitFor({ timeout: 60000 });
  await wait(2500);
  await page.mouse.move(1000, 175, { steps: 20 });
  await page.mouse.click(1000, 175);
  await wait(1500);
}

// The big example, fetched into this browser.
await page.goto(SITE);
await page.getByRole('textbox').first().fill('Leo');
await page.getByRole('button', { name: 'Open the example' }).click();
await page.getByText('How Photosynthesis Works').first().click();
await page.getByRole('button', { name: 'More' }).click();
await page.getByRole('menuitem', { name: 'Settings' }).click();
await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Big example', exact: true }).click();
await page.getByRole('button', { name: 'Get the big example' }).click();
const open = page.locator('#settings-big').getByRole('button', { name: 'Open', exact: true });
await open.waitFor({ timeout: 400000 });
await open.click();
await page.getByText('How the Water Cycle Works').first().click();
await page.getByLabel('Dialogue, row 1', { exact: true }).waitFor({ timeout: 60000 });
await wait(3000);
await startOver();
const start = now();

// Write: a sentence added, then Ana's suggestion accepted.
await type(page, 'Dialogue, row 2', ' Not one drop is new.');
await wait(1500);
await go(page.getByText(/^Comments/).first());
await wait(1500);
await go(page.getByRole('button', { name: 'Accept' }).first());
await wait(2500);

// Review: words picked and commented on.
await go(page.getByRole('button', { name: /^Review/ }).first());
await wait(2500);
const cell = (await page.getByLabel('Dialogue, row 1', { exact: true }).boundingBox())!;
await page.mouse.move(cell.x + 4, cell.y + 12, { steps: 20 });
await page.mouse.down();
await page.mouse.move(cell.x + 200, cell.y + 40, { steps: 20 });
await page.mouse.up();
await page.evaluate(() => {
  const el = document.querySelector('[aria-label="Dialogue, row 1"]')!;
  const node = [...el.childNodes].find((n) => n.textContent?.includes('a journey'))!;
  const text = node.firstChild ?? node;
  const at = text.textContent!.indexOf('a journey');
  const r = document.createRange();
  r.setStart(text, at);
  r.setEnd(text, at + 'a journey'.length);
  getSelection()!.removeAllRanges();
  getSelection()!.addRange(r);
  el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
});
await wait(1000);
await page.keyboard.type('Could we say how long? About 4 billion years.', { delay: 70 });
await wait(700);
await go(page.getByRole('form', { name: 'New comment' }).getByRole('button', { name: 'Add comment' }));
await wait(2500);

// History: zoomed and dragged, a new pass split off and edited, then back to the working line.
await go(page.getByText('History', { exact: true }).first());
await wait(2500);
const name = (await page.getByText('Shorter cut').first().boundingBox())!;
await page.mouse.move(name.x + name.width / 2 + 120, name.y + 60, { steps: 25 });
for (let i = 0; i < 6; i++) (await page.mouse.wheel(0, -150), await wait(220));
await wait(900);
await page.mouse.down();
await page.mouse.move(name.x + name.width / 2 - 60, name.y + 80, { steps: 30 });
await page.mouse.up();
await wait(1200);
await go(page.getByText('Split Off', { exact: true }).first());
await wait(1200);
await page.keyboard.type('Pass 2', { delay: 120 });
await wait(500);
await page.keyboard.press('Enter');
await wait(2500);
await type(page, 'Dialogue, row 1', ' Really.', 110);
await wait(1500);
await go(page.getByText('History', { exact: true }).first());
await wait(2500);
await go(page.getByRole('button', { name: 'Work in Working line' }));
await wait(2500);

// The timeline played, then folded again.
if (!(await page.getByText('Unfold').count())) (await go(page.getByText('Write', { exact: true }).first()), await wait(2000));
await go(page.getByText('Unfold').first());
await wait(2000);
await go(page.getByRole('button', { name: 'Play' }).first());
await wait(8000);
await go(page.getByText('Fold', { exact: true }).first());
await wait(1000);
const close = page.locator('aside.panel button[aria-label^="Close "]').first();
if (await close.count()) (await go(close), await wait(800));

// Start over lands on the first frame, so the picture loops.
await startOver();
const end = now();
await ctx.close();
await browser.close();

// The video's clock starts with the page: trimmed to the loop, 12 frames a second, 960 pixels wide.
const video = join(dir, readdirSync(dir).find((f) => f.endsWith('.webm'))!);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(start), '-to', String(end), '-i', video,
  '-vf', 'fps=12,scale=960:-1:flags=lanczos', '-c:v', 'libwebp_anim', '-quality', '60', '-compression_level', '6', '-loop', '0', OUT]);
rmSync(dir, { recursive: true });
console.log(`${OUT}: ${(end - start).toFixed(1)} s`);
