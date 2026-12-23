import { expect, test, type Page } from './base';
import { readdirSync, readFileSync } from 'node:fs';
import { ALL_FORMATS, BufferSource, Input } from 'mediabunny';
import { bmp, colourAt, readFile, setUp } from './folder';

// The storyboard timeline as a video (SB-3, board 70). The example with its pictures and real takes (a made-up
// voice), row 2 as a collage with a hold after it.
const dir = 'docs/example/Episode 03 - How Photosynthesis Works';
const script = readFileSync(`${dir}/script.md`, 'utf8').replace('- assets/music-bed.mp3\n', '- assets/music-bed.mp3\n- assets/zoom-sketch.svg (timeline)\n\nTimeline: collage, then hold 2 s\n');
const files: Record<string, string> = { 'Episode 03/script.md': script };
for (const sub of ['assets', 'voice']) {
  for (const name of readdirSync(`${dir}/${sub}`)) files[`Episode 03/${sub}/${name}`] = 'base64:' + readFileSync(`${dir}/${sub}/${name}`).toString('base64');
}

async function openVideo(page: Page, more: Record<string, string> = {}) {
  await setUp(page, '#/Episode%2003', { ...files, ...more });
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
}

// The total length shown in the preview's line, in seconds.
async function shownLength(page: Page): Promise<number> {
  const text = await page.getByRole('region', { name: 'Preview' }).locator('.caption').first().textContent();
  const [m, s] = text!.match(/· (\d+):(\d\d) ·/)!.slice(1).map(Number);
  return m * 60 + s;
}

test('the preview shows a moment of the video and its clips; the settings change it and are remembered', async ({ page }) => {
  await openVideo(page);
  const preview = page.getByRole('region', { name: 'Preview' });
  await expect(preview.getByText(/^How Photosynthesis Works\.mp4 · 1920 × 1080 · 30 fps · 0:\d\d · about \d+ MB$/)).toBeVisible();
  await expect(preview.locator('.clip')).toHaveCount(6); // leaf, push-in, collage (held), card 3, glucose, card 5
  await expect(preview.locator('.clip').nth(2)).toHaveText('Collage');
  await preview.locator('.clip').nth(2).click();
  await expect(preview.locator('.clip').nth(2)).toHaveAttribute('aria-pressed', 'true');
  await expect(preview.locator('canvas')).toBeVisible();
  await expect(preview.getByText('The same pictures and timings as the storyboard timeline')).toHaveClass(/help/);

  const full = await shownLength(page);
  await page.getByLabel('720p').check();
  await expect(preview.getByText('· 1280 × 720 ·')).toBeVisible();
  await page.getByLabel('Left out').check(); // no row lacks a take in the example: nothing changes
  expect(await shownLength(page)).toBe(full);
  await page.getByLabel('Dialogue, as subtitles at the foot').check();
  await page.getByLabel('Light the word being said').check();

  await page.reload();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  await expect(page.getByLabel('720p')).toBeChecked();
  await expect(page.getByLabel('Left out')).toBeChecked();
  // Dialogue starts as the timeline's View again (off in this script); the lit word is remembered.
  await expect(page.getByLabel('Dialogue, as subtitles at the foot')).not.toBeChecked();
  await expect(page.getByLabel('Light the word being said')).toBeHidden();
  await page.getByLabel('Dialogue, as subtitles at the foot').check();
  await expect(page.getByLabel('Light the word being said')).toBeChecked();
});

// EX-30 (mock-up agreed by the user, 2026-12-08): the timeline's two switches, Dialogue and On screen, in the video.
test("text on the picture starts as the timeline's View, and each tick changes the preview's picture", async ({ page }) => {
  await openVideo(page, { 'Episode 03/script.md': script.replace('status:', 'preview text: on screen\nstatus:') });
  await expect(page.getByLabel('On screen, at the top')).toBeChecked();
  await expect(page.getByLabel('Dialogue, as subtitles at the foot')).not.toBeChecked();
  await expect(page.getByText('Starts as set under View on the timeline.')).toHaveClass(/help/);
  const canvas = page.getByRole('region', { name: 'Preview' }).locator('canvas');
  const picture = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  // The picture once drawn and still (two looks a moment apart agree), and different from `before`.
  const next = async (before: string) => {
    let last = before;
    await expect.poll(async () => {
      const now = await picture();
      await page.waitForTimeout(300); // two looks a moment apart
      const same = now !== before && now === (await picture());
      last = now;
      return same;
    }).toBe(true);
    return last;
  };
  const blank = await canvas.evaluate((c: HTMLCanvasElement) => {
    const b = document.createElement('canvas');
    b.width = c.width;
    b.height = c.height;
    return b.toDataURL();
  });
  const withTitle = await next(blank);
  await page.getByLabel('On screen, at the top').uncheck();
  const bare = await next(withTitle);
  await page.getByLabel('Dialogue, as subtitles at the foot').check();
  await next(bare);
});

