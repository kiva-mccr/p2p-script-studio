// The script a link points at: everything after "#/", as a path inside the picked folder.
// "#/Episode%2003/" -> ["Episode 03"]. No hash, or "#/", is the script list.
// A shared link ends in "?review" (RV-10): it opens the script on the Review tab. "?comment=<id>": at a comment (CM-5).
// "?review&row=<id>" (IM-3): on Review at that row, found by its id, so the link outlives the row moving.

const REVIEW = '?review';
const ROW = '&row=';

export function parseRoute(hash: string): string[] {
  const path = hash.replace(/^#\/?/, '').split('?')[0];
  return path
    .split('/')
    .filter((part) => part !== '')
    .map((part) => decodeURIComponent(part))
    .filter((part) => part !== '.' && part !== '..');
}

export function routeHash(parts: string[]): string {
  return '#/' + parts.map((part) => encodeURIComponent(part)).join('/');
}

export function opensReview(hash: string): boolean {
  return hash.endsWith(REVIEW) || hash.includes(REVIEW + ROW);
}

// The row a row link opens at (IM-3): '' when there is none.
export function opensRow(hash: string): string {
  const at = hash.indexOf(REVIEW + ROW);
  return at < 0 ? '' : decodeURIComponent(hash.slice(at + REVIEW.length + ROW.length));
}

// A reply on the script list's "Replies to you" (CM-5) ends in "?comment=<id>": the script opens in Write with that
// comment open in Comments. '' when there is none.
const COMMENT = '?comment=';
export const commentLink = (parts: string[], id: string) => routeHash(parts) + COMMENT + encodeURIComponent(id);
export function opensComment(hash: string): string {
  const at = hash.indexOf(COMMENT);
  return at < 0 ? '' : decodeURIComponent(hash.slice(at + COMMENT.length));
}

// The link Copy link and Copy for Teams share: this page's address, opening on Review.
export function shareLink(href: string): string {
  const url = new URL(href);
  url.hash = routeHash(parseRoute(url.hash)) + REVIEW;
  return url.href;
}

// Copy link to this row (IM-3): the same link, opening at that row.
export const rowLink = (href: string, id: string) => shareLink(href) + ROW + encodeURIComponent(id);
