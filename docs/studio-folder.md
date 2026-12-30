# The .studio folder (SF-2)

Each script folder (see [the script format](script-format.md)) has a hidden `.studio/` folder: the script's
history, its comments, and who has it open. The app writes it; people never need to open it.

```
Episode 03 - How Photosynthesis Works/
  script.md
  assets/
  .studio/
    versions/   one file per history entry
    chapters/   older history entries packed 100 to a file (PF-13)
    comments/   one file per comment, reply, or change to one
    changes/    each person's saves: one file per save, only what changed (FX-2)
    editing/    a file for each person who has the script open, a new one every 60 s
    branches/   a record for each branch split off, and its working copy in a folder beside it (HI-4c)
    files/      files attached to comments, one folder per comment or reply
    summary/    what the script list shows, for computers new to the folder (PF-12)
    notes/      the reviewers' notes for the writer, and the writer's ticks on them (#248)
    words/      the script's own words for the spell check, one file per word added (SP-1)
    prescreen/  past lessons set aside for a row with "Doesn't apply", or said to apply, with why, and an assistant's notes resolved, one file each (WL-2a, WL-5, WL-7)
    screening/  an assistant's flags, one file per answer pasted in (WL-2f)
```

The picked folder itself has a `.studio/` too, for what every script shares (AP-31):

```
Video Scripts/
  .studio/
    people/     one file per person added, or change to one: name, usual role, email, LinkedIn, colour, earlier names, picture
    news/       a tiny note for each write in any script, so others know where to look (PF-15)
    screenpages/  the wiki pages Screen with an assistant checks against, one file per change (WL-2g)
    rulebook/     the comments each team rulebook update took in and what was picked, one file per update (WL-6, WL-10)
    layouts/    collage layouts someone saved, for everyone (step 3): one file per save or delete
```

