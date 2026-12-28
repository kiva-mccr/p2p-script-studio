import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { readFile, setUp, writeFile } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');

// The microphone is faked: a "recording" is half a second of silence as a real WAV, so it can be played back.
function fakeMic(page: Page) {
  return page.addInitScript(() => {
    const wav = () => {
      const rate = 8000, n = rate / 2, buf = new DataView(new ArrayBuffer(44 + n * 2));
      const text = (at: number, s: string) => [...s].forEach((c, i) => buf.setUint8(at + i, c.charCodeAt(0)));
      text(0, 'RIFF'); buf.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt '); buf.setUint32(16, 16, true);
      buf.setUint16(20, 1, true); buf.setUint16(22, 1, true); buf.setUint32(24, rate, true); buf.setUint32(28, rate * 2, true);
      buf.setUint16(32, 2, true); buf.setUint16(34, 16, true); text(36, 'data'); buf.setUint32(40, n * 2, true);
      return new Blob([buf], { type: 'audio/wav' });
    };
    (window as unknown as { studioRecord: () => Promise<{ stop: () => Promise<Blob> }> }).studioRecord = async () => ({
      stop: async () => wav(),
    });
  });
}

async function openExample(page: Page) {
  await fakeMic(page);
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
}

test('record a take for a row, see its length and words a minute, and play it back', async ({ page }) => {
  await openExample(page);
  await expect(page.getByRole('button', { name: 'Record row 1', exact: true })).not.toHaveAttribute('title'); // no hover text over the line
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Recording' })).toContainText('Recording 0:0');
  await expect(page.getByRole('button', { name: 'Stop recording row 1' })).not.toHaveAttribute('title');
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.getByRole('button', { name: 'Play row 1' })).toContainText(/0:0\d/);
  await expect(page.locator('.take .about')).toContainText(/\d+ wpm · Sam, \w{3} \d+/);
  await expect(page.getByRole('button', { name: 'Record row 1 again' })).not.toHaveAttribute('title');
  await expect(page.locator('header .voice')).toHaveText(/^0:0\d of 0:\d\d recorded$/);
  const take = JSON.parse(await readFile(page, 'Episode 03/voice/row-k3f9a.json'));
  expect(take).toMatchObject({ by: 'Sam', text: expect.stringContaining('Every leaf') });
  expect((await readFile(page, 'Episode 03/voice/row-k3f9a.webm')).startsWith('RIFF')).toBe(true);
  await page.getByRole('button', { name: 'Play row 1' }).click();
  await expect(page.getByRole('button', { name: 'Pause row 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play row 1' })).toBeVisible({ timeout: 5000 }); // played to the end
});

// A shared folder can refuse a file (someone has it open, it's syncing; Chrome says NoModificationAllowedError): the
// take is tried again, then kept on the page and tried every 10 s, and goes in once the folder lets it.
test('a take the folder refuses is kept and saved once the folder lets it', async ({ page }) => {
  await page.addInitScript(() => {
    const real = FileSystemFileHandle.prototype.createWritable;
    FileSystemFileHandle.prototype.createWritable = function (this: FileSystemFileHandle, ...args: Parameters<typeof real>) {
      if (this.name.startsWith('row-') && !(window as unknown as { letIn?: boolean }).letIn) {
        return Promise.reject(new DOMException('An attempt was made to write to a file or directory which could not be modified due to the state of the underlying filesystem.', 'NoModificationAllowedError'));
      }
      return real.apply(this, args);
    };
  });
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.getByText(/couldn.t be saved in the script.s folder yet, so it.s kept here/)).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('button', { name: 'Record row 1', exact: true })).toBeVisible(); // no take yet
  await page.evaluate(() => ((window as unknown as { letIn: boolean }).letIn = true));
  await expect(page.getByText(/kept on this page is saved in the script.s folder now/)).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('button', { name: 'Play row 1' })).toBeVisible();
  expect((await readFile(page, 'Episode 03/voice/row-k3f9a.webm')).startsWith('RIFF')).toBe(true);
  expect(JSON.parse(await readFile(page, 'Episode 03/voice/row-k3f9a.json'))).toMatchObject({ by: 'Sam' });
});

