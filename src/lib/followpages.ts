// The [[Page]] links in wiki text drawn as HTML (lib/wikitext.ts `pageChunks`: a source's notes, a page's older
// version) are `<a href="#" class="page">`: a click goes to that page through `go`, never to "#" (the script list).
// An attachment: `{@attach followPages(onPage)}` on the box the HTML is drawn in.
export const followPages = (go: (page: string, heading?: string) => void) => (box: HTMLElement) => {
  const click = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a.page[data-page]');
    if (!a || !box.contains(a)) return;
    e.preventDefault();
    go(a.dataset.page!, a.dataset.heading);
  };
  box.addEventListener('click', click);
  return () => box.removeEventListener('click', click);
};
