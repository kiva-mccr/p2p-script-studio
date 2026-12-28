import { expect, test, type Locator, type Page } from './base';
import { readFileSync } from 'node:fs';
import { colourAt, readFile, setUp } from './folder';

// GS-1 (Kiva's Go 2026-12-18, mock-up https://claude.ai/artifact/J1CLN6igcuvS3jYEQEF6tb): a Gaussian splat in a
// row's Images and files shows a view of itself on its tile, its Edit window keeps the view the row shows (on its
// Files line), and the timeline's block and playing preview draw that view. The splat is made here: a red ball on
// the left and a blue ball on the right, so a view from behind swaps them.

// `sh`: with a real capture's colour by direction (spherical harmonics, degree 1: `f_rest_*`), all nought here.
function splat(sh = false): string {
  const rest = sh ? Array.from({ length: 9 }, (_, i) => `f_rest_${i}`) : [];
  const props = ['x', 'y', 'z', 'f_dc_0', 'f_dc_1', 'f_dc_2', ...rest, 'opacity', 'scale_0', 'scale_1', 'scale_2', 'rot_0', 'rot_1', 'rot_2', 'rot_3'];
  const n = 3000;
  const head = `ply\nformat binary_little_endian 1.0\nelement vertex ${n}\n${props.map((p) => `property float ${p}`).join('\n')}\nend_header\n`;
  const body = Buffer.alloc(n * props.length * 4);
  const C = 0.28209479177387814;
  let seed = 7, o = 0;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const red = i % 2 === 0, a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1), d = 0.6 * Math.cbrt(r());
    const colour = red ? [0.9, 0.1, 0.1] : [0.1, 0.2, 0.9];
    const v = [(red ? -1 : 1) + d * Math.sin(b) * Math.cos(a), d * Math.cos(b), d * Math.sin(b) * Math.sin(a),
      ...colour.map((c) => (c - 0.5) / C), ...rest.map(() => 0), 6, Math.log(0.06), Math.log(0.06), Math.log(0.06), 1, 0, 0, 0];
    for (const f of v) (body.writeFloatLE(f, o), (o += 4));
  }
  return 'base64:' + Buffer.concat([Buffer.from(head), body]).toString('base64');
}

// Spark draws on the processor in test Chromium (no graphics card), a few pictures a second on CI: each test reads,
// unpacks and draws the splat several times over (tile, window, timeline), past the 30 s a test has by default.
test.describe.configure({ timeout: 120_000 });

// A row read for about 18 s. The balls have swapped sides only in the last quarter of a camera move, and the preview goes
// back to its start as playing ends: at 6 s that was 1.6 s to look in, and on a busy computer one picture can take 3.
const SLOW = Array(3).fill('Two balls, from every side: we walk all the way round them, slowly, from the front to the back, and look again.').join(' ');
const SCRIPT = '# Splat\n\n## 1 <!-- id: a -->\nDialogue:\nTwo balls, from every side.\n\nFiles:\n- assets/balls.ply\n';
const saved = (page: Page) => expect.poll(() => readFile(page, 'Splat/script.md'), { timeout: 15000 });
// Which ball is on which side of a picture: "red,blue" from the front.
const sides = async (page: Page, box: Locator) =>
  (await colourAt(page, box, [[0.3, 0.5], [0.7, 0.5]])).map(([r, , b]) => (r > 120 && b < 90 ? 'red' : b > 120 && r < 90 ? 'blue' : 'other')).join();

