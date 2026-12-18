import { expect, test } from './base';
import { bmp, colourAt, noWebCodecs, readFile, setUp, slowFrames, webm } from './folder';

// AS-5 (mock-up agreed by the user): ✎ Edit on a video's tile opens a window to cut it, change its speed, mute it,
// play it backwards and crop it (a rectangle, or four corners flattened). The edit is written on the file's line in
// script.md; the file itself is never changed.

const SCRIPT = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nLook at this.\n\nFiles:\n- assets/clip.webm\n';

test('a video is cut, sped up, muted, reversed and flattened, kept on its line, and reset', async ({ page }) => {
  const clip = await webm(page, 3000);
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT, 'Clip/assets/clip.webm': clip });

  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
  await expect(window).toBeVisible();
  // Feedback's Cover (AP-65) hides the file's name, the window's only words from the script (the example's .mp4 has no
  // preview in test Chromium, so cover.spec can't reach this window).
  await expect(window.locator('[data-hide]')).toHaveText(['clip.webm']);
  await expect(window.getByText(/ of [23]\.\d s ·/)).toBeVisible({ timeout: 10000 }); // the file's length, once read

  // The cut, typed; a time past the end is refused in the page.
  await window.getByLabel('Cut from').fill('0:01');
  await window.getByLabel('Cut from').press('Enter');
  await window.getByLabel('Cut to').fill('0:09');
  await window.getByLabel('Cut to').press('Enter');
  await expect(page.getByText(/“0:09” isn't a time in this video/)).toBeVisible();
  await window.getByLabel('Cut to').fill('0:02.5');
  await window.getByLabel('Cut to').press('Enter');
  await expect(window.getByText('1.5 s of')).toBeVisible();

  // Speed, typed as on the timeline's slider; sound, direction and crop.
  await window.getByRole('button', { name: /^Clip speed 1/ }).dblclick();
  await window.getByRole('textbox', { name: 'Clip speed' }).fill('2');
  await window.getByRole('textbox', { name: 'Clip speed' }).press('Enter');
  await window.getByRole('button', { name: 'Muted' }).click();
  await window.getByRole('button', { name: 'Reverse' }).click();
  await window.getByRole('button', { name: 'Flatten' }).click();
  await expect(window.getByRole('button', { name: /Crop’s .* corner/ })).toHaveCount(4);
  // A corner moved with the keys: 1% a press; the magnifier shows while it is placed.
  await window.getByRole('button', { name: 'Crop’s top left corner' }).press('ArrowRight');
  await expect(window.locator('canvas.lens')).toBeVisible();
  // A rectangle remembers its place while the window is open; Flatten comes back as it was left.
  await window.getByRole('button', { name: 'Rectangle' }).click();
  await window.getByRole('button', { name: 'Flatten' }).click();
  // Zoom: + and − around 100%.
  await window.getByRole('button', { name: 'Zoom in' }).click();
  await expect(window.getByRole('group', { name: 'Zoom' })).toContainText('150%');
  await window.getByRole('button', { name: 'Zoom out' }).click();
  await expect(window.getByRole('group', { name: 'Zoom' })).toContainText('100%');
  await expect(window.getByRole('status')).toContainText('On the timeline: 0.8 sThe whole video is');

  // Result shows the picture flattened (drawn through the crop's transform); Whole frame the crop on the picture.
  await window.getByRole('button', { name: 'Result' }).click();
  await expect.poll(() => window.getByLabel('clip.webm, as edited').evaluate((v: HTMLVideoElement) => v.style.transform)).toMatch(/^matrix3d/);
  await expect(window.getByRole('button', { name: /Crop’s .* corner/ })).toHaveCount(0);
  await window.getByRole('button', { name: 'Whole frame' }).click();

  // Played in place, backwards from the cut's end: the playhead turns red and moves, a dotted line where it began;
  // Pause brings it back.
  await window.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(window.locator('.film .head.moving')).toBeVisible();
  await expect(window.locator('.film .began')).toBeVisible();
  await expect(window.getByText(/playing the cut round and round · Pause goes back to 0:02\.5/)).toBeVisible();
  await window.getByRole('button', { name: 'Pause' }).click();
  await expect(window.locator('.film .head.moving')).toHaveCount(0);

  await window.getByRole('button', { name: 'Done' }).click();
  await expect(window).toBeHidden();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 })
    .toContain('- assets/clip.webm (edit: 0:01 to 0:02.5, 2×, muted, reversed, flatten 11% 10% 90% 10% 90% 90% 10% 90%)');

  // The tile says how it's edited.
  for (const badge of ['✂ 0:01–0:02.5', '2×', 'muted', 'reversed', 'flattened']) await expect(tile.locator('.badges')).toContainText(badge);
  await expect(tile.getByRole('button', { name: 'Play clip.webm here, as edited' })).toBeVisible();

  // Opened again it shows the edit; Reset and Esc take it all off the line.
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  await expect(window.getByLabel('Cut from')).toHaveValue('0:01');
  await expect(window.getByRole('button', { name: 'Flatten' })).toHaveAttribute('aria-pressed', 'true');
  await window.getByRole('button', { name: 'Reset to the whole video' }).click();
  await page.keyboard.press('Escape');
  await expect(window).toBeHidden();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toContain('- assets/clip.webm\n');
  await expect(tile.locator('.badges')).toHaveCount(0);
});

