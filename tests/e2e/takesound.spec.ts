import { expect, test } from './base';
import { readsDone, setUp } from './folder';

// AR-5: a take plays in the one player (lib/takesound.ts), and the timeline makes waveforms only near its view.

// A WAV of a tone, `seconds` long, as the text `setUp` writes ("base64:…").
function wav(seconds: number): string {
  const rate = 8000, n = Math.round(rate * seconds), buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(8000 * Math.sin(i / 3)), 44 + i * 2);
  return 'base64:' + buf.toString('base64');
}

const id = (n: number) => `r${String(n).padStart(3, '0')}`;
function script(rows: number): string {
  let md = '---\ntitle: Takes\nstatus: draft\nauthors: [Sam]\n---\n\n# Intro\n\n';
  for (let i = 1; i <= rows; i++) md += `## ${i} <!-- id: ${id(i)} -->\nDialogue:\nLine ${i} of the script.\n\nOn screen:\nA leaf.\n\n`;
  return md;
}

test('a cropped take plays only its cropped part, in the takes\' <audio>, with no player of its own', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { heard: [number, number][]; own: number };
    w.heard = [];
    w.own = 0;
    // What the element itself played (its `played` ranges), kept just before a pause or an emptying load clears them.
    // Not polled: a timer on a busy page misses the start (it failed 7 runs in 20 under load).
    const keep = (media: HTMLMediaElement) => {
      for (let i = 0; i < media.played.length; i++) w.heard.push([media.played.start(i), media.played.end(i)]);
    };
    for (const name of ['pause', 'load'] as const) {
      const own = HTMLMediaElement.prototype[name];
      HTMLMediaElement.prototype[name] = function (this: HTMLMediaElement) { keep(this); return own.call(this); };
    }
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) { w.own++; return start.apply(this, args); };
  });
  await setUp(page, '#/Takes', {
    'Takes/script.md': script(2),
    'Takes/voice/row-r001.webm': wav(3),
    'Takes/voice/row-r001.json': JSON.stringify({ by: 'Alex', at: 1700000000000, seconds: 3, text: 'Line 1 of the script.', from: 1, to: 2, gain: 1.5, ride: [1, 1.2, 1, 0.8, 1, 1], words: [] }),
  });
  const play = page.getByRole('button', { name: 'Play row 1', exact: true });
  await expect(play).toHaveText(/0:01/); // the cropped length
  await play.click();
  await expect(page.getByRole('button', { name: 'Pause row 1' })).toBeVisible();
  await expect(play).toBeVisible({ timeout: 5000 }); // played to the crop's end
  const { heard, own, players } = await page.evaluate(() => {
    const w = window as unknown as { heard: [number, number][]; own: number };
    return { heard: w.heard, own: w.own, players: document.querySelectorAll('audio').length };
  });
  expect(players).toBe(2); // the two that take turns (PB-2)
  expect(own).toBe(0);
  expect(heard.length).toBeGreaterThan(0);
  const from = Math.min(...heard.map(([a]) => a)), to = Math.max(...heard.map(([, b]) => b));
  expect(from).toBeGreaterThanOrEqual(1); // from the crop's start
  expect(from).toBeLessThan(1.1);
  expect(to).toBeGreaterThan(1.9); // to its end, and well short of the take's own end (3 s)
  expect(to).toBeLessThan(2.5); // its end is looked for every 10 ms, later on a busy page (2.41 s seen under load)
});

test('the timeline makes waveforms only for the takes near its view, and more as it is scrolled', async ({ page }) => {
  const rows = 40;
  const files: Record<string, string> = { 'Takes/script.md': script(rows) };
  const sound = wav(0.2);
  for (let i = 1; i <= rows; i++) {
    files[`Takes/voice/row-${id(i)}.webm`] = sound;
    files[`Takes/voice/row-${id(i)}.json`] = JSON.stringify({ by: 'Alex', at: 1700000000000 + i, seconds: 10, text: `Line ${i} of the script.`, words: [] });
  }
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Takes', files);
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const waves = timeline.getByRole('img', { name: /^Take, / });
  await expect(waves.first()).toBeVisible();
  await readsDone(page, 800); // every one asked for has been made: its take read
  const first = await waves.count();
  expect(first).toBeLessThan(rows);
  // Scrolled to the end, the last rows get theirs.
  await timeline.locator('.scroll').evaluate((el) => (el.scrollLeft = el.scrollWidth));
  await expect.poll(() => waves.count()).toBeGreaterThan(first);
});