// The drive went as a take was saved, and the row was recorded again meanwhile (LF-2c): the page's older take, tried
// again once the folder lets it, stays out.
test('a take kept on the page never replaces a newer one', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { letIn?: boolean; asked: number };
    w.asked = 0;
    const real = FileSystemFileHandle.prototype.createWritable;
    FileSystemFileHandle.prototype.createWritable = function (this: FileSystemFileHandle, ...args: Parameters<typeof real>) {
      if (this.name.startsWith('row-') && !w.letIn) return Promise.reject(new DOMException('Not now', 'NoModificationAllowedError'));
      return real.apply(this, args);
    };
    const get = FileSystemFileHandle.prototype.getFile;
    FileSystemFileHandle.prototype.getFile = function (this: FileSystemFileHandle) {
      if (this.name === 'row-k3f9a.json' && w.letIn) w.asked++;
      return get.call(this);
    };
  });
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.getByText(/couldn.t be saved in the script.s folder yet, so it.s kept here/)).toBeVisible({ timeout: 15000 });
  const newer = JSON.stringify({ by: 'Ana', at: Date.now() + 60_000, seconds: 1, text: 'Hi' });
  await page.evaluate(async (newer) => {
    const w = window as unknown as { letIn: boolean };
    let dir = await navigator.storage.getDirectory();
    for (const part of ['Video Scripts', 'Episode 03', 'voice']) dir = await dir.getDirectoryHandle(part, { create: true });
    const file = await dir.getFileHandle('row-k3f9a.json', { create: true });
    w.letIn = true; // for this one call: the page's own retry is still refused
    const opening = file.createWritable();
    w.letIn = false;
    const writable = await opening;
    await writable.write(newer);
    await writable.close();
    w.letIn = true;
  }, newer);
  await expect.poll(() => page.evaluate(() => (window as unknown as { asked: number }).asked), { timeout: 15000 }).toBeGreaterThan(0);
  await page.waitForTimeout(1000); // a wrong write would follow the look at the note at once
  expect(await readFile(page, 'Episode 03/voice/row-k3f9a.json')).toBe(newer);
});