// EQ-2 (Kiva, 2026-12-11): the on-screen title draws its equations as Review does (KaTeX drawn to a picture), not as
// plain characters: "a/b" plain and \frac{a}{b} (whose plain form is a/b) differ, and a tall one makes its band taller.
test("the video's on-screen title draws its equations, a fraction as a fraction", async ({ browser }) => {
  const refused: string[] = [];
  const look = async (onScreen: string) => {
    // A fresh browser each look (nothing kept from the last), watched for policy refusals as base.ts does.
    const context = await browser.newContext({ storageState: test.info().project.use.storageState });
    context.on('console', (m) => /Content Security Policy/i.test(m.text()) && refused.push(m.text()));
    const page = await context.newPage();
    await openVideo(page, { 'Episode 03/script.md': script.replace('status:', 'preview text: on screen\nstatus:').replace('Slow push-in on a sunlit leaf.', onScreen) });
    const canvas = page.getByRole('region', { name: 'Preview' }).locator('canvas');
    // The title's band, lighter than anything in the leaf's picture: its rows across the middle, and the top's pixels.
    const top = () => canvas.evaluate((c: HTMLCanvasElement) => {
      const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, Math.round(c.height / 4));
      let rows = 0;
      for (let y = 0; y < data.length / 4 / c.width; y++) {
        let light = false; // the band shows somewhere in the middle, between the letters
        for (let x = Math.round(c.width * 0.46); x < c.width * 0.54; x++) light ||= data[(y * c.width + x) * 4] > 245 && data[(y * c.width + x) * 4 + 2] > 245;
        if (light) rows++;
      }
      return { rows, pixels: Array.from(data).join() };
    });
    await expect.poll(async () => (await top()).rows).toBeGreaterThan(5);
    await page.waitForTimeout(500); // drawn and still
    const out = await top();
    await context.close();
    return out;
  };
  const plain = await look('Half of it: a/b');
  const drawn = await look('Half of it: $\\frac{a}{b}$');
  expect(drawn.pixels).not.toBe(plain.pixels);
  const tall = await look('Half of it: $\\dfrac{a}{b}$');
  expect(tall.rows).toBeGreaterThan(plain.rows * 1.3);
  expect(refused).toEqual([]);
});

test('each clip shows a tiny picture of itself; a placeholder a grey card (#220)', async ({ page }) => {
  await openVideo(page);
  const clips = page.getByRole('region', { name: 'Preview' }).locator('.clip');
  await expect(clips).toHaveCount(6);
  // The leaf (a photo), the push-in (a video's first frame) and the collage (its first picture) get theirs.
  for (const i of [0, 1, 2, 4]) {
    await expect(clips.nth(i).locator('img.thumb')).toHaveJSProperty('complete', true);
    expect(await clips.nth(i).locator('img.thumb').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(clips.nth(3).locator('.thumb.grey')).toHaveCount(1); // row 3's card: no picture of its own
  await expect(clips.nth(2)).toHaveText('Collage');
});

test("a row's card says what's still to find or film, unless the box is unticked (#227)", async ({ page }) => {
  await openVideo(page);
  const preview = page.getByRole('region', { name: 'Preview' });
  const box = page.getByLabel("Say what's still to find on placeholders");
  await expect(box).toBeChecked(); // on by default
  await preview.locator('.clip').nth(5).click(); // row 5's card: "Park b-roll of a deep breath (to film)" in its Files
  const canvas = preview.locator('canvas');
  const drawn = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  // Grey words under the card's own: the card's lower part has dark pixels only while the box is ticked.
  const lowerInk = () => canvas.evaluate((c: HTMLCanvasElement) => {
    const { data } = c.getContext('2d')!.getImageData(0, Math.round(c.height * 0.6), c.width, Math.round(c.height * 0.35));
    let ink = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] < 160) ink++;
    return ink;
  });
  await expect.poll(lowerInk).toBeGreaterThan(50);
  const withList = await drawn();
  await box.uncheck();
  await expect.poll(drawn).not.toBe(withList);
  await expect.poll(lowerInk).toBe(0);

  await page.reload();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  await expect(box).not.toBeChecked();
});

