import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isApp, markOf, readManifest, titleOf } from '../../src/lib/plugins';
import { Plugged } from '../../src/lib/plugged.svelte';

// PL-1a (lib/plugins.md): a plugin's manifest is the folder's text, so every field is checked; what was agreed to is
// kept with the plugin's fingerprint, per folder, in this browser.
const GOOD = { name: 'Reading level', licence: 'MIT', source: 'https://example.org/reading', show: 'tab', app: 'reading.html' };
const read = (over: Record<string, unknown>) => readManifest(JSON.stringify({ ...GOOD, ...over }));

describe('plugin.json', () => {
  it('reads its five fields and nothing else', () => {
    expect(readManifest(JSON.stringify({ ...GOOD, extra: '<b>', permissions: ['folder'] }))).toEqual(GOOD);
  });
  it('takes "license" for the licence, index.html for no app, and no source', () => {
    expect(readManifest(JSON.stringify({ name: 'A', license: 'Apache-2.0', show: 'window' }))).toEqual({ name: 'A', licence: 'Apache-2.0', source: '', show: 'window', app: 'index.html' });
  });
  it('refuses, in plain words, what it can not use', () => {
    expect(readManifest('{')).toMatch(/isn't JSON/);
    expect(readManifest('[]')).toMatch(/isn't JSON/);
    expect(read({ name: '' })).toMatch(/needs a "name"/);
    expect(read({ name: 7 })).toMatch(/needs a "name"/);
    expect(read({ licence: ' ' })).toMatch(/needs a "licence"/);
    expect(read({ show: 'popup' })).toMatch(/"tab" or "window"/);
  });
  it('a source is a web address or nothing: never a script link', () => {
    expect(read({ source: 'javascript:alert(1)' })).toMatch(/web address/);
    expect(read({ source: 'data:text/html,x' })).toMatch(/web address/);
    expect(read({ source: 'file:///c:/x' })).toMatch(/web address/);
  });
  it('the app is an .html file in the plugin’s own folder: no path out of it', () => {
    for (const app of ['../../Episode 03/script.md', '../x.html', 'a/b.html', 'a\\b.html', '.hidden.html', 'c:x.html', 'app.js']) expect(read({ app }), app).toMatch(/own folder/);
    expect(isApp('My app v2.HTM')).toBe(true);
  });
});

describe('a plugin’s fingerprint', () => {
  it('changes with the app or the manifest', async () => {
    const mark = await markOf('{"a":1}', '<p>one</p>');
    expect(mark).toMatch(/^[0-9a-f]{64}$/);
    expect(await markOf('{"a":1}', '<p>one</p>')).toBe(mark);
    expect(await markOf('{"a":1}', '<p>two</p>')).not.toBe(mark);
    expect(await markOf('{"a":2}', '<p>one</p>')).not.toBe(mark);
  });
  it('an app’s own title starts the form, as text', () => {
    expect(titleOf('<html><head><title>\n Word  counter &amp; more </title>')).toBe('Word counter & more');
    expect(titleOf('<p>none</p>')).toBe('');
  });
});

describe('what this browser agreed to', () => {
  const kept = new Map<string, string>();
  const root = (name: string) => ({ name }) as FileSystemDirectoryHandle;
  const plugin = { ...GOOD, show: 'tab' as const, id: 'Reading level' };
  beforeEach(() => {
    kept.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  });

  it('is kept per folder with the fingerprint, and forgotten on Remove', () => {
    const plugged = new Plugged(root('Video Scripts'));
    expect(plugged.tabs).toEqual([]);
    plugged.agree(plugin, 'abc');
    expect(new Plugged(root('Video Scripts')).of('Reading level')).toEqual({ mark: 'abc', name: 'Reading level', show: 'tab' });
    expect(new Plugged(root('Another folder')).agreed).toEqual({});
    expect(plugged.open('Reading level')).toBe('tab');
    expect(plugged.shown).toBe('Reading level');
    plugged.remove('Reading level');
    expect([plugged.tabs, plugged.shown, plugged.open('Reading level')]).toEqual([[], '', null]);
    expect(new Plugged(root('Video Scripts')).agreed).toEqual({});
  });
  it('another tab’s Remove is not undone by this tab’s Add', () => {
    const here = new Plugged(root('Video Scripts'));
    const there = new Plugged(root('Video Scripts'));
    here.agree(plugin, 'abc');
    there.agree({ ...plugin, id: 'Other', name: 'Other' }, 'def');
    here.remove('Reading level');
    there.agree({ ...plugin, id: 'Third', name: 'Third' }, 'ghi');
    expect(Object.keys(new Plugged(root('Video Scripts')).agreed).sort()).toEqual(['Other', 'Third']);
  });
  it('a window plugin is no tab; a kept value that is not ours agrees to nothing', () => {
    const plugged = new Plugged(root('Video Scripts'));
    plugged.agree({ ...plugin, id: 'Photo', name: 'Photo', show: 'window' }, 'def');
    expect([plugged.tabs, plugged.open('Photo'), plugged.win]).toEqual([[], 'window', 'Photo']);
    kept.set('plugins:Video Scripts', '{"x":{"mark":1},"y":null,"z":{"mark":"m","name":"Z","show":"everywhere"}}');
    expect(new Plugged(root('Video Scripts')).agreed).toEqual({});
    expect([plugged.of('constructor'), plugged.of('__proto__'), plugged.open('constructor')]).toEqual([undefined, undefined, null]); // a folder's name is not ours either
    kept.set('plugins:Video Scripts', 'not json');
    expect(new Plugged(root('Video Scripts')).agreed).toEqual({});
  });
});
