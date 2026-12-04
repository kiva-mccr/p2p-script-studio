// Opening the wiki at a page from elsewhere (AP-69): a citation's card asks (`openInWiki`), the Editor opens the side
// panel on its Wiki tab, and the Wiki goes to the page. `here` is true while a Wiki can answer (Write is open).
// `done`: the last ask a Wiki went to, so one opened again later doesn't go back there.
export const wikiNav = $state({ key: '', seq: 0, done: 0, here: false });

/** Opens the wiki at a page or source, by its citation key ("wiki/Style guide#Numbers", or a source's key). */
export function openInWiki(key: string): void {
  wikiNav.key = key;
  wikiNav.seq++;
}