test('very many clips stay inside the row and the page; narrow ones drop their picture (#220)', async ({ page }) => {
  const many = Array.from({ length: 400 }, (_, i) => `## ${i + 1} <!-- id: m${String(i).padStart(4, '0')} -->\nDialogue:\nWord.\n\nFiles:\n- assets/leaf-closeup.jpg\n`).join('\n');
  await openVideo(page, { 'Episode 03/script.md': `---\ntitle: Many\n---\n\n${many}` });
  const preview = page.getByRole('region', { name: 'Preview' });
  await expect(preview.locator('.clip')).toHaveCount(400);
  const row = preview.locator('.clips');
  const box = (await row.boundingBox())!;
  for (const i of [0, 199, 399]) {
    const clip = (await preview.locator('.clip').nth(i).boundingBox())!;
    expect(clip.x).toBeGreaterThanOrEqual(box.x - 0.5);
    expect(clip.x + clip.width).toBeLessThanOrEqual(box.x + box.width + 4); // at most its own border past the end, clipped
    expect(clip.height).toBeLessThanOrEqual(box.height);
  }
  await expect(preview.locator('.clip img.thumb').first()).toBeAttached();
  await expect(preview.locator('.clip img.thumb').first()).toBeHidden(); // a sliver: no room for the picture
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect(await row.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});

test('rows with no take play silent for their read time, or are left out', async ({ page }) => {
  // Row 5's take is gone.
  const some = Object.fromEntries(Object.entries(files).filter(([path]) => !/voice\/row-[^/]*$/.test(path) || !path.includes(script.match(/## 5 <!-- id: (\w+)/)![1])));
  await setUp(page, '#/Episode%2003', some);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  const silent = await shownLength(page);
  await page.getByLabel('Left out').check();
  await expect.poll(() => shownLength(page)).toBeLessThan(silent);
});

test('Save video makes a video as long as the timeline, with sound, and plays it in the preview', async ({ page }) => {
  test.setTimeout(90_000);
  await openVideo(page);
  await page.getByLabel('720p').check();
  await page.getByLabel('Dialogue, as subtitles at the foot').check();
  await page.getByLabel('Light the word being said').check();
  await page.getByLabel('On screen, at the top').check();
  const length = await shownLength(page);
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 80_000 }), page.getByRole('button', { name: 'Save video' }).click()]);
  // MP4 where the browser can make H.264 (this test Chromium can, with no H.264 decoder to play it), else WebM.
  const mp4 = download.suggestedFilename() === 'How Photosynthesis Works.mp4';
  if (!mp4) expect(download.suggestedFilename()).toBe('How Photosynthesis Works.webm');
  const bytes = readFileSync(await download.path());
  if (mp4) expect(bytes.subarray(4, 8).toString()).toBe('ftyp');
  else {
    expect(bytes.subarray(0, 4).toString('hex')).toBe('1a45dfa3'); // WebM (Matroska)
    await expect(page.getByText("Saved as WebM: this browser can't make MP4 here.")).toBeVisible();
  }

  // Read back without playing it: the picture's size and length are the timeline's, and there is a sound track.
  const input = new Input({ source: new BufferSource(bytes), formats: ALL_FORMATS });
  const picture = (await input.getPrimaryVideoTrack())!;
  expect(picture.displayWidth).toBe(1280);
  expect(picture.displayHeight).toBe(720);
  expect(Math.abs((await input.computeDuration()) - length)).toBeLessThan(1.5);
  const sound = (await input.getPrimaryAudioTrack())!;
  expect(Math.abs((await sound.computeDuration()) - length)).toBeLessThan(1.5);
  expect(['aac', 'opus']).toContain(sound.codec);
  const preview = page.getByRole('region', { name: 'Preview' });
  await expect(preview.locator('video')).toBeVisible(); // the made video, ready to play
  // With the site's plain player bar under it (PX-2, Kiva 2026-12-19), not the browser's controls.
  await expect(preview.locator('video')).not.toHaveAttribute('controls');
  await expect(preview.getByRole('slider', { name: 'Where in the video' })).toBeVisible();
  await expect(preview.getByRole('button', { name: 'Full screen' })).toBeVisible(); // PX-3
  await preview.getByRole('button', { name: 'Play the video' }).click();
  await expect.poll(() => preview.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
});

test('Play draws the video live from the block picked, with the time moving, until Stop (Kiva 2026-12-19)', async ({ page }) => {
  await openVideo(page);
  const preview = page.getByRole('region', { name: 'Preview' });
  const clips = preview.locator('.clip');
  await clips.nth(1).click();
  const start = await clips.nth(1).getAttribute('title');
  const from = start!.match(/^(\d+:\d\d)/)![1];
  await preview.getByRole('button', { name: `Play from ${from}` }).click();
  const status = preview.getByRole('status').filter({ hasText: 'Playing' });
  await expect(status).toBeVisible();
  const seconds = async () => { const [m, s] = (await status.textContent())!.match(/Playing · (\d+):(\d\d)/)!.slice(1).map(Number); return m * 60 + s; };
  const [m0, s0] = from.split(':').map(Number);
  await expect.poll(seconds, { timeout: 10_000 }).toBeGreaterThan(m0 * 60 + s0); // it plays on from the block, not from the start
  const drawn = () => preview.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const before = await drawn();
  await expect.poll(drawn, { timeout: 15_000 }).not.toBe(before); // the picture moves on (the next block, or the words lit)
  await expect(preview.locator('video')).toHaveCount(0); // drawn on the canvas, its sound in the one player
  await expect(preview.locator('audio')).toHaveCount(1);
  await status.getByRole('button', { name: 'Stop' }).click();
  await expect(status).toHaveCount(0);
  await expect(preview.locator('audio')).toHaveCount(0);
  await expect(preview.getByRole('button', { name: /^Play from / })).toBeVisible();
  // A click on a block while playing stops it too, and shows that block.
  await preview.getByRole('button', { name: /^Play from / }).click();
  await expect(status).toBeVisible();
  await clips.nth(0).click();
  await expect(status).toHaveCount(0);
  await expect(clips.nth(0)).toHaveAttribute('aria-pressed', 'true');
  // From the last block it plays to the end, never past the total, and stops there by itself.
  await clips.last().click();
  await preview.getByRole('button', { name: /^Play from / }).click();
  await expect(status).toBeVisible();
  const total = await shownLength(page);
  for (let i = 0; i < 6 && (await status.count()); i++) {
    const t = await seconds().catch(() => 0);
    expect(t).toBeLessThanOrEqual(total);
    await page.waitForTimeout(500); // the time is sampled while it plays: nothing to wait on but the clock
  }
  await expect(status).toHaveCount(0, { timeout: 20_000 });
});

// Real Chrome says yes to AAC (test Chromium says no), and an encoder that says yes can still fail on its first frame.
// Each format is tried on a few frames first, so a failing one is passed over for the next.
test('an encoder that says yes but fails is passed over: the video is still an MP4, with Opus sound', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    const asked = AudioEncoder.isConfigSupported.bind(AudioEncoder);
    AudioEncoder.isConfigSupported = async (config) => (config.codec.startsWith('mp4a') ? { supported: true, config } : asked(config));
  });
  await openVideo(page);
  await page.getByLabel('720p').check();
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 80_000 }), page.getByRole('button', { name: 'Save video' }).click()]);
  expect(download.suggestedFilename()).toBe('How Photosynthesis Works.mp4');
  const input = new Input({ source: new BufferSource(readFileSync(await download.path())), formats: ALL_FORMATS });
  expect((await input.getPrimaryAudioTrack())!.codec).toBe('opus');
  expect((await input.getPrimaryVideoTrack())!.codec).toBe('avc');
});

