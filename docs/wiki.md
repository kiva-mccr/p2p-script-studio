# The wiki folder

The team's shared pages sit in a `wiki/` folder at the top of the picked folder, beside the scripts. It holds no
`script.md`, so the script list never shows it. Citations (AP-8) are built; the wiki's own screen (AP-69) comes next
and will show these files as pages.

```
Video Scripts/
  wiki/
    citations.json                   the team's citation settings
    Style guide.md                   a page: any Markdown file, its name is its title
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

A script cites a source with `[@key]` after the words it backs, and a wiki page with `[@wiki/Style guide]` (the
page's path under `wiki/`, without `.md`); see [the script format](script-format.md#citations-ap-8).
