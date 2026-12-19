// Credits and contacts (AP-31, board 50). The people who work on the scripts are kept once for the whole folder, in
// .studio/people/ at the top of the picked folder: one file per change, written once and never edited (OneDrive
// sync); the newest about a person counts. A script's credits are a `credits:` line in its front matter: who, and a
// short blurb on what they did on it. See docs/studio-folder.md and docs/script-format.md.

import { scriptFronts, type ScriptFront } from './folder';
import { frontValue, setFrontValue } from './script';
import { randomId } from './files';
import { shelf } from './records';

// `colour` (ME-1): the person's own pick for their dot, a set colour's number ("1" to "8", lib/who.svelte.ts) or
// any colour ("#2a5bd7"); '' until they pick. `was`: the names they had before, oldest first (lib/renamed.md).
// `picture`: their small square picture, as a data: address (lib/portrait.ts). `pictureBy`: who added it for them from
// Credits, a helper; none when the picture is the person's own (Settings › You), which no helper replaces.
export type Person = { id: string; name: string; role: string; email: string; linkedin: string; colour?: string; was?: string[]; picture?: string; pictureBy?: string };
// One credit on a script. `name` is kept too, so the script reads on its own (exports, a text editor). `as` (#221):
// the short name they speak rows under in this script ("Ana"), or left out for someone who doesn't speak.
export type Credit = { id: string; name: string; role: string; as?: string };
type Entry = Person & { v: 1; who: string; when: string; removed?: boolean };