// PB-6: each format is tried on the graphics card first; a card that says yes and then fails is passed over for the
// browser's own choice of the same format. Test Chromium has no graphics card, so the card's failure is faked.
test('the export asks for the graphics card first, and falls back to the same format without it (PB-6)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    const asked: string[] = [];
    (window as unknown as { asked: string[] }).asked = asked;
    const supported = VideoEncoder.isConfigSupported.bind(VideoEncoder);
    VideoEncoder.isConfigSupported = async (config) =>
      config.hardwareAcceleration === 'prefer-hardware' ? { supported: true, config } : supported(config);
    const configure = VideoEncoder.prototype.configure;
    VideoEncoder.prototype.configure = function (config) {
      asked.push(`${config.codec.slice(0, 4)} ${config.hardwareAcceleration ?? 'browser'}`);
      if (config.hardwareAcceleration === 'prefer-hardware') this.encode = () => { throw new DOMException('No card (a test)', 'EncodingError'); };
      return configure.call(this, config);
    };
  });
  await openVideo(page);
  await page.getByLabel('720p').check();
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 80_000 }), page.getByRole('button', { name: 'Save video' }).click()]);
  const asked = await page.evaluate(() => (window as unknown as { asked: string[] }).asked);
  expect(asked[0]).toBe(`${asked[0].slice(0, 4)} prefer-hardware`); // the card first
  expect(asked.slice(0, 2).map((a) => a.slice(0, 4))).toEqual([asked[0].slice(0, 4), asked[0].slice(0, 4)]); // then the same format
  expect(asked[1].endsWith(' browser')).toBe(true);
  expect(asked.at(-1)).toBe(asked[1]); // the video itself is made as the browser chose
  const name = download.suggestedFilename();
  expect(name === 'How Photosynthesis Works.mp4' || name === 'How Photosynthesis Works.webm').toBe(true);
});