// A stopped take is measured and written after the button turns back: a row recorded meanwhile keeps recording when
// that save ends (its end once cleared the new recording, and play.spec's SB-22 test timed out on CI).
test('a take recorded while the one before is still saving keeps recording', async ({ page }) => {
  await page.addInitScript(() => {
    const real = FileSystemFileHandle.prototype.createWritable;
    FileSystemFileHandle.prototype.createWritable = async function (this: FileSystemFileHandle, ...args: Parameters<typeof real>) {
      const w = window as unknown as { letIn?: boolean };
      while (this.name.startsWith('row-k3f9a') && !w.letIn) await new Promise((r) => setTimeout(r, 20));
      return real.apply(this, args);
    };
  });
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await page.getByRole('button', { name: 'Record row 3', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Stop recording row 3' })).toBeVisible();
  await page.evaluate(() => ((window as unknown as { letIn: boolean }).letIn = true));
  await expect(page.getByRole('button', { name: 'Record row 1 again' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Stop recording row 3' })).toBeVisible();
  await page.getByRole('button', { name: 'Stop recording row 3' }).click();
  await expect(page.getByRole('button', { name: 'Record row 3 again' })).toBeVisible();
});

// A real recorder hears one `onstop`: a second stop replaces the first's, which then never settles (KP-27). The fake
// is made to do the same, its sound coming a moment after the click.
async function oneStop(page: Page) {
  await page.evaluate(() => {
    type Rec = { stop: () => Promise<Blob> };
    const w = window as unknown as { studioRecord: (...a: unknown[]) => Promise<Rec> };
    const real = w.studioRecord;
    w.studioRecord = async (...a) => {
      const rec = await real(...a);
      let done: (b: Blob) => void = () => {};
      return { ...rec, stop: () => new Promise<Blob>((r) => ((done = r), setTimeout(() => void rec.stop().then((b) => done(b)), 300))) };
    };
  });
}

test('a double click on Stop saves the take once, and the row is free again (KP-27)', async ({ page }) => {
  await openExample(page);
  await oneStop(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).dblclick();
  await expect(page.getByRole('button', { name: 'Record row 1 again' })).toBeVisible();
  // One Undo for the one take: a second would have been made by the second click.
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('button', { name: 'Record row 1', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Record row 3', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 3' }).click();
  await expect(page.getByRole('button', { name: 'Record row 3 again' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Record row 1', exact: true })).toBeVisible(); // undone, not back
});

test('Ctrl+Z as soon as a new take shows undoes it, however slow the folder (KP-43)', async ({ page, studio }) => {
  await fakeMic(page);
  await studio.openExample();
  // Sound read slowly, as from a busy shared drive: Undo once waited on reading the new take back, after it showed.
  await page.evaluate(() => {
    const read = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = function () {
      return read.call(this).then((data) => new Promise((done) => setTimeout(() => done(data), 300)));
    };
  });
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.getByRole('button', { name: 'Record row 1 again' })).toBeVisible();
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('button', { name: 'Record row 1', exact: true })).toBeVisible();
});

test('Esc during the cue after Stop keeps the take: Stop came first (KP-27)', async ({ page }) => {
  await openExample(page);
  await oneStop(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await page.keyboard.press('Escape'); // the ring's second isn't over: Esc would throw the take away
  await expect(page.getByRole('button', { name: 'Record row 1 again' })).toBeVisible();
  expect(JSON.parse(await readFile(page, 'Episode 03/voice/row-k3f9a.json'))).toMatchObject({ by: 'Sam' });
});

test('Esc after Stop keeps a new take while the old one is read for Undo (KP-27)', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.locator('.take')).toHaveCount(1);
  const first = await readFile(page, 'Episode 03/voice/row-k3f9a.json');
  // The old take is read slowly, as from a busy shared drive: Stop waits on it before it stops the recording.
  await page.evaluate(() => {
    const read = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = function () {
      return read.call(this).then((data) => new Promise((done) => setTimeout(() => done(data), 300)));
    };
  });
  await page.getByRole('button', { name: 'Record row 1 again' }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.toasts')).toContainText('New take for row 1 saved.');
  await expect.poll(() => readFile(page, 'Episode 03/voice/row-k3f9a.json')).not.toBe(first);
});

test('Stop on a row with a take stops the mic before the old take is read for Undo (KP-45)', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.locator('.take')).toHaveCount(1);
  // Log when the recorder is stopped and when sound is read, the reads slow as from a busy shared drive.
  await page.evaluate(() => {
    const w = window as unknown as { studioRecord: (...a: unknown[]) => Promise<{ stop: () => Promise<Blob> }>; log: string[] };
    w.log = [];
    const real = w.studioRecord;
    w.studioRecord = async (...a) => {
      const rec = await real(...a);
      return { ...rec, stop: () => (w.log.push('stop'), rec.stop()) };
    };
    const read = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = function () {
      w.log.push('read');
      return read.call(this).then((data) => new Promise((done) => setTimeout(() => done(data), 300)));
    };
  });
  await page.getByRole('button', { name: 'Record row 1 again' }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.locator('.toasts')).toContainText('New take for row 1 saved.');
  const log = await page.evaluate(() => (window as unknown as { log: string[] }).log);
  expect(log[0]).toBe('stop');
  expect(log).toContain('read');
});

test('a take recorded again keeps "Undo, keep the old take" when the old file can\'t be read just then (KP-46 review)', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.locator('.take')).toHaveCount(1);
  const first = await readFile(page, 'Episode 03/voice/row-k3f9a.json');
  // The take's sound can't be read, as a file still syncing on a shared drive: its sound is still in memory.
  await page.evaluate(() => {
    const real = FileSystemFileHandle.prototype.getFile;
    FileSystemFileHandle.prototype.getFile = function (this: FileSystemFileHandle) {
      if (this.name === 'row-k3f9a.webm') return Promise.reject(new DOMException('busy', 'NoModificationAllowedError'));
      return real.call(this);
    };
  });
  await page.waitForTimeout(20); // a new take has a later time
  await page.getByRole('button', { name: 'Record row 1 again' }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await page.getByRole('button', { name: 'Undo, keep the old take' }).click();
  await expect.poll(() => readFile(page, 'Episode 03/voice/row-k3f9a.json')).toBe(first);
  await expect(page.locator('.take')).toHaveCount(1);
});

test('a quick double click on Stop does not start recording again (KP-27)', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).dblclick(); // the fake's sound comes at once: the second click lands on Record
  await expect(page.getByRole('button', { name: 'Record row 1 again' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Stop recording row 1' })).toHaveCount(0);
});

test('a take deleted while the new one is still saving stays deleted (KP-27)', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.locator('.take')).toHaveCount(1);
  await page.evaluate(() => {
    const real = FileSystemFileHandle.prototype.createWritable;
    FileSystemFileHandle.prototype.createWritable = async function (this: FileSystemFileHandle, ...args: Parameters<typeof real>) {
      const w = window as unknown as { letIn?: boolean };
      while (this.name.startsWith('row-k3f9a') && !w.letIn) await new Promise((r) => setTimeout(r, 20));
      return real.apply(this, args);
    };
  });
  await page.getByRole('button', { name: 'Record row 1 again' }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await page.getByRole('button', { name: 'Delete the take of row 1' }).click(); // the old take, the new one held up
  await page.evaluate(() => ((window as unknown as { letIn: boolean }).letIn = true));
  await expect(page.getByRole('button', { name: 'Record row 1', exact: true })).toBeVisible();
  await expect(page.locator('header .voice')).toHaveText('0:25 read time'); // only the read time, with no take
  await page.waitForTimeout(500); // nothing comes back late: the held-up save had half a second to land
  await expect(page.locator('.take')).toHaveCount(0);
  await expect(readFile(page, 'Episode 03/voice/row-k3f9a.json')).rejects.toThrow();
});

test('a take clicked twice while it loads plays once (the second click pauses, AU-13), and its bar only moves forward (#265)', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  const play = page.getByRole('button', { name: /^(Play|Pause) row 1$/ });
  await expect(play).toHaveAttribute('aria-label', 'Play row 1');
  // Two clicks before the first has loaded its sound: before #265, both loads played and both kept moving the bar.
  // The first click's file comes slower than the second's, as on a busy network drive.
  await page.evaluate(() => {
    const read = Blob.prototype.arrayBuffer;
    let calls = 0;
    Blob.prototype.arrayBuffer = function () {
      const slow = calls++ === 0;
      return read.call(this).then((data) => new Promise((done) => setTimeout(() => done(data), slow ? 150 : 0)));
    };
  });
  await play.dblclick();
  await expect(play).toHaveAttribute('aria-label', 'Play row 1'); // played, then paused
  await play.click();
  await expect(play).toHaveAttribute('aria-label', 'Pause row 1');
  // Watch the bar every frame until the take ends: it must never step back.
  const widths = await page.evaluate(() => new Promise<number[]>((done) => {
    const seen: number[] = [];
    const look = () => {
      const bar = document.querySelector<HTMLElement>('[data-row] .take .bar > span');
      const button = document.querySelector('[data-row] .take .play');
      seen.push(parseFloat(bar?.style.width || '0'));
      if (button?.getAttribute('aria-label')?.startsWith('Play')) done(seen);
      else requestAnimationFrame(look);
    };
    look();
  }));
  while (widths.length && widths.at(-1) === 0) widths.pop(); // back to empty once it has ended
  const back = widths.filter((w, i) => i > 0 && w < widths[i - 1]);
  expect(back, `bar widths: ${widths.join(' ')}`).toEqual([]);
  expect(Math.max(...widths)).toBeGreaterThan(50);
});

test('a take says Outdated once its line is changed, and keeps its words a minute', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.locator('.take')).toBeVisible();
  await expect(page.locator('.old')).toHaveCount(0);
  const rate = await page.locator('.take .about').textContent();
  await page.getByLabel('Dialogue, row 1').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Really, really, truly it does.');
  await expect(page.locator('.old')).toContainText('Outdated');
  await expect(page.locator('.take .about')).toHaveText(rate!); // the words a minute of what was recorded
});

