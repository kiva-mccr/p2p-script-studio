import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { mediaRate } from '../../src/lib/media';

// CR-8: one player. A screen that plays a file uses MediaPlayer, so taking turns (AU-13), a video's edit (AS-5) and
// the speeds are in one place.
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : [join(dir, f.name)]));

test('only the player, and the Edit window\'s stage, draw a <video> or an <audio>', () => {
  const own = ['MediaPlayer.svelte', 'EditClip.svelte'];
  const found = files('src')
    .filter((f) => f.endsWith('.svelte') && /<(video|audio)[\s>]/.test(readFileSync(f, 'utf8').replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '')))
    .map((f) => f.split('/').at(-1));
  expect(found.sort(), 'a screen that plays a file uses <MediaPlayer> (screens/MediaPlayer.md)').toEqual(own.sort());
});

test('a speed is held to what a browser will play', () => {
  expect([0.01, 0.5, 1, 4, 40].map(mediaRate)).toEqual([0.0625, 0.5, 1, 4, 16]);
});
