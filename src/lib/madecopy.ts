// Small copies of pictures no browser shows itself, beside a TIFF (AS-38c, Kiva's pick 2026-12-21: "your six plus the
// cheap ones"): an iPhone's HEIC or HEIF, made a JPEG by heic-to (as lib/usable.ts does for a file coming in), and a
// Photoshop file's flattened picture, read by ag-psd (MIT) without its layers. Fetched only when such a file is shown.

import { shown } from './usable';
import { canvasBlob, fits, shrink } from './thumbs';

/** A small copy of a HEIC or Photoshop picture (`name` says which). Throws when it can't be read. */
export async function madeCopy(file: File, name: string): Promise<Blob> {
  return /\.psd$/i.test(name) ? psdPicture(file) : heicPicture(file);
}

async function heicPicture(file: File): Promise<Blob> {
  const jpeg = await shown(file);
  const bitmap = await createImageBitmap(jpeg);
  try {
    return fits(bitmap.width, bitmap.height) ? jpeg : await shrink(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

// The flattened picture Photoshop saves beside the layers ("Maximize compatibility", on by default); else the small
// thumbnail it keeps in the file. Layers are never read.
async function psdPicture(file: File): Promise<Blob> {
  const { readPsd } = await import('ag-psd');
  const psd = readPsd(await file.arrayBuffer(), { skipLayerImageData: true });
  const canvas = psd.canvas ?? psd.imageResources?.thumbnail;
  if (!canvas) throw new Error('No picture in this Photoshop file');
  return fits(canvas.width, canvas.height) ? canvasBlob(canvas) : shrink(canvas, canvas.width, canvas.height);
}