test('Outdated can be dismissed: the take keeps the line as it now reads, and the next edit shows it again', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  const rate = await page.locator('.take .about').textContent();
  await page.getByLabel('Dialogue, row 1').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Really, really, truly it does.');
  await expect(page.locator('.old')).toContainText('Outdated');
  await expect(page.locator('.take .about')).toHaveText(rate!);
  await page.getByRole('button', { name: "Row 1's take matches the line: hide Outdated" }).click();
  await expect(page.locator('.old')).toHaveCount(0);
  await expect(page.locator('.take .about')).not.toHaveText(rate!); // now counts the new words
  const take = JSON.parse(await readFile(page, 'Episode 03/voice/row-k3f9a.json'));
  expect(take.text).toContain('Really, really, truly it does.');
  expect(take.by).toBe('Sam');
  await page.getByLabel('Dialogue, row 1').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' More.');
  await expect(page.locator('.old')).toContainText('Outdated');
});

test('deleting a take takes it out of the folder; someone else’s take appears', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('takes-every', '1000')); // others' takes every 30 s (PF-8)
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await page.getByRole('button', { name: 'Delete the take of row 1' }).click();
  await expect(page.locator('.take')).toHaveCount(0);
  await expect(page.locator('header .voice')).toHaveText('0:25 read time'); // only the read time, with no take
  await writeFile(page, 'Episode 03/voice/row-p8x2m.json', JSON.stringify({ by: 'Alex', at: Date.now(), seconds: 4, text: 'x' }));
  await expect(page.locator('header .voice')).toHaveText('0:04 of 0:25 recorded', { timeout: 10000 }); // 4 s for row 2's 10 words (4 s at 150)
  await expect(page.getByRole('button', { name: 'Record row 2 again' })).toBeVisible();
});

