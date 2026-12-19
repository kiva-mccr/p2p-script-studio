// A person's picture (ME-1b): any photo they choose, cut to a square and shrunk in the browser to a small JPEG, kept
// as a data: address in their file among the folder's people (lib/people.ts). The photo itself never leaves the
// computer it was chosen on.

import { shown } from './usable';

/** The part of the photo to keep, in the photo's own pixels. */
export type Area = { x: number; y: number; width: number; height: number };
const SIDE = 128; // the largest dot is 56 px, on a screen with two pixels to the point

// The photo's middle square: what is kept until the person places it.
const middle = (width: number, height: number): Area => {
  const side = Math.min(width, height);
  return { x: (width - side) / 2, y: (height - side) / 2, width: side, height: side };
};

/** Why a chosen file gave no picture: `heic` (a phone's HEIC that couldn't be converted), `gone` (the file couldn't
 * be read: on a phone, still syncing, moved), or `not` (not a picture the browser knows). */
class Unread extends Error {
  constructor(readonly why: 'heic' | 'gone' | 'not') {
    super(why);
  }
}

// What a file chooser for a photo shows: the kinds of picture this browser opens (the user, 2026-12-13: "when
// uploading only display what it can deal with"), and an iPhone's HEIC, which is converted. What a file is comes from
// what is inside it, so one with another ending still works.
export const PHOTO_KINDS = '.jpg,.jpeg,.jfif,.png,.webp,.gif,.bmp,.avif,.heic,.heif';
const WHY = {
  heic: "That HEIC photo (an iPhone's own format) couldn't be converted. Export or share it as a JPEG and choose that.",
  gone: "That file couldn't be opened. If it is on a phone or still syncing, copy it to this computer first, then choose it again.",
  not: "That file couldn't be read as a picture.",
};
/** Why a chosen photo gave no picture, in words for the page. */
export const unreadWords = (error: unknown): string => WHY[error instanceof Unread ? error.why : 'not'];

const LONGEST = 1600; // the working copy's longer side: plenty to place a 128 px square from

// The photo as the browser draws it, turned the way the camera held it. Its bytes are read once; what it is comes
// from what is inside, never its name, and an iPhone's HEIC is converted first (lib/usable.ts, as for every file
// that comes into the folder).
async function drawn(photo: Blob): Promise<{ picture: CanvasImageSource; width: number; height: number; done: () => void }> {
  const bytes = await photo.arrayBuffer().catch(() => null); // a phone's or a syncing folder's file can refuse
  if (!bytes) throw new Unread('gone');
  const file = await shown(new Blob([bytes])).catch(() => {
    throw new Unread('heic');
  });
  try {
    const bitmap = await createImageBitmap(file);
    return { picture: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
  } catch {
    // An `<img>` opens a few files `createImageBitmap` refuses.
    const address = URL.createObjectURL(file);
    const img = new Image();
    img.src = address;
    try {
      await img.decode();
    } catch {
      URL.revokeObjectURL(address);
      throw new Unread('not');
    }
    return { picture: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(address) };
  }
}

/** The chosen photo, read once and kept in memory as a smaller upright JPEG (1,600 px at most): what is placed and
 * cut from. The file itself is never read again: a phone's or a syncing folder's file can stop answering, and a
 * 50-megapixel photo is decoded only this once. Throws `Unread` when it gives no picture. */
export async function working(file: Blob): Promise<Blob> {
  const { picture, width, height, done } = await drawn(file);
  const scale = Math.min(1, LONGEST / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#ffffff'; // a see-through PNG on white: a JPEG has no see-through
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  done();
  const copy = await new Promise<Blob | null>((made) => canvas.toBlob(made, 'image/jpeg', 0.92));
  if (!copy) throw new Unread('not');
  return copy;
}

/** The picture to keep: this part of the working copy (its middle square if none is given), 128 px square. */
export async function portrait(photo: Blob, area?: Area): Promise<string> {
  const bitmap = await createImageBitmap(photo);
  const from = area ?? middle(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const pen = canvas.getContext('2d')!;
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(bitmap, from.x, from.y, from.width, from.height, 0, 0, SIDE, SIDE);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
