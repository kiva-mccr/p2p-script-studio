# The script format (SF-1)

A script is a folder in the team's shared folder (a Windows mapped network drive; OneDrive works too). Inside it, `script.md` holds the words. It is plain
Markdown, so it can be read in any text editor, and the app shows it as three columns.

## The folder

```
Video Scripts/                       the shared folder each person picks once
  Episode 03 - How Photosynthesis Works/
    script.md                        the script
    plan.md                          the planning panel's notes (AP-24): plain Markdown, not part of the script
    video.md                         the published video's title, description, link and thumbnail (YT-1), see below
    assets/                          images and small files the script uses
    voice/                           voice-over takes, one per row: row-<id>.webm and row-<id>.json
    removed/                         files no row used, moved out from Assets (AS-3); emptied by hand
    .studio/                         history, comments, "is editing": see studio-folder.md
```

The folder's name is the script's name in links and in the list. Big videos stay wherever the team keeps them; the
script links to them.

## script.md, top to bottom

```markdown
---
title: How Photosynthesis Works
status: draft
authors: [Kiva, Sam]
---

# Intro

## 1 <!-- id: k3f9a -->
Dialogue:
Every leaf you have ever seen is running a tiny factory.

On screen:
Slow push-in on a sunlit leaf.

Files:
- assets/leaf-closeup.jpg
```

### Front matter

The block between the `---` lines at the very top.

| Key | Meaning | Values |
|-----|---------|--------|
| `title` | Shown in the list and the editor | any text |
| `status` | Where the script is in review, that its video is out (YT-1), or that it is put away (AP-80) | `draft`, `in review`, `approved`, `published`, `archived` |
| `authors` | Who has written in it | a list of names |
| `credits` | Who worked on it and what they did (AP-31), and the short name each speaker's rows go under (#221) | one line of JSON: `[{"id": "…", "name": "Ana Lima", "role": "Science reviewer", "as": "Ana"}]`; `as` only for someone who speaks |
| `template` | A template to start new scripts from (AP-15) | `true`, or left out |
| `shape` | The video's shape on the storyboard timeline and in the video export (SB-3) | `upright` (9:16), or left out for wide (16:9) |
| `silent rows` | How long a row with no voice-over and no dialogue lasts: a picture's time, and the least for On screen words read (SB-30) | `4 s`, or left out for 3 s |
| `layers` | The places of the clips on top as layers, front first (AS-29b): the first is drawn in front in the preview, the video and the Resolve / Premiere zip; a place not listed goes in front of the listed ones; a listed place with no clips is an empty line on the timeline | `[at 40% 50% size 30%, top left small]`, or left out: then the place first used is at the back |
| `preview text` | Text over the timeline's preview while playing, the same for everyone (SB-23) | `dialogue`, `on screen`, `dialogue, on screen` (both, SB-26), or left out for none |

All are optional; a missing title falls back to the folder's name, a missing status means `draft`. Other keys
are kept as they are. A credit's `id` is that person's in the folder's people list (`.studio/people/`, see
[the .studio folder](studio-folder.md)), where their contact details are; the name is kept here too, so the script
reads on its own.

### Sections (optional)

A line starting with `# ` begins a section ("Intro", "Part 1"). Every row after it belongs to it until the next
section. Rows before the first section belong to none. A script with no sections is fine.

### Rows

A line starting with `## ` begins a row: one shot or beat, shown as one line of three columns.

- **The number** after `##` is for people reading the file. The app renumbers rows 1, 2, 3 … through the whole
  script (not per section) whenever it saves.
- **The id** in `<!-- id: … -->` is how comments and history stay attached to a row when rows move or the numbers
  change. It is five lower-case letters and digits, made up by the app, unique in the script and never reused. It
  is an HTML comment, so it is invisible wherever Markdown is shown. A row without one (typed by hand) gets one
  on the app's next save. A row whose id an earlier row already has (copied by hand) is given a new id when the
  script opens, made from the old id and the copy's number, so every computer agrees on it (KP-22).

Each row has three fields, each starting with its label at the start of a line, and may say who speaks it:

| Label | Column | Holds |
|-------|--------|-------|
| `Speaker:` | Speaker (shown once the script has a speaker) | optional, one line, before Dialogue; see below |
| `Dialogue:` | Dialogue | what is said, word for word |
| `On screen:` | On screen | what the viewer sees |
| `Files:` | Images and files | the row's assets, one per line |
| `Timeline:` | (none: the storyboard timeline) | optional, one line; see below |

- A field's text may start on the label's line or on the lines below, and runs until the next label or heading.
  It may hold several paragraphs and ordinary Markdown. The app shows these marks as formatting (AP-11):
  `**bold**`, `*italic*`, `<u>underline</u>` (Markdown has none), `~~strikethrough~~`, `[words](https://…)` and
  `$equation$` (LaTeX, one line).
