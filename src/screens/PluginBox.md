# `src/screens/PluginBox.svelte`

One plugin running (PL-1a, lib/plugins.md): a line with its name and Remove, then its app in the locked box
(`public/sandbox.html`, lib/sandbox.md), filling the room its tab or window gives it.

- **Used by:** `screens/PluginTab.svelte`, `screens/PluginWindow.svelte`. **Tests:** `tests/e2e/plugins.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- DR-3: the first message and each handed file carry `tab` (`plugged.where()`, the Editor's tab): the box puts that
  one word on its page's root for the app (lib/sandbox.md). It is the only thing of the site's state a plugin is
  told without asking; never send it more that way (a row, a name, the script's title).
- From the fresh-eyes review (PR 923): "Add to a comment" is offered only for a PNG a comment can take (`tooBig`,
  50 MB): it goes under the frame's .png name, and a plugin's file is allowed up to 500 MB as a new file.
- DR-2: a file made from a frame of the preview (`hand.frame`) is offered as "Add to a comment on row N" first, and
  "Save as a new file" still. The comment gets it under the frame's own name (it holds the moment), never the
  plugin's name for it; a plugin in a window closes then, as the comment box is behind it. Nothing is written until
  the comment is added. The same half-second wait as Save's guards it.
- A Save that isn't kept leaves full screen (DR-1): why is a notice on the page, which full screen hides.
- The frame is `sandbox="allow-scripts"` only; never `allow-same-origin`, `allow-downloads`, `allow-popups` or
  `allow-forms` (`rules.test.ts` holds the first).
- It runs only what was agreed to: the files are read again, and a fingerprint other than the agreed one shows "changed
  since you agreed" with Look at it again (which forgets the agreement and opens the Plugins window), never the app.
- Only messages from its own frame are read, and the app's HTML is posted each time the frame says it's ready (an app that reloads itself asks again; posting once left it blank). Nothing
  else a plugin posts is acted on (PL-1c adds the messages, each checked).
- Leaving its tab or closing its window ends the frame: the app starts again next time, and what it held is gone.
- The sealed app has no sandbox.html: a note instead.
- PL-1b, a file in: once the frame says `loaded`, the handed file (`plugged.hand`, for this plugin only) is posted to
  it, and again on a new hand-over or "Hand it over again". The app gets that one file's bytes and name, nothing else.
- PL-1b, a file out: a `download` message is only ever an offer. `caught` keeps it only if `madeFile` takes it
  (lib/madefile.md: a string name and a Blob of 1 byte to 500 MB, the last part of the name, no path, no leading
  dots), keeps the newest alone;
  nothing is written until the person presses Save as a new file, which goes through the Editor's `keepFile`
  (`addAsset`: a new name, never over a file). Any other message a plugin posts does nothing.
- From the fresh-eyes review (PL-1b): the offer keeps the row it was made for; a new offer is ignored while one is being
  saved, and Save can't be pressed for half a second after an offer shows or changes (it pushes the app down, so a
  click meant for the app, or timed by a plugin, would land on it); the name loses control and direction marks; "Saved"
  shows the name the file really got (`keeper` returns its line). The agreed mark is read as its own `$derived`, so
  agreeing to or removing another plugin doesn't start this one again.
- Not refused: a made file with a program's ending (`.exe`, `.lnk`, `.html`). The person sees the whole name before
  saving, and the site never runs it (docs/known-gaps.md).
- PL-1c, the messages: each time the frame says `ready` the old Penpal connection is destroyed and a new one made to
  that frame's window (`answer`), then the app, its adapter and `plugin: true` are posted. `words` and `suggest` are
  always there and each throws unless the agreed plugin.json asked for it, so an author reads why. `words` gives
  `plugged.reader()` (row id, number, dialogue, on screen: no file, name or comment). `suggest` goes to
  `plugged.suggester` (the Editor: `checkSuggestion`, refused on a published script, written as a suggestion by
  "<name> (plugin)"); it is counted before it is written, so thirty sent at once are thirty: 30 is the most per
  plugin while a script is open, and a reload of the app doesn't start the count again.
- A suggestion is a file in `.studio/comments/` everyone sees, written without a click: that is what "suggest" was
  agreed to mean on the Add page. It changes nothing of the script until a person accepts it in Comments.
- Never add a method that hands over more than the Add page says (lib/sandbox.md: the box can't stop WebRTC).
- From the fresh-eyes review (PL-1c): a `ready` inside 250 ms of the last answer is answered at the end of that time
  (never dropped: a dropped one leaves a reloaded app blank), so a plugin can't make the site post its app without
  end; refused suggestions count too (200 tries per opening); the Penpal line is destroyed with the frame (the load
  effect's cleanup). The Editor also refuses a quote that isn't in the words as written (across bold or a citation),
  since Accept could never apply it, and `apply` puts new words in with a function, so `$&` is no pattern.
