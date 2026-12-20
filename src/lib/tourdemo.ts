// The tour's gesture demos (TR-2): what a ghost pointer acts out for a card, measured from the page as it is now.
// Nothing here touches the script, and only fold touches the page (TR-5: its own ‹, opened again when the card goes):
// the rest is a copy, drawn by TourDemo.svelte.

import { thingAt } from './acts';
import { show } from './shortcuts.svelte';
import type { Demo } from './tour';

type Point = { x: number; y: number };
type Box = Point & { w: number; h: number };

// from, press, end: the pointer comes in, presses, and ends its move. ms: how long the move takes. keep: what the
// card stays clear of. The rest is what each gesture draws.
export type Scene = {
  from: Point; press: Point; end: Point; ms: number; keep: Box;
  source?: Element; // what the copy was made of: copied again when a picture comes into it
  words?: Box; quote?: string; box?: Box; // select: the words marked, and the comment box that opens on them
  ring?: true; // hold: a ring fills at the pointer before the row lifts
  copy?: { node: HTMLElement; box: Box; small: number }; // hold, drag: the copy carried, and how small it ends
  lit?: Box[]; // drag: the cells that would take the file
  zoom?: { node: HTMLElement; box: Box; left: number }; // wheel: the timeline's tracks, in their window
  typed?: string; // select (TR-5): the comment typed in the box once it opens
  menu?: { x: number; y: number; items: ({ name: string; key: string; danger?: boolean } | '-')[] }; // menu: the ⋯'s list, as drawn
  fold?: { button: HTMLElement; name: string }; // fold: the page's own ‹ pressed, and the column's name, to open it again
};

const boxOf = (el: Element | Range): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

const around = (...boxes: Box[]): Box => {
  const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
};

// The window's part the page shows in: under the top bar, over the timeline's drawer (html's scroll padding).
function seen(box: Box): Box {
  const pad = getComputedStyle(document.documentElement);
  const top = Math.max(box.y, parseFloat(pad.scrollPaddingTop) || 0);
  const bottom = Math.min(box.y + box.h, innerHeight - (parseFloat(pad.scrollPaddingBottom) || 0));
  return { x: box.x, y: top, w: box.w, h: bottom - top };
}

// What marks a part of the page as itself: a copy carries none of it, so the page's look-ups (and the tests') find
// only the real one. data-hide stays: a copy of the script's words is covered in Feedback's picture too.
const MARKS = ['id', 'data-tour', 'data-tour-with', 'data-row', 'data-play', 'data-field', 'data-block', 'data-file-i', 'aria-label', 'title', 'tabindex'];

// A copy of a part to draw over the page: it looks the same and is nothing (TourDemo.svelte draws it inert).
function copyOf(el: HTMLElement): HTMLElement {
  const copy = el.cloneNode(true) as HTMLElement;
  for (const node of [copy, ...copy.querySelectorAll('*')]) {
    for (const mark of MARKS) node.removeAttribute(mark);
    node.classList.remove('tour-on');
  }
  // A canvas is copied empty: its picture is drawn over.
  const drawn = el.querySelectorAll('canvas');
  copy.querySelectorAll('canvas').forEach((canvas, i) => {
    try {
      canvas.getContext('2d')?.drawImage(drawn[i], 0, 0);
    } catch {
      // one that can't be read stays empty
    }
  });
  for (const film of copy.querySelectorAll('video')) film.removeAttribute('autoplay');
  return copy;
}

// Whether a place on the page shows a part itself, with nothing of the page over it (the column heads stay up over a
// tall row's first line). The tour's own layer is looked through.
function shows(x: number, y: number, part: Element): boolean {
  const top = document.elementsFromPoint(x, y).find((el) => !el.closest('.tour'));
  return !!top && part.contains(top);
}

// Select text to comment: up to three words on one line of the row's words, the first that show (past the very
// first word, so it reads as a pick), and the comment box under them.
function select(part: Element): Scene | null {
  const cell = part.querySelector('.cell') ?? part;
  const walk = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let words: Box | null = null;
  for (let text = walk.nextNode() as Text | null; text && !words; text = walk.nextNode() as Text | null) {
    const found = [...text.data.matchAll(/\S+/g)].map((m) => ({ from: m.index, to: m.index + m[0].length }));
    for (let first = 1; first < found.length && !words; first++) {
      for (let last = Math.min(first + 2, found.length - 1); last >= first && !words; last--) {
        range.setStart(text, found[first].from);
        range.setEnd(text, found[last].to);
        const box = boxOf(range);
        const y = box.y + box.h / 2;
        if (range.getClientRects().length === 1 && box.w > 0 && shows(box.x + 1, y, cell) && shows(box.x + box.w - 1, y, cell)) words = box;
      }
    }
  }
  if (!words) return null;
  const y = words.y + words.h * 0.6;
  const box = { x: Math.min(words.x, innerWidth - 256), y: words.y + words.h + 10, w: 240, h: 122 };
  return { from: { x: words.x - 30, y: y + 44 }, press: { x: words.x, y }, end: { x: words.x + words.w, y }, ms: 600, keep: around(words, box), words, quote: range.toString(), box,
    typed: 'Could this be said more simply?' };
}

// Hold a row to move it: the top of the row, lifted and carried a little way down.
function hold(part: Element): Scene | null {
  const row = part.closest<HTMLElement>('[data-row]');
  if (!row) return null;
  const all = boxOf(row);
  const box = { ...all, h: Math.min(all.h, 88) };
  const node = copyOf(row);
  node.style.width = `${all.w}px`;
  node.style.gridTemplateColumns = getComputedStyle(row).gridTemplateColumns; // as wide as they are drawn now
  const press = { x: all.x + 90, y: all.y + Math.min(60, box.h - 14) };
  const down = 96;
  return { from: { x: press.x + 70, y: press.y + 110 }, press, end: { x: press.x, y: press.y + down }, ms: 700, keep: { ...box, h: box.h + down }, ring: true, source: row, copy: { node, box, small: 1 } };
}