test('a splat shows a view on its tile; its Edit window keeps the view the row shows, on its line', async ({ page }) => {
  await setUp(page, '#/Splat', { 'Splat/script.md': SCRIPT, 'Splat/assets/balls.ply': splat() });
  const cell = page.getByRole('group', { name: 'Images and files, row 1' });
  const tile = cell.locator('.splat[data-splat="drawn"]');
  await expect(tile).toBeVisible({ timeout: 30000 });
  await expect(cell.locator('.splat .tag')).toHaveText('3D');
  await expect.poll(() => sides(page, tile), { timeout: 15000 }).toBe('red,blue'); // its first view: from the front

  // Edit: drag half the stage's height to the side (a quarter turn), twice: from behind, the balls swap sides.
  await cell.locator('.shot').hover();
  await cell.getByRole('button', { name: 'Edit balls.ply' }).click();
  const window = page.getByRole('dialog', { name: /Edit balls\.ply/ });
  await expect(window.getByText('Drag to look around')).toBeVisible({ timeout: 30000 });
  await expect(window.locator('[data-hide]')).toHaveText(['balls.ply']); // Feedback's Cover hides the file's name
  await expect(window.getByRole('status')).toContainText('The row shows the splat from the front until you keep a view.');
  const stage = window.locator('canvas');
  await expect.poll(() => sides(page, stage), { timeout: 15000 }).toBe('red,blue');
  const box = (await stage.boundingBox())!;
  for (let i = 0; i < 2; i++) {
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.75 - box.height / 2, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
  }
  await expect.poll(() => sides(page, stage), { timeout: 15000 }).toBe('blue,red');
  await window.getByRole('button', { name: 'Start: use this view' }).click();
  await expect(window.getByRole('button', { name: 'Start: use this view' })).toHaveAttribute('aria-pressed', 'true');
  await expect(window.getByRole('status')).toContainText('The row shows the start view, like a photo.');
  // Nearer with +: the view changes, so it is no longer the one kept.
  await window.getByRole('button', { name: 'Nearer' }).click();
  await expect(window.getByRole('button', { name: 'Start: use this view' })).toHaveAttribute('aria-pressed', 'false');
  await window.getByRole('button', { name: 'Done' }).click();
  await saved(page).toMatch(/- assets\/balls\.ply \(edit: view turn 180° tilt 15° away [\d.]+ at 0(\.\d+)? -?0(\.\d+)? -?0(\.\d+)?\)\n/);
  await expect.poll(() => sides(page, cell.locator('.splat[data-splat="drawn"]')), { timeout: 15000 }).toBe('blue,red');

  // Opened again, it starts from the kept view; Reset goes back to the first view and takes the view off the line.
  await cell.locator('.splat').click();
  await expect(window.getByRole('button', { name: 'Start: use this view' })).toHaveAttribute('aria-pressed', 'true', { timeout: 30000 });
  await expect.poll(() => sides(page, stage), { timeout: 15000 }).toBe('blue,red');
  await window.getByRole('button', { name: 'Reset the view' }).click();
  await stage.press('Escape');
  await saved(page).toContain('- assets/balls.ply\n');
});

test('the timeline draws a splat from its row\'s view, on its block and in the playing preview', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Splat', { 'Splat/script.md': SCRIPT.replace('balls.ply', 'balls.ply (edit: view turn 180° tilt 0° away 4 at 0 0 0)'), 'Splat/assets/balls.ply': splat() });
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const block = timeline.getByRole('button', { name: /^Row 1 · / });
  await expect(block.locator('img')).toBeVisible({ timeout: 30000 });
  await expect.poll(() => sides(page, block.locator('img')), { timeout: 15000 }).toBe('blue,red');
  await block.click();
  await expect(timeline.locator('.preview .layer[data-ready] canvas.splat')).toHaveCount(1, { timeout: 30000 });
  await expect.poll(() => sides(page, timeline.locator('.preview .screen')), { timeout: 15000 }).toBe('blue,red');
});