test('a deleted take comes back with Undo, and a take recorded again can be undone to keep the old one (UX-1, UX-2)', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.locator('.take')).toHaveCount(1); // written
  const first = await readFile(page, 'Episode 03/voice/row-k3f9a.json');
  const sound = (await readFile(page, 'Episode 03/voice/row-k3f9a.webm')).length;
  await page.getByRole('button', { name: 'Delete the take of row 1' }).click();
  await expect(page.locator('.take')).toHaveCount(0);
  await expect(page.locator('.toasts')).toContainText('Take of row 1 deleted.');
  await page.locator('.toasts').getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.take')).toHaveCount(1);
  expect(await readFile(page, 'Episode 03/voice/row-k3f9a.json')).toBe(first);
  expect((await readFile(page, 'Episode 03/voice/row-k3f9a.webm')).length).toBe(sound);

  await page.waitForTimeout(20); // a new take has a later time
  await page.getByRole('button', { name: 'Record row 1 again' }).click();
  await page.getByRole('button', { name: 'Stop recording row 1' }).click();
  await expect(page.locator('.toasts')).toContainText('New take for row 1 saved.');
  await expect.poll(() => readFile(page, 'Episode 03/voice/row-k3f9a.json')).not.toBe(first);
  await page.getByRole('button', { name: 'Undo, keep the old take' }).click();
  await expect.poll(() => readFile(page, 'Episode 03/voice/row-k3f9a.json')).toBe(first);
  await expect(page.locator('.toasts')).toBeEmpty();
});

test('a blocked microphone says what to do, in the page', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { studioRecord: () => Promise<never> }).studioRecord = async () => {
      throw new DOMException('denied', 'NotAllowedError');
    };
  });
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  await page.getByRole('button', { name: 'Record row 1', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('The microphone is blocked or missing');
});