// AS-20 (Kiva's pick B): Speed by Speed, Length or Fit the row. A length typed once is kept as a plain speed; Fit the
// row is kept as `fit row` and plays the cut in its row's read time here (no take). A row with no take and no
// dialogue fits to its placeholder length, as the timeline does.
test('a clip is sped up to a typed length, or fitted to its row', async ({ page }) => {
  const clip = await webm(page, 3000);
  await setUp(page, '#/Clip', { 'Clip/script.md': `${SCRIPT}\n## 2 <!-- id: b -->\nFiles:\n- assets/clip.webm\n`, 'Clip/assets/clip.webm': clip });
  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
  const open = async (row = tile) => {
    await row.locator('.shot').hover();
    await row.getByRole('button', { name: 'Edit clip.webm' }).click();
    await expect(window.getByText(/ of [23]\.\d s ·/)).toBeVisible({ timeout: 10000 });
  };

  await open();
  const by = window.getByRole('group', { name: 'Speed by' });
  await by.getByRole('button', { name: 'Length' }).click();
  await window.getByLabel('Play in, seconds').fill('1.5');
  await window.getByLabel('Play in, seconds').press('Enter');
  await expect(window.getByRole('status')).toContainText('On the timeline: 1.5 s');
  // Fitted, it plays in the row's read time, at the speed that takes.
  await by.getByRole('button', { name: 'Fit the row' }).click();
  await expect(window.getByText(/Plays in \d\.\d s, its row’s read time · [\d.]+×/)).toBeVisible();
  await window.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toContain('- assets/clip.webm (edit: fit row)\n');
  await expect(tile.locator('.badges')).toContainText('fits row');

  // Opened again it is still fitted; Length keeps the speed it works out, as a plain one.
  await open();
  await expect(by.getByRole('button', { name: 'Fit the row' })).toHaveAttribute('aria-pressed', 'true');
  await by.getByRole('button', { name: 'Length' }).click();
  await window.getByLabel('Play in, seconds').fill('1.5');
  await window.getByLabel('Play in, seconds').press('Enter');
  await window.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toMatch(/- assets\/clip\.webm \(edit: (1\.9\d|2)×\)\n/); // the clip is just under 3 s

  // A row with no take and no dialogue is as long as its placeholder, here the clip itself: it plays at about 1×.
  await open(page.getByRole('group', { name: 'Images and files, row 2' }));
  await by.getByRole('button', { name: 'Fit the row' }).click();
  await expect(window.getByText(/Plays in [23]\.\d s, its row’s length \(no voice-over or dialogue\) · 1×/)).toBeVisible();
  // Leaving Fit the row keeps the speed it had worked out.
  await by.getByRole('button', { name: 'Speed', exact: true }).click();
  await expect(window.getByRole('button', { name: /^Clip speed 1/ })).toBeVisible();
});

// RL-1: the filmstrip's stills are decoded by Mediabunny, never by seeking a hidden <video>; AR-4: in a worker, so a 4K
// clip's stills don't freeze the page. PB-7: where WebCodecs can't decode, the <video> waits for each sought frame
// instead of drawing a blank (slowFrames makes every frame of its hidden copy 300 ms late).
for (const decoder of ['Mediabunny', 'a hidden <video>'])
  test(`the filmstrip draws all ten stills on a busy page, by ${decoder}`, async ({ page }) => {
    const clip = await webm(page, 2000);
    await slowFrames(page);
    if (decoder !== 'Mediabunny') await noWebCodecs(page);
    await page.addInitScript(() => {
      const made: string[] = ((globalThis as unknown as { workers: string[] }).workers = []);
      globalThis.Worker = class extends Worker {
        constructor(url: string | URL, options?: WorkerOptions) {
          super(url, options);
          made.push(String(url));
        }
      };
    });
    await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT, 'Clip/assets/clip.webm': clip });
    const tile = page.getByRole('group', { name: 'Images and files, row 1' });
    await tile.locator('.shot').hover();
    await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
    const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
    const stills = window.locator('.film canvas');
    await expect(stills).toHaveCount(10);
    // Every still has a picture: the canvas starts see-through, and a blank stays so.
    await expect.poll(() => stills.evaluateAll((all: HTMLCanvasElement[]) =>
      all.filter((c) => c.getContext('2d')!.getImageData(48, 27, 1, 1).data[3] > 0).length), { timeout: 15000 }).toBe(10);
    const seen = await page.evaluate(() => { const w = window as unknown as { blanks: number; framesDrawn: number }; return { blanks: w.blanks, framesDrawn: w.framesDrawn }; });
    expect(seen.blanks).toBe(0);
    if (decoder === 'Mediabunny') expect(seen.framesDrawn).toBe(0); // the <video> copy draws through a bitmap, uncounted
    const workers = await page.evaluate(() => (globalThis as unknown as { workers: string[] }).workers.filter((u) => /frames\.worker/.test(u)).length);
    expect(workers).toBe(decoder === 'Mediabunny' ? 1 : 0);
  });

test('a rectangle crop snaps to half the picture while dragged, and the magnifier shows a corner close up', async ({ page }) => {
  const clip = await webm(page, 1000);
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT, 'Clip/assets/clip.webm': clip });
  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
  await expect(window.getByText(/ of \d\.\d s ·/)).toBeVisible({ timeout: 10000 });
  await window.getByRole('button', { name: 'Rectangle' }).click();
  // The bottom right corner dragged to just short of the picture's middle: the box snaps to half its width and height.
  const box = (await window.locator('svg.crop').boundingBox())!;
  const corner = window.getByRole('button', { name: 'Crop’s bottom right corner' });
  const at = (await corner.boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.595, box.y + box.height * 0.595, { steps: 5 });
  await expect(window.locator('canvas.lens')).toBeVisible();
  await expect(window.locator('.tag')).toHaveText('½ width · ½ height');
  // Guides while dragging: where the corner can snap, the half sizes (blue, from the fixed corner) lit.
  await expect(window.locator('.guides line.size.lit')).toHaveCount(2);
  await page.mouse.up();
  await expect(window.locator('.guides')).toHaveCount(0);
  await expect(window.locator('canvas.lens')).toHaveCount(0);
  await window.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toContain('(edit: crop 10% 10% 50% 50%)');
});

