// What in a script waits for you (RV-14), for the "For me" filter on the script list: your review, answered
// comments, a script of yours sent back, and missing shots given to you to find or film (#211). Worked out from the script's History and comment files, so it is the
// same on every computer; nothing is stored per person.

import { isOpen, threads, type Field, type Note } from './comments';
import { holdEnds, isSend, isShelf, type Version } from './history';
import { metName, nowNamed } from './renamed';

// `finds` is missing in counts kept before #211. `branch`: a branch (HI-4c) someone else sent for review, waiting
// for yours (the one out for review, HI-4d); its id and name.
// `said` (CM-5): the newest word in each of `replies`, newest first, for the list's "Replies to you"; missing in counts
// kept before it.
export type ForMe = { review: boolean; replies: number; back: boolean; finds?: number; branch?: InReview; said?: Said[] };
// A reply waiting for you: the comment's id, the newest note's (`key`, once opened it leaves the list), who wrote it,
// its first words, when, and where (the row's number, 0 for a row since deleted, and its column).
export type Said = { id: string; key: string; who: string; text: string; when: string; row: number; field: Field };
const SAID_LENGTH = 140;
type InReview = { id: string; name: string };
// The branch out for review (not script.md), open, with who sent it: as the script list reads it.
export type BranchOut = InReview & { who: string };
const NONE: ForMe = { review: false, replies: 0, back: false, finds: 0, said: [] };

const same = (a: string, b: string) => nameKey(a) === nameKey(b);

// `versions` oldest first, `notes` as listScripts and listNotes give them; `finds` as findsBy (lib/assets.ts) gives it;
// `order` the rows' ids, for where a reply is.
export function forMe(me: string, status: string, versions: Version[], notes: Note[], finds: Record<string, number> = {}, out: BranchOut | null = null, order: string[] = []): ForMe {
  if (!me.trim()) return { ...NONE };
  return forWho((who) => same(who, me), status, versions, notes, finds[nameKey(me)] ?? 0, out, order);
}

// For me for everyone at once (PF-12, the shared summary): `by` holds each name it differs for (trimmed, lower
// case), `anyone` holds the rest. Same answers as forMe.
export type ForAll = { by: Record<string, ForMe>; anyone: ForMe };
const nameKey = (name: string) => name.trim().toLowerCase();

export function forAll(status: string, versions: Version[], notes: Note[], finds: Record<string, number> = {}, out: BranchOut | null = null, order: string[] = []): ForAll {
  const anyone = forWho(() => false, status, versions, notes, 0, out, order);
  const by: Record<string, ForMe> = {};
  for (const name of new Set([...[...versions, ...notes, ...(out ? [out] : [])].map((x) => nameKey(x.who)), ...Object.keys(finds)])) {
    if (!name) continue;
    const f = forWho((who) => nameKey(who) === name, status, versions, notes, finds[name] ?? 0, out, order);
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

function forWho(isMe: (who: string) => boolean, status: string, versions: Version[], notes: Note[], finds: number, out: BranchOut | null, order: string[]): ForMe {
  const reviews = versions.filter((v) => v.kind === 'review');
  const newest = reviews.findLast((v) => !isShelf(v)); // past Archive and Unarchive (AP-80)
  const send = reviews.findLast(isSend);
  // In review and someone else sent it (no reviewers are assigned). With no send in History, nobody is known to
  // have sent it, so it waits for everyone.
  const review = status === 'in review' && !(send && isMe(send.who));
  // A draft whose newest review change is a send back, of a send that was yours.
  const back = status === 'draft' && !!newest?.note.startsWith('Sent back') && !!send && isMe(send.who);
  // Open comments you wrote in where the newest word is someone else's (not those on hold, RV-19).
  const waits = threads(notes, false, holdEnds(versions)).filter((t) => {
    if (!isOpen(t)) return false;
    const said = [t.comment, ...t.replies];
    return said.some((n) => isMe(n.who)) && !isMe(said.at(-1)!.who);
  });
  const said = waits.map((t): Said => {
    const last = t.replies.at(-1) ?? t.comment;
    const text = (last.text ?? '').replace(/\s+/g, ' ').trim();
    return { id: t.comment.id, key: last.id, who: last.who, text: text.length > SAID_LENGTH ? `${text.slice(0, SAID_LENGTH - 1)}…` : text,
      when: last.when, row: order.indexOf(t.comment.row ?? '') + 1, field: t.comment.field ?? 'dialogue' };
  }).sort((a, b) => b.when.localeCompare(a.when));
  // A branch someone else sent for review waits for everyone else, like script.md's own review.
  const branch = out && !isMe(out.who) ? { id: out.id, name: out.name } : undefined;
  return { review, replies: waits.length, back, finds, said, ...(branch ? { branch } : {}) };
}

export const waiting = (f: ForMe | undefined) => !!f && (f.review || !!f.branch || f.back || f.replies > 0 || (f.finds ?? 0) > 0);
