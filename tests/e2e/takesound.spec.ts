import { expect, test } from './base';
import { setUp } from './folder';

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
    const w = window as unknown as { heard: number[]; own: number; from: number[] };
    w.heard = [];
    w.own = 0;
    w.from = [];
    // Where each play() starts, read as it's called: the 4 ms samples below can land 100 ms late under load.
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { w.from.push(this.currentTime); return play.call(this); };
    // Where the player is while it sounds, every few ms.
    setInterval(() => {
      for (const audio of document.querySelectorAll('audio')) if (!audio.paused && !audio.seeking) w.heard.push(audio.currentTime);
    }, 4);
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
  const { heard, own, from, players } = await page.evaluate(() => {
    const w = window as unknown as { heard: number[]; own: number; from: number[] };
    return { heard: w.heard, own: w.own, from: w.from, players: document.querySelectorAll('audio').length };
  });
  expect(players).toBe(2); // the two that take turns (PB-2)
  expect(own).toBe(0);
  expect(heard.length).toBeGreaterThan(20);
  expect(Math.min(...heard)).toBeGreaterThanOrEqual(1); // from the crop's start
  expect(from).toEqual([1]); // played once, from the crop's start
  expect(Math.max(...heard)).toBeGreaterThan(1.9); // to its end, and no further
  expect(Math.max(...heard)).toBeLessThan(2.1);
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
  await page.waitForTimeout(1500); // every one asked for has been made
  const first = await waves.count();
  expect(first).toBeLessThan(rows);
  // Scrolled to the end, the last rows get theirs.
  await timeline.locator('.scroll').evaluate((el) => (el.scrollLeft = el.scrollWidth));
  await expect.poll(() => waves.count()).toBeGreaterThan(first);
});