// PB-19: the sound going to another device (headphones in or out) left a playing take standing still while the row
// waited for it forever; Pause and Play got it going again by hand. Here a take's element is frozen on purpose (its
// time stands still until it is played again, as the real one did) and the player starts it again by itself.
test('a take that stands still while it plays is started again, and plays to its end (PB-19)', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { freeze: () => boolean; thawed: number; resumed: number };
    w.thawed = 0;
    w.resumed = 0;
    const resume = AudioContext.prototype.resume;
    AudioContext.prototype.resume = function (this: AudioContext) { w.resumed++; return resume.call(this); };
    w.freeze = () => {
      const media = [...document.querySelectorAll('audio')].find((a) => !a.paused);
      if (!media) return false;
      const at = media.currentTime;
      Object.defineProperty(media, 'currentTime', { configurable: true, get: () => at, set: (v) => { delete (media as Partial<HTMLMediaElement>).currentTime; media.currentTime = v; } });
      media.play = function () {
        delete (this as Partial<HTMLMediaElement>).currentTime;
        delete (this as Partial<HTMLMediaElement>).play;
        w.thawed = performance.now();
        return HTMLMediaElement.prototype.play.call(this);
      };
      return true;
    };
  });
  await setUp(page, '#/Takes', {
    'Takes/script.md': script(2),
    'Takes/voice/row-r001.webm': wav(2.5),
    'Takes/voice/row-r001.json': JSON.stringify({ by: 'Alex', at: 1700000000000, seconds: 2.5, text: 'Line 1 of the script.', words: [] }),
  });
  await page.evaluate(() => (window as unknown as { sensors: { on(): void } }).sensors.on());
  await page.getByRole('button', { name: 'Play row 1', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause row 1' })).toBeVisible();
  await page.waitForTimeout(300); // a moment of playing before it is frozen
  const frozen = await page.evaluate(() => {
    const w = window as unknown as { freeze: () => boolean };
    return w.freeze() ? performance.now() : 0;
  });
  expect(frozen).toBeGreaterThan(0);
  // Started again within about a second of standing still, and the row plays to its end rather than waiting.
  await expect.poll(() => page.evaluate(() => (window as unknown as { thawed: number }).thawed), { timeout: 3000 }).toBeGreaterThan(0);
  const thawed = await page.evaluate(() => (window as unknown as { thawed: number }).thawed);
  expect(thawed - frozen).toBeGreaterThanOrEqual(300); // not restarted while it was moving (its last move was a look or two before)
  expect(thawed - frozen).toBeLessThan(1500);
  await expect(page.getByRole('button', { name: 'Play row 1', exact: true })).toBeVisible({ timeout: 5000 });
  type Read = { name: string; ms: number };
  const stalls = await page.evaluate(() => (window as unknown as { sensors: { readings(): Read[] } }).sensors.readings().filter((r) => r.name === 'play: stall'));
  expect(stalls.length).toBeGreaterThanOrEqual(1);
  await expect(page.locator('.toasts [role=alert]')).toHaveCount(0); // its own pause and play aren't the browser's (PB-27)
  // The browser saying the sound's device changed wakes the page's audio.
  const before = await page.evaluate(() => (window as unknown as { resumed: number }).resumed);
  await page.evaluate(() => navigator.mediaDevices.dispatchEvent(new Event('devicechange')));
  await expect.poll(() => page.evaluate(() => (window as unknown as { resumed: number }).resumed)).toBeGreaterThan(before);
});

