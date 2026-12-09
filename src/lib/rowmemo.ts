// A row's own small results (CR-3): what was made from a row is kept with it and handed back while what it was made
// from is the same, so a key press makes one row's results again, not every row's. Plain TypeScript, no runes.

// `from` lists everything `make` reads (the row's fields it uses, and anything else: a take, a speed); `make` runs
// again only when one of them differs (compared as `Object.is` does: a list is given joined, or as itself if it is
// replaced, never changed in place).
let made = 0;
// How many row results have been made since the page opened, by every perRow (the speed guard, CR-9).
export const rowsMade = (): number => made;

export function perRow<R extends object, A extends unknown[], T>(make: (row: R, ...more: A) => T, from: (row: R, ...more: A) => unknown[]): (row: R, ...more: A) => T {
  const kept = new WeakMap<object, { from: unknown[]; value: T }>();
  return (row, ...more) => {
    const now = from(row, ...more);
    const last = kept.get(row);
    if (last && last.from.length === now.length && last.from.every((v, i) => Object.is(v, now[i]))) return last.value;
    made++;
    const value = make(row, ...more);
    kept.set(row, { from: now, value });
    return value;
  };
}
