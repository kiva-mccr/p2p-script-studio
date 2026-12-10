import type { Page } from '@playwright/test';

// Reading the numbered clips back from a recording of the screen (pictures.spec.ts), and judging the run of numbers.

/** What one picture's place showed on one screen frame: a clip's frame number, black, a photo or other picture, or a
 * mix that can't be read (a blend between two frames or two shots). */
export type Seen = { t: number; clip: 'a' | 'b' | ''; n: number; what: 'frame' | 'black' | 'other' | 'mixed' };
type Box = { x: number; y: number; width: number; height: number };

/** Each box's reading on every recorded frame. Decoded in a page of its own, so the app's page isn't slowed. */
export async function read(page: Page, frames: { data: string; t: number }[], boxes: Box[]): Promise<Seen[][]> {
  const reader = await page.context().newPage();
  const out: Seen[][] = boxes.map(() => []);
  for (let i = 0; i < frames.length; i += 50) {
    const part = await reader.evaluate(async ([list, boxes]) => {
      const canvas = new OffscreenCanvas(1, 1), ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const all: [boolean[], number[]][][] = [];
      for (const data of list) {
        const image = await createImageBitmap(await (await fetch(`data:image/jpeg;base64,${data}`)).blob());
        [canvas.width, canvas.height] = [image.width, image.height];
        ctx.drawImage(image, 0, 0);
        const at = (x: number, y: number) => [...ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data.slice(0, 3)];
        all.push(boxes.map((box) => {
          // The 16:9 picture fitted inside its box, centred.
          const k = Math.min(box.width / 16, box.height / 9), w = 16 * k, h = 9 * k;
          const x = box.x + (box.width - w) / 2, y = box.y + (box.height - h) / 2;
          const bits = Array.from({ length: 8 }, (_, c) => at(x + (w * (c + 0.5)) / 8, y + h * 0.33)).map(([r, g, b]) => (r + g + b) / 3);
          const clear = bits.every((v) => v < 70 || v > 185);
          return [bits.map((v) => (clear ? v > 128 : v > 20)), at(x + w / 4, y + h * 0.85)] as [boolean[], number[]];
        }));
        image.close();
      }
      return all;
    }, [frames.slice(i, i + 50).map((f) => f.data), boxes] as const);
    part.forEach((perBox, j) => perBox.forEach(([bits, [r, g, b]], k) => {
      const t = frames[i + j].t;
      const clip = r > 150 && b < 110 ? 'a' : b > 150 && r < 110 ? 'b' : '';
      const dark = r < 24 && g < 24 && b < 24 && !bits.some(Boolean);
      const even = bits.filter(Boolean).length % 2 === 0;
      const n = bits.slice(0, 7).reduce((sum, bit) => sum * 2 + (bit ? 1 : 0), 0);
      out[k].push(dark ? { t, clip: '', n: -1, what: 'black' } : !clip ? { t, clip: '', n: -1, what: 'other' } : even ? { t, clip, n, what: 'frame' } : { t, clip, n: -1, what: 'mixed' });
    }));
  }
  await reader.close();
  return out;
}

/**
 * A run of readings judged, from when Play was pressed. screens: screen frames recorded; shown of due: different clip
 * frames seen, of those the screen had room for (a clip's own frames, or one a screen frame when it runs faster);
 * skipped: due frames never seen; backwards: steps against the clip's direction (`forward`: false for a reversed
 * clip); start: how long each clip stood on its first frame before it moved, ms; jump: the most clip frames passed
 * over in one step; longest: the longest any later frame stayed, ms; black, mixed: screen frames; cut: what the
 * screen showed between two shots.
 */
export function judge(seen: Seen[], forward: boolean) {
  const kinds = seen.map((s) => (s.what === 'frame' ? s.clip : s.what));
  // One clip's run at a time (a cut makes two), up to its last frame: after it the clip has ended and holds, and when
  // the script ends the player goes back to the start.
  const runs: Seen[][] = [];
  seen.forEach((s, i) => {
    if (s.what !== 'frame') return;
    if (kinds[i - 1] === s.clip && runs.length) runs.at(-1)!.push(s);
    else if (!runs.some((run) => run[0].clip === s.clip)) runs.push([s]);
    else runs.at(-1)![0].clip === s.clip && runs.at(-1)!.push(s); // the same clip again after a blended frame
  });
  let shown = 0, due = 0, backwards = 0, longest = 0, jump = 0;
  const start: number[] = [];
  for (const run of runs) {
    const numbers = run.map((s) => s.n), last = forward ? Math.max(...numbers) : Math.min(...numbers);
    const live = run.slice(0, numbers.indexOf(last) + 1);
    shown += new Set(live.map((s) => s.n)).size;
    due += Math.min(Math.abs(live.at(-1)!.n - live[0].n) + 1, live.length);
    let held = live[0].t, moved = false;
    for (let i = 1; i < live.length; i++) {
      const step = (live[i].n - live[i - 1].n) * (forward ? 1 : -1);
      if (!step) continue;
      if (step < 0) backwards++;
      jump = Math.max(jump, Math.abs(step) - 1);
      if (moved) longest = Math.max(longest, live[i].t - held);
      else start.push(Math.round(live[i].t - held));
      [held, moved] = [live[i].t, true];
    }
  }
  // Shots: a clip or a photo on screen for a tenth of a second or more. A cut: whatever was between two shots.
  const shots: { kind: string; from: number; to: number }[] = [];
  for (let i = 0; i < seen.length; i++) {
    let j = i;
    while (j + 1 < seen.length && kinds[j + 1] === kinds[i]) j++;
    if (['a', 'b', 'other'].includes(kinds[i]) && seen[j].t - seen[i].t >= 100 && shots.at(-1)?.kind !== kinds[i]) shots.push({ kind: kinds[i], from: i, to: j });
    else if (shots.at(-1)?.kind === kinds[i]) shots.at(-1)!.to = j;
    i = j;
  }
  const cuts = shots.slice(1).map((shot, i) => {
    const before = shots[i], between = kinds.slice(before.to + 1, shot.from);
    const name = (k: string) => (k === 'other' ? 'photo' : `clip ${k}`);
    const counted = [...new Set(between)].map((k) => `${between.filter((b) => b === k).length} ${k === 'other' ? 'blended' : k}`).join(', ');
    return `${name(before.kind)} to ${name(shot.kind)}: ${between.length ? `${counted} (${Math.round(seen[shot.from].t - seen[before.to].t)} ms)` : 'clean'}${seen[shot.from].what === 'frame' ? `, starts on frame ${seen[shot.from].n}` : ''}`;
  });
  return { screens: seen.length, shown, due, skipped: Math.max(0, due - shown), backwards, start: start.join(' / ') || '-', jump, longest: Math.round(longest),
    black: seen.filter((s) => s.what === 'black').length, mixed: seen.filter((s) => s.what === 'mixed').length, cut: cuts.join('; ') || '-' };
}
