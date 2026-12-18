// The script a link points at: everything after "#/", as a path inside the picked folder.
// "#/Episode%2003/" -> ["Episode 03"]. No hash, or "#/", is the script list.
// A shared link ends in "?review" (RV-10): it opens the script on the Review tab. "?comment=<id>": at a comment (CM-5).
// "?review&row=<id>" (IM-3): on Review at that row, found by its id, so the link outlives the row moving.

const REVIEW = '?review';
const ROW = '&row=';
const BRANCH = '&branch=';

// A link typed or cut short ("%E") can't be decoded: it is read as written instead of blanking the page.
const decode = (part: string) => {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
};

export function parseRoute(hash: string): string[] {
  const path = hash.replace(/^#\/?/, '').split('?')[0];
  return path
    .split('/')
    .filter((part) => part !== '')
    .map(decode)
    .filter((part) => part !== '.' && part !== '..');
}

export function routeHash(parts: string[]): string {
  return '#/' + parts.map((part) => encodeURIComponent(part)).join('/');
}

export function opensReview(hash: string): boolean {
  return hash.endsWith(REVIEW) || hash.includes(REVIEW + ROW);
}

// The row a row link opens at (IM-3), and the branch it was copied in ('' is script.md): null when there is none.
export function opensRow(hash: string): { id: string; branch: string } | null {
  const at = hash.indexOf(REVIEW + ROW);
  if (at < 0) return null;
  const [id, branch = ''] = hash.slice(at + REVIEW.length + ROW.length).split(BRANCH);
  return id ? { id: decode(id), branch: decode(branch) } : null;
}

// A reply on the script list's "Replies to you" (CM-5) ends in "?comment=<id>": the script opens in Write with that
// comment open in Comments. '' when there is none.
const COMMENT = '?comment=';
export const commentLink = (parts: string[], id: string) => routeHash(parts) + COMMENT + encodeURIComponent(id);
export function opensComment(hash: string): string {
  const at = hash.indexOf(COMMENT);
  return at < 0 ? '' : decode(hash.slice(at + COMMENT.length));
}

// The link Copy link and Copy for Teams share: this page's address, opening on Review.
export function shareLink(href: string): string {
  const url = new URL(href);
  url.hash = routeHash(parseRoute(url.hash)) + REVIEW;
  return url.href;
}

// Copy link to this row (IM-3): the same link, opening at that row, in the branch it was copied in.
export const rowLink = (href: string, id: string, branch = '') =>
  shareLink(href) + ROW + encodeURIComponent(id) + (branch ? BRANCH + encodeURIComponent(branch) : '');