test('the storyboard draws a splat from its row\'s view, and a .ply that is a 3D model keeps its chip', async ({ page }) => {
  const model = 'ply\nformat ascii 1.0\nelement vertex 3\nproperty float x\nproperty float y\nproperty float z\nelement face 1\nproperty list uchar int vertex_indices\nend_header\n0 0 0\n1 0 0\n0 1 0\n3 0 1 2\n';
  await setUp(page, '#/Splat', {
    'Splat/script.md': SCRIPT.replace('balls.ply', 'balls.ply (edit: view turn 180° tilt 0° away 4 at 0 0 0)\n- assets/model.ply'),
    'Splat/assets/balls.ply': splat(), 'Splat/assets/model.ply': model,
  });
  const cell = page.getByRole('group', { name: 'Images and files, row 1' });
  await expect(cell.locator('.splat[data-splat="drawn"]')).toBeVisible({ timeout: 30000 });
  await expect(cell.locator('.chip').filter({ hasText: 'model.ply' })).toContainText('3D splat');
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Storyboard…' }).click();
  const frame = page.getByRole('figure').first().locator('img').first();
  await expect(frame).toBeVisible({ timeout: 30000 });
  await expect.poll(() => sides(page, frame), { timeout: 15000 }).toBe('blue,red');
});

test('a splat on top of a row is drawn in the timeline\'s preview from its view', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Splat', { 'Splat/script.md': SCRIPT.replace('- assets/balls.ply\n', '- assets/balls.ply (edit: view turn 180° tilt 0° away 4 at 0 0 0) (timeline)\n\nTimeline: inset assets/balls.ply from 0 s for 2 s bottom right small\n'),
    'Splat/assets/balls.ply': splat() });
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await timeline.getByRole('button', { name: /^Row 1 · / }).click();
  const inset = timeline.locator('.preview [data-inset="assets/balls.ply"] .splat[data-splat="drawn"] img');
  await expect(inset).toBeVisible({ timeout: 30000 });
  await expect.poll(() => sides(page, inset), { timeout: 15000 }).toBe('blue,red');
});

test('a camera move: a start and an end view kept on the line, played in the window and in the preview (GS-2)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  const long = SCRIPT.replace('Two balls, from every side.', SLOW);
  await setUp(page, '#/Splat', { 'Splat/script.md': long, 'Splat/assets/balls.ply': splat() });
  const cell = page.getByRole('group', { name: 'Images and files, row 1' });
  await expect(cell.locator('.splat[data-splat="drawn"]')).toBeVisible({ timeout: 30000 });
  await cell.locator('.splat').click();
  const window = page.getByRole('dialog', { name: /Edit balls\.ply/ });
  await expect(window.getByText('Drag to look around')).toBeVisible({ timeout: 30000 });
  await expect(window.getByRole('button', { name: 'Play the camera move' })).toBeDisabled(); // no move yet
  await window.getByRole('button', { name: 'Start: use this view' }).click();
  const stage = window.locator('canvas');
  const box = (await stage.boundingBox())!;
  for (let i = 0; i < 2; i++) {
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.75 - box.height / 2, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
  }
  await window.getByRole('button', { name: 'End: use this view' }).click();
  await expect(window.getByRole('button', { name: 'End: use this view' })).toHaveAttribute('aria-pressed', 'true');
  await expect(window.getByRole('status')).toContainText('The camera glides from the start view to the end view.');
  // The scrubber: at its start the front, at its end the back.
  const scrub = window.getByRole('slider', { name: 'Through the camera move' });
  await scrub.fill('0');
  await expect.poll(() => sides(page, stage), { timeout: 15000 }).toBe('red,blue');
  await scrub.fill('1000');
  await expect.poll(() => sides(page, stage), { timeout: 15000 }).toBe('blue,red');
  // Play runs it from the start to the end.
  await window.getByRole('button', { name: 'Play the camera move' }).click();
  await expect.poll(() => sides(page, stage), { timeout: 40000 }).toBe('blue,red');
  await window.getByRole('button', { name: 'Done' }).click();
  await saved(page).toMatch(/- assets\/balls\.ply \(edit: view turn 0° tilt 15° away [\d.]+ at [-\d. ]+, moving to turn 180° tilt 15° away [\d.]+ at [-\d. ]+\)\n/);
  await expect(cell.locator('.splat .tag')).toHaveText('3D · moves');

  // The timeline's preview starts the row at the start view and glides to the end as it plays.
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await timeline.getByRole('button', { name: /^Row 1 · / }).click();
  await expect(timeline.locator('.preview .layer[data-ready] canvas.splat')).toHaveCount(1, { timeout: 30000 });
  await timeline.getByRole('button', { name: 'Make the preview big' }).click(); // floating: playing scrolls the docked one away
  const screen = page.locator('.preview.big .screen');
  await expect.poll(() => sides(page, screen), { timeout: 15000 }).toBe('red,blue');
  await timeline.getByRole('button', { name: 'Play from here' }).click();
  await expect.poll(() => sides(page, screen), { timeout: 40000, intervals: [100] }).toBe('blue,red');
});