test('round 2: plays in place, round the cut, with every control live; keys; no scroll bars at 100%', async ({ page }) => {
  const clip = await webm(page, 3000);
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT, 'Clip/assets/clip.webm': clip });
  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
  await expect(window.getByText(/ of \d\.\d s ·/)).toBeVisible({ timeout: 10000 });
  const video = window.locator('.frame video');
  const now = () => video.evaluate((v: HTMLVideoElement) => v.currentTime);

  // I and O set the cut at the playhead; → steps a frame.
  await window.locator('.film').click({ position: { x: 5, y: 10 } });
  await page.keyboard.press('i');
  await page.keyboard.press('ArrowRight');
  await expect.poll(now).toBeGreaterThan(0);
  const film = (await window.locator('.film').boundingBox())!;
  await window.locator('.film').click({ position: { x: film.width * 0.6, y: 10 } });
  await page.keyboard.press('o');
  await expect(window.getByLabel('Cut to')).not.toHaveValue(/0:03/);

  // A rectangle dragged right to the picture's edge makes no scroll bars at 100%.
  await window.getByRole('button', { name: 'Rectangle' }).click();
  const box = (await window.locator('svg.crop').boundingBox())!;
  const corner = (await window.getByRole('button', { name: 'Crop’s bottom right corner' }).boundingBox())!;
  await page.mouse.move(corner.x + corner.width / 2, corner.y + corner.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width + 30, box.y + box.height + 30, { steps: 4 });
  await page.mouse.up();
  const view = window.locator('.view');
  expect(await view.evaluate((v) => [v.scrollWidth > v.clientWidth, v.scrollHeight > v.clientHeight])).toEqual([false, false]);

  // Space plays from the playhead; the speed changes while it plays; it goes round the cut; Space pauses and the
  // playhead comes back to where it started.
  await window.locator('.film').click({ position: { x: film.width * 0.3, y: 10 } });
  const began = await now();
  await page.keyboard.press(' ');
  await expect(window.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused && v.playbackRate)).toBe(1);
  await window.getByRole('button', { name: /^Clip speed 1/ }).dblclick();
  await window.getByRole('textbox', { name: 'Clip speed' }).fill('4');
  await window.getByRole('textbox', { name: 'Clip speed' }).press('Enter');
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.playbackRate)).toBe(4);
  await expect(window.getByRole('button', { name: 'Pause' })).toBeVisible(); // still playing
  // Round the cut: it comes back near the start (0 to about 1.8 s) without stopping.
  await expect.poll(now, { timeout: 8000 }).toBeLessThan(began);
  await expect(window.getByRole('button', { name: 'Pause' })).toBeVisible();
  await window.locator('h2').click();
  await page.keyboard.press(' ');
  await expect(window.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect.poll(now).toBeCloseTo(began, 1);
});

// Uncapped (Kiva, 2026-12-14: "uncap the speed"; was 0.25× to 4×): a clip's speed is typed past 4×, and played past
// what an element plays (16×, or under 1/16×) it is paused and put where its clock is, a seek at a time, in the Edit
// window and on the timeline.
test('a clip plays past the old 0.25×–4× limit, stepped where an element cannot play it', async ({ page }) => {
  const clip = await webm(page, 3000);
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Clip', {
    'Clip/script.md': SCRIPT.replace('assets/clip.webm', 'assets/clip.webm (edit: 0.05×)')
      .replace('Look at this.', 'Look at this leaf, close up, as the light comes through it from behind, and wait a while longer before the next one.'),
    'Clip/assets/clip.webm': clip,
  });
  // The timeline: at 0.05× the element stays paused and is stepped on (a second plays about 0.05 s of the file).
  const shown = page.locator('.cut video');
  await expect(shown).toBeAttached({ timeout: 10000 });
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect.poll(() => shown.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 10000 }).toBeGreaterThan(0.02);
  const [t, paused] = await shown.evaluate((v: HTMLVideoElement) => [v.currentTime, v.paused] as const);
  expect(paused).toBe(true);
  expect(t).toBeLessThan(0.5);
  await page.getByRole('button', { name: 'Pause the script' }).click();

  // The Edit window: 40× is typed and kept, and plays in place stepped (paused, moving on).
  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
  await expect(window.getByText(/ of \d\.\d s ·/)).toBeVisible({ timeout: 10000 });
  // Length past the old limits: 0.5 s for the 3 s clip is about 6×, and 11 s about 0.27×, with no "nearest" notice.
  const by = window.getByRole('group', { name: 'Speed by' });
  for (const [seconds, speed] of [['0.5', /clip\.webm \(edit: (5\.\d+|6)×\)/], ['11', /clip\.webm \(edit: 0\.2\d+×\)/]] as const) {
    await by.getByRole('button', { name: 'Length' }).click();
    await window.getByLabel('Play in, seconds').fill(seconds);
    await window.getByLabel('Play in, seconds').press('Enter');
    await expect(window.getByRole('status')).toContainText(seconds === '11' ? /On the timeline: 1[01]\.\d s/ : 'On the timeline: 0.5 s'); // 0.27×, to two places
    await expect(page.getByText(/set to the nearest/)).toHaveCount(0);
    await by.getByRole('button', { name: 'Speed', exact: true }).click();
    await window.getByRole('button', { name: 'Done' }).click();
    await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toMatch(speed);
    await tile.locator('.shot').hover();
    await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
    await expect(window.getByText(/ of \d\.\d s ·/)).toBeVisible({ timeout: 10000 });
  }
  await window.getByRole('button', { name: /^Clip speed 0\.2/ }).dblclick();
  await window.getByRole('textbox', { name: 'Clip speed' }).fill('40');
  await window.getByRole('textbox', { name: 'Clip speed' }).press('Enter');
  await expect(window.getByRole('button', { name: /^Clip speed 40\.00×/ })).toBeVisible();
  const video = window.locator('.frame video');
  await video.evaluate((v: HTMLVideoElement) => {
    const times = new Set<number>();
    v.addEventListener('seeked', () => times.add(Math.round(v.currentTime * 100)));
    (globalThis as unknown as { seen: Set<number> }).seen = times;
  });
  await window.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (globalThis as unknown as { seen: Set<number> }).seen.size), { timeout: 8000 }).toBeGreaterThan(3);
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await window.getByRole('button', { name: 'Pause' }).click();
  await window.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toContain('- assets/clip.webm (edit: 40×)\n');
  await expect(tile.locator('.badges')).toContainText('40×');
});

