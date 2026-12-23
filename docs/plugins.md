# Plugins

A plugin is an HTML tool someone else wrote (or one written for this site), run inside the site in a locked box. The
site gains tools without growing, and nobody has to rebuild what already exists. Built in steps: PL-1a (this page) is
the folder, the Plugins window and running an app; PL-1b (below) hands a file in and catches the app's download; PL-1c
(below) lets a plugin read the script's words and suggest changes.

## The folder

Plugins live in `plugins/` in the shared folder, beside the scripts. Each plugin is its own folder:

```
plugins/
  word-counter/
    plugin.json
    counter.html      the app, exactly as its author published it
```

`plugin.json`:

```json
{
  "name": "Word counter",
  "licence": "MIT",
  "source": "https://github.com/someone/word-counter",
  "show": "tab",
  "app": "counter.html"
}
```

- `name` and `licence` are needed (`license` is read too). Plugins must be open source under an MIT-like licence; the
  licence shows before anyone adds the plugin.
- `source` is optional: the web address the app came from (http or https).
- `show` is `"tab"` (the side panel's Plugins tab, beside the script) or `"window"` (a wide window over the page).
- `app` is the .html file in the same folder; left out, it is `index.html`.

⋯ › Plugins in a script lists the folder, and can make this folder for you from an .html file or a .zip you drop or
choose.

## From one zip (PL-3)

Drop a plugin's .zip on ⋯ › Plugins (Kiva's idea, 2026-12-13; mock-up https://claude.ai/artifact/7ERMHWEh7iuCcErn4FibWz).
The site opens it in the browser (fflate; nothing in it runs) and works out:

- the app: the one plugin.json names, else `index.html`, else the only .html at the top of the zip;
- the name: plugin.json's, else the app's title, else the zip's name;
- the licence: plugin.json's, else read from the first lines of LICENSE, LICENSE.txt, LICENSE.md, LICENCE or COPYING
  (MIT, Apache 2.0, BSD, ISC, MPL, GPL, LGPL, AGPL, Unlicense, CC0, zlib, or an `SPDX-License-Identifier:` line).

When it has a name and a licence it goes straight to the "Add …?" page, with the licence's own words folded under its
name and "Change the details" for the form; nothing is written until Allow. Otherwise the form opens, filled in where
it could be (and asks which app to run when there are several). Every file of the zip goes into the plugin's folder;
one top folder holding everything (a GitHub "Download ZIP") is dropped, as are hidden files and `__MACOSX/`. A zip is
refused, saying why, with no .html at its top, over 500 files or 50 MB unpacked, or a name that would land outside
the folder (`../`) or that the shared folder can't keep.

## A file in, a file out

Right-click a file on a row (or its ⋯) and choose Open in <plugin>. The plugin opens and is handed that one file as
if you had dropped it on the app (or picked it, when the app has a file box). It gets a copy of the file's bytes and
its name: never the folder, a path or any other file.

When the app downloads something (its own Save or Export button), the site catches it and shows "It made <name>"
with Save as a new file on row N. Nothing is saved until you press it. The file always gets a new name in the
script's assets/ ("photo 2.jpg" if "photo.jpg" is there): a plugin can't change or replace a file. With no row (you
opened the plugin from ⋯ › Plugins and gave it a file yourself) it is kept in assets/ on no row.

No adapter is needed for this: the app knows nothing about the site.

The box is also told which tab the plugin was opened from, and again with each file handed in (DR-3): one word,
`write`, `review`, `history` or `assets`, as `data-studio-tab` on the page's root, there before the app's scripts
run. Sketch picks its menu by it; an app that doesn't look never notices.

## Reading the words and suggesting changes

A plugin can ask for two more things in `plugin.json`, and gets only what it asks for:

```json
{
  "name": "Plain words",
  "licence": "MIT",
  "show": "tab",
  "app": "checker.html",
  "adapter": "adapter.js",
  "asks": ["words", "suggest"]
}
```

- `"words"`: `await studio.words()` gives `{ rows: [{ id, n, dialogue, onScreen }] }`, the open script's rows as
  they read (no formatting marks). Nothing else: no files, names, comments or other scripts.
- `"suggest"`: `await studio.suggest({ row, field, quote, replace, why })` adds a suggestion to Comments in the
  plugin's name ("Plain words (plugin)"), which someone accepts or rejects like any reviewer's. `row` is a row's
  `id`, `field` is `"dialogue"` (the default) or `"on_screen"`, `quote` is words that row has now, `replace` is what
  to put instead, `why` is optional. The site checks every part and the call fails with the reason if one is wrong.
  A plugin can make 30 suggestions while a script is open, and none on a published script. `"suggest"` needs
  `"words"` beside it, and the quote must not run across formatting (bold, a citation).

`studio` is there before the app's own scripts run, so an app written for this site can call it directly. For
someone else's app, left unchanged, the `adapter` is a small script kept beside it (a `.js` file in the same folder)
that runs after the app has loaded, in the same locked box. It works the app for the site: for example

```js
(async () => {
  const { rows } = await studio.words();
  document.querySelector('textarea').value = rows.map((r) => r.dialogue).join('\n');
})();
```

The adapter is a plain script, run once the app's ordinary scripts have run. An app whose own script is a module
(`type="module"`, as many bundled apps are) or deferred starts a moment later, so its adapter should wait for what it
needs to be on the page before using it.

The messages are carried by [Penpal](https://github.com/Aaronius/penpal) (MIT), which is built into the box's page.
The adapter is part of the fingerprint: change it and the plugin is asked about again.

## What an app must be

One self-contained .html file. The locked box loads nothing, so an app that fetches a library from a CDN, its own
.js or .css files, fonts or a server won't work until it is bundled into a single file. `localStorage` and
`sessionStorage` are stand-ins that forget everything when the plugin closes.

## A Claude artifact as a plugin

An app made as a Claude artifact can run here unchanged when it is one .html file (its pictures inside it). Two
things differ from the artifact viewer: Google Fonts don't load (system fonts are used), and its Claude features and
Save (`window.claude`'s "downloads") are missing. Many such apps turn those off by themselves and fall back to
showing the result for a right-click, which the box can't catch. A small adapter gives Save back by handing the app a
stand-in whose `save({ filename, data })` makes an ordinary download, which the site catches as "Save as a new file".
Where the app keeps its "downloads" is the app's own: the first one tried (a photo editor, PL-2, 2026-12-13) exposed
it as `window.__app.S.downloads`, so its adapter is a dozen lines and sends nothing else.

## Full screen

A plugin in a window has a full screen button beside its ✕. The whole window fills the screen, title bar and all, so ✕
and "It made… Save as a new file" stay in reach; Esc or the button brings it back, and closing leaves full screen too.
The site does this, never the plugin: the locked box isn't allowed to take the screen itself (DR-1, 2026-12-18).

## Sketch: a drawing plugin (DR-1)

Sketch is [Excalidraw](https://github.com/excalidraw/excalidraw) 0.18 (MIT), picked by the user on 2026-12-18 over
Klecks and miniPaint (tldraw's licence needs a watermark). Boxes, arrows, text and a pen in a hand-drawn look, for
sketching storyboard panes. The built plugin comes with the big example, in its `plugins/` folder (Kiva, 2026-12-19;
the files are `scripts/bigexample/plugins/sketch/` here): copy that `sketch` folder into your own `plugins/`. Its
source and its test are in the project's files.

- A row's picture opened in Sketch fills a 16:9 pane; draw on top. Its own Save makes `<picture> sketch.png`, the pane
  only, which the site offers as a new file on the row. The PNG carries the drawing inside it: opened in Sketch again,
  every part can still be moved or retyped (saving again makes a new file, as for any plugin).
- Two menus (DR-3, the user's picks 2026-12-21 and 22), picked by the tab Sketch was opened from, with no switch.
  From Review it is **Review note**: select, circle, arrow, pen, text and eraser, the pen in red, the side panel cut
  to colour and line width. From anywhere else it is **Storyboard**: every tool, and under the drawing a row of
  twelve colours (Other… for any colour), a Width slider, and the strip of frames.
- Frames (Storyboard): New frame, Copy frame, Delete frame, a click on a frame's small picture (or `,` and `.`) to go
  to it, Play at 4, 8, 12 or 24 a second. Onion skin shows the frames before in red and the frames after in green,
  fainter the farther they are; Before and After set how many deep (0 to 5 each). The skins are never saved. A
  picture handed in stays behind every frame. Undo works inside the frame shown.
- Polygon, in both menus: set the number of sides (3 to 24), press Polygon, drag it out like the circle.
- Save with several frames makes one PNG of the frame shown that carries every frame: opened in Sketch again, the
  strip is back.
- Save clip (DR-3b), at the end of the strip, makes the frames a see-through video, `<picture> sketch.webm`: each
  frame's drawing alone (no picture behind, no paper), 1920 × 1080, one frame for each beat of the speed chosen beside
  Play. The site offers it as a new file on the row; Use as › a clip on top, sized Full, lays it over the row's
  picture, and a see-through clip on top has no black box and no white edge (below). The clip can't be opened in
  Sketch again: to keep the frames as a picture that can, press Save too, after the clip is saved on the row (the
  site holds one made file at a time, the newest). A frame at a time is encoded, so a long film stays small in memory. Made with the browser's own VP9 (or VP8)
  encoder, written by [Mediabunny](https://github.com/Vanilagy/mediabunny) (MPL-2.0); Mediabunny's own see-through
  encoding starts a worker, which the locked box refuses, so Sketch splits colour and see-through itself.
- A pen with pressure draws lines that thicken as you press, and Excalidraw's pen mode (pen draws, finger pans)
  shows once a pen touches the screen.
- To fit the box it is built into one 4 MB file: its fonts inlined, English only, no Mermaid import, and no Chinese,
  Japanese or Korean hand-drawn font (the system's is used; the box refuses the font fetches, which is expected).
- Pitfall for any bundled app: the site hands a file in as soon as the box loads, before a React app has drawn
  itself, so Sketch keeps an early drop and gives it to Excalidraw once ready. An app that doesn't loses that first file
  (Hand it over again works).

## See-through clips on top (DR-3b)

A WebM video can carry how solid each point is beside its colours. As a clip on top, such a video lies over the
picture with no black box behind it and no white edge, in the timeline's preview and in Export › Video (its preview,
Play and the saved file). Any see-through WebM works (VP8 or VP9 with alpha), not only Sketch's. A row's own video
that is see-through still plays on black: nothing is under it. Other videos on top keep their box and edge.

## Drawing on a frame of the video (DR-2)

With a plugin added, the timeline's preview has a pencil on its bar, in Write and Review (the user's picks,
2026-12-18; mock-up https://claude.ai/artifact/K3nUB515paQJzynstKcEJ6). It pauses, copies the picture the preview
shows at that moment (the row's pictures and any clips on top, 1280 px wide, 720 for an upright video; not the words
laid over it) and hands it to the plugin as any file is handed: `frame 2.4 s into row 3.png`, the seconds counted
from the row's start. With several plugins the pencil lists them ("Draw in Sketch").

When the plugin saves, the bar that catches its download offers Add to a comment on row N beside Save as a new
file. It opens Review's comment box on that row, "on the timeline", with the picture attached under the frame's own
name and "At 0:12: " typed (only for a PNG of at most 50 MB, a comment's limit; anything else is offered as a new
file only); nothing is written until Add comment, and Cancel drops it. The comment is an ordinary one
with an ordinary file (docs/studio-folder.md): no new field. Because the file's name holds the moment, the comment
shows Show 0:12 under the picture, which puts the playhead that far into the row wherever the row starts now. A file
renamed by hand only loses that link.

Nothing here is Sketch's own: any plugin that takes a picture and downloads one works. The locked box is as it was:
the plugin gets one picture and gives one back.

## Adding, and what is agreed

Everyone who opens the folder sees the same plugins; each person adds the ones they want, once per browser. Adding
shows the licence (and its LICENSE file's words, folded, when the folder has one), the source, what the plugin asks for and what a plugin can't do, then Allow. The site keeps a
fingerprint (SHA-256) of plugin.json, the app and its adapter: if any of them changes, the plugin isn't run until it is agreed to again. Remove forgets the
agreement in that browser; the folder stays for everyone else.

## The locked box

A plugin runs in `sandbox.html`, in a frame with `sandbox="allow-scripts"` and its own Content Security Policy:

- no origin, so no reach into the site's page, the folder, IndexedDB or the browser's storage;
- no network sources at all: nothing is fetched, no forms, no pop-ups, no downloads, no top navigation;
- the site's own policy does not loosen for it.

One limit to know: browsers do not let a page's policy switch off WebRTC, so code written to do harm could still send
out what it is given. A plugin is given only the file the person chooses to hand it and, if it asked and was
agreed to, the open script's words, which is why plugins are open source, added by a person who has seen the licence and
source, and pinned by fingerprint.

The downloaded (sealed) file has no locked box: it shows a note instead of plugins.
