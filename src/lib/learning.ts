// Learning mode's sums (HP-6, the user's numbers, mock-up https://claude.ai/artifact/XFjWtZgDVsENXSiC67uNfm): a
// helper's sign fades once its gesture has been used USES times, and returns when the gesture then goes unused for
// UNUSED days. Pure: what is kept (`learning`, in this browser only) is read and written by lib/helpers.svelte.ts.
// Days are whole days since 1970 (UTC). See learning.md.

export const USES = 3;
export const UNUSED = 60; // days: about two months
// The welcome's return (HP-7): after AWAY_NEW days away for someone in their first WEEK of use, AWAY_WEEKS days after
// a few weeks of use, and never once they have used the app for months (MONTHS days or more).
const WEEK = 7;
const MONTHS = 60;
const AWAY_NEW = 7;
const AWAY_WEEKS = 30;

export type Learnt = {
  first?: number; // the day the app was first opened
  last?: number; // the day it was last opened
  uses: Record<string, [times: number, day: number]>; // by helper: how often its gesture was used, and when last
};

export const dayOf = (ms: number) => Math.floor(ms / 864e5);

/** What was kept, or a fresh start when nothing was or it can't be read. */
export function learnt(text: string): Learnt {
  try {
    const kept = JSON.parse(text) as Partial<Learnt> | null;
    if (kept && typeof kept === 'object') return { first: kept.first, last: kept.last, uses: { ...kept.uses } };
  } catch {
    // Not JSON: start again.
  }
  return { uses: {} };
}

/** The app opens: the day is noted, and a gesture unused for UNUSED days is forgotten, so its sign is back and
 * fades only once the gesture has been used USES times again. */
export function opened(was: Learnt, today: number): Learnt {
  const uses = Object.fromEntries(Object.entries(was.uses).filter(([, [, day]]) => today - day < UNUSED));
  return { first: was.first ?? today, last: today, uses };
}

/** The helpers whose sign has faded: the gesture is known. */
export const faded = (now: Learnt): string[] => Object.keys(now.uses).filter((id) => now.uses[id][0] >= USES);

/** A helper's gesture was used. Null when there is nothing new to keep (the count is full and the day the same). */
export function used(was: Learnt, id: string, today: number): Learnt | null {
  const [times, day] = was.uses[id] ?? [0, -1];
  if (times >= USES && day === today) return null;
  return { ...was, uses: { ...was.uses, [id]: [Math.min(USES, times + 1), today] } };
}

/** Whether the welcome comes back, asked before this open is noted: a long break for someone still new. */
export function welcomeBack(was: Learnt, today: number): boolean {
  if (was.first === undefined || was.last === undefined) return false;
  const usedFor = was.last - was.first;
  const away = today - was.last;
  return usedFor < WEEK ? away >= AWAY_NEW : usedFor < MONTHS && away >= AWAY_WEEKS;
}