// PB-27: on Kiva's work PC, Bluetooth earbuds disconnecting paused the take's element itself: no stall, the picture
// waiting and the button still saying Pause. Paused from outside here, the script pauses with it and the notice says
// why; Play carries on from there and the notice goes, and the row's own end shows none.
test('a take the browser pauses itself pauses the script, with a notice saying why (PB-27)', async ({ page, studio }) => {
  await studio.open({
    'Takes/script.md': script(2),
    'Takes/voice/row-r001.webm': wav(2.5),
    'Takes/voice/row-r001.json': JSON.stringify({ by: 'Alex', at: 1700000000000, seconds: 2.5, text: 'Line 1 of the script.', words: [] }),
  }, 'Takes');
  const notice = page.locator('.toasts [role=alert]');
  await page.getByRole('button', { name: 'Play row 1', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause row 1' })).toBeVisible();
  await page.waitForTimeout(300); // a moment of playing first
  expect(await page.evaluate(() => {
    const media = [...document.querySelectorAll('audio')].find((a) => !a.paused);
    media?.pause();
    return !!media;
  })).toBe(true);
  await expect(notice).toContainText('headphones or speakers were disconnected');
  await expect(page.getByRole('button', { name: 'Play row 1', exact: true })).toBeVisible();
  const take = () => page.evaluate(() => {
    const media = [...document.querySelectorAll('audio')].find((a) => a.src);
    return media ? { at: media.currentTime, paused: media.paused } : null;
  });
  const stopped = (await take())!;
  expect(stopped.at).toBeGreaterThan(0.1); // where it stopped, not the top
  // The browser starting it again by itself (a media key, earbuds back) isn't Play: it is paused again.
  await page.evaluate(() => [...document.querySelectorAll('audio')].find((a) => a.src)?.play());
  await expect.poll(async () => (await take())?.paused).toBe(true);
  await page.waitForTimeout(600); // longer than a few of the player's ticks: a pause that didn't hold would have moved on
  await expect(page.getByRole('button', { name: 'Play row 1', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Play row 1', exact: true }).click();
  await expect(notice).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Pause row 1' })).toBeVisible();
  // Carries on from where it stopped, never back to the top: its time is past that as soon as it plays, then goes on.
  expect((await take())!.at).toBeGreaterThanOrEqual(stopped.at - 0.05);
  await expect.poll(async () => (await take())?.at ?? 0).toBeGreaterThan(stopped.at + 0.2);
  // Plays out to its end, and the end's own pause shows no notice.
  await expect(page.getByRole('button', { name: 'Play row 1', exact: true })).toBeVisible({ timeout: 5000 });
  await page.waitForTimeout(300); // the end's pause event comes after the button changes: give it time to (not) show
  await expect(notice).toHaveCount(0);
});

// CR-12: a take that stood still and then couldn't be started again (its play() refused) left the row waiting forever,
// as the restart's failure was swallowed with the look already stopped. The rest of the row now passes in silence, as
// for a take that can't be played, so playback goes on and the row ends (its length, plus the time it stood). A restart whose play() never
// settles at all (neither plays nor is refused) is given up on after `RESTART` the same way (CR-12's leftover).
for (const how of ['is refused', 'never settles'] as const)
test(`a stalled take whose restart ${how} lets the rest of its row pass in silence (CR-12)`, async ({ page, studio }) => {
  await page.addInitScript((how) => {
    const w = window as unknown as { freeze: () => boolean; refused: number };
    w.refused = 0;
    w.freeze = () => {
      const media = [...document.querySelectorAll('audio')].find((a) => !a.paused);
      if (!media) return false;
      const at = media.currentTime;
      Object.defineProperty(media, 'currentTime', { configurable: true, get: () => at, set: (v) => { delete (media as Partial<HTMLMediaElement>).currentTime; media.currentTime = v; } });
      media.play = function () {
        w.refused++;
        return how === 'is refused' ? Promise.reject(new DOMException('refused', 'NotAllowedError')) : new Promise<void>(() => {});
      };
      return true;
    };
  }, how);
  await studio.open({
    'Takes/script.md': script(2),
    'Takes/voice/row-r001.webm': wav(2.5),
    'Takes/voice/row-r001.json': JSON.stringify({ by: 'Alex', at: 1700000000000, seconds: 2.5, text: 'Line 1 of the script.', words: [] }),
  }, 'Takes');
  await page.getByRole('button', { name: 'Play row 1', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause row 1' })).toBeVisible();
  const started = Date.now();
  await page.waitForTimeout(300); // a moment of playing before it is frozen
  expect(await page.evaluate(() => (window as unknown as { freeze: () => boolean }).freeze())).toBe(true);
  await expect.poll(() => page.evaluate(() => (window as unknown as { refused: number }).refused), { timeout: 3000 }).toBeGreaterThan(0);
  // Still the row's turn once refused (its time goes on in silence), then over at about its length rather than never.
  await expect(page.getByRole('button', { name: 'Pause row 1' })).toBeVisible();
  // Never settling, the row also waits out the 2 s limit (and stands still meanwhile): about 5 s from the start.
  await expect(page.getByRole('button', { name: 'Play row 1', exact: true })).toBeVisible({ timeout: how === 'is refused' ? 5000 : 9000 });
  expect(Date.now() - started).toBeGreaterThan(1800);
});

// PB-15: on Kiva's first computer the first take after Play stood still for 0.3 to 0.8 s just after it began (the
// page's audio starting, while the next take was read beside it), and ran that far behind the clock for its whole
// row. Here the first take's time stands still for 400 ms after it says it plays, as there: the clock waits for it,
// so it isn't behind; and the next take is read only once it plays steadily.
test('a take whose sound starts late holds the clock, and the next take is read once it plays (PB-15)', async ({ page, studio }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { stood: boolean; nextReadAt: number };
    w.stood = false;
    w.nextReadAt = -1;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = async function (this: HTMLMediaElement) {
      await play.call(this);
      if (!(this instanceof HTMLAudioElement) || w.stood) return;
      w.stood = true;
      const media = this, at = media.currentTime;
      Object.defineProperty(media, 'currentTime', { configurable: true, get: () => at });
      setTimeout(() => delete (media as Partial<HTMLMediaElement>).currentTime, 400);
    };
    // The moment the other <audio> is handed the next take: how far the playing one is.
    new MutationObserver((changes) => {
      for (const c of changes) {
        const el = c.target as HTMLAudioElement;
        const playing = [...document.querySelectorAll('audio')].find((a) => a !== el && !a.paused);
        if (w.nextReadAt < 0 && el.getAttribute('src') && playing) w.nextReadAt = playing.currentTime;
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['src'] });
  });
  const take = (n: number) => ({
    [`Takes/voice/row-r00${n}.webm`]: wav(3),
    [`Takes/voice/row-r00${n}.json`]: JSON.stringify({ by: 'Alex', at: 1700000000000, seconds: 3, text: `Line ${n} of the script.`, words: [] }),
  });
  await studio.open({
    'Takes/script.md': script(2), ...take(1), ...take(2),
  }, 'Takes');
  await studio.settled(); // both takes read, so Play plays them
  await page.evaluate(() => (window as unknown as { sensors: { on(): void } }).sensors.on());
  await page.getByRole('button', { name: 'Play the script' }).click();
  const nextRead = () => page.evaluate(() => (window as unknown as { nextReadAt: number }).nextReadAt);
  await expect.poll(nextRead, { timeout: 10000 }).toBeGreaterThanOrEqual(0);
  expect(await nextRead()).toBeGreaterThanOrEqual(0.4); // read once the first take had played half a second, not at its start
  type Read = { name: string; data: { drift?: number } };
  const drifts = async () => (await page.evaluate(() => (window as unknown as { sensors: { readings(): Read[] } }).sensors.readings()))
    .filter((r) => r.name === 'play: drift').map((r) => r.data.drift!);
  await expect.poll(async () => (await drifts()).length, { timeout: 5000 }).toBeGreaterThanOrEqual(2);
  expect(Math.max(...(await drifts()).map(Math.abs))).toBeLessThan(100); // not 400 ms behind the clock
});

// PB-15's wait is only for a take started from cold: the next row's take, made ready ahead (PB-2), starts with the page's
// audio already going, and the wait (noticed by a 10 ms look) held the live big example's row gap at up to 350 ms
// whenever a cut kept the page busy. Here the second take's time stands 300 ms after it says it plays: the row
// still goes on at once.
test("a take made ready ahead doesn't wait for its time to move: the row gap stays short (PB-15)", async ({ page, studio }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { plays: number };
    w.plays = 0;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = async function (this: HTMLMediaElement) {
      await play.call(this);
      if (!(this instanceof HTMLAudioElement) || ++w.plays !== 2) return;
      const media = this, at = media.currentTime;
      Object.defineProperty(media, 'currentTime', { configurable: true, get: () => at });
      setTimeout(() => delete (media as Partial<HTMLMediaElement>).currentTime, 300);
    };
  });
  const take = (n: number) => ({
    [`Takes/voice/row-r00${n}.webm`]: wav(1.5),
    [`Takes/voice/row-r00${n}.json`]: JSON.stringify({ by: 'Alex', at: 1700000000000, seconds: 1.5, text: `Line ${n} of the script.`, words: [] }),
  });
  await studio.open({ 'Takes/script.md': script(2), ...take(1), ...take(2) }, 'Takes');
  await studio.settled();
  await page.evaluate(() => (window as unknown as { sensors: { on(): void } }).sensors.on());
  await page.getByRole('button', { name: 'Play the script' }).click();
  type Read = { name: string; ms: number; data: { left?: boolean } };
  const gaps = async () => (await page.evaluate(() => (window as unknown as { sensors: { readings(): Read[] } }).sensors.readings()))
    .filter((r) => r.name === 'play: row gap' && !r.data.left);
  await expect.poll(async () => (await gaps()).length, { timeout: 10000 }).toBeGreaterThanOrEqual(1);
  expect((await gaps())[0].ms).toBeLessThan(200); // not the 300 ms the take stood
});

// Kiva 2026-12-14: a short take's waveform was a solid shape and a long one's thin lines (200 bars a take, whatever
// its width). Now every take gets one bar every 3 px on screen (lib/waveform.ts evenBars), at any zoom.
test('every take\'s waveform has its bars spaced the same on screen, at any zoom', async ({ page }) => {
  const files: Record<string, string> = { 'Takes/script.md': script(3) };
  [1, 4, 12].forEach((seconds, i) => {
    const wave = Array.from({ length: seconds * 40 }, (_, s) => Math.round(500 + 400 * Math.sin(s / 5)));
    files[`Takes/voice/row-${id(i + 1)}.webm`] = wav(0.2);
    files[`Takes/voice/row-${id(i + 1)}.json`] = JSON.stringify({ by: 'Alex', at: 1700000000000 + i, seconds, text: `Line ${i + 1} of the script.`, words: [], wave });
  });
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Takes', files);
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const waves = timeline.getByRole('img', { name: /^Take, / });
  await expect(waves).toHaveCount(3);
  // Pixels per bar, for each take: its width over the bars in its path.
  const spacing = () => waves.evaluateAll((svgs) => svgs.map((svg) => svg.getBoundingClientRect().width / (svg.querySelector('path')?.getAttribute('d')?.match(/M/g)?.length ?? 1)));
  await expect.poll(async () => (await spacing()).every((px) => px >= 3 && px < 3.5)).toBe(true);
  await timeline.getByRole('button', { name: 'Zoom in' }).click();
  await timeline.getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(async () => (await spacing()).every((px) => px >= 3 && px < 3.5)).toBe(true);
});
