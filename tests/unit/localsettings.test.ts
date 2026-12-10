import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { apply, gather, isSetting, readSettings, SETTINGS, writeSettings } from '../../src/lib/localsettings';
import { memFolder } from '../../src/lib/memfolder';

const storage = (start: Record<string, string> = {}) => {
  const kept = new Map(Object.entries(start));
  return { kept, getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
};

describe('settings in the folder on this computer (LF-1)', () => {
  it('gathers only settings, and only those ever set', () => {
    const s = storage({ 'hide-help': 'on', 'unsaved:Video Scripts/Ep': 'x', 'save-every': '1500', mic: 'abc' });
    expect(gather(s)).toEqual({ 'hide-help': 'on' });
  });

  it("takes the file's settings, and says whether any differed", () => {
    const s = storage({ 'hide-help': 'on', 'play-speed': '2' });
    expect(apply({ 'hide-help': 'on', 'play-speed': '2' }, s)).toBe(false);
    expect(apply({ 'hide-help': '', 'play-speed': '1.5' }, s)).toBe(true);
    expect(s.kept.get('hide-help')).toBe('');
    expect(s.kept.get('play-speed')).toBe('1.5');
  });

  it('two writes at once both land: the second waits for the first', async () => {
    const folder = await memFolder('here');
    const s = storage({ 'studio.name': 'Sam', 'hide-help': 'on', 'play-speed': '2' });
    await Promise.all([writeSettings(folder, SETTINGS, s), writeSettings(folder, ['play-speed'], s)]);
    expect(await readSettings(folder)).toEqual({ 'studio.name': 'Sam', 'hide-help': 'on', 'play-speed': '2' });
  });

  it("keeps the browser's own for a setting the file has never held, and treats never set as ''", () => {
    const s = storage({ shortcuts: '{"find":"Ctrl+G"}' });
    expect(apply({ 'hide-help': '' }, s)).toBe(false);
    expect(s.kept.get('shortcuts')).toBe('{"find":"Ctrl+G"}');
    expect(s.kept.has('hide-help')).toBe(false);
  });

  it('leaves alone what is not a setting, such as a key from a newer copy or a script', () => {
    const s = storage();
    expect(apply({ 'a-newer-setting': '1', 'unsaved:Video Scripts/Ep': 'x', 'hide-help': 7 as unknown as string }, s)).toBe(false);
    expect(s.kept.size).toBe(0);
    expect(isSetting('unsaved:Video Scripts/Ep')).toBe(false);
  });

  it('lists only keys the code really keeps (a renamed key fails here)', () => {
    const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? files(`${dir}/${e.name}`) : /\.(ts|svelte)$/.test(e.name) && e.name !== 'localsettings.ts' ? [`${dir}/${e.name}`] : []);
    const code = files('src').map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const key of SETTINGS) expect(code, key).toContain(`'${key}'`);
  });
});
