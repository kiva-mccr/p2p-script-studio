// A file made in the locked box (PL-1b a plugin's download, WK-1 a calculator's download or picture), as the site
// takes it: only ever an offer, shown by name, saved when a person says so.

const MADE_LIMIT = 500 * 1024 * 1024;

/** What the box posted, as a file to offer: null unless it is a name and a Blob of 1 byte to 500 MB. The name is its
 * last part only (no path, no leading dots), with nothing that hides what it is (control and direction marks). */
export function madeFile(name: unknown, blob: unknown): File | null {
  if (typeof name !== 'string' || !(blob instanceof Blob) || !blob.size || blob.size > MADE_LIMIT) return null;
  const clean = (name.split(/[\\/]/).pop() ?? '').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/^\.+/, '').trim().slice(0, 120);
  return new File([blob], clean || 'download', { type: blob.type });
}
