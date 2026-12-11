import type { Locator } from '@playwright/test';

// A box of live Markdown (LM-1, lib/livemd.ts) is CodeMirror's, not a textarea: no value, no setSelectionRange.

/** The box's lines as drawn, one per line. Raw Markdown only on the caret's line; a plain or numbered line reads as
 * written. Every line of a short box is drawn. */
export function lines(box: Locator): Promise<string> {
  return box.evaluate((el) => [...el.querySelectorAll('.cm-line')].map((l) => l.textContent).join('\n'));
}

/** Puts the caret just after `text` in the box, as a click there would (the box reads the page's selection). */
export async function caretAfter(box: Locator, text: string) {
  await box.focus();
  await box.evaluate((el, text) => {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const at = n.textContent!.indexOf(text);
      if (at >= 0) return void getSelection()!.collapse(n, at + text.length);
    }
    throw new Error(`"${text}" isn't in the box`);
  }, text);
  // The box takes the selection on the page's selectionchange: two frames later it has.
  await box.page().evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}
