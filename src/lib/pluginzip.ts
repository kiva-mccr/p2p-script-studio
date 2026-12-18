// A plugin from one zip (PL-3, lib/pluginzip.md): the zip is opened in the browser by fflate (MIT, already in the
// app), nothing in it runs. This file finds the app, its name and its licence, and builds what the "Add …?" page
// shows from the zip itself, so nothing is written to plugins/ until Allow (or the form's "Put it in plugins/").
import { ADAPTER_LIMIT, APP_LIMIT, LICENCE_FILES, MANIFEST, isApp, licenceWords, markOf, readManifest, titleOf, type About, type Loaded, type PluginFile, type Show } from './plugins';

const ZIP_LIMIT = APP_LIMIT; // the zip, and all it holds unpacked
const FILE_COUNT = 500;
// Names the shared folder (a Windows drive) can't hold: its marks, control marks, a trailing dot or space, and the
// names Windows keeps for devices.
const BAD_PART = /[:*?"<>|\u0000-\u001f\u007f]|[. ]$|^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)/i;

/** What a zip holds as a plugin, and the best guess at each detail, with where it came from. */
export type FromZip = {
  zip: string; // the zip's own file name
  files: PluginFile[]; // what goes in the plugin's folder (one top folder dropped)
  apps: string[]; // the .html files at its top, any of which can be the app
  manifest: string; // its plugin.json's text, when that reads as a plugin ('' otherwise)
  problem: string; // why its plugin.json was not used ('' when none or used)
  name: string;
  licence: string;
  source: string;
  show: Show;
  app: string;
  from: { name: string; licence: string }; // "plugin.json", "its title", "LICENSE.txt"… ('' when not found)
  licenceText: string; // its licence file's words ('' for none)
};

const decode = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);

/** A licence's usual short name from its words (the first lines of LICENSE), or '' when it isn't one of the common
 * open-source licences. Our own: no maintained library reads a licence's text in the browser. */
export function licenceOf(text: string): string {
  const spdx = /SPDX-License-Identifier:\s*([A-Za-z0-9.+-]+(?:\s+(?:OR|AND|WITH)\s+[A-Za-z0-9.+-]+)*)/.exec(text);
  if (spdx) return spdx[1].slice(0, 80);
  const t = text.slice(0, 4000).replace(/\s+/g, ' ');
  const has = (re: RegExp) => re.test(t);
  if (has(/GNU AFFERO GENERAL PUBLIC LICENSE/i)) return 'AGPL-3.0';
  if (has(/GNU LESSER GENERAL PUBLIC LICENSE/i)) return has(/Version 2\.1/i) ? 'LGPL-2.1' : 'LGPL-3.0';
  if (has(/GNU GENERAL PUBLIC LICENSE/i)) return has(/Version 2[,. ]/i) ? 'GPL-2.0' : 'GPL-3.0';
  if (has(/Mozilla Public License,? (version )?2\.0/i)) return 'MPL-2.0';
  if (has(/Apache License/i) && has(/Version 2\.0/i)) return 'Apache-2.0';
  if (has(/^\W*MIT License/i) || has(/Permission is hereby granted, free of charge, to any person obtaining a copy/i)) return 'MIT';
  if (has(/^\W*ISC License/i) || has(/Permission to use, copy, modify, and\/or distribute this software for any purpose with or without fee/i)) return 'ISC';
  if (has(/Redistribution and use in source and binary forms/i)) return has(/Neither the name/i) ? 'BSD-3-Clause' : 'BSD-2-Clause';
  if (has(/This is free and unencumbered software released into the public domain/i)) return 'Unlicense';
  if (has(/CC0 1\.0 Universal/i)) return 'CC0-1.0';
  if (has(/Altered source versions must be plainly marked/i)) return 'Zlib';
  return '';
}

/** A zip's entry name as the parts of a path in the plugin's folder; null to leave it out (a folder, a hidden file,
 * a Mac's __MACOSX copy); a string says why the whole zip is refused. */
function partsOf(name: string): string[] | null | string {
  // Windows' own zip makers (PowerShell 5.1) write \ between folders.
  name = name.replace(/\\/g, '/');
  if (name.endsWith('/')) return null;
  const parts = name.split('/');
  if (name.startsWith('/') || parts.some((p) => p === '..' || p === '')) return `${name.slice(0, 120)} would land outside the plugin's folder.`;
  if (parts.some((p) => p.startsWith('.') || p === '__MACOSX')) return null;
  if (parts.some((p) => BAD_PART.test(p) || p.length > 200)) return `${name.slice(0, 120)} has a name the shared folder can't keep.`;
  return parts;
}