test('Export > Voice-over joins the takes in row order into one WAV, and says which rows have none', async ({ page }) => {
  await openExample(page);
  for (const row of [3, 1]) {
    await page.getByRole('button', { name: `Record row ${row}`, exact: true }).click();
    await page.getByRole('button', { name: `Stop recording row ${row}` }).click();
    await expect(page.getByRole('button', { name: `Record row ${row} again` })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Voice-over (.mp3, .wav)' }).click();
  await expect(page.getByLabel('Preview')).toContainText('2 of 5 rows have a take; the other 3 are left out.');
  await page.getByLabel('.wav (full quality, bigger)').check();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save .wav' }).click()]);
  expect(file.suggestedFilename()).toBe('How Photosynthesis Works voice-over.wav');
  const bytes = readFileSync(await file.path());
  expect(bytes.subarray(0, 4).toString()).toBe('RIFF');
  expect(bytes.readUInt32LE(24)).toBe(48000);
  expect(bytes.length).toBe(44 + 2 * 24000 * 2); // two takes of half a second, mono, 16 bits
});

test('Export > Voice-over: a pause between takes, silence for rows with none, and a row plays from its place', async ({ page }) => {
  await openExample(page);
  for (const row of [3, 1]) {
    await page.getByRole('button', { name: `Record row ${row}`, exact: true }).click();
    await page.getByRole('button', { name: `Stop recording row ${row}` }).click();
    await expect(page.getByRole('button', { name: `Record row ${row} again` })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Voice-over (.mp3, .wav)' }).click();
  await page.getByLabel('.wav (full quality, bigger)').check();
  await page.getByLabel('Half a second between takes').check();
  await expect(page.getByLabel('Preview').locator('.pause')).toHaveCount(1);
  let [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save .wav' }).click()]);
  expect(readFileSync(await file.path()).length).toBe(44 + 3 * 24000 * 2); // two takes and the pause between
  await page.getByLabel('Half a second between takes').uncheck();
  await page.getByLabel('Silence for rows with no take').check();
  await expect(page.getByLabel('Preview')).toContainText('the other 3 are silent for their read time');
  await expect(page.getByLabel('Preview').locator('.row.silent')).toHaveCount(3);
  [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save .wav' }).click()]);
  expect(readFileSync(await file.path()).length).toBeGreaterThan(44 + 2 * 24000 * 2 + 48000 * 2);
  // Row 3's take starts after row 1's take and row 2's read time.
  await page.getByLabel('Preview').locator('li').nth(2).getByRole('button').click();
  const at = await page.locator('audio').evaluate((a: HTMLAudioElement) => a.currentTime);
  expect(at).toBeGreaterThan(0.5);
});

test('Export > Voice-over with no takes says so and saves nothing', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Voice-over (.mp3, .wav)' }).click();
  await expect(page.getByRole('alert')).toContainText('No voice-over has been recorded yet');
  await expect(page.getByRole('button', { name: 'Save .mp3' })).toBeDisabled();
});

test('Export > Voice-over saves an .mp3 by default, and remembers .wav when picked (#237)', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  await expect(page.getByRole('button', { name: 'Record row 2 again' })).toBeVisible();
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Voice-over (.mp3, .wav)' }).click();
  await expect(page.getByLabel('.mp3 (about a tenth the size)')).toBeChecked();
  await expect(page.getByLabel('Preview')).toContainText(/voice-over\.mp3 · 48 kHz mono · 128 kbps · \d+ KB/);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save .mp3' }).click()]);
  expect(file.suggestedFilename()).toBe('How Photosynthesis Works voice-over.mp3');
  const bytes = readFileSync(await file.path());
  expect(bytes[0]).toBe(0xff);
  expect(bytes[1] & 0xfe).toBe(0xfa); // MPEG-1 layer III
  // Half a second at 128 kbps is 8,000 bytes, plus LAME's frames at the ends.
  expect(bytes.length).toBeGreaterThan(7000);
  expect(bytes.length).toBeLessThan(12000);
  // It decodes as sound half a second long.
  const seconds = await page.evaluate(async (data) => (await new OfflineAudioContext(1, 1, 48000).decodeAudioData(new Uint8Array(data).buffer)).duration, [...bytes]);
  expect(seconds).toBeGreaterThan(0.45);
  expect(seconds).toBeLessThan(0.6);
  await page.getByLabel('.wav (full quality, bigger)').check();
  await page.getByRole('button', { name: 'Back to the script' }).click();
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Voice-over (.mp3, .wav)' }).click();
  await expect(page.getByLabel('.wav (full quality, bigger)')).toBeChecked();
  await expect(page.getByRole('button', { name: 'Save .wav' })).toBeEnabled();
});

test('Export > Voice-over shows each take\'s waveform and lights the row being heard (#237)', async ({ page }) => {
  await openExample(page);
  for (const row of [3, 1]) {
    await page.getByRole('button', { name: `Record row ${row}`, exact: true }).click();
    await page.getByRole('button', { name: `Stop recording row ${row}` }).click();
    await expect(page.getByRole('button', { name: `Record row ${row} again` })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Voice-over (.mp3, .wav)' }).click();
  const rows = page.getByLabel('Preview').locator('li');
  await expect(rows).toHaveCount(5);
  // A take's waveform is bars; a row with no take is a flat line.
  await expect(rows.nth(0).locator('.wave path')).toHaveAttribute('d', /^M[\d.]+ [\d.]+V/);
  await expect(rows.nth(1).locator('.wave path')).toHaveAttribute('d', 'M0 20H100');
  await expect(page.getByLabel('Preview').locator('li.lit')).toHaveCount(0);
  // The site's player bar, not the browser's controls (Kiva 2026-12-19): the ▶ pill and the waveform as its bar.
  const bar = page.getByLabel('Preview').locator('.player');
  await expect(bar.getByRole('button', { name: 'Play the voice-over' })).toBeVisible();
  await expect(bar.locator('.wave.drawn')).toBeAttached();
  await expect(page.getByLabel('Preview').locator('audio')).not.toHaveAttribute('controls');
  await rows.nth(2).getByRole('button').click();
  await expect(rows.nth(2)).toHaveClass(/lit/);
  await expect(rows.nth(2).locator('.wave .played')).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Pause the voice-over' })).toBeVisible(); // the bar follows a row's click
  await expect(page.getByLabel('Preview').locator('li.lit')).toHaveCount(1);
  await rows.nth(0).getByRole('button').click();
  await expect(rows.nth(0)).toHaveClass(/lit/);
  await expect(rows.nth(2)).not.toHaveClass(/lit/);
});

test('Export > Voice-over is made once, by one worker: changing format makes nothing again, a setting starts no new worker (AR-3)', async ({ page }) => {
  let made = 0;
  page.on('worker', (w) => w.url().includes('voicefile.worker') && made++);
  await openExample(page);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  await expect(page.getByRole('button', { name: 'Record row 2 again' })).toBeVisible();
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Voice-over (.mp3, .wav)' }).click();
  await expect(page.getByRole('button', { name: 'Save .mp3' })).toBeEnabled();
  expect(made).toBe(1);
  for (const name of ['Fountain (.fountain)', 'Video (.mp4)', 'Subtitles (.srt, .vtt)']) {
    await page.getByRole('button', { name }).click();
    await expect(page.getByRole('button', { name, pressed: true })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Voice-over (.mp3, .wav)' }).click();
  // Still there from before: Save is ready at once, and no second worker was started.
  await expect(page.getByRole('button', { name: 'Save .mp3' })).toBeEnabled({ timeout: 100 });
  expect(made).toBe(1);
  // Its own setting makes it again, in the same worker.
  const size = page.getByLabel('Preview').locator('.caption').first();
  const before = await size.innerText();
  await page.getByLabel('Silence for rows with no take').check();
  await expect(size).not.toHaveText(before);
  await expect(page.getByRole('button', { name: 'Save .mp3' })).toBeEnabled();
  expect(made).toBe(1);
});