test('a ready-made move ends where it says, from the start view (GS-2)', async ({ page }) => {
  await setUp(page, '#/Splat', { 'Splat/script.md': SCRIPT.replace('balls.ply', 'balls.ply (edit: view turn 0° tilt 0° away 4 at 0 0 0)'), 'Splat/assets/balls.ply': splat() });
  const cell = page.getByRole('group', { name: 'Images and files, row 1' });
  await expect(cell.locator('.splat[data-splat="drawn"]')).toBeVisible({ timeout: 30000 });
  await cell.locator('.splat').click();
  const window = page.getByRole('dialog', { name: /Edit balls\.ply/ });
  await expect(window.getByText('Drag to look around')).toBeVisible({ timeout: 30000 });
  await window.getByRole('button', { name: 'Push in' }).click();
  await window.getByRole('button', { name: 'Done' }).click();
  await saved(page).toContain('- assets/balls.ply (edit: view turn 0° tilt 0° away 4 at 0 0 0, moving to turn 0° tilt 0° away 2.2 at 0 0 0)\n');
});

test('a splat on top with a camera move glides in the playing preview too (GS-2)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  const long = SCRIPT.replace('Two balls, from every side.', SLOW)
    .replace('- assets/balls.ply\n', '- assets/balls.ply (edit: view turn 0° tilt 0° away 4 at 0 0 0, moving to turn 180° tilt 0° away 4 at 0 0 0) (timeline)\n\nTimeline: inset assets/balls.ply from 0 s for 18 s bottom right large\n');
  await setUp(page, '#/Splat', { 'Splat/script.md': long, 'Splat/assets/balls.ply': splat() });
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await timeline.getByRole('button', { name: /^Row 1 · / }).click();
  await timeline.getByRole('button', { name: 'Make the preview big' }).click();
  const inset = page.locator('.preview.big [data-inset="assets/balls.ply"] canvas.splat');
  await expect(inset).toBeVisible({ timeout: 30000 });
  await expect.poll(() => sides(page, inset), { timeout: 15000 }).toBe('red,blue');
  await timeline.getByRole('button', { name: 'Play from here' }).click();
  await expect.poll(() => sides(page, inset), { timeout: 40000, intervals: [100] }).toBe('blue,red');
});

