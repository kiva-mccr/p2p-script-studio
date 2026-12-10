// Feedback mode's picture (AP-48): the part that was clicked and what is round it, drawn from the page (no browser
// prompt), outlined in orange, with the script's words and people's names covered if asked. modern-screenshot is
// loaded only when Feedback starts.

import { coverWords } from './feedback';
import { sensed } from './sense';

const OUTLINE = '#e8590c';
const PAD = 12;

/** What to draw: the widest parent of `el` that still fits the window's width and 480 px of height (its row, a bar),
 * and still holds the part: one that sticks out of its parent (the timeline's preview, above the drawer) is drawn
 * without that parent, or the picture showed the parent and not the part (issue #247). */
function pictureRoot(el: Element): Element {
  const part = el.getBoundingClientRect();
  let root = el;
  for (let p = el.parentElement; p && p !== el.ownerDocument.body; p = p.parentElement) {
    const r = p.getBoundingClientRect();
    if (r.width > innerWidth + 1 || r.height > 480) break;
    if (part.left < r.left - 1 || part.top < r.top - 1 || part.right > r.right + 1 || part.bottom > r.bottom + 1) continue;
    root = p;
  }
  return root;
}

/** Two PNGs of the part and what is round it, outlined, from the same moment: one with the script's words and names
 * covered, one without. The copy of the page is made once, as the part is picked, and both pictures are drawn from it,
 * so ticking Cover on or off only switches between them and never shows a page that has changed since (issue #244).
 * A part taller than the window (such as the page beside the script) is drawn only where it shows on screen (AR-10a):
 * drawing all of a long script took 7 s and was too tall for a canvas. */
export function makePictures(el: Element): { covered: Promise<Blob>; plain: Promise<Blob> } {
  const root = pictureRoot(el);
  const ground = groundOf(root);
  const whole = root.getBoundingClientRect();
  const tall = whole.height > innerHeight;
  const at = tall ? onScreen(whole) : whole;
  const part = el.getBoundingClientRect();
  const off = tall ? offScreen(root) : null;
  const copy = copied(root, at, off);
  return { covered: draw(copy, ground, at, part, true), plain: draw(copy, ground, at, part, false) };
}

/** Loads modern-screenshot ahead, when Feedback starts, so the first picture doesn't wait for it. */
export function warmPictures(): void {
  void lib();
}

let loaded: Promise<typeof import('modern-screenshot')> | null = null;
// A failed load (the site updated, the network dropped) is tried again next time, not kept.
const lib = () => (loaded ??= import('modern-screenshot').catch((e) => ((loaded = null), Promise.reject(e))));

/** The part of `r` inside the window's height. */
function onScreen(r: DOMRect): DOMRect {
  const top = Math.max(r.top, 0);
  return new DOMRect(r.left, top, r.width, Math.max(1, Math.min(r.bottom, innerHeight) - top));
}

/** What is wholly above or below the window, from the moment of the pick: left out of the copy, so the rows on screen
 * move up to where the window's top was and the picture is cut at the window's height. */
function offScreen(root: Element): Set<Element> {
  const off = new Set<Element>();
  const walk = (el: Element) => {
    for (const c of el.children) {
      const r = c.getBoundingClientRect();
      if (r.height > 0 && (r.bottom < 0 || r.top > innerHeight)) off.add(c);
      else walk(c);
    }
  };
  walk(root);
  return off;
}

/** The page's copy (modern-screenshot's SVG of `root`), made once for both pictures. */
async function copied(root: Element, at: DOMRect, off: Set<Element> | null): Promise<SVGElement> {
  const { domToForeignObjectSvg } = await lib();
  return domToForeignObjectSvg(root, {
    width: at.width,
    height: at.height,
    font: false,
    filter: (n) => !(n instanceof Element && (off?.has(n) || n.closest('[data-feedback-ui]'))),
  });
}

/** The colour seen behind `root`: the first parent with a background (a tinted row behind one of its cells), else white.
 * The picture is laid on it, so a tint behind the part shows as it does in the app (issue #235). */
function groundOf(root: Element): string {
  for (let p = root.parentElement; p; p = p.parentElement) {
    const bg = getComputedStyle(p).backgroundColor;
    if (bg && bg !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(bg)) return bg;
  }
  return '#ffffff';
}

async function drawNow(copy: Promise<SVGElement>, ground: string, at: DOMRect, part: DOMRect, cover: boolean): Promise<Blob> {
  const [{ domToCanvas }, svg] = await Promise.all([lib(), copy]);
  const scale = Math.min(2, devicePixelRatio || 1);
  // Covered, a copy of the copy is covered, so the plain picture keeps the words.
  const shown = cover ? (svg.cloneNode(true) as SVGElement) : svg;
  if (cover) coverWords(shown.querySelector('foreignObject')!.firstElementChild!);
  const drawn = await domToCanvas(shown, { scale, width: at.width, height: at.height });
  const canvas = document.createElement('canvas');
  canvas.width = drawn.width + PAD * 2 * scale;
  canvas.height = drawn.height + PAD * 2 * scale;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = ground;
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.drawImage(drawn, PAD * scale, PAD * scale);
  c.strokeStyle = OUTLINE;
  c.lineWidth = 3 * scale;
  // Round the part as far as it is in the picture: the page itself, cut at the window, is outlined at the window's edge.
  const top = Math.max(part.top, at.top), bottom = Math.min(part.bottom, at.bottom);
  c.strokeRect((part.left - at.left + PAD - 4) * scale, (top - at.top + PAD - 4) * scale, (part.width + 8) * scale, (bottom - top + 8) * scale);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No picture'))), 'image/png'));
}
// From the pick until this picture is made (AR-10): the page can't move while it is drawn.
const draw = sensed('feedback: picture', drawNow, (...a) => ({ covered: a[4] }));