// Everyone in the folder, by name. Files that can't be read (half-synced) are skipped.
export async function listPeople(root: FileSystemDirectoryHandle): Promise<Person[]> {
  // Files that can't be read whole yet are skipped: the shared folder may still be bringing them in.
  const entries = (await shelved.readAll(root)).map(([, entry]) => entry);
  // By `when`, to the millisecond: file names keep only seconds, and two changes in one second sort by their random part.
  const newest = new Map<string, Entry>();
  for (const entry of entries.sort((a, b) => a.when.localeCompare(b.when))) newest.set(entry.id, entry);
  return [...newest.values()]
    .filter((e) => !e.removed)
    .map(({ id, name, role, email, linkedin, colour, was, picture, pictureBy }) => ({ id, name, role: role ?? '', email: email ?? '', linkedin: linkedin ?? '', ...extras({ colour, was, picture, pictureBy }) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Adds a person, or changes one (a new file; the newest counts). Returns the person as saved. `own`: the person's
// colour, earlier names and picture are the caller's to set (Settings › You); from anywhere else they are taken
// from the folder as it is now, their name too, so a window opened before someone renamed themselves never undoes it.
export async function savePerson(root: FileSystemDirectoryHandle, person: Omit<Person, 'id'> & { id?: string }, who: string,
  now = new Date(), removed = false, own = false): Promise<Person> {
  const theirs = !own && person.id ? (await listPeople(root).catch(() => [])).find((p) => p.id === person.id) : undefined;
  if (theirs) person = { ...person, name: theirs.name, colour: theirs.colour, was: theirs.was, picture: theirs.picture, pictureBy: theirs.pictureBy };
  const saved: Person = { id: person.id || randomId(), name: person.name.trim(), role: person.role.trim(), email: person.email.trim(),
    linkedin: person.linkedin.trim(), ...extras(person) };
  const entry: Entry = { v: 1, ...saved, who, when: now.toISOString(), ...(removed ? { removed: true } : {}) };
  await shelved.write(root, `${entry.when.replace(/\.\d+Z$/, 'Z').replace(/[-:]/g, '')}_${saved.id}_${randomId()}.json`, entry);
  return saved;
}

// A person's colour, earlier names and picture as they are kept: each only when there is one, so a person without
// them is written as before ME-1. Anything that isn't a set colour's number or a six-figure colour is dropped, and a
// picture that isn't a small JPEG, PNG or WebP as a data: address (the file is anyone's to edit, the colour goes into
// a style and the picture into an `<img>`).
const PICTURE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
/** Whether this is a picture a person can have: a data: address of at most 60,000 letters. */
export const isPicture = (picture: unknown): picture is string => typeof picture === 'string' && picture.length <= 60_000 && PICTURE.test(picture);
function extras({ colour, was, picture, pictureBy }: { colour?: unknown; was?: unknown; picture?: unknown; pictureBy?: unknown }): Pick<Person, 'colour' | 'was' | 'picture' | 'pictureBy'> {
  const names = Array.isArray(was) ? was.filter((n): n is string => typeof n === 'string' && !!n.trim()) : [];
  const helped = isPicture(picture) && typeof pictureBy === 'string' && pictureBy.trim();
  return { ...(typeof colour === 'string' && /^(?:[1-8]|#[0-9a-f]{6})$/i.test(colour) ? { colour: colour.toLowerCase() } : {}), ...(names.length ? { was: names } : {}),
    ...(isPicture(picture) ? { picture } : {}), ...(helped ? { pictureBy: pictureBy.trim() } : {}) };
}

/** Whether someone else may add or change this person's picture: they have none, or a helper added it. A picture
 * the person chose for themselves (no `pictureBy`) is theirs alone (the user, 2026-12-19: "it should only work to
 * help, not override"). */
export const canHelpPicture = (person: Pick<Person, 'picture' | 'pictureBy'>): boolean => !person.picture || !!person.pictureBy;

/** Adds, changes or ('' ) removes the picture of someone else, from Credits (your own too: then it is yours, as from Settings › You). Read afresh first: a picture the person
 * has chosen for themselves meanwhile is never replaced, and false says so. Returns the person as saved otherwise. */
export async function helpPicture(root: FileSystemDirectoryHandle, id: string, picture: string, by: string, now = new Date()): Promise<Person | false> {
  const person = (await listPeople(root)).find((p) => p.id === id);
  const own = !!person && person.name.trim().toLowerCase() === by.trim().toLowerCase(); // your own picture, set from Credits
  if (!person || (!own && !canHelpPicture(person))) return false;
  return savePerson(root, { ...person, picture: picture || undefined, pictureBy: picture && !own ? by : undefined }, by, now, false, true);
}

// Takes a person out of the folder's list (only offered once no script credits them).
export async function removePerson(root: FileSystemDirectoryHandle, person: Person, who: string, now = new Date()): Promise<void> {
  await savePerson(root, person, who, now, true);
}

// A script's credits, from its front matter. A line that can't be read gives none (and is kept as typed until changed).
export function readCredits(front: string | null): Credit[] {
  const value = frontValue(front, 'credits');
  if (!value) return [];
  try {
    const list = JSON.parse(value);
    if (!Array.isArray(list)) return [];
    return list
      .filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string')
      .map((c) => ({ id: c.id, name: c.name, role: typeof c.role === 'string' ? c.role : '',
        ...(typeof c.as === 'string' && c.as.trim() ? { as: c.as.trim() } : {}) }));
  } catch {
    return [];
  }
}

// The front matter with these credits: one line of JSON (which YAML reads too), or no line when there are none.
export function writeCredits(front: string | null, credits: Credit[]): string | null {
  if (credits.length) return setFrontValue(front, 'credits', JSON.stringify(credits.map(creditData)));
  if (front === null) return null;
  return front.split('\n').filter((line) => !line.startsWith('credits:')).join('\n');
}

// What a credit keeps in the file: `as` only when it is set, so a script with no speakers reads as before.
export const creditData = ({ id, name, role, as }: Credit): Credit => ({ id, name, role, ...(as?.trim() ? { as: as.trim() } : {}) });

// The script's speakers besides the narrator (#221): the credits with a short name, in the credits' order.
export function speakers(front: string | null): string[] {
  return [...new Set(readCredits(front).flatMap((c) => (c.as ? [c.as] : [])))];
}

// A short name for a speaker: one line, no longer than 24 characters.
export function shortName(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, 24).trim();
}

// Two saves at once (lib/merge.ts): the side that changed wins; when both did, theirs with your changes on top
// (people you added or changed, and taking out the ones you took out). Never a clash to pick.
export function mergeCredits(base: Credit[], mine: Credit[], theirs: Credit[]): Credit[] {
  const same = (a: Credit[], b: Credit[]) => JSON.stringify(a) === JSON.stringify(b);
  if (same(mine, base)) return theirs;
  if (same(theirs, base)) return mine;
  const was = new Map(base.map((c) => [c.id, c]));
  const out = theirs.filter((c) => !was.has(c.id) || mine.some((m) => m.id === c.id));
  for (const m of mine) {
    const at = out.findIndex((c) => c.id === m.id);
    const changed = !was.has(m.id) || !same([was.get(m.id)!], [m]);
    if (at < 0) out.push(m);
    else if (changed) out[at] = m;
  }
  return out;
}

// The credits that show in exports: those with a name, in the script's order.
export function shownCredits(front: string | null): Credit[] {
  return readCredits(front).filter((c) => c.name.trim());
}

// How someone can be reached, on one line: "sam@example.org · linkedin.com/in/sam".
export function contactLine(person: Pick<Person, 'email' | 'linkedin'>): string {
  return [person.email, person.linkedin].filter(Boolean).join(' · ');
}

// A LinkedIn line as a link: "linkedin.com/in/sam" or a full address.
export function linkedinUrl(text: string): string {
  const t = text.trim();
  if (!t) return '';
  return /^https?:\/\//i.test(t) ? t : `https://${t.replace(/^\/+/, '')}`;
}

// The scripts that credit each person, by person id, newest edit first: "On 3 scripts", and the list in People.
// Only each script's front matter is read (AR-10g); a script that can't be read (mid-sync) is skipped.
export type CreditedScript = Pick<ScriptFront, 'path' | 'title'>;
export async function creditedOn(root: FileSystemDirectoryHandle): Promise<Map<string, CreditedScript[]>> {
  const on = new Map<string, CreditedScript[]>();
  for (const { path, title, front } of await scriptFronts(root).catch(() => [])) {
    for (const credit of readCredits(front)) on.set(credit.id, [...(on.get(credit.id) ?? []), { path, title }]);
  }
  return on;
}

// The picked folder's `.studio/people/`: <time to the second>_<person's id>_<random>.json, indented.
const shelved = shelf<Entry>({ folder: 'people', whole: (e) => e.v === 1 && !!e.id && typeof e.name === 'string' && typeof e.when === 'string' });
