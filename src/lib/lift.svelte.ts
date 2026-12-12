import { getContext, setContext } from 'svelte';

// What is being carried (AR-7c, screens/Lift.md): a file lifted from a row's Images & files, and the row it is over,
// so every other row's cell can show that it would take it (the `grip` helper) and the one under it can say so.
// slot: carried over its own row, where in that row's list it would land (0 before the first file, files.length
// after the last), set by FilesCell from the pointer; null anywhere else. Write moves the file there (2026-12-11).
export const lift = $state<{ file: { row: string; line: string; i: number } | null; over: string | null; slot: number | null }>({ file: null, over: null, slot: null });

/** Where a file at `from` goes when put down at `slot` (a gap between files): its new index, or null when it stays. */
export function slotTo(from: number, slot: number): number | null {
  if (slot === from || slot === from + 1) return null;
  return slot > from ? slot - 1 : slot;
}

/** How long a press must rest before it lifts a thing (the user's pick 2C: a ring fills meanwhile), in ms. */
export const HOLD = 450;
/** How far the pointer may stray, in px, while the ring fills; further, and it was not a hold. */
export const SLACK = 6;

/** Where `from` lands when dropped on `to` in a list: the list with that one item moved, or null when nothing moves. */
export function moved<T>(list: readonly T[], from: number, to: number): T[] | null {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return null;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** The carrying library (lib/carrylib.ts), fetched when first asked for and never at the start (AR-7e). */
export type Lib = typeof import('./carrylib');
let loading: Promise<Lib> | null = null;
/** Fetches the library once; a fetch that failed (a tab left open across a deploy) is asked for again next time (the browser may keep the failure). */
export const loadLib = (): Promise<Lib> => (loading ??= import('./carrylib').catch((e: unknown) => ((loading = null), Promise.reject(e))));

/** What a Lift hands to the things inside it once the library is here: the library and the Lift's manager. */
export type Carrier = { lib: Lib; manager: InstanceType<Lib['DragDropManager']> };
/** What a thing inside a Lift reads: `now` is null until the library is here, and the things made then. */
export type Hands = { readonly now: Carrier | null };
const HANDS = Symbol('lift');
/** Called by Lift as it is made. */
export const giveHands = (hands: Hands) => setContext(HANDS, hands);
/** A thing's Lift, or undefined outside every Lift (a file in Review: nothing to carry it to). */
export const handsOf = (): Hands | undefined => getContext<Hands>(HANDS);
