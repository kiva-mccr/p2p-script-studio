// A person's picture (ME-1b): any photo they choose, cut to a square and shrunk in the browser to a small JPEG, kept
// as a data: address in their file among the folder's people (lib/people.ts). The photo itself never leaves the
// computer it was chosen on.

/** The part of the photo to keep, in the photo's own pixels. */
export type Area = { x: number; y: number; width: number; height: number };
const SIDE = 128; // the largest dot is 56 px, on a screen with two pixels to the point

// The photo's middle square: what is kept until the person places it.
const middle = (width: number, height: number): Area => {
  const side = Math.min(width, height);
  return { x: (width - side) / 2, y: (height - side) / 2, width: side, height: side };
};

/** The picture to keep: this part of the photo (its middle square if none is given), 128 px square. Throws when the
 * browser can't read the file as a picture (a phone's HEIC, a document). */
export async function portrait(photo: Blob, area?: Area): Promise<string> {
  const bitmap = await createImageBitmap(photo); // turned the way the camera held it, as an <img> shows it
  const from = area ?? middle(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#ffffff'; // a see-through PNG on white: a JPEG has no see-through
  pen.fillRect(0, 0, SIDE, SIDE);
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(bitmap, from.x, from.y, from.width, from.height, 0, 0, SIDE, SIDE);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
