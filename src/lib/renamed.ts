// A person's earlier names (ME-1): every record keeps the name its writer had that day ("who": "Sam"), and no file is
// ever rewritten, so a rename is one note in the folder's people (`was`, lib/people.ts) and the records are shown
// under the name the person has now. Plain values only: the readers of comments and History use this, workers too.

type Named = { name: string; was?: string[] };

const key = (name: string) => name.trim().toLowerCase();
let now = new Map<string, string>(); // an earlier name's key → the name today
let round = 0; // goes up with each new table, so a copy made under an older one is made again

/** The folder's people as they are now. A name someone has today is never taken for another person's earlier one. */
export function setRenamed(people: Named[]): void {
  const today = new Map(people.map((p) => [key(p.name), p]));
  const next = new Map<string, string>();
  // Their own name in other letters ("sam" to "Sam") counts too: records are matched letter for letter.
  for (const p of people) for (const was of p.was ?? []) if ((today.get(key(was)) ?? p) === p) next.set(key(was), p.name);
  if (next.size === now.size && [...next].every(([k, v]) => now.get(k) === v)) return;
  now = next;
  round++;
}

/** The name this person has now; a name nobody changed comes back as it is. */
export const nowNamed = (name: string): string => now.get(key(name)) ?? name;

/** A version's authors ("Sam and Ana"), each by their name now. */
const nowNames = (who: string): string => (now.size ? who.split(' and ').map(nowNamed).join(' and ') : who);

// Every name met in a record or a summary this visit (lower case): people who wrote in the folder's scripts, with or
// without a file among the people. Settings › You refuses them as a new name (lib/who.svelte.ts).
const met = new Set<string>();
/** A name someone wrote under: kept so nobody else can take it. */
export const metName = (name: string): void => void (name.trim() && met.add(key(name)));
/** Whether this name wrote something read this visit. */
export const wasMet = (name: string): boolean => met.has(key(name));

const copies = new WeakMap<object, { round: number; as: object }>();

/** `shown(record)` once per record and table: the same answer each time until the people change (screens key and
 * remember by object). For a record with names deeper than its own fields. */
export function once<T extends object>(record: T, shown: (record: T) => T): T {
  const had = copies.get(record);
  if (had?.round === round) return had.as as T;
  const as = shown(record);
  copies.set(record, { round, as });
  return as;
}

/** A record with its people's names as they are now: the same object when nobody in it was renamed, else one copy,
 * the same one each time (screens key and remember by object). The record read from the folder is never changed. */
export function asNow<T extends object>(record: T, ...fields: (keyof T)[]): T {
  return once(record, () => named(record, fields));
}

/** As `asNow`, never remembered: for a part of a record (a version's notes) inside a `once`. */
export function named<T extends object>(record: T, fields: (keyof T)[]): T {
  let as = record;
  for (const field of fields) {
    const value = record[field];
    if (typeof value !== 'string') continue;
    for (const one of value.split(' and ')) metName(one);
    const today = nowNames(value);
    if (today !== value) as = { ...as, [field]: today };
  }
  return as;
}