test('the video draws a camera move frame by frame, and a kept view still (GS-3)', async ({ page }) => {
  test.setTimeout(240_000);
  const own = '# Splat\n\n## 1 <!-- id: a -->\nDialogue:\nTwo balls, round them.\n\nFiles:\n- assets/balls.ply (edit: view turn 0° tilt 0° away 4 at 0 0 0, moving to turn 180° tilt 0° away 4 at 0 0 0)\n\n'
    + '## 2 <!-- id: b -->\nDialogue:\nTwo balls, held.\n\nFiles:\n- assets/balls.ply (edit: view turn 0° tilt 0° away 4 at 0 0 0)\n';
  await setUp(page, '#/Splat', { 'Splat/script.md': own, 'Splat/assets/balls.ply': splat() });
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  await page.getByLabel('720p').check();
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 200_000 }), page.getByRole('button', { name: 'Save video' }).click()]);
  // A frame like the one before encodes to a few bytes; one of the moving camera carries the change.
  const { ALL_FORMATS, BufferSource, Input, EncodedPacketSink } = await import('mediabunny');
  const input = new Input({ source: new BufferSource(readFileSync(await download.path())), formats: ALL_FORMATS });
  const sizes: [number, number][] = [];
  for await (const packet of new EncodedPacketSink((await input.getPrimaryVideoTrack())!).packets()) if (packet.type === 'delta') sizes.push([packet.timestamp, packet.byteLength]);
  // Row 1 (about 1.6 s) moves all through; row 2 holds its view.
  const median = (from: number, to: number) => {
    const xs = sizes.filter(([t]) => t > from && t < to).map(([, b]) => b).sort((a, b) => a - b);
    return xs[Math.floor(xs.length / 2)];
  };
  expect(median(0.2, 1.3)).toBeGreaterThan(1000);
  expect(median(1.9, 2.6)).toBeLessThan(200);
});

test('a splat on its side or upside down is turned over a quarter at a time, kept with its view (GS-4)', async ({ page }) => {
  await setUp(page, '#/Splat', { 'Splat/script.md': SCRIPT.replace('balls.ply', 'balls.ply (edit: view turn 0° tilt 0° away 4 at 0 0 0)'), 'Splat/assets/balls.ply': splat() });
  const cell = page.getByRole('group', { name: 'Images and files, row 1' });
  await expect(cell.locator('.splat[data-splat="drawn"]')).toBeVisible({ timeout: 30000 });
  await cell.locator('.splat').click();
  const window = page.getByRole('dialog', { name: /Edit balls\.ply/ });
  await expect(window.getByText('Drag to look around')).toBeVisible({ timeout: 30000 });
  const stage = window.locator('canvas');
  await expect.poll(() => sides(page, stage), { timeout: 15000 }).toBe('red,blue');
  // Rolled over twice (half a turn about its front-to-back axis): upside down, so the balls swap sides.
  const roll = window.getByRole('button', { name: 'Roll sideways' });
  await roll.click();
  await roll.click();
  await expect.poll(() => sides(page, stage), { timeout: 15000 }).toBe('blue,red');
  // Reset the view goes back to the front, still turned over.
  await window.getByRole('button', { name: 'Reset the view' }).click();
  await expect.poll(() => sides(page, stage), { timeout: 15000 }).toBe('blue,red');
  await window.getByRole('button', { name: 'Done' }).click();
  await saved(page).toMatch(/- assets\/balls\.ply \(edit: view turn 0° tilt 15° away [\d.]+ at [-\d. ]+, upright z 180°\)\n/);
  await expect.poll(() => sides(page, cell.locator('.splat[data-splat="drawn"]')), { timeout: 15000 }).toBe('blue,red');
});

test('a capture with colour by direction draws in its window, on its tile and in the preview, also after a move', async ({ page }) => {
  // Every place that drew it shared its colour data, and the first to let go threw it away: the others went black.
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Splat', { 'Splat/script.md': SCRIPT, 'Splat/assets/balls.ply': splat(true) });
  const cell = page.getByRole('group', { name: 'Images and files, row 1' });
  await expect.poll(() => sides(page, cell.locator('.splat[data-splat="drawn"]')), { timeout: 30000 }).toBe('red,blue');
  await cell.locator('.splat').click();
  const window = page.getByRole('dialog', { name: /Edit balls\.ply/ });
  await expect(window.getByText('Drag to look around')).toBeVisible({ timeout: 30000 });
  await expect.poll(() => sides(page, window.locator('canvas')), { timeout: 15000 }).toBe('red,blue');
  await window.getByRole('button', { name: 'Turn around it' }).click();
  await window.getByRole('button', { name: 'Done' }).click();
  await saved(page).toContain(', moving to turn 90°');
  // The tile draws the start view again; the preview draws it too.
  await expect.poll(() => sides(page, cell.locator('.splat[data-splat="drawn"]')), { timeout: 30000 }).toBe('red,blue');
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await timeline.getByRole('button', { name: /^Row 1 · / }).click();
  await expect(timeline.locator('.preview .layer[data-ready] canvas.splat')).toHaveCount(1, { timeout: 30000 });
  await expect.poll(() => sides(page, timeline.locator('.preview .screen')), { timeout: 15000 }).toBe('red,blue');
});

