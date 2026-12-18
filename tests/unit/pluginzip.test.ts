import { describe, expect, it } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { complete, licenceOf, loadFromZip, manifestOf, openZip } from '../../src/lib/pluginzip';
import { markOf } from '../../src/lib/plugins';

// PL-3 (lib/pluginzip.md): a plugin from one zip. The zip is someone else's: every name in it is checked, and what
// the "Add?" page shows is read from it exactly as the folder will be read once it is written.
const MIT = 'MIT License\n\nCopyright (c) 2025 Someone\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software';
const APP = '<!doctype html><title>Word counter</title><p>hi</p>';
const zip = (files: Record<string, string>, name = 'plugin.zip') =>
  new File([zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])), { level: 0 }) as BlobPart], name);
const open = async (files: Record<string, string>, name?: string) => {
  const z = await openZip(zip(files, name));
  if (typeof z === 'string') throw new Error(z);
  return z;
};

describe('a licence from its words', () => {
  it('names the common open-source licences from their first lines', () => {
    expect(licenceOf(MIT)).toBe('MIT');
    expect(licenceOf('                                 Apache License\n                           Version 2.0, January 2004')).toBe('Apache-2.0');
    expect(licenceOf('Redistribution and use in source and binary forms, with or without modification… Neither the name of')).toBe('BSD-3-Clause');
    expect(licenceOf('Redistribution and use in source and binary forms, with or without modification')).toBe('BSD-2-Clause');
    expect(licenceOf('ISC License\n\nCopyright')).toBe('ISC');
    expect(licenceOf('GNU GENERAL PUBLIC LICENSE\n Version 3, 29 June 2007')).toBe('GPL-3.0');
    expect(licenceOf('GNU LESSER GENERAL PUBLIC LICENSE\n Version 2.1, February 1999')).toBe('LGPL-2.1');
    expect(licenceOf('GNU AFFERO GENERAL PUBLIC LICENSE')).toBe('AGPL-3.0');
    expect(licenceOf('Mozilla Public License Version 2.0')).toBe('MPL-2.0');
    expect(licenceOf('This is free and unencumbered software released into the public domain.')).toBe('Unlicense');
    expect(licenceOf('// SPDX-License-Identifier: MIT OR Apache-2.0')).toBe('MIT OR Apache-2.0');
  });
  it('says nothing for words it does not know', () => {
    expect(licenceOf('All rights reserved.')).toBe('');
    expect(licenceOf('')).toBe('');
  });
});

