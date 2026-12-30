# The wiki folder

The team's shared pages sit in a `wiki/` folder at the top of the picked folder, beside the scripts. It holds no
`script.md`, so the script list never shows it. The app shows it in Write's Wiki tab and from the list's Wiki button
(AP-69); citations (AP-8) use its sources and pages.

```
Video Scripts/
  wiki/
    citations.json                   the team's citation settings
    style-guide.md                   a page: any Markdown file, titled by its first "# heading"
    Guides/Recording.md              a page in a folder, made in Explorer: no heading, so titled "Recording"
    assets/
      reading-time.html              a calculator a page runs: ![[reading-time.html]]
      leaf.png                       a picture a page shows: ![[leaf.png]]
    .versions/
      Style guide/
        2026-12-04T03-05-09Z Sam.md  a major version, written once ("Save as a major version")
    Lessons/
      name-where-the-oxygen-goes.md  a comment saved as a lesson (WL-1)
    sources/
      how-leaves-make-food.md        one source per file
      how-leaves-make-food.png       an excerpt as a picture, beside its source (optional)
```

## A source

`wiki/sources/<key>.md`. The key (the file's name) is how scripts cite it; the app makes it from the title when the
source is added ("How Leaves Make Food" → `how-leaves-make-food`), never one already used.

```markdown
---
title: How Leaves Make Food
author: Ana Lima and Sam Okafor
publisher: Green Science Press
link: https://example.com/leaves
date: 2023
note: p. 3, second chart
picture: how-leaves-make-food.png
---

> Each leaf is a factory floor, with chloroplasts as its machines.

Anything else here is the page's own notes, kept as typed.
```

| Key | Holds |
|-----|-------|
| `title` | the work's title (needed) |
| `author` | people: "Ana Lima and Sam Okafor", or "Lima, Ana; Okafor, Sam". An organisation goes in `publisher` |
| `publisher` | who published it |
| `link` | its web address; only `http(s)://` becomes a link |
| `date` | as typed; the year is read from it (none: "n.d.") |
| `note` | a page, a timecode, why it's trusted |
| `picture` | an excerpt as a picture, a file beside the source |

The quote (`> `) right after the front matter is the excerpt: the words that back the claim. All keys are optional
but the title; one line each.

## citations.json

```json
{ "mark": "number", "style": "apa" }
```

`mark`: `number` (`[1]`, the default) or `author-year` (`[Lima, 2023]`). `style`, how the Sources list is written:
`apa` (APA 7, the default), `mla`, `chicago` or `plain`. Set in Settings › Citations; changing either rewrites nothing
in the scripts.

## Citing

A script cites a source with `[@key]` after the words it backs, and a wiki page with `[@wiki/style-guide]` (the
page's path under `wiki/`, without `.md`; its title works too); see [the script format](script-format.md#citations-ap-8).

## A page

Markdown, as typed: `#` headings, paragraphs, `-` and `1.` lists (nested too), `- [ ]` tick boxes, `>` quotes, code in
```, `|` tables, `---` rules, and the field marks (**bold**, *italic*, links, $equations$). HTML shows as text. The
page you edit shows a table as written; an old version and a source's notes draw it. Also:

| Write | Shows |
|-------|-------|
| `[[Glossary]]`, `[[Style guide#Numbers]]`, `[[Glossary\|the glossary]]` | a link to another page (by title or path), at a heading, or with other words |
| `![[leaf.png]]` on its own line | a picture from `wiki/assets/` (or beside the pages) |
| `![[reading-time.html]]` on its own line | a calculator or simulation, run in a locked box |

A page is written over when saved, like script.md; nothing else keeps its past but the major versions someone saves.

## Calculators

An `.html` file in `wiki/assets/`, one self-contained file (its own scripts and styles inside it). It runs in a frame
with no origin of its own and a policy that reaches no address: it can't read the folder, the app's storage or page,
or fetch anything, so a library from a CDN won't load. The downloaded (sealed) app doesn't run them.

### A picture from a calculator

A calculator's picture can go into the files two ways (WK-1):

- its own Download button (a link with a `download` name to a blob: or data: address), which the site catches;
- **Take a picture** on the calculator's caption, which photographs the calculator as it stands, so it works on one
  with no button of its own ("reading-time.html" gives "reading-time.png").

Either way the site only offers: "It made chart.png", with **Save to the script's files** (the open script's
`assets/`, on no row) and **Save to the wiki's files** (`wiki/assets/`; the only choice when the wiki was opened from
the script list). Nothing is written over. When that name is already there:

- **Replace it** saves the picture under a new name ("chart 2.png") and points what showed the old one at it: the
  open script's rows (the line's edit and credit kept), or every wiki page that shows it on a line of its own. The
  old file stays where it is, so History and a page's major versions still show what they showed.
- **Keep both** saves "chart 2.png" and changes nothing else.

"Already there" means the newest copy ("chart 3.png" when 1 to 3 are there), so a second Replace swaps out the
picture the first one put in.

### Building one

A page's **Build a calculator…** shows a brief to copy (for an assistant such as Claude, or a person) and gives a
starter file, a blank calculator with one slider, one canvas and a working Download picture button. The brief:

```text
Build one self-contained .html file: a calculator or simulation for a P2P Script Studio wiki page.

Rules
- Everything in the one file: no CDN links, no fetch, no outside fonts, pictures or scripts. It runs in a locked box with no internet, no folder and no storage that lasts.
- No alert, confirm, prompt, pop-up windows or forms that submit.
- Fit any width from 320 to 900 px. The box grows to the page's height.
- System fonts, #141414 on white, #2a5bd7 for the accent.
- If it draws something, add a "Download picture" button. It makes a PNG and downloads it through a link with a download name and a blob: address. The site catches that and offers to save it.
- Name the picture after what it shows, like "tide-heights.png".

What to build
[say what it should work out or show]
```

## Lessons

A comment card's bookmark ("Save as a lesson", WL-1) asks for the lesson in one line and writes a page in
`wiki/Lessons/`, named from the lesson like a source's key and never over another. It is an ordinary page after that.
Its front matter holds the facts, one line each, for a program to read; the page shows the same in words.
The wiki shows it as the comment it came from (WL-3), as long as the four sections keep the shape below; a section
added after them shows under it, and a page changed past that shape shows as text.
The pre-screen (WL-2a) reads `lesson`, `comment`, `script` and `row` from it, and from the page the words the comment
was on (its quote, or the row's Dialogue and On screen for a comment on a whole row): a row in any script that shares
those words gets the lesson under "Past lessons" in Write's Comments tab. Changing those lines on the page changes
what is matched.

An assistant's note (WL-5) is saved the same way: its `comment` is the note's id and `from` is "The assistant".

A page named **Screening guide** (at the wiki's top level) is the brief for Screen with an assistant (WL-2f, Export /
Share): its text is copied to the assistant in place of the built-in brief, so the team decides what a screening
editor looks for.

A page named **Rules for the rules** says how the rules of the page **Team rulebook** are to be written (WL-10): each
item of its lists goes in the text copied from Update the rulebook. It is never copied as rules for a script.

Any other page can be added there as a page to check against (WL-2g), such as a style guide or wording rules: each
item of its lists is copied as a lesson of its own, its other words go along, its pictures and calculators don't.
Keep one rule to a list item, so that a note can name it.

```markdown
---
lesson: Name where the oxygen goes
comment: ben00001
kind: comment
script: How Photosynthesis Works
row: 4
field: Dialogue
from: Ben
outcome: resolved
decided-by: Kiva
decided: 2026-11-10
saved-by: Kiva
saved: 2026-12-11
---

# Name where the oxygen goes

## The row
From **How Photosynthesis Works**, row 4.
- **Dialogue:** They turn it into sugar …

## The comment
**Ben** commented (Dialogue):

> Say where the oxygen goes too.

## Replies
- **Ana:** Agreed.

## How it ended

Resolved by Kiva, 2026-11-10.
```

| Key | Holds |
|-----|-------|
| `lesson` | the line typed when saving; also the page's title |
| `comment` | the comment's id: how its card knows it is saved (take it out and the bookmark is plain again) |
| `kind` | `comment` or `suggestion` |
| `script`, `row` | the script's title and the row's number when saved (`deleted` for a row since deleted) |
| `field` | `Dialogue`, `On screen`, `Images & files` or `timeline` |
| `from` | who wrote the comment |
| `outcome` | `open`, `on hold`, `resolved`, `accepted` or `rejected` when saved; `decided-by` and `decided` with the last three |
| `saved-by`, `saved` | who saved it, and the day |

The row is as shown (citations out, formatting kept); deleted replies are left out.