test('a splat still being read says so on its tile and in the preview; Export › Video shows its view and name', async ({ page }) => {
  // three.js and Spark held back: nothing can be drawn until they come.
  let release = () => {};
  const held = new Promise<void>((go) => (release = go));
  await page.route(/\/assets\/splat-[^/]*\.js$/, async (r) => (await held, r.continue()));
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Splat', { 'Splat/script.md': SCRIPT.replace('balls.ply', 'balls.ply (edit: view turn 180° tilt 0° away 4 at 0 0 0)'), 'Splat/assets/balls.ply': splat() });
  const cell = page.getByRole('group', { name: 'Images and files, row 1' });
  await expect(cell.locator('.splat .tag')).toHaveText('Reading the splat…', { timeout: 30000 });
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await timeline.getByRole('button', { name: /^Row 1 · / }).click();
  await expect(timeline.locator('.preview .layer[data-ready] .reading')).toHaveText('Reading the splat…', { timeout: 30000 });
  release();
  await expect(cell.locator('.splat[data-splat="drawn"] .tag')).toHaveText('3D', { timeout: 30000 });
  await expect(timeline.locator('.preview .reading')).toHaveCount(0, { timeout: 30000 });
  await expect.poll(() => sides(page, timeline.locator('.preview .screen')), { timeout: 15000 }).toBe('blue,red');

  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  const block = page.locator('.clips .clip').filter({ hasText: 'balls.ply' });
  await expect(block).not.toContainText('edited');
  await expect.poll(() => sides(page, block.locator('img.thumb')), { timeout: 30000 }).toBe('blue,red');
});

test('a splat that can\'t be drawn says so in the preview, never plain black', async ({ page }) => {
  // A splat's header with its body cut short: Spark can't unpack it.
  const whole = Buffer.from(splat().slice('base64:'.length), 'base64');
  const cut = whole.subarray(0, whole.indexOf('end_header\n') + 'end_header\n'.length + 40);
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Splat', { 'Splat/script.md': SCRIPT, 'Splat/assets/balls.ply': 'base64:' + cut.toString('base64') });
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await timeline.getByRole('button', { name: /^Row 1 · / }).click();
  await expect(timeline.locator('.preview .layer[data-ready] .reading')).toHaveText('This splat can’t be drawn here.', { timeout: 30000 });
});

// AS-38b (Kiva, 2026-12-21: "all assets in the asset browser should have a thumbnail"): a splat's tile in the Assets
// tab shows its start view, red on the left and blue on the right, with its kind in the corner.
test('a splat\'s Assets tile shows its start view', async ({ page }) => {
  await setUp(page, '#/Splat', { 'Splat/script.md': SCRIPT, 'Splat/assets/balls.ply': splat() });
  await page.getByRole('button', { name: /^Assets/ }).click();
  const tile = page.getByRole('region', { name: 'Assets' }).locator('.files .tile').filter({ hasText: 'balls.ply' });
  const img = tile.locator('img');
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth), { timeout: 90_000 }).toBeGreaterThan(0);
  await expect(tile.locator('.kind')).toHaveText('3D splat');
  await expect.poll(() => sides(page, img)).toBe('red,blue');
});
