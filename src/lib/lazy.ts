/** A part of the app fetched when first opened (IM-1): the same fetch is shared by every caller. One that fails calls
 *  `failed` (so the caller can close what was opening and say so) and is not kept, so the next try fetches again. */
export function lazy<T>(load: () => Promise<T>, failed: () => void): () => Promise<T> {
  let kept: Promise<T> | undefined;
  return () =>
    (kept ??= load().catch((e: unknown) => {
      kept = undefined;
      failed();
      throw e;
    }));
}
