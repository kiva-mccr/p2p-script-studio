// Opening a file from the script's folder (SE-3). A blob: page has the app's own address, so a file that is a page
// (.html, .svg, .xml…) would run inside the app. Only kinds that can't run are opened in a tab, with their type
// named here rather than taken from the file; anything else downloads under its own name.

import { opensAs } from './filekinds';

/** The type a file is opened in a tab with, or null when it downloads instead. */
export function openFile(file: Blob, name: string) {
  const type = opensAs(name);
  const url = URL.createObjectURL(type ? new Blob([file], { type }) : file);
  if (type) window.open(url, '_blank', 'noopener');
  else Object.assign(document.createElement('a'), { href: url, download: name.split('/').at(-1) }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