- A missing or empty field is an empty column. The app always writes all three, in this order, with a blank line
  between them.
- **Files** are a list (`- `), one per line:
  - a path inside the script's folder: `assets/leaf-closeup.jpg`
  - a link, with a name: `[Chloroplast animation](https://…)`
  - plain words for something not found yet: `Stock shot of a forest (to find)`, or `(to film)`; the people
    finding or filming it may follow, comma-separated (#211, set in Assets): `Stock shot of a forest (to find: Ana, Sam)`
- **Speaker** (#221): who says the row, as the short name a credit gives them (`as` in `credits`):
  `Speaker: Ana`. A row with no `Speaker:` line is the narrator's (the name the export screen gives the narrator), so
  scripts from before #221 read as before, all narrator. Fountain and Final Draft put each row under its speaker's
  name. Copies of the app from before #221 read the line as a note on the row and keep it.
- A file added only for the storyboard timeline (SB-1) ends ` (timeline)`: `- assets/icon-water.png (timeline)`.
  Write's Files shows it as a small thumbnail in one line under the row's own files (TL-4); everything else reads it without the mark.
- A video may carry an edit (AS-5), set with ✎ Edit on its tile, right after the file and before a credit and
  ` (timeline)`: `- assets/drone.mp4 (edit: 0:03 to 0:12.5, 2×, muted, reversed, crop 15% 9% 72% 82%)`. Its parts,
  separated by commas, any of: the cut (`0:03 to 0:12.5`, or `from 0:03`, or `to 0:12.5`), a speed (`0.05×` to `1000×`) or `fit row`
  (AS-20: the speed that plays the cut in its turn in the row, worked out wherever it plays), or for a clip on top
  `fit turn` (step 4: it fills the gap until the next clip in its place starts, across rows (with none, its row's end); with ` stops`, its row's end at most; at the speed that fits; a use with its own `for` (trimmed, or the same file twice in the row) keeps that length),
  `repeats` (AS-21: shorter than its turn, the cut plays again and again until the turn ends, in place of holding
  its last frame; set in the Edit window or the timeline's "ends early" box), `muted`, `reversed`, and a crop: `crop left top width height` or `flatten` and the four corners (top left, top
  right, bottom right, bottom left) as `x y` pairs, all in % of the picture. The file itself is never changed; the
  tile, the timeline and the exports follow the edit.
- A picture may carry an edit too (AS-6): a turn (`turned right`, `turned upside down` or `turned left`, before the
  crop) and a crop as above, placed on the picture as turned: `- assets/board.jpg (edit: turned right, crop 10% 5%
  80% 60%)`. Copies of the app from before AS-6 drop a turn they don't know when the edit is next saved.
- A Gaussian splat (GS-1: `.spz`, `.sog`, `.ply`, `.splat`, `.ksplat`, a 3D capture) carries where the camera looks
  at it from as its edit, set with ✎ Edit on its tile: `- assets/volcano.spz (edit: view turn -34° tilt 18° away 5.2
  at 0 1 0)`: turned round the point it looks at (`at x y z`, in the splat's own units), tilted over it, and so far
  away. Without it the row shows the splat from the front, far enough to see all of it. A camera move (GS-2) adds
  where it glides to over the splat's time in the row, after the view: `(edit: view turn -34° tilt 18° away 5.2 at
  0 1 0, moving to turn 40° tilt 11° away 4.4 at 0 1 0)`. Copies of the app from before GS-1 read the line as a file
  with no preview; copies from before GS-2 show the start view and drop the move when the view is next saved. A
  capture lying on its side or upside down in its file (GS-4) is turned over in quarter turns about its own x, y and
  z, written once after the views (both turn with it): `(edit: view turn 0° tilt 15° away 3 at 0 0 0, upright x 180°
  z 90°)` (none: the file's own way up). Copies from before GS-4 show it the file's way up and drop the turn when the
  view is next saved.
- A line of text that itself starts with a label (a narrator saying "Dialogue: …") is written with a backslash in
  front, `\Dialogue:`, and shown without it.

### Fields this copy of the app doesn't know

The app's fields are one list (`src/lib/fields.ts`), and a newer copy may have more of them, written after
`Timeline:`. A copy that doesn't know a label there (one to three words, the first with a capital, then a colon, at
the start of a line after `Files:`) keeps that line and everything under it exactly as it is, and writes it back
after the fields it knows. So two copies of different ages can share a folder without either losing the other's
work. A field left out of a file reads as empty, and an empty optional field is not written.

A Files line works the same way. What comes after the file or link is a list of options (`src/lib/fileline.ts`:
the edit, the credit, ` (timeline)`), and a newer copy may add one, written `(word: value)` before the credit. A
copy that doesn't know it still reads the file, and leaves the option on the line when it changes another.

### Citations (AP-8)

A citation is a tag right after the words it backs, in Dialogue or On screen: `[@key]` for a source in the team's
wiki (`wiki/sources/key.md`), `[@wiki/style-guide]` for a wiki page. See [the wiki folder](wiki.md).

```markdown
Dialogue:
Every leaf you have ever seen is running a tiny factory [@how-leaves-make-food].

Files:
- assets/leaf-closeup.jpg [@okafor-leaf-photo]
```

- The app draws each as a mark against the word before it: `[1]`, numbered in order of first use through the
  script (Dialogue, On screen, then Files, row by row), or `[Lima, 2023]` (the team's setting).
- On a Files line it is the picture's credit, after the file and before ` (timeline)`.
- Citations are never read aloud, counted, timed or exported: the teleprompter, subtitles, the video, Resolve /
  Premiere, Fountain and Final Draft leave them out. Print shows them as an option, with a Sources list at the end;
  plain wiki pages are left out of print (they are the team's own).

### The Timeline line

A row may end with one `Timeline:` line, after Files, holding only what differs from the default (a sequence of
every image and video in the row's Files, sharing the row's time equally, nothing after it). Its parts, separated
by commas:

| Part | Meaning |
|------|---------|
| `collage` | all the pictures at once, side by side, for the whole row (`sequence`, the default, is not written) |
| `without assets/old.png` | leave this picture out (one part per picture) |
| `collage big and small` | step 3: a collage in a ready-made layout, named (two places: side by side, top and bottom, big and small, two thirds, one third, full and corner, overlapping, corners, centre pair; three: three columns, three rows, big and two small, one on top, two below, diagonal). Without a name it is laid out as before. `collage by hand`: every place set by hand. A row switched to a sequence keeps its layout as `layout big and small` (and its places set by hand), for when it is a collage again |
| `"assets/a.mp4" at 0% 25% size 50%` | step 3: a collage's place set by hand, named by its first picture (always in quotes): its top left corner across and down, and its width, in whole percents of the frame (its height the same share of the frame's height, so it keeps the frame's shape). The other places keep the layout's |
| `same place assets/b.mp4` | in a collage, this picture shares the place of the picture before it in Files (the one before it that is not left out with `without`) and plays after it there, while the other places stay (one part per picture; a few in a row make a sequence in one place). They share the row's time equally, or cut on the `cuts at` words when theirs is the only such place |
| `cuts at "water" "carbon"` | the second picture starts on the word "water", the third on "carbon" (timed from the take). A word said more than once is followed by the words that tell it apart: `cuts at "the sea"` cuts on the "the" just before "sea". A cut can also be a time, unquoted, in seconds from the row's start (AS-28): `cuts at "water" 4.5 s`; words and times together start the pictures in time order |
| `clip runs` | the row's last picture is a video longer than the row: it runs on under the next row while the voice-over carries on, and the next row's pictures start when it ends (SB-20). By default (never written) it stops at the row's end (SB-29; before that, running on was the default) |
| `clip waits` | that video makes the row wait for it, in silence, until it ends |
| `clip stops` | the default, written by older versions of the app: read, never written |
| `lasts 4 s` | the row's length, set by hand on the timeline (SB-30), over its take, read time or silent length: a take longer is cut at the row's end, a shorter one has silence after it. Without it the row's length is worked out |
| `inset assets/a.mp4 from 1.5 s for 6 s top left small` | AS-22: a clip on the inset track, played muted in a small box over the picture. It starts `from` seconds after this row starts (0 unwritten), or after a clip running on under this row from the row before ends (Kiva, 2026-12-14); ` over run-on` at the end counts from the row's own start instead and shows `for` seconds (unwritten: a video's edited length, a picture 3 s), across the rows after it if it lasts longer. Corner `top left`, `top right`, `bottom left` or `bottom right` (unwritten), size `small`, `large` or medium (unwritten). Its file is one of this row's Files lines (marked ` (timeline)`, its edit there), and is then not one of the row's pictures. One part per clip; where two overlap, the later one shows. ` stops` at the very end (AS-27) cuts it at its row's end instead of running on under the next rows |
| `inset assets/a.mp4 at 12% 8% size 30%` | AS-25: the same clip in a place set by hand instead of a corner and size: its top left corner 12% across and 8% down the frame, 30% of the frame wide (and of its height, so it keeps the frame's shape). Clips in different places show together; of two in the same place, the later one shows. |
| `place fills: a.mp4 then b.mp4 at "water" then c.mp4 at 4.5 s` | AS-30e (step 6), the one word for every place: a sequence's pictures in their order, each after the first starting on a word or at a time (seconds from the row's start). A row the app changes is written this way; the older words above are still read, and a row nobody changes keeps them |
| `place shares at 0% 25% size 50%: a.mp4 then b.mp4 at 2.5 s` | AS-30e: one place of a collage, its pictures taking turns there (the cuts as in `place fills`); ` at X% Y% size W%` only when set by hand. One part per place, in Files order; the layout stays its own part (`layout big and small`). Files stay the truth for the order: the pictures of one `shares` place are the ones next to each other in Files (a hand-typed part that skips one is read by Files order), and a place's cuts are given for every picture after the first or for none (fewer are read in order, as `cuts at` is) |
| `place on top left small: a.mp4 from 1 s for 4 s then b.mp4 at 6 s for 2 s` | AS-30e: clips on top in one place: `place on top` (the default corner and size), `place on top <corner> [small/large]` or `place on top at X% Y% size W%`. Each clip after the first starts `at` its time; `from`, `for`, ` over run-on` and ` stops` mean what they mean for `inset`. Only clips next to each other in the same place are written together |
| `place on top: sun.mp4 from 1 s for 3 s from "rises" to "clouds" fits` | SW-1, stitches: a clip on top's start (`from`) or end (`to`) held on to a word said in its row (`"rises"`, the second time it is said `"as" #2`, in another row `"rain" in row a2`), a row's edge (`row start`, `row a2 end`, rows named by their id), or another clip's start or end (`end of arrow.png`; with two uses of one file, the first other one). The clip then follows it when the script changes. With both ends stitched a video keeps its speed (running out early it holds its last frame; too long, its end is cut) or, with ` fits`, plays faster or slower to fill the time; a picture just shows from one to the other. An end stitch wins over `for`, ` stops` and Fit its turn; a start stitch over `from` and ` over run-on`. The `from` / `for` written beside it are where it plays when a stitch finds nothing (its word deleted, its row or clip gone); the app writes them fresh. A gap goes before what it holds on to: `from 0.3 s before "rises"`, `to 1 s after row end` (SW-4). A share of a row's span, for rows with nothing said: `from halfway through its row`, `to 30% through row a2` (SW-4). The same words work after `inset …` |
| `then hold 2 s` | after the row, the last picture stays on screen, in silence |
| `then placeholder 3 s "Drone shot"` | after the row, a placeholder of that length, with what goes there |

```markdown
Files:
- assets/icon-sun.png
- assets/icon-water.png (timeline)

Timeline: cuts at "water", then hold 2 s
```

A part the app doesn't understand is kept as typed. A dialogue line that starts with `Timeline:` (or `Speaker:`) is
written `\Timeline:`, like the other labels.

### Anything else

Text the format does not describe (a note above the first row, text before a row's first label) is kept exactly as
it is and shown as a note; the app never deletes what it does not understand.

### Text encoding

UTF-8, with LF line endings when the app writes. Files with CRLF (Windows Notepad) are read the same.

## video.md: the published video (YT-1)

Typed on Export › Published video and kept beside script.md, for every branch of the script. The app sends nothing
to a video site and reads nothing from one: this file is only what the team typed.

```markdown
---
title: How Photosynthesis Works, in 30 Seconds
link: https://videos.example/watch/abc
thumbnail: assets/leaf-closeup.jpg
published: 2026-12-10T22:40:00Z
---

Plants make their own food from sunlight, water and carbon dioxide.

0:00 Intro
0:08 Inside the leaf
```

| Key | Meaning |
|-----|---------|
| `title` | The video's title, as it is typed on the video site |
| `link` | Where the video is: any http(s) link. Anything else is shown as text and never opened |
| `thumbnail` | A picture in the script's own folder (a path, as in Files; one uploaded for it sits in assets/ in no row, and Assets never offers it for clearing out). Never a picture from another site |
| `published` | When Publish was pressed (UTC); left out until then, and taken out again by Unpublish |
| `branch` | The branch Publish was pressed in (its id, see [the .studio folder](studio-folder.md)); left out for script.md |

Everything after the front matter is the description, as plain text. All keys are optional, other keys are kept as
they are, and a script with no video.md simply has no video yet. The file is saved as it is typed, whether or not
the video is published. Unlike `.studio/`, it is written whole each time; the app reads it first and keeps another
person's change to a field you didn't touch. Publish also sets the script's `status` to `published` and leaves an
entry in History (see `versions/` in [the .studio folder](studio-folder.md)).

## Why this shape

- Plain text reads cleanly in Notepad or on GitHub, and a change to one row shows as a change to that row only.
- Columns that hold several paragraphs (long narration) would not fit a Markdown table, whose cells are one line.
- Fixed labels and ids make the file easy for the app to read back exactly, and safe to edit by hand.

A full example: [example/Episode 03 - How Photosynthesis Works/script.md](example/Episode%2003%20-%20How%20Photosynthesis%20Works/script.md).