describe('a plugin from a zip', () => {
  it('finds the app, its name from its title and its licence from LICENSE.txt, with no plugin.json', async () => {
    const z = await open({ 'word-counter.html': APP, 'LICENSE.txt': MIT });
    expect(z).toMatchObject({ app: 'word-counter.html', name: 'Word counter', licence: 'MIT', show: 'tab', manifest: '', from: { name: 'its title', licence: 'LICENSE.txt' } });
    expect(z.licenceText).toContain('Permission is hereby granted');
    expect(complete(z)).toBe(true);
    expect(JSON.parse(manifestOf(z))).toEqual({ name: 'Word counter', licence: 'MIT', source: '', show: 'tab', app: 'word-counter.html' });
  });

  it('takes its own plugin.json as it is, adapter and all, and keeps every file', async () => {
    const json = JSON.stringify({ name: 'Sketch', licence: 'MIT', show: 'window', app: 'sketch.html', adapter: 'adapter.js', asks: ['words'] });
    const z = await open({ 'plugin.json': json, 'sketch.html': APP, 'adapter.js': 'x()', 'LICENSE': MIT, 'brushes/pencil.png': 'png' });
    expect(z.manifest).toBe(json);
    expect(manifestOf(z)).toBe(json);
    expect(z.from).toEqual({ name: 'plugin.json', licence: 'plugin.json' });
    expect(z.files.map((f) => f.path.join('/')).sort()).toEqual(['LICENSE', 'adapter.js', 'brushes/pencil.png', 'plugin.json', 'sketch.html']);
    const loaded = await loadFromZip(z, manifestOf(z));
    if (typeof loaded === 'string') throw new Error(loaded);
    expect(loaded.mark).toBe(await markOf(json, APP, 'x()'));
    expect(loaded.plugin).toMatchObject({ name: 'Sketch', adapter: 'adapter.js', asks: ['words'] });
    // Changed in the form: its adapter and asks are kept.
    expect(JSON.parse(manifestOf(z, { name: 'Sketch 2', licence: 'MIT', source: '', show: 'tab', app: 'sketch.html' }))).toMatchObject({ name: 'Sketch 2', adapter: 'adapter.js', asks: ['words'] });
  });

  it('drops the one top folder of a GitHub download, picks index.html of two, and has no licence to guess', async () => {
    const z = await open({ 'chart-maker-main/index.html': '<title>Chart maker</title>', 'chart-maker-main/demo.html': 'x', 'chart-maker-main/README.md': 'r' }, 'chart-maker-main.zip');
    expect(z).toMatchObject({ app: 'index.html', apps: ['demo.html', 'index.html'], name: 'Chart maker', licence: '', from: { licence: '' } });
    expect(complete(z)).toBe(false);
  });

  it('takes its name from the zip with no title, and asks which app when there are two and no index.html', async () => {
    const z = await open({ 'a.html': 'x', 'b.html': 'y', 'LICENSE': MIT }, 'my-tool-main.zip');
    expect(z).toMatchObject({ app: '', name: 'my tool', licence: 'MIT' });
    expect(complete(z)).toBe(false);
  });

  it('reads Windows’ \\ between folders as /, still never out of the folder', async () => {
    const z = await open({ 'index.html': APP, 'lib\\chart.js': 'x' });
    expect(z.files.map((f) => f.path.join('/')).sort()).toEqual(['index.html', 'lib/chart.js']);
    expect(await openZip(zip({ 'index.html': 'x', '..\\evil.js': 'x' }))).toMatch(/outside the plugin's folder/);
  });

  it('a plugin.json naming its app in other letters than the zip’s file sends it to the form', async () => {
    const z = await open({ 'plugin.json': JSON.stringify({ name: 'A', licence: 'MIT', show: 'tab', app: 'Counter.html' }), 'counter.html': APP });
    expect(z.problem).toMatch(/Counter\.html, which isn't in the zip/);
    expect(complete(z)).toBe(false);
    expect(z.app).toBe('counter.html'); // the form starts from the app that is there
  });

  it('leaves out hidden files and a Mac’s __MACOSX copies', async () => {
    const z = await open({ 'index.html': APP, '.git/config': 'x', '__MACOSX/._index.html': 'x', '.DS_Store': 'x' });
    expect(z.files.map((f) => f.path.join('/'))).toEqual(['index.html']);
  });

  it('a plugin.json that is refused or names a missing file says so and sends it to the form', async () => {
    let z = await open({ 'plugin.json': '{', 'index.html': APP, 'LICENSE': MIT });
    expect(z.problem).toMatch(/isn't JSON/);
    expect(complete(z)).toBe(false);
    z = await open({ 'plugin.json': JSON.stringify({ name: 'A', licence: 'MIT', show: 'tab', app: 'gone.html' }), 'index.html': APP });
    expect(z.problem).toMatch(/gone\.html, which isn't in the zip/);
    z = await open({ 'plugin.json': JSON.stringify({ name: 'A', licence: 'MIT', show: 'tab', adapter: 'gone.js' }), 'index.html': APP });
    expect(z.problem).toMatch(/gone\.js, which isn't in the zip/);
  });

  it('refuses, in plain words, a zip that is no plugin or would write outside its folder', async () => {
    expect(await openZip(zip({ 'README.md': 'x', 'src/app.html': 'x' }))).toMatch(/no \.html file at its top/);
    expect(await openZip(zip({ 'index.html': 'x', '../evil.js': 'x' }))).toMatch(/outside the plugin's folder/);
    expect(await openZip(zip({ 'index.html': 'x', 'a/../../evil.js': 'x' }))).toMatch(/outside the plugin's folder/);
    expect(await openZip(zip({ 'index.html': 'x', 'a:b.js': 'x' }))).toMatch(/can't keep/);
    expect(await openZip(zip({ 'index.html': 'x', 'con.txt': 'x' }))).toMatch(/can't keep/);
    expect(await openZip(zip({ 'index.html': 'x', 'notes.': 'x' }))).toMatch(/can't keep/);
    expect(await openZip(zip({ 'index.html': 'x', 'A.js': 'x', 'a.js': 'y' }))).toMatch(/twice/);
    expect(await openZip(new File(['not a zip'], 'x.zip'))).toMatch(/can't be opened as a zip/);
    const many = Object.fromEntries(Array.from({ length: 501 }, (_, i) => [`f${i}.txt`, 'x']));
    expect(await openZip(zip({ 'index.html': 'x', ...many }))).toMatch(/over 500 files/);
  });
});