test('the whole cut slides along the video, its length kept, by dragging the box or with the arrows', async ({ page }) => {
  // Kiva, 2026-12-08 (mock-up agreed, pick A): grab the yellow box anywhere; a click that doesn't move stays a click.
  const clip = await webm(page, 3000);
  await setUp(page, '#/Clip', {
    'Clip/script.md': SCRIPT.replace('assets/clip.webm', 'assets/clip.webm (edit: 0:00.5 to 0:01.5)'),
    'Clip/assets/clip.webm': clip,
  });
  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
  await expect(window.getByText(/ of \d\.\d s ·/)).toBeVisible({ timeout: 10000 });
  const raw = Number((await window.getByText(/ of \d\.\d s ·/).textContent())!.match(/of (\d\.\d) s/)![1]);
  const film = (await window.locator('.film').boundingBox())!;
  const cut = window.getByRole('slider', { name: /^The cut/ });
  const box = (await cut.boundingBox())!;
  const secs = async (name: string) => {
    const [m, s] = (await window.getByLabel(name).inputValue()).split(':').map(Number);
    return m * 60 + s;
  };

  // A click inside the box only moves the playhead.
  await cut.click({ position: { x: box.width * 0.75, y: 10 } });
  await expect(window.getByLabel('Cut from')).toHaveValue('0:00.5');
  await expect(window.getByLabel('Cut to')).toHaveValue('0:01.5');

  // Dragged a third of the strip to the right: a third of the video later, the same length; the tag reads both ends.
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + film.width / 3, y, { steps: 6 });
  await expect(window.locator('.tag')).toHaveText(/^0:0\d(\.\d+)? to 0:0\d(\.\d+)?$/);
  await page.mouse.up();
  const from = await secs('Cut from');
  expect(from).toBeCloseTo(0.5 + raw / 3, 0);
  expect((await secs('Cut to')) - from).toBeCloseTo(1, 1);
  await expect(window.locator('.tag')).not.toHaveText(/ to /);

  // Dragged past the end it stops there, still a second long.
  const moved = (await cut.boundingBox())!;
  await page.mouse.move(moved.x + moved.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(film.x + film.width + 100, y, { steps: 6 });
  await page.mouse.up();
  const end = await secs('Cut to');
  expect(Math.abs(end - raw)).toBeLessThan(0.1); // the length shown is rounded to a tenth
  expect(await secs('Cut from')).toBeCloseTo(end - 1, 1);

  // ← slides it 0.1 s, Shift+← a second; the arrows don't step the playhead's frame meanwhile.
  await cut.focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  expect(await secs('Cut from')).toBeCloseTo(end - 2.1, 1);
  expect(await secs('Cut to')).toBeCloseTo(end - 1.1, 1);

  // Kept on its line as a cut of the same length.
  await window.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toMatch(/- assets\/clip\.webm \(edit: 0:0\d\.\d+ to 0:0\d\.\d+\)/);
  const line = (await readFile(page, 'Clip/script.md')).match(/edit: 0:(\S+) to 0:(\S+)\)/)!;
  expect(Number(line[2]) - Number(line[1])).toBeCloseTo(1, 1);
});

test('the timeline plays an edited video as edited', async ({ page }) => {
  const clip = await webm(page, 3000);
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Clip', {
    // (A long line, so the row is still playing when the test looks: with three words it was over within a second.)
    'Clip/script.md': SCRIPT.replace('assets/clip.webm', 'assets/clip.webm (edit: 0:01 to 0:02, crop 10% 10% 50% 50%)')
      .replace('Look at this.', 'Look at this leaf, close up, as the light comes through it from behind, and wait a while longer before the next one.'),
    'Clip/assets/clip.webm': clip,
  });
  // Paused, the preview's video waits at the cut's start; whether it then plays is noted as it happens (its cut is
  // over in a second).
  const shown = page.locator('.cut video');
  await expect(shown).toBeAttached({ timeout: 10000 });
  await expect.poll(() => shown.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThanOrEqual(0.9);
  await shown.evaluate((v: HTMLVideoElement) => v.addEventListener('playing', () => (v.dataset.played = '1')));
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(shown).toHaveAttribute('data-played', '1');
  // The muted preview playing doesn't pause the script (one sound at a time is for sounds; Kiva, 2026-12-08).
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
});

// PB-11: the timeline's preview draws a video on its canvas as the edit crops it. A clip red on the left and blue on
// the right: whole, both show; cropped to its right half, all blue; flattened from its left half, all red (a half is
// narrower than the screen, so the colours are read either side of the middle).
test("the timeline's preview draws a video whole, cropped and flattened", async ({ page }) => {
  const clip = await webm(page, 1500, true);
  const row = (n: number, edit: string) => `## ${n} <!-- id: r${n} -->\nDialogue:\nLook at this one for a moment or two.\n\nFiles:\n- assets/clip.webm${edit}\n`;
  const script = `# Clip\n\n${row(1, '')}\n${row(2, ' (edit: crop 50% 0% 50% 100%)')}\n${row(3, ' (edit: flatten 0% 0% 50% 0% 50% 100% 0% 100%)')}`;
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Clip', { 'Clip/script.md': script, 'Clip/assets/clip.webm': clip });
  const t = page.getByRole('region', { name: 'Timeline' });
  const screen = t.locator('.preview .screen');
  const sides = async () => (await colourAt(page, screen, [[0.4, 0.6], [0.6, 0.6]])).map(([r, , b]) => (r > 150 && b < 80 ? 'red' : b > 150 && r < 80 ? 'blue' : 'other'));
  for (const [n, want] of [[1, ['red', 'blue']], [2, ['blue', 'blue']], [3, ['red', 'red']]] as const) {
    await t.getByRole('button', { name: new RegExp(`^Row ${n} · `) }).click();
    await expect(t.getByRole('img', { name: `Preview: Row ${n}` })).toBeVisible();
    await expect.poll(sides, { timeout: 10000 }).toEqual(want);
  }
});