// Drag a file to another row: the file's copy, carried small to the next row's cell; the cells on screen light.
function drag(part: Element): Scene | null {
  const file = part.parentElement;
  const cell = part.closest('[data-tour="files"]');
  if (!file || !cell) return null;
  const cells = [...document.querySelectorAll('[data-tour="files"]')];
  const others = cells.filter((c) => c !== cell).map((c) => ({ after: cells.indexOf(c) > cells.indexOf(cell), box: seen(boxOf(c)) })).filter((c) => c.box.h >= 24);
  const to = (others.find((c) => c.after) ?? others[0])?.box;
  if (!to) return null;
  const box = boxOf(file), grip = boxOf(part);
  const small = Math.min(1, 96 / box.w);
  const press = { x: grip.x + grip.w / 2, y: grip.y + grip.h / 2 };
  const end = { x: to.x + 24, y: to.y + Math.min(to.h / 2, 28) };
  const landed = { x: end.x - (press.x - box.x) * small, y: end.y - (press.y - box.y) * small, w: box.w * small, h: box.h * small };
  return { from: { x: press.x + 50, y: press.y + 44 }, press, end, ms: 1100, keep: around(box, landed), source: file, copy: { node: copyOf(file), box, small }, lit: others.slice(0, 4).map((c) => c.box) };
}

// The wheel zooms the timeline: a copy of its tracks, in the window they scroll in, grows under the pointer.
function wheel(part: Element): Scene | null {
  const tracks = part.closest('[data-tour]')?.querySelector<HTMLElement>('.tracks');
  const window = tracks?.parentElement;
  if (!tracks || !window) return null;
  const all = boxOf(window);
  const box = { ...all, h: Math.min(all.h, innerHeight - all.y) }; // the drawer sits at the window's foot
  if (box.h < 24) return null;
  const node = copyOf(tracks);
  node.style.width = `${tracks.offsetWidth}px`;
  const press = { x: box.x + box.w * 0.3, y: box.y + Math.min(box.h / 2, 70) };
  return { from: { x: press.x + 30, y: box.y - 40 }, press, end: press, ms: 1200, keep: box, source: tracks, zoom: { node, box, left: window.scrollLeft } };
}

// ⋯ means there is a menu (TR-5): the pointer clicks the ⋯ held on the first row, and that row's menu opens under it,
// drawn as the real one is (menu.css) with the row's own actions; nothing in it works.
function menu(part: Element): Scene | null {
  const row = document.querySelector('[data-tour="row"]');
  const list = row && thingAt(row)?.list;
  if (!list) return null;
  const dots = boxOf(part);
  const items = list.map((a) => (a === '-' ? a : { name: a.name, key: a.key ? show(a.key) : '', danger: a.danger }));
  const w = 260, h = items.reduce((sum, a) => sum + (a === '-' ? 9 : 36), 14);
  const x = Math.max(8, Math.min(dots.x, innerWidth - w - 8));
  const y = dots.y + dots.h + 2 + h < innerHeight ? dots.y + dots.h + 2 : Math.max(8, dots.y - h - 2);
  const press = { x: dots.x + dots.w / 2, y: dots.y + dots.h / 2 };
  return { from: { x: press.x - 70, y: press.y + 60 }, press, end: press, ms: 100, keep: around(dots, { x, y, w, h }), menu: { x, y, items } };
}

// Drop files on a row (TR-5): a file comes in from the window's right edge, over the lit cells, and lands in the
// ringed one.
function drop(part: Element): Scene | null {
  const cell = seen(boxOf(part));
  if (cell.h < 24) return null;
  const node = document.createElement('div');
  node.className = 'dropped';
  node.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="9" r="2" fill="currentColor"/><path d="M21 15l-5-5L5 21" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>photo.jpg</span>';
  const press = { x: innerWidth - 40, y: Math.max(cell.y - 40, 60) };
  const box = { x: press.x - 16, y: press.y - 16, w: 120, h: 34 };
  const end = { x: cell.x + 40, y: cell.y + Math.min(cell.h / 2, 36) };
  const landed = { x: end.x - 16, y: end.y - 16, w: 120, h: 34 };
  return { from: { x: innerWidth + 20, y: press.y + 30 }, press, end, ms: 1300, keep: around(cell, landed), copy: { node, box, small: 1 } };
}

// Fold a column (TR-5): the pointer presses the page's own ‹ on On screen (or the last column that has one), and the
// column folds; TourDemo.svelte opens it again when the card goes.
function fold(part: Element): Scene | null {
  const buttons = [...part.querySelectorAll<HTMLElement>('button.fold')];
  const button = buttons.find((b) => b.ariaLabel?.includes('On screen')) ?? buttons.at(-1);
  const name = button?.ariaLabel?.match(/^Fold (.+) away$/)?.[1];
  if (!button || !name) return null;
  const at = boxOf(button);
  const press = { x: at.x + at.w / 2, y: at.y + at.h / 2 };
  return { from: { x: press.x + 60, y: press.y + 80 }, press, end: press, ms: 100, keep: { x: at.x - 40, y: at.y - 8, w: at.w + 80, h: at.h + 90 }, fold: { button, name } };
}

const PLANS: Record<Demo, (part: Element) => Scene | null> = { select, hold, drag, wheel, menu, drop, fold };

/** What a card's demo shows, measured now; null when the page hasn't what it needs (the card stays words only). */
export function planDemo(demo: Demo, part: Element): Scene | null {
  return part.isConnected ? PLANS[demo](part) : null;
}
