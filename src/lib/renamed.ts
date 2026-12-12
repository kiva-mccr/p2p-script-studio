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

const copies = new WeakMap<object, { round: number; as: object }>();

/** A record with its people's names as they are now: the same object when nobody in it was renamed, else one copy,
 * the same one each time (screens key and remember by object). The record read from the folder is never changed. */
export function asNow<T extends object>(record: T, ...fields: (keyof T)[]): T {
  if (!now.size) return record;
  const had = copies.get(record);
  if (had?.round === round) return had.as as T;
  let as = record;
  for (const field of fields) {
    const value = record[field];
    if (typeof value !== 'string') continue;
    const named = nowNames(value);
    if (named !== value) as = { ...as, [field]: named };
  }
  copies.set(record, { round, as });
  return as;
}
