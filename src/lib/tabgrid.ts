// Arrow keys across a grid of tiles (AS-16b, Kiva: "use libraries"): Tabster's Mover (Microsoft, MIT). ← and → go to
// the tile before or after, on to the next row; ↑ and ↓ to the tile above or below, by where the tiles are drawn, so a
// grid of any width and several grids under headings work alike; Tab leaves the grid, coming back to the tile last on.
// Tabster is fetched the first time a grid is shown (about 16 KB), and made once for the page. It acts only inside a
// marked root, so the grid is its own root as well as its Mover.
import type { Attachment } from 'svelte/attachments';

let made: Promise<typeof import('tabster') & { tabster: import('tabster').Types.Tabster }> | null = null;
function tabster() {
  return (made ??= import('tabster').then(async (lib) => {
    const tabster = lib.createTabster(window);
    lib.getMover(tabster);
    // Tabster starts its keys and its watch of the page on a 0 ms timer: a grid marked after that is live at once.
    await new Promise((started) => setTimeout(started));
    return { ...lib, tabster };
  }));
}

/** `{@attach tabGrid}` on the element holding the tiles; every focusable in it is a stop. */
export const tabGrid: Attachment<HTMLElement> = (node) => {
  let gone = false;
  tabster().then((lib) => {
    if (gone) return;
    node.setAttribute(lib.TABSTER_ATTRIBUTE_NAME, lib.getTabsterAttribute({ root: {}, mover: { direction: lib.MoverDirections.GridLinear, memorizeCurrent: true } }, true));
  }, () => {}); // not fetched (offline after a deploy): the tiles still go by Tab
  return () => {
    gone = true;
  };
};

/** `{@attach tabMenu(true)}` on a `role="menu"` box: ↑ and ↓ go from item to item, round from the last to the first
 * (KP-82, the menu pattern a screen reader announces). `focus`: the first item takes the focus as the box opens (not
 * when the tour opens it to show it). */
export const tabMenu = (focus: boolean): Attachment<HTMLElement> => (node) => {
  let gone = false;
  if (focus) node.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
  tabster().then((lib) => {
    if (gone) return;
    node.setAttribute(lib.TABSTER_ATTRIBUTE_NAME, lib.getTabsterAttribute({ root: {}, mover: { direction: lib.MoverDirections.Vertical, cyclic: true } }, true));
  }, () => {}); // not fetched: the items still go by Tab
  return () => {
    gone = true;
  };
};