`layouts/20261216T171500Z_k2m9qa7x_ab12cd34.json` (time, the layout's id, a random id):

```json
{ "v": 1, "id": "k2m9qa7x", "name": "Big left, two right", "cells": [{ "x": 0, "y": 0, "w": 60 }, { "x": 60, "y": 10, "w": 40 }],
  "who": "Sam", "when": "2026-12-16T17:15:00.000Z" }
```

Each cell is a place's box in percents of the frame (top left corner across and down, and its width; the height is
the same share of the frame's height). A layout is offered for collages with as many places as it has cells. The
newest file about a layout counts; `"removed": true` deletes it, and Undo writes it again with the same `id`.

`people/20261113T101500Z_ab12cd34_x9y8z7w6.json` (time, the person's id, then a random id so two changes never share a name):

```json
{ "v": 1, "id": "ab12cd34", "name": "Priya", "role": "Science reviewer", "email": "priya@example.org",
  "linkedin": "linkedin.com/in/priya", "who": "Sam", "when": "2026-11-13T10:15:00.000Z" }
```

A person who picked a colour or changed their name in Settings › You (ME-1) has two more fields, each only when set:
`"colour"`, a set colour's number (`"1"` to `"8"`) or any colour (`"#2a5bd7"`), and `"was"`, the names they had before,
oldest first (`["Sam"]`). Nothing else is rewritten for a rename: every comment, version and "… is editing" file keeps
the name its writer had that day, and the app shows them under the name the person has now. A name someone has today
is never read as another person's earlier name. A person who chose a picture has `"picture"` too: a small square
(128 pixels, a JPEG of about 5 KB) written into the file as a `data:image/jpeg;base64,…` address. The photo it was
made from is never copied anywhere. Anything else in that field (a web address, an SVG, over 60,000 letters) is ignored.
A picture added for someone else from Credits (ME-3) has `"pictureBy"`, the name of who added it. A picture without it
is the person's own (Settings › You): nobody else replaces it, and their own picture drops `pictureBy`.

The newest file about a person counts. `"removed": true` takes them out of the list (only offered once no script
credits them). A script's credits (who, and a blurb on what they did) are in its own `script.md`.

## news/: what's new (PF-15)

Whoever writes in a script (a change file, script.md, a version, a comment, a take, a file in assets/, plan.md) then
writes `news/20261115T021500123Z_k2m9qa_Episode 03.json` (time, a random id, the script's folder):

```json
{ "v": 1, "script": "Episode 03", "what": "change", "when": "2026-11-15T02:15:00.123Z" }
```

Only the name is read. An open script's 5 s check lists `news/` (and `editing/`) and looks inside the script only
when a note about it has come from someone else; the list, coming back to it or to the window, reads again only
scripts with a new note. Every 2 minutes both look at everything as before, since a change made outside the app
(Notepad, Explorer) leaves no note, and remove notes over an hour old. "… is editing" files leave no note. When it
looks inside, the open script lists `voice/` at most every 30 s, so another person's new take can show that late.

## summary/: the list's summary (PF-12)

When a computer's script list reads a script the slow way (its History and comments), it then writes
`summary/20261115T081500123Z_k2m9qa.json` (time, a random id):

```json
{ "v": 1, "print": "<sha256 of the fingerprint>", "head": { "title": "…", "status": "in review", "edited": 1763190000000,
  "who": "Sam" }, "counts": { "missing": 0, "flagged": 1, "takeSeconds": 42, "words": 120, "voice": [11, -9, 0, 14],
  "dirs": ["assets"], "lines": 1 },
  "forAll": { "by": { "ana": { "review": false, "replies": 1, "back": false } },
              "anyone": { "review": true, "replies": 0, "back": false } },
  "who": "Sam", "when": "2026-11-15T08:15:00.123Z" }
```

The fingerprint is the one the list keeps (script.md's size and date, the names in `versions/` and `comments/`, the
takes' sizes and dates, the names in the folders the Files column points into), without the reader's name. A computer
new to the folder takes the newest summary only while that fingerprint is still its files'; otherwise it reads the
script and writes a new one. For me depends on who you are, so `forAll` holds it for each name it differs for, and
for anyone else. `voice` is one number per row for the mic's ring (#241): its words when it has a take, minus them
when it has none, 0 when it needs none; a summary without it (written before) isn't used. The writer removes
summaries over 2 minutes old. `lines` is how many branches are open (YT-1c), so the list knows to look whether
the video was published from one; it is missing in summaries written before. No news note: a summary changes nothing.

## The one rule: new files, never edits

Every file in `.studio/` is written once and never changed afterwards. Two people writing the same file is how
work gets lost: OneDrive syncs in seconds to minutes, and a Windows network drive refuses to replace a file another
computer has open. Two people writing different new files never clash. Even typing is saved this way (`changes/`,
below); `script.md` is written by one computer only, the keeper.

## notes/: notes for the writer (#248)

In Review's Send back, each reviewer can add a note without sending:
`notes/20261119T090000123Z_ab12cd34_k2m9qa7x.json` (time, the note's id, a random id):

```json
{ "v": 1, "id": "ab12cd34", "by": "Ana", "who": "Ana", "made": "2026-11-19T09:00:00.123Z",
  "when": "2026-11-19T09:00:00.123Z", "text": "Lovely pace. **Row 4** needs a source.\n- [ ] swap the drone shot" }
```

A change, a delete (`"removed": true`) or a tick in Write is a new file with the same `id`; the newest counts. `by`
wrote the note, `who` this file, `made` is when the note was first added. The notes made since the newest "Sent for
review" go with the send back, copied into its History entry (`notes`, below); the sender's own note is its `message`,
and ticks on it use the send back's id.

## words/: the script's own words (SP-1)

The spell check's Add to the script's words: `words/20261214T190000123Z_k2m9qa7x.json` (time, a random id):

```json
{ "v": 1, "word": "Zorbleton", "who": "Sam", "when": "2026-12-14T19:00:00.123Z" }
```

Every word in the folder is the script's, for everyone who opens it; the same word added twice is one word. Nothing
takes a word out yet (deleting its file does).

## prescreen/: past lessons set aside (WL-2a)

"Doesn't apply" on a past lesson matched to a row: `prescreen/20261225T200000123Z_k2m9qa7x.json` (time, a random id):

```json
{ "v": 1, "lesson": "ben00001", "row": "p8x2m", "who": "Sam", "when": "2026-12-25T20:00:00.123Z" }
```

`lesson` is the id of the comment the lesson or accepted suggestion came from, `row` the row's id. While the file is
there the match is hidden for everyone; Undo removes the file.

An assistant's note (below) is decided on the same way, `lesson` its id. One resolved has `"how": "resolved"`, and one
whose suggested words were used `"how": "used"` (WL-5); without `how` it was "Doesn't apply". The newest file about a
note counts; Undo and Reopen remove the files that say the same.

"Applies" on either has `"how": "applies"` (WL-7): nothing is hidden. A reason given with Applies or Doesn't apply is
`why`, in a second file written after the first. For a past lesson matched by its words, `title` is the lesson's line
and `words` the row's words it matched on:

```json
{ "v": 1, "lesson": "ben00001", "row": "p8x2m", "who": "Sam", "when": "2026-12-29T21:00:00.123Z", "how": "applies",
  "why": "Same mistake again", "title": "Say everyday", "words": "simple" }
```

## screening/: an assistant's pasted answer (WL-2f)

Export / Share › Screen with an assistant: each answer pasted in is one file,
`screening/20261228T100000123Z_k2m9qa7x.json` (time, a random id):

```json
{ "v": 1, "who": "Sam", "when": "2026-12-28T10:00:00.123Z",
  "notes": [{ "row": "p8x2m", "words": "simple", "note": "The team says \"everyday\" for this.", "swap": "everyday",
              "lesson": "Say everyday", "path": "Lessons/say-everyday" }] }
```

A note is one flag: the row's id, the row's words it is about (`""` for the whole row), what is wrong, a swap of 8
words at most (`""` for none), and the lesson it goes by in one line with its wiki page (`""` for the screening
editor's own read, or a lesson with no page). A lesson that is a rule on a picked wiki page also has `"page"`, the
page's title (WL-2g); files written before leave it out. Every value is plain words and is only ever drawn as text. The newest
file is the one shown; a note set aside with "Doesn't apply" is a file in `prescreen/`, its `lesson` the screening
file's name without `.json`, `#` and the note's place in it (`20261228T100000123Z_k2m9qa7x#0`). Undo after pasting
removes the file. Discard assistant's notes (WL-4) writes a file with no notes (`"notes": []`), its name
that of the answer it discards with `_` and one more random id, so it sorts right after it: nothing shows until a newer answer is pasted; Undo removes that file.

## screenpages/: wiki pages to screen against (WL-2g)

In the picked folder's own `.studio/`: the wiki pages (a style guide, wording rules) whose rules are copied as lessons
by Screen with an assistant, the same for everyone. Each page added or taken off is one file,
`screenpages/20261228T140000123Z_k2m9qa7x.json` (time, a random id):

```json
{ "v": 1, "pages": ["Style guide", "wording-rules"], "who": "Sam", "when": "2026-12-28T14:00:00.123Z" }
```

`pages` are paths in `wiki/` without `.md`, in the order they were added. The newest file that can be read counts, and
a new one's time is always later than the one before it.

## rulebook/: comments taken into the team rulebook (WL-6)

In the picked folder's own `.studio/`: each update of the wiki page "Team rulebook" saved from Screen with an
assistant › Update the rulebook is one file, `rulebook/20261229T140000123Z_k2m9qa7x.json` (time, a random id), naming
the comments it took in, so the next update copies only comments that ended since:

```json
{ "v": 1, "comments": ["k2m9qa", "x7p3vb"], "who": "Sam", "when": "2026-12-29T14:00:00.123Z" }
```

`comments` are comment ids (comments/), from any script. Undo removes the file.

Since WL-10 it also says what the person did with each suggested rule, for improving how rules are written:

```json
"picks": [ { "kind": "new", "was": "", "rule": "Warmer colours.", "not": "", "from": ["k2m9qa"], "kept": false, "why": "One taste" } ]
```

`rule` and `not` are the assistant's words (`was`: the rule before a `"change"`), `from` the comments behind it. `saved`
(`rule`, `not`) is there when the person reworded it before keeping it, `why` when they said why they turned it down.
When the wiki page "Rules for the rules" is updated from the picks, a file with no comments names the files it learnt
from, `"learnt": ["20261229T140000123Z_k2m9qa7x.json"]`, so the next update has only newer picks.

## changes/: saving (FX-2)

Typing is saved within **30 seconds** (or at once with Ctrl+S, on leaving, or when the tab is hidden) as a new file,
`changes/20261113T204500123Z_k2m9qa_sam.json` (time, a random id, the person):

```json
{ "v": 1, "id": "k2m9qa", "who": "Sam", "when": "2026-11-13T20:45:00.123Z",
  "delta": { "rows": { "k3f9a": [ { "dialogue": "…", "onScreen": "Before.", "files": [], "note": "" },
                                  { "dialogue": "…", "onScreen": "After.", "files": [], "note": "" } ] } } }
```

Only what changed: each changed row before and after (`null` before: added; `null` after: deleted), and the front
matter, intro or the order of blocks (`layout`, rows as `r:<id>`, sections as `s:<title>`) only when they changed.
A row holds `speaker`, `dialogue`, `onScreen`, `files`, `timeline` and `note`; a key left out reads as empty (older
change files have no `timeline` or `speaker`). Anything else in the row (a newer copy's fields, see "Fields this
copy of the app doesn't know" in [the script format](script-format.md)) is in `more`, as its lines stand in
script.md; `more` is left out when there is nothing.
Until it is saved, typing is also kept in the browser, so a page closed first keeps it for next time.

- **Everyone else** looks for new change files every 5 seconds and folds them in row by row, keeping their own
  unsaved typing. A field both changed shows the side-by-side pick (see Conflicts). A spinner shows beside
  "Sam is editing" meanwhile.
- **The keeper** is whoever opened the script first among those editing it now (`since` in their `editing/` file);
  when they leave, the next takes over. Only the keeper writes `script.md`: after each save or fold, it writes it,
  then `changes/folded_<time>.json`, a note of the change files it holds and its fingerprint. It makes the History
  entries every 5 minutes, and removes change files that are in `script.md` and over 2 minutes old.
- **Opening** a script reads `script.md`, then folds in every change file the newest note doesn't list. If the keeper
  closed between writing `script.md` and its note, a change from over a minute before `script.md` was written is
  taken to be in it already: folding it again changes nothing, and where a later change changed the same place,
  `script.md` is kept without asking.
- Before writing, the keeper reads `script.md`: changed outside the app (Notepad) since it last wrote it, and not
  matching the note, the outside change is folded in first and gets an `outside` History entry.

File names start with the time, so sorting by name sorts by time. Times are UTC, `20261109T144100Z` in names and
`2026-11-09T14:41:00Z` inside files. Ids are eight random lower-case letters and digits. All files are UTF-8 JSON
with `"v": 1`, so the format can change later.

## Who you are

Each person types their name once on each computer. The browser keeps it; it is never stored in the folder
except as the `who` of what they write.

## branches/: branches that hold their own text (HI-4c)

`script.md` is the first working branch, and stays where it is. Split Off in History starts another from any older
version, or from a line's newest save (a new pass, HI-4k), under a name: a record, `branches/20261209T190000000Z_k3f9a1b2.json` (time, the branch's id),

```json
{ "v": 1, "id": "k3f9a1b2", "name": "Shorter cut", "who": "Sam", "when": "2026-12-09T19:00:00.000Z", "from": "ab12cd34" }
```

and its working copy in a folder beside it, shaped like a script folder:

```
.studio/branches/k3f9a1b2/
  script.md          the branch's text, written only by the branch's keeper
  .studio/changes/   saves made in this branch
  .studio/editing/   who has this branch open
```

- Saving in a branch works exactly as in the script's own folder (see "changes/"), only inside this folder: its own
  keeper, its own change files and its own "… is editing". People in different branches never write the same files.
- History, comments, takes, notes and `assets/` are not copied: every branch shares the script's own. A version says
  which branch it was saved in (`branch`).
- `from` is the version the branch started from. The record is written last, after the working copy and the
  branch's first version, so a branch that is listed is whole. Records are written once; the newest about an id
  counts.
- Renaming a branch is one more record with the new `name` and `"renamed": { "by": "Ana", "was": "Shorter cut" }`
  (who renamed it, and the name it had); Undo writes another. A closed branch isn't renamed.
- Closing a branch (a join can close the branches it took from) is one more record with `"closed"`, the time it
  was closed; opening it again (the join's Undo) is another without it. A closed branch keeps its working copy and
  versions, but nobody works in it: someone who had it open gets `script.md` at their next opening.
- Deleting a branch while nothing is in it yet (HI-9: only its `split`, nothing built on it, nobody else in it) is
  one more record with `"removed"`, the time; a deleted branch isn't listed. Its `split` version's file is removed,
  its working copy stays (a folder nobody opens). Undo writes the version back, then another record without it.
- A join made in a branch is a `merge` version there, as in `script.md`. A join that starts a new branch is a
  `split` from the base, then the `merge` in the new branch.
- Which branch a person works in is kept in their browser, per script. A copy of the app from before branches knows
  only `script.md` and works on unchanged.

## versions/: History

`versions/20261109T144100Z_ab12cd34.json`:

```json
{
  "v": 1,
  "id": "ab12cd34",
  "parents": ["x9y8z7w6"],
  "who": "Sam",
  "when": "2026-11-09T14:41:00Z",
  "kind": "edit",
  "note": "",
  "sha256": "…",
  "text": "---\ntitle: How Photosynthesis Works\n…"
}
```

- `text` is the whole `script.md` as it was: a full copy, not a list of changes. Simple, and any one file is
  enough to restore from. A 10-minute script is about 10 KB, so 1,000 versions are about 10 MB.
- `parents` is the version (or versions) it was made from: empty for the first, two for a merge, and for a join (Join Lines in History) the version it was made on, then each
  version cells were taken from.
- `branch` is the branch it was saved in (its id, see "branches/"); left out for script.md, the first working
  branch. A branch's first version has kind `split`, note "Split off", the text of the version it was made from, and
  that version as its parent.
- `notes` is only on a send back that takes other reviewers' notes (#248): `[{ "id", "by", "made", "text" }]`.
- `message` is only there on a send for review with a note for the reviewers (RV-8), or a send back with a note for
  the writer (RV-13): what they should look at.
- `sha256` is the text's fingerprint, used to tell whether `script.md` still matches.
- The one file in `versions/` ever removed (HI-9): a version with nothing of its own (its text is the one it was made
  from's, a `split` only made draft), not a `review`, `restart` or `outside` entry, while no version or branch is made
  from it yet. Undo writes it back under the same name, as it was.
- `kind` and what History shows for it:

| kind | Made when | History shows |
|------|-----------|---------------|
| `edit` | editing (see below) | "Edited rows 3 and 4" (worked out from the text) |
| `review` | sent for review, approved, or sent back | "Sent for review" or "Sent back to writer" (and its note, `message`) |
| `restore` | an earlier version restored | "Restored the version from Nov 6" |
| `merge` | a conflict resolved, or lines joined in History | "Combined Sam's and Ana's changes", "Joined lines" |
| `outside` | `script.md` changed outside the app | "Changed outside the app" |
| `restart` | `.studio/` was missing or empty | "History starts here" (also for scripts made before History existed) |
| `official` | someone publishes an official version, `note` its name | "w2 · Sent to the narrator" (numbered by publish order) |

A send for review is also the next official version (RV-9): its `review` entry then has `official: true` and counts
in the numbering ("r3 · Sent for review"). It has none when the script is the same as the newest official version,
leaving out the `status` and `authors` lines, so a version is never made twice. An approval always is one (AP-60):
`official: true` on its `review` entry ("ap1 · Approved").

Every official version made since AP-60 has `series`: `"r"` (a send for review), `"w"` (published by hand),
`"ap"` (approved) or `"p"` (the video was published, YT-1). Each series is counted on its own: r1, r2 …, w1 …,
ap1 …, p1 ….

A published video (YT-1, Export › Published video) is a `review` entry with note "Published", `official: true`,
`series: "p"`, `link` (the video's link as pasted) and `was` (the status the script had, which Unpublish puts back):
"p1 · Published". Unpublish is a `review` entry with note "Unpublished" and no version of its own. Publishing again
later makes p2 on the newer script; p1 stays in History. Official versions with no `series`
(made before) keep their old count: v1, v2 ….

### chapters/: older History packed (PF-13)

`chapters/20261101T090000Z_aa11bb22_20261103T170500Z_cc33dd44_k3f9a1.json.gz`: 100 older versions in one gzip
file, written once by the keeper. Its name is the first and last version file it holds (without `.json`), then a
random id, so two keepers packing at once never write the same file. Inside, unpacked:

```json
{ "v": 1, "packed": "2026-11-15T09:00:00.000Z", "versions": { "20261101T090000Z_aa11bb22.json": { "v": 1, "id": "aa11bb22", … } } }
```

- Each version is whole, as in its own file, under its file's name. History is the version files and the chapters
  together; a version in both (or in two chapters) counts once.
- The keeper packs the oldest 100 version files newer than the newest chapter, once there are 125 of them, so at
  least 25 recent versions always stay single files (what opening a script and the list mostly read). One chapter at
  a time, beside its other work.
- The single files stay **3 days** after packing (for computers still syncing the chapter, and tabs open on an older
  copy of the app, which doesn't know chapters), then the keeper removes those the chapter really holds. A version
  file that arrived late from another computer stays, and is read as it is.
- A chapter can't be opened in Notepad: use History in the app (or unzip it with 7-Zip).

Official versions are numbered from the order they were published (within their series), so the number is never stored. Once a script
has one, History shows the official versions and folds the small saves between them into one line ("6 changes
since r2") until opened.

### When an entry is made

- Typing is saved as change files (above), and `script.md` by the keeper.
- A history entry is made by the keeper at most every **5 minutes** (only if the text changed), credited to whoever's
  changes it holds ("Ana and Sam"), and also when anyone leaves the script, sends it for review, or restores. Each
  entry's parent is the newest entry, so two people's entries follow one another.

### Changes made outside the app

When a script opens, its `script.md` fingerprint is compared with the newest version:

1. It matches, or it matches the keeper's note in `changes/`: nothing to do (the keeper's next entry has it).
2. It matches the `last_written` fingerprint in someone's `editing/` file: that person's last edits never got their
   entry (a closed laptop). An `edit` entry is made in their name.
3. Otherwise, if one other person is editing it right now, it is theirs (their `editing/` file can lag behind).
4. Otherwise: an `outside` entry is made, `who` "Outside the app", and History shows what changed.

No versions at all, but a `script.md`: a `restart` entry is made. OneDrive's own version history (right-click the
file in OneDrive) is the backup for anything before it.

## Conflicts

Someone's change file that changes a field you changed too, before either of you saw the other's, shows "Ana and
you both changed the same place": the two side by side, matched by row id. Rows only one of you changed are taken
without asking; for each field both changed, you pick one, and the result is saved as your change.

OneDrive's conflict copies (`script-LAPTOP-SAM.md` beside `script.md`) are combined the same way on opening; a copy
is deleted only after the combination is saved. Two newest History entries are no longer combined: `script.md` and
the change files are what counts, and History is a record of them.

## editing/: "Sam is editing"

`editing/sam_20261113T204500123Z.json` (the person, then the time), a new file every **60 seconds** while the script
is open, the person's older ones removed:

```json
{ "v": 1, "who": "Sam", "since": "2026-11-09T14:30:00Z", "seen": "2026-11-09T14:41:30Z", "last_written": "…" }
```

- The newest file per person counts. `since` picks the keeper; `last_written` is the fingerprint of the `script.md`
  they last wrote.
- Anyone else opening the script sees "Sam is editing" while `seen` is under **3 minutes** old. Older than that, it
  is ignored (Sam closed the laptop), but kept until its `last_written` has been checked (see above).
- After 2 minutes with no mouse, key or scroll in the script (and nothing playing), Sam's app stops writing these
  (and stops looking for others' changes) until Sam moves again (PF-14): the others see "Sam last seen 3 min ago",
  and if Sam was the keeper, the next person editing takes over. Back, Sam's new file has a new `since`, so Sam
  rejoins after them.
- When Sam leaves the script, Sam's app writes one last file with `"left": "<time>"` and removes Sam's older ones
  (AP-37): never more than one file per person, and still written once. A `left` file never counts as editing.
  It shows the others "Sam was here 12 min ago". A file not `left` and over 3 minutes old means Sam went quiet
  without leaving (the laptop slept, or lost the drive): "Sam last seen 3 min ago", for 2 hours.
- Anyone's file over 30 days old is removed by whoever has the script open. `sam.json` files from before FX-2 are
  read too, and removed by their owner.

It is a warning, not a lock: anyone can still edit, and conflicts are caught as above.

## comments/: Review

`comments/20261109T143000Z_c4d5e6f7.json`:

```json
{
  "v": 1,
  "id": "c4d5e6f7",
  "kind": "comment",
  "who": "Ana",
  "when": "2026-11-09T14:30:00Z",
  "row": "k3f9a",
  "field": "on_screen",
  "quote": "Slow push-in on a sunlit leaf.",
  "text": "Could we shoot a real leaf for this instead of stock footage?"
}
```

- `when` here keeps milliseconds (`2026-11-09T14:30:00.123Z`), so a resolve and a reopen in the same second
  still come in order; file names keep seconds.
- A comment made on a row's block of the storyboard timeline (SB-1, in Review) has `"on": "timeline"` and an
  empty `quote`; it is shown as "row 2, on the timeline".
- `kind` is `comment`, `reply` (with `"about": "<id>"`), or `suggestion` (with `"replace": "…"`, the new text for
  `quote`, and an optional `text`, the reason for it, #242).
- What happens to it later is a new file, never an edit: `resolve`, `reopen`, `accept`, `reject` or `hold`, each
  with `"about": "<id>"`, `who` and `when`. The newest one counts.
- `hold` (RV-19) puts it on hold; a `reopen` takes it off. A hold lasts only until the next send for review or
  official version in `versions/` after it: from then on the comment counts as open again, with nothing written.
- Its author can change it the same way (RV-7): `edit` (with the new `text`, or `replace` for a suggestion),
  `delete` or `undelete`, about a comment, suggestion or reply. The newest counts, and one by anyone other than
  the author is ignored. A deleted comment's replies are hidden with it.
- A comment or reply can carry files (RV-11): `"files": [{ "name": "leaf.jpg", "path":
  ".studio/files/c4d5e6f7/leaf.jpg", "size": 2400000 }]`. The files are copied first into `.studio/files/<its id>/`,
  written once and never deleted (not even when it is resolved or deleted). An `edit` with `files` replaces the
  list: the ones it keeps keep their paths, and new ones go in `.studio/files/<the edit's id>/`. Up to 50 MB each.
  A file named `frame 2.4 s into row 3.png` is a frame of the timeline's preview drawn on in a plugin (DR-2,
  docs/plugins.md): the name's seconds, counted from the comment's row's start, are where Show puts the playhead.
  Nothing else marks it.
- `row` and `field` say where it belongs (`dialogue`, `on_screen` or `files`); the row id keeps it attached when
  rows move. If its quote is no longer in the row, it shows as "on text that has since changed".
- Branches (HI-4d): a `comment` or `suggestion` made in a branch carries `"branch": "<branch id>"`; one with no
  `branch` belongs to script.md. A comment shows only in its own branch, until a join takes the cell it is on into
  another: then a `follow` is written (`"about": "<id>"`, `"branch"`: the branch it comes into, `""` for
  script.md, and `"from"`: the name of the branch it came from) and it shows there too, marked "from …". An
  `unfollow` (same `about` and `branch`) takes it out again: the join's Undo writes one, and so does a save in that
  branch that replaces its words or deletes its row. The newest of the two about a comment and a branch counts.
  Replies, resolves and the rest carry no branch: they go wherever their comment shows.
- Split Off (#780) writes a `follow` into the new branch for every open comment, suggestion and flag of the line it
  split from, so they show there too, marked "from …"; resolved ones stay behind. A join that closes a branch writes a
  `follow` with `"aside": true` into the branch joined into for each of the closed branch's other open comments: they
  show there folded under Open ("From closed Shorter cut · 1") and are not counted as open.
- Deleting a row, or replacing the words a comment is on, resolves it (RV-24): the `resolve` is written by whoever
  saved that change and keeps what was there: `"why": "deleted"` with `was` (the row's words), `n` (its number then)
  and `after` (the row before it, `""` if it was first, so it keeps its place), or `"why": "replaced"` with `was`
  and `now` (the old and new words). A save that brings them back writes a `reopen`.
- A `comment` on words keeps `line` (CM-3): its cell's text when it was made, as saved in script.md. A `resolve` written by hand about
  one that has it carries `was` (that `line`) and `now` (the cell at Resolve) and no `why`: how the line changed
  while the comment was open. Comments from before have no `line`; their resolve keeps nothing, as before.
- A `comment` on a whole row keeps `cells` (CM-12): its columns when it was made, `{"speaker", "dialogue",
  "on_screen", "files"}` (files by the names shown, one a line). A `resolve` written by hand about one that has it
  carries `changed`: each column that changed since (spaces alone don't count), as `[then, now]`, or `{}` when none
  did. A comment on a row's timeline block, or one that came in with a join, keeps neither.

Flags on rows (AP-9) are kept here too: `flag` (with `row`, and the note in `text`, which may be empty) and
`unflag` (with `row`). The newest of the two about a row says whether it is flagged; a changed note is a new
`flag`. A flag on a row no longer in the script is not shown (Undo of the delete brings it back).
A `flag` or `unflag` carries `"branch"`: the branch it was set in, `""` for script.md. It counts only there, until a
join takes any cell of its row from that branch into another while the row is flagged: then a `follow` is written
about the flag, as for a comment, and it counts there too (an `unfollow` takes it out again, at the join's Undo).
The newest flag or unflag about a row among those a branch shows decides. One with no `branch` (written before
2026-12-11) is every branch's.

RV-1 to RV-3 build on this and may add fields; they never change what these mean.
