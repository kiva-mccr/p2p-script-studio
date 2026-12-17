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
  const copy = copied(root, at, at.top - whole.top, hidden(root));
  const words = !!(root as HTMLElement).innerText?.trim();
  return { covered: draw(copy, ground, at, part, true, words), plain: draw(copy, ground, at, part, false, words) };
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

/** What can't be seen at the pick: wholly above or below the window, or scrolled out of a box that scrolls (the
 * comments beside the script, issue #779). Copied as an empty box of its own size, so the copy stays small (a panel
 * of comments with pasted screenshots copied every picture in it) and everything else keeps its place: leaving it out
 * moved what was below it up, so the outline was drawn off the part (the timeline's drawer scrolled down, 2026-12-17). */
function hidden(root: Element): Set<Element> {
  const off = new Set<Element>();
  const walk = (el: Element, top: number, bottom: number) => {
    if (el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).overflowY !== 'visible') {
      const r = el.getBoundingClientRect();
      top = Math.max(top, r.top);
      bottom = Math.min(bottom, r.bottom);
    }
    for (const c of el.children) {
      const r = c.getBoundingClientRect();
      if (r.height > 0 && (r.bottom < top || r.top > bottom)) off.add(c);
      else walk(c, top, bottom);
    }
  };
  walk(root, 0, innerHeight);
  return off;
}

/** The page's copy (modern-screenshot's SVG of `root`), made once for both pictures. What can't be seen (`off`) is
 * copied empty; boxes that scroll keep where they were scrolled to (`restoreScrollPosition`), and a root taller than
 * the window is moved up by `above`, the part of it above the window, so the copy is laid out as the page is and the
 * outline lands on the part. */
async function copied(root: Element, at: DOMRect, above: number, off: Set<Element>): Promise<SVGElement> {
  const { domToForeignObjectSvg } = await lib();
  return domToForeignObjectSvg(root, {
    width: at.width,
    height: at.height,
    font: false,
    features: { restoreScrollPosition: true },
    style: above > 0 ? { translate: `0 ${-above}px` } : undefined,
    filter: (n) => !(n.parentElement && off.has(n.parentElement)) && !(n instanceof Element && n.closest('[data-feedback-ui]')),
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

async function drawNow(copy: Promise<SVGElement>, ground: string, at: DOMRect, part: DOMRect, cover: boolean, words: boolean): Promise<Blob> {
  const [{ domToCanvas }, svg] = await Promise.all([lib(), copy]);
  const scale = Math.min(2, devicePixelRatio || 1);
  // Covered, a copy of the copy is covered, so the plain picture keeps the words.
  const shown = cover ? (svg.cloneNode(true) as SVGElement) : svg;
  if (cover) coverWords(shown.querySelector('foreignObject')!.firstElementChild!);
  let drawn = await domToCanvas(shown, { scale, width: at.width, height: at.height });
  // Edge on Windows once drew the comments beside the script as a blank picture (issue #779): a picture of a part with
  // words in it that came out one flat colour is drawn again once, then given up on ("couldn't be made").
  if (flat(drawn) && words) {
    await new Promise((r) => setTimeout(r, 300));
    drawn = await domToCanvas(shown, { scale, width: at.width, height: at.height });
    if (flat(drawn)) throw new Error('The picture came out blank');
  }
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
/** Every pixel the same: nothing was drawn. */
function flat(canvas: HTMLCanvasElement): boolean {
  if (!canvas.width || !canvas.height) return true;
  const px = new Uint32Array(canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
  for (let i = 1; i < px.length; i++) if (px[i] !== px[0]) return false;
  return true;
}
// From the pick until this picture is made (AR-10): the page can't move while it is drawn.
const draw = sensed('feedback: picture', drawNow, (...a) => ({ covered: a[4] }));
