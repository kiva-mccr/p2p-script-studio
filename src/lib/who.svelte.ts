// Who everyone is now (ME-1): the folder's people with their own colour and the names they had before, kept for the
// screens (a person's dot, Settings › You) and handed to lib/renamed.ts, which shows every record under the name its
// writer has today. Read from `.studio/people/` (lib/people.ts) when a folder opens; the last read is kept in this
// browser, so the names are right from the first record read on the next visit.

import { luminance, markLine } from './markcolours';
import { isPicture, listPeople, savePerson, type Person } from './people';
import { cleanName, keep, recall } from './remember';
import { nowNamed, setRenamed, wasMet } from './renamed';

/** The set colours, in order: a person's `colour` "1" to "8" (tokens.css `--person-1` …). */
export const COLOURS = ['Blue', 'Green', 'Plum', 'Rust', 'Teal', 'Violet', 'Raspberry', 'Slate'];
const KEPT = 'people-now:'; // then the folder's name: another folder's people are other people
const key = (name: string) => name.trim().toLowerCase();
type Known = Pick<Person, 'name' | 'colour' | 'was' | 'picture'>;

function kept(folder: string): Known[] {
  try {
    const found = JSON.parse(recall(KEPT + folder) || '[]');
    return Array.isArray(found) ? found.filter((p) => p && typeof p.name === 'string') : [];
  } catch {
    return [];
  }
}

// The colour a person has before they pick one: always the same for a name, so the team is told apart from day one.
function fromName(name: string): string {
  let sum = 0;
  for (const letter of key(name)) sum = (sum * 31 + letter.codePointAt(0)!) % 9973;
  return String((sum % COLOURS.length) + 1);
}

/** How a colour is drawn: the dot's fill and the letter's colour on it. */
export function drawn(colour: string): { fill: string; ink: string } {
  if (!colour.startsWith('#')) return { fill: `var(--person-${colour})`, ink: 'var(--on-dark)' };
  return { fill: colour, ink: luminance(colour) > 0.4 ? 'var(--ink)' : 'var(--on-dark)' };
}

class Who {
  people = $state<Known[]>([]);
  me = $state(''); // your name in the folder that is open
  example = $state(false); // the example: its people are never kept as the team's
  read = $state(false); // the open folder's people have been read (until then, the last visit's)
  renamedTo = $state(''); // Settings › You changed your name: the App keeps it and loads the page again
  #root: FileSystemDirectoryHandle | null = null;

  /** The folder that is open, and who you are in it. */
  sit(root: FileSystemDirectoryHandle | null, me: string, example: boolean): void {
    this.me = me;
    if (root === this.#root) return;
    this.#root = root;
    this.example = example;
    this.read = false;
    this.#take(example || !root ? [] : kept(root.name));
    void this.refresh();
  }

  /** Reads the folder's people again. A folder that can't be read now leaves what is known. */
  async refresh(): Promise<void> {
    const root = this.#root;
    if (!root) return;
    const people = await listPeople(root).catch(() => null);
    if (!people || root !== this.#root) return;
    this.#take(people);
    if (!this.example) keep(KEPT + root.name, JSON.stringify(people.filter((p) => p.colour || p.was).map(({ name, colour, was }) => ({ name, colour, was }))));
    this.read = true;
  }

  #take(people: Known[]) {
    this.people = people;
    setRenamed(people);
  }

  /** The colour of the person a record names: their pick, or the one their name gives. */
  colour(name: string): string {
    const now = nowNamed(name);
    return this.people.find((p) => key(p.name) === key(now))?.colour || fromName(now);
  }

  /** The colour the person a record names picked themselves, or '' (no pick: their comments stay yellow, ME-2). */
  pick(name: string): string {
    const now = nowNamed(name);
    return this.people.find((p) => key(p.name) === key(now))?.colour ?? '';
  }

  /** The line on the left of a quote from the person a record names: their colour, or '' for the yellow (ME-2). */
  line(name: string): string {
    return markLine(this.pick(name));
  }

  /** The picture of the person a record names (a data: address), or '' for their letter. Never kept in the browser:
   * it shows once the folder's people are read. */
  picture(name: string): string {
    const now = nowNamed(name);
    return this.people.find((p) => key(p.name) === key(now))?.picture ?? '';
  }

  /** Why a name can't be yours, in words for the page; '' when it can. */
  refused(typed: string): string {
    const name = cleanName(typed);
    if (!name) return 'Type your name first.';
    const other = this.people.find((p) => key(p.name) !== key(this.me) && [p.name, ...(p.was ?? [])].some((n) => key(n) === key(name)));
    if (other) return `${other.name} is already someone in this folder${key(other.name) === key(name) ? '' : ` (${name} was their name before)`}. Pick another name.`;
    // Someone with no file among the people who wrote in a script read this visit (a comment, a save, the list's counts).
    const mine = this.people.find((p) => key(p.name) === key(nowNamed(this.me)));
    const own = [this.me, ...(mine ? [mine.name, ...(mine.was ?? [])] : [])].some((n) => key(n) === key(name));
    return !own && wasMet(name) ? `Someone called ${name} has written in this folder's scripts. Pick another name.` : '';
  }

  /** Your colour, your picture ('' takes it away) or your name, changed: one new file about you in the folder's people (you are added if you weren't
   * there). A new name keeps the earlier one in `was`, so what you wrote under it stays yours. */
  async change(to: { name?: string; colour?: string; picture?: string }): Promise<void> {
    const root = this.#root;
    if (!root) return;
    // You, by the name you have now: a tab still open under an earlier name changes the same person, never a new one.
    const people = await listPeople(root);
    setRenamed(people);
    const had = people.find((p) => key(p.name) === key(nowNamed(this.me)));
    const name = cleanName(to.name ?? had?.name ?? this.me);
    const was = [...new Set([...(had?.was ?? []), ...(had ? [had.name] : []), this.me])].filter((n) => n !== name);
    const colour = to.colour && /^(?:[1-8]|#[0-9a-f]{6})$/i.test(to.colour) ? to.colour : had?.colour;
    const picture = to.picture === '' ? undefined : isPicture(to.picture) ? to.picture : had?.picture;
    // A picture of your own takes a helper's place for good (lib/people.md); a rename keeps whoever added it.
    const pictureBy = to.picture === undefined ? had?.pictureBy : undefined;
    await savePerson(root, { ...(had ?? { role: '', email: '', linkedin: '' }), name, colour, was, picture, pictureBy }, name, new Date(), false, true);
    await this.refresh();
    if (name !== this.me) this.renamedTo = name;
  }
}

export const who = new Who();
