// Work that must not overlap, done one after another in the order asked: a file written whole (settings.json,
// citations.json) by two writes at once can end up with the older one, since either may finish last.

/** A queue: `queue(work)` starts `work` once everything asked before it has finished, failed or not. */
export function inTurn(): <T>(work: () => Promise<T>) => Promise<T> {
  let last: Promise<unknown> = Promise.resolve();
  return <T>(work: () => Promise<T>) => {
    const mine = last.then(work);
    last = mine.catch(() => {});
    return mine;
  };
}
