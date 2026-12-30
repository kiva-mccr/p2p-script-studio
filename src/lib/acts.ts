// What a thing can do (AR-7): each object lists its actions once, a name, its key and what it does, and the
// right-click menu (screens/ActMenu.svelte) shows the list of the thing under the pointer.
// `{@attach acts(() => [...])}` on the thing's element; the list is made when the menu opens, so it is as the thing is then.

export type Act = { name: string; key?: string; run: () => void; danger?: boolean };
/** A list as it is written: '-' is a line between groups, and anything false is left out (`cond && { … }`). */
type Written = (Act | '-' | false | null | undefined | '' | 0)[];

const lists = new WeakMap<Element, () => Written>();

export const acts = (list: () => Written) => (node: Element) => {
  lists.set(node, list);
  return () => void lists.delete(node);
};

/** The left-out ones gone, and no line first, last or twice running. */
export function tidy(written: Written): (Act | '-')[] {
  const out: (Act | '-')[] = [];
  for (const item of written) {
    if (!item || (item === '-' && (!out.length || out.at(-1) === '-'))) continue;
    out.push(item);
  }
  if (out.at(-1) === '-') out.pop();
  return out;
}

/** The nearest thing round `target` that lists any actions now, and its list. */
export function thingAt(target: EventTarget | null): { el: Element; list: (Act | '-')[] } | null {
  for (let el = target instanceof Element ? target : null; el; el = el.parentElement) {
    const list = lists.get(el);
    const made = list && tidy(list());
    if (made?.length) return { el, list: made };
    if (el.matches('dialog, [role="dialog"]')) return null; // a window is its own place: never the list of what opened it
  }
  return null;
}

/** The actions a right-click on `target` shows; null in a text box (the browser's menu, with its Copy and Paste,
 * stays), or where nothing has a list. */
export function actsAt(target: EventTarget | null): (Act | '-')[] | null {
  if (!(target instanceof Element) || target.closest('input, textarea, select, [contenteditable]')) return null;
  return thingAt(target)?.list ?? null;
}

// A box with our spell check (KP-124): a right-click on a word it has underlined goes to the box, which opens the
// spelling card with the text actions under the fixes. `take` answers false when no such word is there.
type Take = (at: { x: number; y: number }, acts: Act[]) => boolean;
const takers = new WeakMap<Element, Take>();
export const onWord = (take: Take) => (node: Element) => {
  takers.set(node, take);
  return () => void takers.delete(node);
};
export const takesWord = (box: Element) => takers.has(box);
export const wordTaken: (box: Element, ...on: Parameters<Take>) => boolean = (box, at, acts) => takers.get(box)?.(at, acts) ?? false;
/** Which of the underlined words as drawn is at a place in the window (not the empty space past a line's end). */
export const markAt = (marks: Iterable<Element>, { x, y }: { x: number; y: number }) =>
  [...marks].findIndex((el) => [...el.getClientRects()].some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom));