test("a video that can't be made says so in the page, with its details to copy", async ({ page }) => {
  await page.addInitScript(() => {
    VideoEncoder.prototype.encode = () => {
      throw new DOMException('Encoding failed (a test)', 'EncodingError');
    };
  });
  await openVideo(page);
  await page.getByRole('button', { name: 'Save video' }).click();
  await expect(page.getByRole('alert').filter({ hasText: "The video couldn't be made." })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save video' })).toBeEnabled();
  await expect(page.getByRole('button', { name: /Copy details/ })).toBeVisible();
});

test('the info button beside Frame size lists the usual shapes; a click fills Custom (EX-37)', async ({ page }) => {
  await openVideo(page);
  const size = page.getByRole('group', { name: 'Frame size', exact: true });
  await expect(size).toBeVisible(); // the group keeps its plain name
  await expect(page.getByLabel('Width')).toHaveCount(0);
  await page.getByRole('button', { name: 'Common frame shapes' }).click();
  const menu = page.getByRole('menu', { name: 'Common frame shapes' });
  await expect(menu.getByRole('menuitem')).toHaveText([/16:9 · Wide/, /9:16 · Upright/, /1:1 · Square/, /4:5 · Tall feed/, /4:3 · Classic/]);
  await menu.getByRole('menuitem', { name: /4:5 · Tall feed/ }).click();
  await expect(menu).toHaveCount(0);
  await expect(size.getByLabel('Custom')).toBeChecked();
  await expect(page.getByLabel('Width')).toHaveValue('1080');
  await expect(page.getByLabel('Height')).toHaveValue('1350');
  await expect(size.getByText('4:5', { exact: true })).toBeVisible();
  await expect(page.getByText(/1080 × 1350/).first()).toBeVisible(); // the preview's line takes it
  // The picked one is marked when the list opens again; Esc closes only the list, not Export.
  await page.getByRole('button', { name: 'Common frame shapes' }).click();
  await expect(menu.getByRole('menuitem', { name: /4:5/ })).toHaveClass(/\bon\b/);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Save video' })).toBeVisible();
});

test('a size and rate of your own (#217): the preview takes its shape, and the video is made at them', async ({ page }) => {
  test.setTimeout(90_000);
  await openVideo(page);
  const preview = page.getByRole('region', { name: 'Preview' });
  await expect(page.getByText('Wide, as set under View on the timeline at the bottom of Write.')).toBeVisible();
  await page.getByRole('group', { name: 'Frame size' }).getByLabel('Custom').check();
  await expect(page.getByText('Wide, as set under View on the timeline at the bottom of Write.')).toHaveCount(0); // your own size wins
  await page.getByLabel('Width').fill('9');
  await expect(page.getByText('16 to 8192 pixels')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save video' })).toBeDisabled();
  await page.getByLabel('Width').fill('480');
  await page.getByLabel('Height').fill('600');
  await page.getByRole('group', { name: 'Frames per second' }).getByLabel('Custom').check();
  await page.getByLabel('Your own frame rate').fill('12');
  await expect(preview.getByText(/· 480 × 600 · 12 fps ·/)).toBeVisible();
  const box = (await preview.locator('.screen').boundingBox())!;
  expect(box.width / box.height).toBeCloseTo(0.8, 1);

  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 80_000 }), page.getByRole('button', { name: 'Save video' }).click()]);
  const input = new Input({ source: new BufferSource(readFileSync(await download.path())), formats: ALL_FORMATS });
  const picture = (await input.getPrimaryVideoTrack())!;
  expect(picture.displayWidth).toBe(480);
  expect(picture.displayHeight).toBe(600);
  expect((await picture.computePacketStats()).averagePacketRate).toBeCloseTo(12, 0);
});

