// Name the files one by one (AS-10, Kiva 2026-12-10, layout A of https://claude.ai/artifact/UnhKLdNuTyLg9Zdjqw6BMq):
// the files in assets/ whose names a camera or phone gave them, and a rename that changes the file and every row that
// names it, as one change that Undo and Ctrl+Z take back together.
import { assetList, type Asset } from './assets';
import { subdir } from './dirs';
import { exists, freeName, safeName } from './folder';
import { listing } from './read';
import { announce } from './news';
import { move } from './prune';
import { changeChoices, readChoices } from './timeline';
import { readFileRef, type Row, type Script } from './script';

// A name a camera, phone or screen grab gave: IMG_4021, DSC00071, PXL_20261204_093112, Screenshot 2026-…, or any
// run of six digits or more.
const CAMERA = /^(img|dsc[fn]?|pxl|vid|mvi|gopr|dji|screenshot|screen shot|whatsapp (image|video))(?![a-z])/i;
export function cameraName(name: string): boolean {
  const dot = name.lastIndexOf('.');
  const stem = dot > 0 ? name.slice(0, dot) : name;
  return CAMERA.test(stem) || /\d{6,}/.test(stem);
}

// The files to name, in the order rows first use them: directly in assets/, in the folder, with a camera's name.
export function toName(script: Script, missing: Set<string>): Asset[] {
  return assetList(script).filter((a) => a.kind === 'path' && /^assets\/[^/]+$/.test(a.target) && !missing.has(a.target) && cameraName(a.label));
}

// The name a typed name gives a file: made safe for the shared folder, with the file's own extension (typed ones
// are kept as words: "waves.jpg" for a .png becomes "waves.jpg.png"). Null when nothing usable was typed or it only
// differs in case (Windows sees that as the same file).
export function newName(old: string, typed: string): string | null {
  const dot = old.lastIndexOf('.');
  const ext = dot > 0 ? old.slice(dot) : '';
  const stem = safeName(typed.endsWith(ext) && ext ? typed.slice(0, -ext.length) : typed);
  if (!stem) return null;
  const name = stem + ext;
  return name.toLowerCase() === old.toLowerCase() ? null : name;
}

// Every row's Files line and Timeline line that names `from` names `to` instead (the rest of each line as it was).
// Returns whether any changed.
export function renameInRows(script: Script, from: string, to: string): boolean {
  let any = false;
  for (const block of script.blocks) if (block.type === 'row' && renameInRow(block, from, to)) any = true;
  return any;
}

// One row's Files and Timeline lines (Replace on a picture's Edit window changes one row at a time, AS-33).
export function renameInRow(block: Row, from: string, to: string): boolean {
  let any = false;
  const files = block.files.map((line) => {
    const ref = readFileRef(line.trim());
    if (ref.kind !== 'path' || ref.target !== from) return line;
    const at = line.indexOf(from);
    return line.slice(0, at) + to + line.slice(at + from.length);
  });
  if (files.some((line, i) => line !== block.files[i])) (block.files = files), (any = true);
  const low = from.toLowerCase();
  const named = readChoices(block.timeline);
  // Every part of the line that names the file: left out, sharing a place (AS-12), a place set by hand (step 3), a clip
  // on top (AS-22), or a place's turns (step 6, written again from the renamed Files).
  if ([...named.without, ...named.same, ...Object.keys(named.boxes ?? {}), ...named.insets.map((i) => i.path)].some((p) => p.toLowerCase() === low) || block.timeline.toLowerCase().includes(low)) {
    const renamed = (paths: string[]) => paths.map((p) => (p.toLowerCase() === low ? to : p));
    block.timeline = changeChoices(block, (c) => {
      c.without = renamed(c.without);
      c.same = renamed(c.same);
      if (c.boxes) c.boxes = Object.fromEntries(Object.entries(c.boxes).map(([k, b]) => [renamed([k])[0], b]));
      c.insets = c.insets.map((i) => ({ ...i, path: renamed([i.path])[0] }));
    });
    any = true;
  }
  return any;
}

// Renames a file in assets/ to `wanted` (or "wanted 2" … when that is taken). Returns the name it got.
async function renameFile(dir: FileSystemDirectoryHandle, name: string, wanted: string): Promise<string> {
  const assets = await subdir(dir, 'assets');
  const here = (await listing(assets)).find((e) => e.kind === 'file' && e.name.toLowerCase() === name.toLowerCase())?.name ?? name;
  const free = await freeName(wanted, (n) => exists(assets, n));
  await move(assets, here, assets, free);
  await announce(dir, 'file');
  return free;
}

// One file renamed, in assets/ and in every row: the path it has now, and how to take it back and do it again (an
// Undo offer's `back` and `again`, so it is one Ctrl+Z step). `apart` saves the rows' change without making it a
// step of its own (lib/saving.svelte.ts). If the old name was taken meanwhile, Undo gives it the next free one.
export async function renameAsset(dir: FileSystemDirectoryHandle, script: () => Script, path: string, name: string, apart: () => void) {
  let now = path;
  const to = async (wanted: string) => {
    const got = `assets/${await renameFile(dir, now.slice(7), wanted)}`;
    renameInRows(script(), now, got);
    apart();
    now = got;
  };
  await to(name);
  const renamed = now;
  return { path: renamed, back: () => to(path.slice(7)), again: () => to(renamed.slice(7)) };
}