// PB-23 (Kiva's work PC: heavy shots at 7 to 8 pictures a second): a video bigger than the preview shows it was handed
// to the graphics card whole on every frame. It goes there at the size shown now (in steps of 64 px), still cropped and
// flattened as its edit says, and at a bigger size once the preview is made big.
test("the timeline's preview hands a big video to the graphics card at the size it's shown", async ({ page, studio }) => {
  const clip = await webm(page, 1500, true, 1280, 720);
  const row = (n: number, edit: string) => `## ${n} <!-- id: r${n} -->\nDialogue:\nLook at this one for a moment or two.\n\nFiles:\n- assets/clip.webm${edit}\n`;
  const script = `# Clip\n\n${row(1, '')}\n${row(2, ' (edit: crop 50% 0% 50% 100%)')}\n${row(3, ' (edit: flatten 0% 0% 50% 0% 50% 100% 0% 100%)')}`;
  await page.addInitScript(() => {
    localStorage.setItem('timeline-open', '1');
    const w = window as unknown as { whole: number; small: number };
    [w.whole, w.small] = [0, 0]; // a video element itself given to the graphics card; one made smaller first
    const smaller = CanvasRenderingContext2D.prototype.drawImage as (...a: unknown[]) => void;
    CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      if (a[0] instanceof HTMLVideoElement && this.canvas.width === 256 && !this.canvas.isConnected) w.small++; // the stage's own copy: 256 px wide, never in the page
      return smaller.apply(this, a);
    } as never;
    for (const name of ['texImage2D', 'texSubImage2D'] as const) {
      const copy = WebGL2RenderingContext.prototype[name] as (...a: unknown[]) => void;
      WebGL2RenderingContext.prototype[name] = function (this: WebGL2RenderingContext, ...a: unknown[]) {
        if (a.some((x) => x instanceof HTMLVideoElement)) w.whole++;
        return copy.apply(this, a);
      } as never;
    }
  });
  await studio.open({ 'Clip/script.md': script, 'Clip/assets/clip.webm': clip }, 'Clip');
  const t = page.getByRole('region', { name: 'Timeline' });
  const screen = t.locator('.preview .screen');
  const sides = async () => (await colourAt(page, screen, [[0.4, 0.6], [0.6, 0.6]])).map(([r, , b]) => (r > 150 && b < 80 ? 'red' : b > 150 && r < 80 ? 'blue' : 'other'));
  // The shot on show: the top layer (the one cut away from stays under it for a moment, so there can be two).
  const drawn = () => t.locator('.preview .layer[data-ready]').evaluateAll((layers) => {
    const top = (layers as HTMLElement[]).sort((a, b) => Number(b.style.zIndex) - Number(a.style.zIndex))[0];
    return (top?.querySelector<HTMLElement>('.cut[data-drawn]')?.dataset.drawn ?? '0x0').split('x').map(Number);
  });
  // As wide as the docked preview shows it (220 px; a half as high as the preview is), in steps of 64.
  for (const [n, want] of [[1, ['red', 'blue']], [2, ['blue', 'blue']], [3, ['red', 'red']]] as const) {
    await t.getByRole('button', { name: new RegExp(`^Row ${n} · `) }).click();
    await expect(t.getByRole('img', { name: `Preview: Row ${n}` })).toBeVisible();
    await expect.poll(sides, { timeout: 10000 }).toEqual(want);
    await expect.poll(async () => (await drawn())[0], { timeout: 10000 }).toBeGreaterThanOrEqual(192); // the new shot's own copy
    const [w, h] = await drawn();
    expect(w).toBeLessThanOrEqual(256);
    expect(Math.abs(w / h - 16 / 9)).toBeLessThan(0.02); // the frame's own shape
  }
  // Playing, every frame goes the same way.
  await t.getByRole('button', { name: /^Row 1 · / }).click();
  await page.getByRole('button', { name: /^(Play|Carry on playing) the script$/ }).click();
  const small = () => page.evaluate(() => (window as unknown as { small: number }).small);
  const paused = await small();
  await expect.poll(small).toBeGreaterThan(paused + 2);
  expect(await page.evaluate(() => (window as unknown as { whole: number }).whole)).toBe(0);
  await page.getByRole('button', { name: 'Pause the script' }).click();
  // Back on row 1 (a busy machine can have played on into row 2 by now).
  await t.getByRole('button', { name: /^Row 1 · / }).click();
  await expect(t.getByRole('img', { name: 'Preview: Row 1' })).toBeVisible();
  await expect.poll(sides, { timeout: 10000 }).toEqual(['red', 'blue']);
  // Made big, the paused picture is copied again, bigger (never past the frame's own size).
  const [before] = await drawn();
  await t.getByRole('button', { name: 'Make the preview big' }).click();
  await expect.poll(async () => (await drawn())[0]).toBeGreaterThan(before);
  expect((await drawn())[0]).toBeLessThanOrEqual(1280);
  await expect.poll(sides, { timeout: 10000 }).toEqual(['red', 'blue']);
});

// AR-1c: a paused video loaded or sought was copied whole to the graphics card on every frame for half a second (30
// copies, about 300 ms of work a click on its row with the processor slowed 4×). It is copied on 7 of those frames now,
// the early ones kept in case the first finds no frame yet, and it is still drawn. (A load and a seek: 14 at most.)
test("a paused video in the preview is copied a few times after a click on its row, not on every frame", async ({ page }) => {
  const clip = await webm(page, 1500, true);
  const row = (n: number) => `## ${n} <!-- id: r${n} -->\nDialogue:\nLook at this one for a moment or two.\n\nFiles:\n- assets/clip${n}.webm\n`;
  await page.addInitScript(() => {
    localStorage.setItem('timeline-open', '1');
    const w = window as unknown as { copies: number };
    w.copies = 0;
    // As an unseen, paused video under load: the browser never says a new frame came (the case the copies are for).
    HTMLVideoElement.prototype.requestVideoFrameCallback = () => 0;
    for (const P of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
      const copy = P.texImage2D as (...a: unknown[]) => void;
      P.texImage2D = function (this: WebGLRenderingContext, ...a: unknown[]) {
        if (a.some((x) => x instanceof HTMLVideoElement)) w.copies++;
        return copy.apply(this, a);
      } as typeof P.texImage2D;
    }
  });
  const files = Object.fromEntries([1, 2, 3].map((n) => [`Clip/assets/clip${n}.webm`, clip]));
  await setUp(page, '#/Clip', { 'Clip/script.md': `# Clip\n\n${row(1)}\n${row(2)}\n${row(3)}`, ...files });
  const t = page.getByRole('region', { name: 'Timeline' });
  const screen = t.locator('.preview .screen');
  await t.getByRole('button', { name: /^Row 1 · / }).click();
  await expect(t.getByRole('img', { name: 'Preview: Row 1' })).toBeVisible();
  await page.waitForTimeout(1500); // the first row's video loaded and settled
  await page.evaluate(() => ((window as unknown as { copies: number }).copies = 0));
  // Row 3, not row 2: row 2's video was made ready ahead under row 1's, and copied then.
  await t.getByRole('button', { name: /^Row 3 · / }).click();
  await expect(t.getByRole('img', { name: 'Preview: Row 3' })).toBeVisible();
  await page.waitForTimeout(1500); // 90 frames: before, a copy on each of the first 30 after every load and seek
  const copies = await page.evaluate(() => (window as unknown as { copies: number }).copies);
  expect(copies).toBeGreaterThan(0);
  expect(copies).toBeLessThanOrEqual(14);
  const sides = async () => (await colourAt(page, screen, [[0.4, 0.6], [0.6, 0.6]])).map(([r, , b]) => (r > 150 && b < 80 ? 'red' : b > 150 && r < 80 ? 'blue' : 'other'));
  await expect.poll(sides, { timeout: 10000 }).toEqual(['red', 'blue']);
});