test('the timeline turns upright: its preview, the script and the video follow', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Timeline/ }).click(); // unfold the drawer (SB-4)
  await page.getByRole('button', { name: /^View/ }).click(); // Wide / Upright sit in View (SB-24)
  const shape = page.getByRole('group', { name: 'Video shape' });
  await expect(shape.getByRole('button', { name: 'Wide' })).toHaveAttribute('aria-pressed', 'true');
  await shape.getByRole('button', { name: 'Upright' }).click();
  await expect(shape.getByRole('button', { name: 'Upright' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain('\nshape: upright\n');

  // Playing, the preview is upright and a collage stacks its pictures.
  await page.getByRole('region', { name: 'Timeline' }).locator('.blk.row').nth(1).click();
  await page.getByRole('button', { name: 'Play from here' }).click();
  const box = await page.locator('.preview .screen').boundingBox();
  expect(box!.height).toBeGreaterThan(box!.width);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  await expect(page.getByRole('region', { name: 'Preview' }).getByText('· 1080 × 1920 ·')).toBeVisible();
  await expect(page.getByText('Upright, as set under View on the timeline at the bottom of Write.')).toBeVisible();
  await page.getByRole('button', { name: 'Back to the script' }).click();

  // Back to wide: the line goes.
  await expect(page.getByRole('button', { name: /^View/ })).toHaveText('View · Upright');
  await page.getByRole('button', { name: /^View/ }).click();
  await page.getByRole('group', { name: 'Video shape' }).getByRole('button', { name: 'Wide' }).click();
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).not.toContain('shape:');
});

// A video in a collage plays in the file, as on its own (PB-7); one the browser can't decode (a phone's HEVC, say) is
// named in the page instead of turning still unnoticed.
test("a collage's video moves in the file; a video that won't decode is named in the page", async ({ page }) => {
  test.setTimeout(90_000);
  const row = (n: number, id: string, files: string) => `## ${n} <!-- id: ${id} -->\nDialogue:\nRow ${n} says a few words, so it lasts a few seconds on screen.\n\nFiles:\n${files}\n`;
  const own = `# Moving\n\n${row(1, 'm1', '- assets/leaf-push-in.mp4\n- assets/glucose-model.png\n\nTimeline: collage')}\n${row(2, 'm2', '- assets/phone.mp4')}`;
  await setUp(page, '#/Moving', {
    'Moving/script.md': own,
    'Moving/assets/leaf-push-in.mp4': files['Episode 03/assets/leaf-push-in.mp4'],
    'Moving/assets/glucose-model.png': files['Episode 03/assets/glucose-model.png'],
    'Moving/assets/phone.mp4': 'not a video the browser can decode',
  });
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  await page.getByLabel('720p').check();
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 80_000 }), page.getByRole('button', { name: 'Save video' }).click()]);
  await expect(page.getByRole('alert').filter({ hasText: "this browser can't play one video, so it won't move: assets/phone.mp4" })).toBeVisible();
  await expect(page.getByText("couldn't be read")).toHaveCount(0);

  // Read back without decoding: in the collage's first two seconds, the frames between key frames carry the push-in's
  // change (a still collage's are a few bytes each).
  const input = new Input({ source: new BufferSource(readFileSync(await download.path())), formats: ALL_FORMATS });
  const { EncodedPacketSink } = await import('mediabunny');
  const sizes: number[] = [];
  for await (const packet of new EncodedPacketSink((await input.getPrimaryVideoTrack())!).packets()) {
    if (packet.timestamp >= 2) break;
    if (packet.type === 'delta') sizes.push(packet.byteLength);
  }
  sizes.sort((a, b) => a - b);
  expect(sizes[Math.floor(sizes.length / 2)]).toBeGreaterThan(500);
});