/** Opens a plugin's zip, or says in plain words why it can't be one. Nothing in it runs. */
export async function openZip(file: File): Promise<FromZip | string> {
  if (file.size > ZIP_LIMIT) return `${file.name} is over 50 MB, too big for a plugin.`;
  let count = 0;
  let size = 0;
  let unzipped: Record<string, Uint8Array>;
  try {
    const { unzipSync } = await import('fflate'); // in here: a chunk that won't load says so like a bad zip
    // Counted before anything is unpacked: a zip that would unpack too big or too many is refused whole.
    unzipped = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (f) => {
        if (f.name.endsWith('/') || f.name.endsWith('\\')) return false;
        count++;
        size += f.originalSize;
        return count <= FILE_COUNT && size <= ZIP_LIMIT;
      },
    });
  } catch {
    return `${file.name} can't be opened as a zip.`;
  }
  if (count > FILE_COUNT) return `${file.name} holds over ${FILE_COUNT} files, too many for a plugin.`;
  if (size > ZIP_LIMIT) return `${file.name} unpacks to over 50 MB, too big for a plugin.`;

  let files: { path: string[]; data: Uint8Array }[] = [];
  for (const [name, data] of Object.entries(unzipped)) {
    const parts = partsOf(name);
    if (typeof parts === 'string') return parts;
    if (parts) files.push({ path: parts, data });
  }
  // A GitHub "Download ZIP" holds everything in one folder (name-main/): that folder is the plugin's.
  const top = files[0]?.path[0];
  if (files.length && files.every((f) => f.path.length > 1 && f.path[0] === top)) files = files.map((f) => ({ ...f, path: f.path.slice(1) }));
  const seen = new Set<string>();
  for (const f of files) {
    const key = f.path.join('/').toLowerCase();
    if (seen.has(key)) return `${file.name} holds ${f.path.join('/')} twice (the shared folder doesn't tell letter case apart).`;
    seen.add(key);
  }
  const atTop = (name: string) => files.find((f) => f.path.length === 1 && f.path[0].toLowerCase() === name.toLowerCase());
  // What plugin.json names is read back from the folder by that exact name (the test browser's folder tells letter
  // case apart), so it must be there exactly so.
  const exactly = (name: string) => files.some((f) => f.path.length === 1 && f.path[0] === name);
  const apps = files.filter((f) => f.path.length === 1 && isApp(f.path[0])).map((f) => f.path[0]).sort((a, b) => a.localeCompare(b));
  if (!apps.length) return `${file.name} has no .html file at its top, so there is no app to run.`;

  const json = atTop(MANIFEST);
  let manifest = '';
  let problem = '';
  let about: About | null = null;
  if (json) {
    const read = readManifest(decode(json.data));
    if (typeof read === 'string') problem = read;
    else if (!exactly(read.app)) problem = `${MANIFEST} names ${read.app}, which isn't in the zip.`;
    else if (read.adapter && !exactly(read.adapter)) problem = `${MANIFEST} names ${read.adapter}, which isn't in the zip.`;
    else (about = read), (manifest = decode(json.data));
  }
  const app = about?.app ?? apps.find((a) => /^index\.html?$/i.test(a)) ?? (apps.length === 1 ? apps[0] : '');
  const appFile = app ? atTop(app) : undefined;
  const title = appFile ? titleOf(decode(appFile.data.subarray(0, 65536))) : '';
  const licenceFile = LICENCE_FILES.map((n) => atTop(n)).find(Boolean);
  const licenceText = licenceFile ? licenceWords(decode(licenceFile.data.subarray(0, 65536))) : '';
  const found = licenceOf(licenceText);
  const fromZipName = file.name.replace(/\.zip$/i, '').replace(/-(main|master)$/i, '').replace(/[-_]+/g, ' ').trim();
  return {
    zip: file.name,
    files: files.map(({ path, data }) => ({ path, data: new Blob([data as BlobPart]) })),
    apps,
    manifest,
    problem,
    name: about?.name ?? (title || fromZipName).slice(0, 80),
    licence: about?.licence ?? found,
    source: about?.source ?? '',
    show: about?.show ?? 'tab',
    app,
    from: {
      name: about ? MANIFEST : title ? 'its title' : 'the zip’s name',
      licence: about ? MANIFEST : found && licenceFile ? licenceFile.path[0] : '',
    },
    licenceText,
  };
}

/** The zip's details are all there (its own plugin.json, or a name, a licence and one app): Kiva's pick is to go
 * straight to the "Add …?" page, with "Change the details" for the form. A plugin.json that was refused sends it to
 * the form, which says why (its adapter would be left out). */
export const complete = (z: FromZip): boolean => !!z.manifest || (!z.problem && !!(z.name && z.licence && z.app));

/** The plugin.json a zip's plugin gets: its own when it had a good one, else one made of the details (keeping a
 * good one's adapter and asks when the details were changed in the form). */
export function manifestOf(z: FromZip, about?: Pick<About, 'name' | 'licence' | 'source' | 'show' | 'app'>): string {
  if (!about && z.manifest) return z.manifest;
  const own = z.manifest ? readManifest(z.manifest) : null;
  const kept = own && typeof own !== 'string' ? { ...(own.adapter ? { adapter: own.adapter } : {}), ...(own.asks.length ? { asks: own.asks } : {}) } : {};
  const { name, licence, source, show, app } = about ?? z;
  return JSON.stringify({ name, licence, source, show, app, ...kept }, null, 2) + '\n';
}

/** What the "Add …?" page shows for a zip's plugin before anything is written: read from the zip exactly as
 * loadPlugin would read it from the folder, so the mark agreed to is the one the folder will have. */
export async function loadFromZip(z: FromZip, manifest: string): Promise<Loaded | string> {
  const about = readManifest(manifest);
  if (typeof about === 'string') return about;
  const at = (name: string) => z.files.find((f) => f.path.length === 1 && f.path[0] === name)?.data;
  const app = at(about.app);
  if (!app) return `${about.app} isn't in the zip.`;
  if (app.size > APP_LIMIT) return `${about.app} is over 50 MB, too big to run here.`;
  const html = await app.text();
  let adapter: string | null = null;
  if (about.adapter) {
    const script = at(about.adapter);
    if (!script) return `${about.adapter} isn't in the zip.`;
    if (script.size > ADAPTER_LIMIT) return `${about.adapter} is over 1 MB, too big for an adapter.`;
    adapter = await script.text();
  }
  return { plugin: { ...about, id: '' }, html, adapter: adapter ?? '', mark: await markOf(manifest, html, adapter), licence: z.licenceText };
}
