import { beforeEach, describe, expect, it, vi } from 'vitest';
import { checkSuggestion, isApp, markOf, readManifest, titleOf } from '../../src/lib/plugins';
import { Plugged } from '../../src/lib/plugged.svelte';

// PL-1a (lib/plugins.md): a plugin's manifest is the folder's text, so every field is checked; what was agreed to is
// kept with the plugin's fingerprint, per folder, in this browser.
const GOOD = { name: 'Reading level', licence: 'MIT', source: 'https://example.org/reading', show: 'tab', app: 'reading.html' };
const read = (over: Record<string, unknown>) => readManifest(JSON.stringify({ ...GOOD, ...over }));

describe('plugin.json', () => {
  it('reads its own fields and nothing else', () => {
    expect(readManifest(JSON.stringify({ ...GOOD, extra: '<b>', permissions: ['folder'] }))).toEqual({ ...GOOD, adapter: '', asks: [] });
  });
  it('takes "license" for the licence, index.html for no app, and no source', () => {
    expect(readManifest(JSON.stringify({ name: 'A', license: 'Apache-2.0', show: 'window' }))).toEqual({ name: 'A', licence: 'Apache-2.0', source: '', show: 'window', app: 'index.html', adapter: '', asks: [] });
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

describe('what a plugin asks for (PL-1c)', () => {
  it('an adapter is a .js file in the plugin’s own folder, and asks are only the two the site knows', () => {
    expect(read({})).toMatchObject({ adapter: '', asks: [] });
    expect(read({ adapter: 'adapter.js', asks: ['suggest', 'words', 'words'] })).toMatchObject({ adapter: 'adapter.js', asks: ['words', 'suggest'] });
    for (const adapter of ['../x.js', 'a/b.js', '.x.js', 'c:x.js', 'x.html', '', 7]) expect(read({ adapter }), String(adapter)).toMatch(/"adapter" must be a \.js file/);
    for (const asks of [['folder'], 'words', [['words']], { 0: 'words' }]) expect(read({ asks }), JSON.stringify(asks)).toMatch(/"asks" can only hold/);
    expect(read({ asks: ['suggest'] })).toMatch(/needs "words" with "suggest"/); // it could feel for the words through refusals
    // The name stands beside its suggestions as "<name> (plugin)": one line, nothing hidden.
    for (const name of ['Kiva\u202e)nigulp(', 'Kiva\nsaid', 'a\u0000b', 'a\tb']) expect(read({ name }), JSON.stringify(name)).toMatch(/needs a "name"/);
  });

  const rows = [{ id: 'a1', n: 1, dialogue: 'Every leaf is a tiny factory.', onScreen: 'LEAF = FACTORY' }];
  const ok = { row: 'a1', field: 'dialogue', quote: 'tiny', replace: 'small', why: ' shorter ' };
  it('a suggestion names a row that is there, quotes words it has now and offers others', () => {
    expect(checkSuggestion(ok, rows)).toEqual({ ...ok, why: 'shorter' });
    expect(checkSuggestion({ row: 'a1', quote: 'leaf', replace: 'tree' }, rows)).toEqual({ row: 'a1', field: 'dialogue', quote: 'leaf', replace: 'tree', why: '' });
    expect(checkSuggestion({ ...ok, field: 'on_screen', quote: 'LEAF' }, rows)).toMatchObject({ field: 'on_screen' });
    expect(checkSuggestion({ ...ok, row: 'zz' }, rows)).toMatch(/no such row/);
    expect(checkSuggestion({ ...ok, quote: 'huge' }, rows)).toMatch(/doesn't have those words/);
    expect(checkSuggestion({ ...ok, quote: 'LEAF' }, rows)).toMatch(/doesn't have those words/); // the other field's
    expect(checkSuggestion({ ...ok, replace: 'tiny' }, rows)).toMatch(/must differ/);
  });
  it('nothing a plugin sends is taken as it comes', () => {
    for (const sent of [null, 'x', 7, [], { ...ok, row: 1 }, { ...ok, replace: { toString: () => 'x' } }, { ...ok, why: 7 }, { ...ok, quote: undefined }]) expect(checkSuggestion(sent, rows), JSON.stringify(sent)).toMatch(/A suggestion is/);
    expect(checkSuggestion({ ...ok, field: 'files' }, rows)).toMatch(/"dialogue" or "on_screen"/);
    expect(checkSuggestion({ ...ok, field: '__proto__' }, rows)).toMatch(/"dialogue" or "on_screen"/);
    expect(checkSuggestion({ ...ok, quote: ' ' }, rows)).toMatch(/up to 2000/);
    expect(checkSuggestion({ ...ok, replace: 'x'.repeat(2001) }, rows)).toMatch(/up to 2000/);
    expect(checkSuggestion({ ...ok, why: 'x'.repeat(501) }, rows)).toMatch(/up to 2000/);
    expect(checkSuggestion({ ...ok, replace: 'a\u202eb' }, rows)).toMatch(/control characters/);
    expect(checkSuggestion({ ...ok, why: 'a\u0000b' }, rows)).toMatch(/control characters/);
    expect(checkSuggestion({ ...ok, replace: 'x <!-- id: zz -->' }, rows)).toMatch(/<!--/);
    expect(checkSuggestion({ ...ok, replace: 'two\nlines' }, rows)).toMatchObject({ replace: 'two\nlines' });
  });
});

describe('a plugin’s fingerprint', () => {
  it('with no adapter is what it was before there were adapters, and changes with the adapter', async () => {
    const mark = await markOf('{"a":1}', '<p>one</p>');
    expect(mark).toBe('50ec5ea349cae46b8bf1155cc4a8e24c0a954d4859e3546464bb3b5443cea1b0');
    const adapted = await markOf('{"a":1}', '<p>one</p>', 'go()');
    expect(adapted).not.toBe(mark);
    expect(await markOf('{"a":1}', '<p>one</p>', '')).not.toBe(mark); // an empty adapter is still one
    expect(await markOf('{"a":1}', '<p>one</p>', 'go( )')).not.toBe(adapted);
    expect(await markOf('{"a":1}', '<p>one</p>\ngo', '()')).not.toBe(await markOf('{"a":1}', '<p>one</p>', 'go()'));
  });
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
    plugged.countSuggestion('constructor', 1);
    plugged.countSuggestion('constructor', 1);
    plugged.countSuggestion('constructor', -1);
    expect([plugged.suggestedBy('constructor'), plugged.suggestedBy('toString')]).toEqual([1, 0]);
    kept.set('plugins:Video Scripts', 'not json');
    expect(new Plugged(root('Video Scripts')).agreed).toEqual({});
  });
});