// Kiva (2026-12-14): the video looked very different from the timeline. A collage's video plays with its edit, as the
// timeline's preview plays it: cut to its first second, it moves for that second and then stands on its last frame
// (before, a collage's video played uncut, the whole push-in).
test("a collage's video plays its edit in the file, as on the timeline", async ({ page }) => {
  test.setTimeout(90_000);
  const own = '# Cut\n\n## 1 <!-- id: c1 -->\nDialogue:\nRow one says a few words, so it lasts a few seconds on screen.\n\nFiles:\n- assets/leaf-push-in.mp4 (edit: 0:00 to 0:01)\n- assets/glucose-model.png\n\nTimeline: collage\n';
  await setUp(page, '#/Cut', {
    'Cut/script.md': own,
    'Cut/assets/leaf-push-in.mp4': files['Episode 03/assets/leaf-push-in.mp4'],
    'Cut/assets/glucose-model.png': files['Episode 03/assets/glucose-model.png'],
  });
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  await page.getByLabel('720p').check();
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 80_000 }), page.getByRole('button', { name: 'Save video' }).click()]);

  // A frame like the one before encodes to a few bytes; a moving one carries the push-in's change.
  const input = new Input({ source: new BufferSource(readFileSync(await download.path())), formats: ALL_FORMATS });
  const { EncodedPacketSink } = await import('mediabunny');
  const moving: number[] = [], after: number[] = [];
  for await (const packet of new EncodedPacketSink((await input.getPrimaryVideoTrack())!).packets()) {
    if (packet.timestamp >= 2.5) break;
    if (packet.type !== 'delta') continue;
    if (packet.timestamp > 0.1 && packet.timestamp < 0.9) moving.push(packet.byteLength);
    if (packet.timestamp > 1.3) after.push(packet.byteLength);
  }
  const median = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  expect(median(moving)).toBeGreaterThan(500);
  expect(after.length).toBeGreaterThan(20);
  expect(median(after)).toBeLessThan(200);
});

// AS-12: pictures linked into one place of a collage take turns there in the video, while the other place stays.
test("a collage's linked pictures take turns in their place in the video, beside the one that stays", async ({ page }) => {
  const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${fill}"/></svg>`;
  const own = '# Turns\n\n## 1 <!-- id: t1 -->\nDialogue:\nA row with a few words in it, so it lasts a few seconds on screen.\n\nFiles:\n- assets/blue.svg\n- assets/orange.svg\n- assets/green.svg\n\nTimeline: collage, same place assets/green.svg\n';
  await setUp(page, '#/Turns', { 'Turns/script.md': own, 'Turns/assets/blue.svg': svg('#2050c0'), 'Turns/assets/orange.svg': svg('#e07010'), 'Turns/assets/green.svg': svg('#20a040') });
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  const preview = page.getByRole('region', { name: 'Preview' });
  const clips = preview.locator('.clip');
  await expect(clips).toHaveCount(2); // the collage before the cut in its second place, and after
  await expect(clips).toHaveText(['Collage', 'Collage']);
  const name = ([r, g, b]: [number, number, number]) => (b > 150 && r < 80 ? 'blue' : r > 180 && b < 60 ? 'orange' : g > 130 && r < 80 && b < 100 ? 'green' : `${r},${g},${b}`);
  const sides = async () => (await colourAt(page, preview.locator('canvas'), [[0.25, 0.5], [0.75, 0.5]])).map(name).join();
  await clips.nth(0).click();
  await expect.poll(sides).toBe('blue,orange');
  await clips.nth(1).click();
  await expect.poll(sides).toBe('blue,green');
});