test('the video export plays an edited clip flattened, backwards and at its speed', async ({ page }) => {
  test.setTimeout(90_000);
  const clip = await webm(page, 3000);
  await setUp(page, '#/Clip', {
    'Clip/script.md': SCRIPT.replace('assets/clip.webm', 'assets/clip.webm (edit: 0:00.5 to 0:02.5, 0.5×, reversed, flatten 10% 10% 90% 5% 95% 95% 5% 90%)') + '\nTimeline: clip runs\n', // SB-29: its whole 4 s
    'Clip/assets/clip.webm': clip,
  });
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  await page.getByLabel('720p').check();
  const text = await page.getByRole('region', { name: 'Preview' }).locator('.caption').first().textContent();
  const [m, s] = text!.match(/· (\d+):(\d\d) ·/)!.slice(1).map(Number);
  expect(m * 60 + s).toBeGreaterThanOrEqual(3); // 2 s of the file at half speed: the clip runs 4 s, past the row's reading time
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 80_000 }), page.getByRole('button', { name: 'Save video' }).click()]);
  expect((await download.path()) && download.suggestedFilename()).toMatch(/^Clip\.(mp4|webm)$/);
  await expect(page.getByRole('region', { name: 'Preview' }).locator('video')).toBeVisible();
});

// Kiva (2026-12-10): sped up and reversed, a clip was "chunky": the paused element was sought back a frame at a time,
// each seek decoding from the last keyframe. Its frames are now decoded ahead (lib/backwards.ts) and drawn on a canvas
// over it. A clip whose red rises steadily is played 2× backwards for a second: the canvas gets a new frame most screen
// frames (25 frames a second of file, 50 a second played), and its red falls.
async function ramp(page: import('@playwright/test').Page, ms: number): Promise<string> {
  await page.goto('about:blank');
  return page.evaluate(async (ms) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 36 });
    const ctx = canvas.getContext('2d')!;
    const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: 'video/webm' });
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const began = performance.now();
    const timer = setInterval(() => {
      ctx.fillStyle = `rgb(${Math.min(250, Math.round(((performance.now() - began) / ms) * 250))} 0 120)`;
      ctx.fillRect(0, 0, 64, 36);
    }, 40);
    recorder.start();
    await new Promise((resolve) => setTimeout(resolve, ms));
    recorder.stop();
    await new Promise((resolve) => (recorder.onstop = resolve));
    clearInterval(timer);
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    return 'base64:' + btoa(String.fromCharCode(...bytes));
  }, ms);
}
// The red of each new frame drawn on `canvas` for a second.
const watchBack = (canvas: import('@playwright/test').Locator) => canvas.evaluate((c: HTMLCanvasElement) => new Promise<number[]>((resolve) => {
  const reds: number[] = [];
  const drew = () => reds.push(c.getContext('2d')!.getImageData(c.width >> 1, c.height >> 1, 1, 1).data[0]);
  c.addEventListener('frame', drew);
  setTimeout(() => (c.removeEventListener('frame', drew), resolve(reds)), 1000);
}));
const backwardsSmooth = (reds: number[]) => {
  expect(reds.length).toBeGreaterThan(25); // about one a screen frame; a seek a frame managed a handful
  // Backwards: the red mostly falls (a step of under 2 is the encoder's noise; the Edit window may go round once).
  const steps = reds.slice(1).map((r, i) => r - reds[i]).filter((d) => Math.abs(d) >= 2 && d < 100);
  expect(steps.filter((d) => d < 0).length).toBeGreaterThan(3 * steps.filter((d) => d > 0).length + 10);
};

test('a clip sped up and reversed plays smoothly, in the timeline and in the Edit window', async ({ page }) => {
  const clip = await ramp(page, 4000);
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Clip', {
    'Clip/script.md': SCRIPT.replace('assets/clip.webm', 'assets/clip.webm (edit: 2×, reversed)')
      .replace('Look at this.', 'Look at this leaf, close up, as the light comes through it from behind, and wait a while longer before the next one.'),
    'Clip/assets/clip.webm': clip,
  });
  // The timeline: its canvas is drawn by the stage, whose picture follows it.
  await expect(page.locator('.cut video')).toBeAttached({ timeout: 10000 });
  await page.getByRole('button', { name: 'Play the script' }).click();
  const back = page.locator('.cut canvas.drawn');
  await expect(back).toBeAttached({ timeout: 10000 });
  const red = async () => (await colourAt(page, page.locator('.preview .screen'), [[0.5, 0.5]]))[0][0];
  const before = await red();
  backwardsSmooth(await watchBack(back));
  expect(await red()).toBeLessThan(before - 40); // the stage drew the canvas's frames
  await page.getByRole('button', { name: 'Pause the script' }).click();

  // The Edit window, playing in place round the cut.
  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
  await expect(window.getByText(/ of [34]\.\d s ·/)).toBeVisible({ timeout: 10000 });
  await window.getByRole('button', { name: 'Play', exact: true }).click();
  const stage = window.locator('.frame > canvas.drawn');
  await expect(stage).toBeAttached({ timeout: 10000 });
  backwardsSmooth(await watchBack(stage));
});

