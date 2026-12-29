import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { memFolder } from '../../src/lib/memfolder';
import { parseVideo } from '../../src/lib/published';
import { typedOf } from '../../src/lib/videokept';
import { VideoPage } from '../../src/lib/videopage.svelte';

// Typing while Export › Published video saves (KP-119, found by the fresh-eyes review).
let stored = new Map<string, string>();
beforeEach(() => {
  stored = new Map();
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => void stored.set(k, v), removeItem: (k: string) => void stored.delete(k) });
});
afterAll(() => void vi.unstubAllGlobals());

const text = (title: string) => `---\ntitle: ${title}\n---\n`;
// A script folder whose reads can be held or made to fail.
async function folder(title: string) {
  const dir = await memFolder(`page-${Math.random()}`);
  const real = dir.getFileHandle.bind(dir);
  const gate = { fails: false, held: null as Promise<void> | null };
  dir.getFileHandle = (async (...args: Parameters<typeof real>) => {
    await gate.held;
    if (gate.fails) throw new Error('busy');
    return real(...args);
  }) as typeof dir.getFileHandle;
  const put = async (to: string) => {
    const w = await (await real('video.md', { create: true })).createWritable();
    await w.write(text(to));
    await w.close();
  };
  await put(title);
  const page = new VideoPage(dir, 'Team');
  await vi.waitFor(() => expect(page.state).toBe('saved'));
  return { dir, gate, put, page, title: async () => parseVideo(await (await (await real('video.md')).getFile()).text()).title };
}
function hold(gate: { held: Promise<void> | null }) {
  let go = () => {};
  gate.held = new Promise((done) => (go = () => ((gate.held = null), done())));
  return go;
}

it('typing on while a retry finds a teammate’s title: theirs stays, all of yours is handed back', async () => {
  const { gate, put, page, title } = await folder('Leaves');
  gate.fails = true;
  page.video.title = 'Mine';
  await page.save();
  expect(page.state).toBe('failed');
  gate.fails = false;
  await put('Ana’s');
  const go = hold(gate);
  const saving = page.save();
  page.video.title = 'Mine, longer';
  page.changed();
  go();
  await saving;
  expect(page.video.title).toBe('Ana’s');
  expect(page.lost).toEqual({ title: 'Mine, longer' });
  await page.save();
  expect(await title()).toBe('Ana’s');
});

it('a save that ends while newer typing waits its turn leaves that typing kept', async () => {
  const { dir, gate, page, title } = await folder('Leaves');
  const go = hold(gate);
  page.video.title = 'One';
  const first = page.save();
  await new Promise((done) => setTimeout(done));
  page.video.title = 'Two';
  const second = page.save();
  go();
  await first;
  expect(typedOf('Team', dir.name)?.mine.title).toBe('Two');
  await second;
  expect(await title()).toBe('Two');
  expect(page.state).toBe('saved');
  expect(typedOf('Team', dir.name)).toBeNull();
});
