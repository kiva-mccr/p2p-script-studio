// What in a script waits for you (RV-14), for the "For me" filter on the script list: your review, answered
// comments, a script of yours sent back, and missing shots given to you to find or film (#211). Worked out from the script's History and comment files, so it is the
// same on every computer; nothing is stored per person.

import { threads, type Note } from './comments';
import { holdEnds, isSend, type Version } from './history';
import { metName, nowNamed } from './renamed';

// `finds` is missing in counts kept before #211. `branch`: a branch (HI-4c) someone else sent for review, waiting
// for yours (the one out for review, HI-4d); its id and name.
export type ForMe = { review: boolean; replies: number; back: boolean; finds?: number; branch?: InReview };
type InReview = { id: string; name: string };
// The branch out for review (not script.md), open, with who sent it: as the script list reads it.
export type BranchOut = InReview & { who: string };
const NONE: ForMe = { review: false, replies: 0, back: false, finds: 0 };

const same = (a: string, b: string) => nameKey(a) === nameKey(b);

// `versions` oldest first, `notes` as listScripts and listNotes give them; `finds` as findsBy (lib/assets.ts) gives it.
export function forMe(me: string, status: string, versions: Version[], notes: Note[], finds: Record<string, number> = {}, out: BranchOut | null = null): ForMe {
  if (!me.trim()) return { ...NONE };
  return forWho((who) => same(who, me), status, versions, notes, finds[nameKey(me)] ?? 0, out);
}

// For me for everyone at once (PF-12, the shared summary): `by` holds each name it differs for (trimmed, lower
// case), `anyone` holds the rest. Same answers as forMe.
export type ForAll = { by: Record<string, ForMe>; anyone: ForMe };
const nameKey = (name: string) => name.trim().toLowerCase();

export function forAll(status: string, versions: Version[], notes: Note[], finds: Record<string, number> = {}, out: BranchOut | null = null): ForAll {
  const anyone = forWho(() => false, status, versions, notes, 0, out);
  const by: Record<string, ForMe> = {};
  for (const name of new Set([...[...versions, ...notes, ...(out ? [out] : [])].map((x) => nameKey(x.who)), ...Object.keys(finds)])) {
    if (!name) continue;
    const f = forWho((who) => nameKey(who) === name, status, versions, notes, finds[name] ?? 0, out);
    if (f.review !== anyone.review || f.replies !== anyone.replies || f.back !== anyone.back || !f.branch !== !anyone.branch || f.finds) by[name] = f;
  }
  return { by, anyone };
}

export function pick(all: ForAll, me: string): ForMe {
  if (!me.trim()) return { ...NONE };
  // A summary another computer left before you changed your name (ME-1) still files you under the earlier one.
  for (const name of Object.keys(all.by)) metName(name); // everyone who wrote in this script: nobody else takes their name
  const was = Object.keys(all.by).find((name) => nameKey(nowNamed(name)) === nameKey(me));
  return all.by[nameKey(me)] ?? (was ? all.by[was] : all.anyone);
}

function forWho(isMe: (who: string) => boolean, status: string, versions: Version[], notes: Note[], finds: number, out: BranchOut | null): ForMe {
  const reviews = versions.filter((v) => v.kind === 'review');
  const newest = reviews.at(-1);
  const send = reviews.findLast(isSend);
  // In review and someone else sent it (no reviewers are assigned). With no send in History, nobody is known to
  // have sent it, so it waits for everyone.
  const review = status === 'in review' && !(send && isMe(send.who));
  // A draft whose newest review change is a send back, of a send that was yours.
  const back = status === 'draft' && !!newest?.note.startsWith('Sent back') && !!send && isMe(send.who);
  // Open comments you wrote in where the newest word is someone else's (not those on hold, RV-19).
  const replies = threads(notes, false, holdEnds(versions)).filter((t) => {
    if (t.resolved || t.held) return false;
    const said = [t.comment, ...t.replies];
    return said.some((n) => isMe(n.who)) && !isMe(said.at(-1)!.who);
  }).length;
  // A branch someone else sent for review waits for everyone else, like script.md's own review.
  const branch = out && !isMe(out.who) ? { id: out.id, name: out.name } : undefined;
  return { review, replies, back, finds, ...(branch ? { branch } : {}) };
}

export const waiting = (f: ForMe | undefined) => !!f && (f.review || !!f.branch || f.back || f.replies > 0 || (f.finds ?? 0) > 0);