// PB-25: a reversed clip stood about 210 ms on its first frame after Play and at its cut, while the stretch it starts
// in was decoded. In the timeline's preview its decoding now starts while it is paused: the shot on show before Play
// and the one made ready ahead. Paused, both reversed clips' first stretches come back from the worker.
test("the timeline's reversed clips are decoded before Play, the one on show and the next", async ({ page }) => {
  const [a, b] = [await ramp(page, 1500), await ramp(page, 1500)];
  await page.addInitScript(() => {
    const Real = window.Worker;
    (window as unknown as { decoded: number }).decoded = 0;
    window.Worker = class extends Real {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        this.addEventListener('message', (e: MessageEvent<{ kind: string }>) => {
          if (e.data.kind === 'frames') (window as unknown as { decoded: number }).decoded++;
        });
      }
    };
    localStorage.setItem('timeline-open', '1');
  });
  const two = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nLook at this leaf, close up, as the light comes through it.\n\nFiles:\n- assets/a.webm (edit: reversed)\n\n'
    + '## 2 <!-- id: b -->\nDialogue:\nAnd at this one, which is darker, and wait.\n\nFiles:\n- assets/b.webm (edit: reversed)\n';
  await setUp(page, '#/Clip', { 'Clip/script.md': two, 'Clip/assets/a.webm': a, 'Clip/assets/b.webm': b });
  await expect(page.locator('.preview .layer')).toHaveCount(2, { timeout: 10000 });
  await expect.poll(() => page.evaluate(() => (window as unknown as { decoded: number }).decoded), { timeout: 10000 }).toBeGreaterThanOrEqual(2);
  await expect(page.locator('.cut canvas.drawn')).toHaveCount(0); // nothing drawn from them until they play
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(page.locator('.cut canvas.drawn').first()).toBeAttached({ timeout: 5000 });
});

// The snowplough (2026-12-11): a reversed clip with one key frame in 8 s, in a collage on Kiva's busy computer, stood
// still for its whole row while its stretch was decoded. Its decoding now starts two shots ahead (opened once, and
// taken by the player that shows it), and until its first frame is there the element is stepped back.
test('a reversed clip two shots ahead is opened early, and taken by its player rather than opened again', async ({ page }) => {
  const [a, b] = [await ramp(page, 1500), await ramp(page, 1500)];
  await page.addInitScript(() => {
    const Real = window.Worker;
    const w = window as unknown as { opened: number };
    w.opened = 0;
    window.Worker = class extends Real {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        if (String(url).includes('backwards')) w.opened++;
      }
    };
    localStorage.setItem('timeline-open', '1');
  });
  const three = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nLook at this leaf, close up, as the light comes through it.\n\nFiles:\n- assets/a.webm\n\n'
    + '## 2 <!-- id: b -->\nDialogue:\nAnd at this one, which is darker.\n\nFiles:\n- assets/a.webm\n\n'
    + '## 3 <!-- id: c -->\nDialogue:\nAnd this one, played the other way, and wait.\n\nFiles:\n- assets/b.webm (edit: reversed)\n';
  await setUp(page, '#/Clip', { 'Clip/script.md': three, 'Clip/assets/a.webm': a, 'Clip/assets/b.webm': b });
  await expect(page.locator('.preview .layer').first()).toBeAttached({ timeout: 10000 });
  // On row 1, row 3's clip is already open (row 2's layer, made ready ahead, holds no reversed clip).
  await expect.poll(() => page.evaluate(() => (window as unknown as { opened: number }).opened), { timeout: 10000 }).toBe(1);
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(page.locator('.cut canvas.drawn')).toBeAttached({ timeout: 15000 });
  expect(await page.evaluate(() => (window as unknown as { opened: number }).opened)).toBe(1);
});

test('a reversed clip is stepped back while its first frame is still being decoded', async ({ page }) => {
  const clip = await ramp(page, 3000);
  await page.addInitScript(() => {
    // The worker's frames held back until the test lets them go: a slow computer decoding a long stretch.
    const Real = window.Worker;
    const w = window as unknown as { held: (() => void)[]; hold: boolean };
    [w.held, w.hold] = [[], true];
    window.Worker = class extends Real {
      set onmessage(run: ((e: MessageEvent) => void) | null) {
        super.onmessage = run && ((e: MessageEvent<{ kind: string }>) => (e.data.kind === 'frames' && w.hold ? w.held.push(() => run.call(this, e)) : run.call(this, e)));
      }
      get onmessage() { return super.onmessage; }
    };
    localStorage.setItem('timeline-open', '1');
  });
  await setUp(page, '#/Clip', {
    'Clip/script.md': SCRIPT.replace('assets/clip.webm', 'assets/clip.webm (edit: reversed)')
      .replace('Look at this.', 'Look at this leaf, close up, as the light comes through it from behind, and wait a while longer before the next one.'),
    'Clip/assets/clip.webm': clip,
  });
  const video = page.locator('.cut video');
  await expect(video).toBeAttached({ timeout: 10000 });
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThanOrEqual(2);
  const start = await video.evaluate((v: HTMLVideoElement) => v.currentTime);
  await page.getByRole('button', { name: 'Play the script' }).click();
  // Going back with no decoded frame yet; then the frames come and the canvas takes over.
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 5000 }).toBeLessThan(start - 0.3);
  await expect(page.locator('.cut canvas.drawn')).toHaveCount(0);
  await page.evaluate(() => {
    const w = window as unknown as { held: (() => void)[]; hold: boolean };
    w.hold = false;
    for (const run of w.held.splice(0)) run();
  });
  await expect(page.locator('.cut canvas.drawn')).toBeAttached({ timeout: 5000 });
});

