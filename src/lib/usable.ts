// Files as every browser shows them (FT-2; the user, 2026-12-13: "use the original assets when possible, but when
// not possible things need to be universal and simple"). A file that comes into the folder is looked at by what is
// inside it (file-type), never by its name. One the browser shows stays exactly as it is; an iPhone's HEIC or HEIF,
// which no desktop browser opens, becomes a JPEG (heic-to). Both libraries are fetched only when first needed.

const HEIC = /^image\/hei[cf]/;

// What a file is, from its first bytes (file-type reads at most 4,100), or undefined when it can't be told or read.
async function kindOf(file: Blob): Promise<string | undefined> {
  try {
    const { fileTypeFromBuffer } = await import('file-type');
    return (await fileTypeFromBuffer(await file.slice(0, 4100).arrayBuffer()))?.mime;
  } catch {
    return undefined;
  }
}

/** The picture as browsers show it: itself, or a JPEG made from a HEIC. Throws when a HEIC can't be converted. */
export async function shown(picture: Blob): Promise<Blob> {
  if (!HEIC.test((await kindOf(picture)) ?? '')) return picture;
  const { heicTo } = await import('heic-to/csp');
  return heicTo({ blob: picture, type: 'image/jpeg', quality: 0.92 });
}

/** A file on its way into the folder: itself, untouched, or for a HEIC a JPEG of the same name ("IMG_0042.jpg").
 * `said`: words for the page when it was converted, or couldn't be; '' for a file kept as it is. Never throws: a
 * file that can't be read or converted goes in as it is. */
export async function usable(picked: File): Promise<{ file: File; said: string }> {
  try {
    const as = await shown(picked);
    if (as === picked) return { file: picked, said: '' };
    const name = /\.jpe?g$/i.test(picked.name) ? picked.name : `${picked.name.replace(/\.hei[cf]$/i, '')}.jpg`;
    const file = new File([as], name, { type: 'image/jpeg', lastModified: picked.lastModified });
    return { file, said: `${picked.name} is a HEIC photo, which browsers can't show, so it was saved as a JPEG (${name}).` };
  } catch {
    // Only a HEIC gets this far and fails (the converter couldn't be fetched, or the photo is damaged).
    return { file: picked, said: `${picked.name} is a HEIC photo, which browsers can't show, and it couldn't be converted just now, so it was added as it is. Check the connection and add it again.` };
  }
}
