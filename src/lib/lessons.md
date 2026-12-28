# `src/lib/lessons.ts` (and `lessons.svelte.ts`)

A comment saved as a lesson (WL-1, Kiva 2026-12-11; docs/wiki.md#lessons): one wiki page per lesson in
`wiki/Lessons/`, titled by the one-line lesson typed when saving, holding the row as shown, the comment, its replies
and how it ended, with the same facts as one-line front matter for a program to read later (WL-2, an assistant that
gives feedback from them). `lessons.svelte.ts` is the cards' side: which comments are saved (`readLessons`) and each
card's `LessonKit` (what it carries, Save, Open).

- **Used by:** `screens/CommentCard.svelte` (the bookmark), `LessonSave.svelte` (the window), `Comments.svelte`
  and `ReviewComments.svelte` (make the kits). **Tests:** `tests/unit/lessons.test.ts`, `tests/e2e/lessons.spec.ts`.

## Rules and pitfalls

- What `lessonPage` writes is read back by `readLesson` (lib/lessonread.ts, WL-3) for the page's look: change both together.
- A lesson is written once as a new page, never over another (`keyFor` with the folder's names); after that it is an
  ordinary wiki page anyone may edit. The front matter's `comment:` is how a card knows it is saved: editing that line
  away makes the bookmark plain again.
- The row goes through `shown` (lib/shown.md): citations out, formatting kept. Front matter values are one line each.
- Which comments are saved is read when a comments list opens (Write's Comments tab, Review), not on the session's
  clock: a lesson someone else saves shows on this computer the next time the list opens. Each read makes the list
  what the folder holds (a page deleted turns its bookmark plain), except a lesson saved here since the read began
  (`written`): clearing after the read lost it, and a second Save wrote a `-2` page (the fresh-eyes review).
- Only each page's first 4 KB is read to find its `comment:` line; every front matter value goes through `line()`
  (a name with a line break and `---` would end it early). Dates are this computer's day, not UTC's.
- Open the lesson works only where a Wiki can answer (`wikiNav.here`, Write); in Review the bookmark only says it is
  saved.
- `savedLessons` also hands back each page's start (`heads`) for the pre-screen (WL-2a, lib/prescreen.md), kept in
  lessons.svelte.ts's `heads`: one read of the folder serves the bookmarks and the matches.
- Kept free of `.svelte.ts` imports (lessons.ts) so the unit tests can load it.
- A lesson saved while its comment was open or on hold (`outcome: open`) fills in "How it ended" by itself (CM-6,
  the user's pick A): `endLessons` runs with each comments list's threads, and once one ends it waits 6 s (past the
  card's Undo), looks again, and `ended` rewrites only the outcome lines of the front matter and the "How it ended"
  section; whatever else someone wrote on the page stays. Whichever computer's list sees it first writes it; two at
  once write the same words. A page open in the wiki's editor at that moment may write over it with its own copy.