// AS-6 (Kiva's picks, 2026-12-11): a picture's Edit window has only Turn and Crop; the turn and crop go on its line,
// the tile shows them, and the timeline's preview draws the picture turned and cropped. The picture is green on its
// left half and blue on its right (`bmp`).
test('a picture is turned and cropped, kept on its line, shown on its tile and in the timeline', async ({ page }) => {
  const pic = 'base64:' + bmp(320, 180).toString('base64');
  const row = (n: number, edit: string) => `## ${n} <!-- id: r${n} -->\nDialogue:\nLook at this one for a moment or two.\n\nFiles:\n- assets/pic.bmp${edit}\n`;
  const script = `# Clip\n\n${row(1, '')}\n${row(2, ' (edit: crop 50% 0% 50% 100%)\n- assets/icon.bmp')}\n${row(3, ' (edit: turned right)')}\n${row(4, ' (edit: turned left, crop 0% 50% 100% 50%)')}`;
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Clip', { 'Clip/script.md': script, 'Clip/assets/pic.bmp': pic, 'Clip/assets/icon.bmp': 'base64:' + bmp(40, 30).toString('base64') });

  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit pic.bmp' }).click();
  const window = page.getByRole('dialog', { name: /Edit pic\.bmp/ });
  await expect(window.getByRole('status')).toContainText('The whole picture: 320 × 180 px');
  // Only Turn and Crop: no cut, speed, sound or direction.
  await expect(window.getByRole('group', { name: 'Turn' })).toBeVisible();
  for (const gone of ['Speed', 'Sound', 'Direction']) await expect(window.getByText(gone, { exact: true })).toHaveCount(0);
  await expect(window.getByLabel('Cut from')).toHaveCount(0);

  // A crop, then a turn: the crop turns with the picture, staying on the same part of it.
  await window.getByRole('button', { name: 'Rectangle' }).click();
  await expect(window.getByRole('status')).toContainText('Used as: 256 × 144 px');
  await window.getByRole('button', { name: 'Turn right' }).click();
  await expect(window.getByRole('status')).toContainText('Used as: 144 × 256 px');
  await window.getByRole('button', { name: 'Result' }).click();
  await expect.poll(() => window.getByLabel('pic.bmp, as edited').evaluate((c: HTMLCanvasElement) => c.style.transform)).toMatch(/^matrix3d/);
  await window.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 10000 }).toContain('- assets/pic.bmp (edit: turned right, crop 10% 10% 80% 80%)');
  await expect(tile.locator('.badges')).toHaveText('turned rightcropped');
  // A small picture's tile has no ✎ Edit over it (it would cover the picture): its right-click menu has Edit picture.
  const second = page.getByRole('group', { name: 'Images and files, row 2' });
  await second.getByRole('button', { name: 'Open icon.bmp' }).hover();
  await expect(second.getByRole('button', { name: 'Edit icon.bmp' })).toHaveCount(0);
  await second.getByRole('button', { name: 'Open icon.bmp' }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Edit picture' }).click();
  await expect(page.getByRole('dialog', { name: /Edit icon\.bmp/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: /Edit icon\.bmp/ })).toHaveCount(0);

  // The timeline's preview: row 1 as just edited and row 3 turned right (the green half on top), row 2 its right half
  // (blue), row 4 turned left and its bottom half kept (turned left, the green left side is at the bottom).
  const t = page.getByRole('region', { name: 'Timeline' });
  const screen = t.locator('.preview .screen');
  const at = (places: [number, number][]) => async () => (await colourAt(page, screen, places)).map(([r, g, b]) => (g > 130 && b < 110 ? 'green' : b > 150 && g < 110 ? 'blue' : `${r},${g},${b}`));
  const across: [number, number][] = [[0.4, 0.5], [0.6, 0.5]], down: [number, number][] = [[0.5, 0.25], [0.5, 0.75]];
  for (const [n, places, want] of [[1, down, ['green', 'blue']], [2, across, ['blue', 'blue']], [3, down, ['green', 'blue']], [4, across, ['green', 'green']]] as const) {
    await t.getByRole('button', { name: new RegExp(`^Row ${n} · `) }).click();
    await expect(t.getByRole('img', { name: `Preview: Row ${n}` })).toBeVisible();
    await expect.poll(at([...places]), { timeout: 10000 }).toEqual(want);
  }
});

// AS-21 (Kiva's picks 2026-12-18): Find a loop reads the video small and shows its best loops as green marks under the
// filmstrip; a click on one sets the cut there. Repeat (here or in the timeline's end box) plays the cut round and
// round till the row ends, written `repeats` in the edit. The test clip's colour comes round every 0.36 s.
test('Find a loop marks loops under the strip, a click cuts there, and Repeat is kept on the line', async ({ page }) => {
  const clip = await webm(page, 3000);
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT, 'Clip/assets/clip.webm': clip });
  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').hover();
  await tile.getByRole('button', { name: 'Edit clip.webm' }).click();
  const window = page.getByRole('dialog', { name: /Edit clip\.webm/ });
  await expect(window.getByText(/ of [23]\.\d s ·/)).toBeVisible({ timeout: 10000 });

  await window.getByRole('button', { name: 'Find a loop' }).click();
  const marks = window.getByRole('button', { name: /^Loop \d: / });
  await expect(marks).toHaveCount(3, { timeout: 20000 });
  await expect(window.getByRole('status').filter({ hasText: 'Green marks under the strip' })).toBeVisible();
  const [, a, b] = (await marks.first().getAttribute('aria-label'))!.match(/^Loop 1: (\S+) to (\S+),/)!;
  await marks.first().click();
  await expect(window.getByLabel('Cut from')).toHaveValue(a);
  await expect(window.getByLabel('Cut to')).toHaveValue(b);
  await expect(marks.first()).toHaveClass(/\bon\b/);

  const fill = window.getByRole('group', { name: 'When the row is longer' });
  await expect(fill.getByRole('button', { name: 'Hold the last frame' })).toHaveAttribute('aria-pressed', 'true');
  await fill.getByRole('button', { name: 'Repeat' }).click();
  await window.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toContain(`- assets/clip.webm (edit: ${a === '0:00' ? '' : `${a} `}to ${b}, repeats)\n`); // a cut from the start writes only its end
  await expect(tile.locator('.badges')).toContainText('repeats');
});

test("a short clip's end box on the timeline switches Repeat, and the preview plays it round again", async ({ page }) => {
  const clip = await webm(page, 3000);
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Clip', {
    'Clip/script.md': SCRIPT.replace('assets/clip.webm', 'assets/clip.webm (edit: 0:01 to 0:01.6)')
      .replace('Look at this.', 'Look at this leaf, close up, as the light comes through it from behind, and wait a while longer before the next one.'),
    'Clip/assets/clip.webm': clip,
  });
  const box = page.getByRole('button', { name: /Row 1’s clip ends [\d.]+ s before its line/ });
  await expect(box).toBeVisible({ timeout: 10000 });
  await box.click();
  await page.getByRole('menuitemradio', { name: 'Repeat' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toContain('- assets/clip.webm (edit: 0:01 to 0:01.6, repeats)\n');
  await expect(page.getByRole('button', { name: /Row 1’s clip repeats for the/ })).toBeVisible();

  // Played, the preview's video goes back to the cut's start and plays on, rather than standing on its last frame.
  const shown = page.locator('.cut video');
  await expect(shown).toBeAttached({ timeout: 10000 });
  await shown.evaluate((v: HTMLVideoElement) => {
    let last = 0;
    v.addEventListener('timeupdate', () => { if (v.currentTime < last - 0.3 && !v.paused) v.dataset.again = '1'; last = v.currentTime; });
  });
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(shown).toHaveAttribute('data-again', '1', { timeout: 10000 });
});
