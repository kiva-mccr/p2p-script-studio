// Copy link to this row (IM-3): a row's right-click menu, in Write and in Review, puts a link to it on the clipboard.
// The row that was copied says "Link copied" for two seconds (one row at a time), like Copy in the top bar.
import { rowLink } from './route';

export const rowCopied = $state({ id: '', failed: false });
// The branch the open script is in ('' is script.md), set by Editor: a row link opens there (a row may be in no other).
export const linkFrom = { branch: '' };
let timer: ReturnType<typeof setTimeout> | undefined;

export async function copyRowLink(id: string): Promise<void> {
  let failed = false;
  await navigator.clipboard.writeText(rowLink(location.href, id, linkFrom.branch)).catch(() => (failed = true));
  rowCopied.id = id;
  rowCopied.failed = failed;
  clearTimeout(timer);
  timer = setTimeout(() => (rowCopied.id = ''), failed ? 2500 : 2000);
}

// Opening a row link: the row (or its far box, which `reveal` draws, AR-1) once Review has drawn it, while `still`
// holds; null after about 2 s.
export async function drawnRow(id: string, still: () => boolean): Promise<Element | null> {
  for (let tries = 0; tries < 40 && still(); tries++) {
    await new Promise((r) => setTimeout(r, tries ? 50 : 0));
    const el = still() && document.querySelector(`[data-play="${id}"]`);
    if (el) return el;
  }
  return null;
}