// AS-6: a picture's turn and crop are drawn in the video as in the timeline. The picture is green on its left half
// and blue on its right: turned right, green is on top; cropped to its right half, all blue.
test("a picture's turn and crop are drawn in the video", async ({ page }) => {
  const row = (n: number, edit: string) => `## ${n} <!-- id: p${n} -->\nDialogue:\nA row with a few words in it, so it lasts a moment.\n\nFiles:\n- assets/pic.bmp${edit}\n`;
  const own = `# Pics\n\n${row(1, ' (edit: turned right)')}\n${row(2, ' (edit: crop 50% 0% 50% 100%)')}`;
  await setUp(page, '#/Pics', { 'Pics/script.md': own, 'Pics/assets/pic.bmp': 'base64:' + bmp(320, 180).toString('base64') });
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  const preview = page.getByRole('region', { name: 'Preview' });
  const clips = preview.locator('.clip');
  await expect(clips).toHaveCount(2);
  const name = ([r, g, b]: [number, number, number]) => (g > 130 && b < 110 ? 'green' : b > 150 && g < 110 ? 'blue' : `${r},${g},${b}`);
  const at = (places: [number, number][]) => async () => (await colourAt(page, preview.locator('canvas'), places)).map(name).join();
  await clips.nth(0).click();
  await expect.poll(at([[0.5, 0.25], [0.5, 0.75]])).toBe('green,blue');
  await clips.nth(1).click();
  await expect.poll(at([[0.3, 0.5], [0.7, 0.5]])).toBe('blue,blue');
});

test('a clip slowed to 0.5× mixes neighbouring frames instead of showing each twice (PB-8)', async ({ page }) => {
  test.setTimeout(90_000);
  const own = '# Slow\n\n## 1 <!-- id: s1 -->\nDialogue:\nA few words.\n\nFiles:\n- assets/leaf-push-in.mp4 (edit: 0:00 to 0:02, 0.5×)\n\nTimeline: clip runs\n'; // SB-29: plays its whole 4 s
  await setUp(page, '#/Slow', { 'Slow/script.md': own, 'Slow/assets/leaf-push-in.mp4': files['Episode 03/assets/leaf-push-in.mp4'] });
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  await page.getByLabel('720p').check();
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 80_000 }), page.getByRole('button', { name: 'Save video' }).click()]);

  // A repeated frame encodes to a few bytes; a mixed one carries the push-in's change. Over the clip's 4 s, almost no
  // frame between key frames is a repeat (before, every other one was).
  const input = new Input({ source: new BufferSource(readFileSync(await download.path())), formats: ALL_FORMATS });
  const { EncodedPacketSink } = await import('mediabunny');
  const sizes: number[] = [];
  for await (const packet of new EncodedPacketSink((await input.getPrimaryVideoTrack())!).packets()) {
    if (packet.timestamp >= 3.9) break;
    if (packet.type === 'delta') sizes.push(packet.byteLength);
  }
  expect(sizes.length).toBeGreaterThan(60);
  expect(sizes.filter((n) => n < 200).length / sizes.length).toBeLessThan(0.1);
});

// PB-10: Kiva's export froze the page for 60 of its 85 s, in frames of about 200 ms: the frames were made one after
// another without the page getting a turn. With the processor 4× slower (as in CI it was 46 frames over 100 ms, the
// longest 306), the page now draws between them.
test('the page stays responsive while a video is made (PB-10)', async ({ page }) => {
  test.setTimeout(120_000);
  const slow = script.replace('- assets/icons-ingredients.svg', '- assets/leaf-push-in.mp4 (edit: 0:00 to 0:03, 0.5×)');
  await openVideo(page, { 'Episode 03/script.md': slow });
  await page.getByLabel('1080p').check();
  await page.evaluate(() => {
    const w = window as unknown as { long: number[] };
    w.long = [];
    new PerformanceObserver((list) => list.getEntries().forEach((e) => w.long.push(e.duration))).observe({ type: 'long-animation-frame' });
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await Promise.all([page.waitForEvent('download', { timeout: 110_000 }), page.getByRole('button', { name: 'Save video' }).click()]);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const long = await page.evaluate(() => (window as unknown as { long: number[] }).long);
  expect(long.filter((ms) => ms > 100).length).toBeLessThan(15);
});
