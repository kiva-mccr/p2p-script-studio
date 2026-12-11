# `src/lib/livemd.ts`

Live Markdown in one box (LM-1, the user's pick B, mock-up https://claude.ai/artifact/CTZhEBTeBGanW7u5gwD6AU):
CodeMirror 6 (MIT) holds the text and its Markdown language reads it; this file says how each mark looks. The text is
formatted everywhere, and only the lines a caret or selection is on (while the box has the focus) show their marks.
`liveBox` makes one, `setText` puts in a new text (someone else's save), `setTitle` changes the hidden title,
`toHeading` scrolls to a heading.

- **Used by:** `screens/MarkdownBox.svelte` (fetched by it the first time a box shows), `screens/WikiPage.svelte`
  (`toHeading`). **Tests:** `tests/e2e/wiki.spec.ts`, `untrusted.spec.ts`.

## Rules and pitfalls

- The text is untrusted (SE-3): it reaches the page only as text nodes and CodeMirror's own spans. Widgets set
  `textContent`, never HTML; a web link gets an `href` only for http(s).
- The marks are the app's (lib/format.ts, lib/wikitext.ts): the tree reads headings, emphasis, strikethrough, code,
  links, lists, tick boxes and quotes (`markdownLanguage`, GitHub's flavour); `[[Page]]`, `$equation$` and `<u>` are
  found per line by regex, first, and the tree's marks inside them are left alone (a `*` in an equation).
- The page's policy refuses `<style>` tags, where CodeMirror's styles (style-mod) go. style-mod uses a constructed,
  adopted sheet for a root with no head, and keeps its choice per document, so the first box is made while
  `document.head` reads as nothing (`adoptStyles`, an empty box made and dropped, so nothing else runs meanwhile: Vite's
  loader for KaTeX appends to the head). A newer style-mod that stops keeping that choice breaks the policy test.
- `setText` is a change from outside (someone's save merged in, a version brought back): not a Ctrl+Z step (or undo
  would take out a colleague's line, and the next save make it final) and not typing (`onChange` isn't called).
- Code (fenced, indented, inline) is shown as written: no equations, `[[links]]`, underline or files in it.
- A link over two lines keeps its marks: a view plugin may not replace a line break (CodeMirror throws).
- The hidden title line goes by the box's real focus (`focusIs`), the caret starts after it, and a new title comes in
  through a compartment (`setTitle`).
- CodeMirror draws a widget's sides with `<img class="cm-widgetBuffer">`: a test looking for a picture names it
  (`img[alt=…]`), never the first `img`.
- A file widget's element knows what to unmount (`drawnFiles`): CodeMirror keeps an element when a new widget equals
  the old one, and calls `destroy` on the newer one.
- Block decorations can't come from a view plugin: the hidden title line is a `StateField` (`titleLine`).
- Lines carry `data-hide` (Feedback's cover); a drawn file's box is `data-drawn` instead, so the app's own words in it
  show (lib/feedback.ts).
- A page's front matter (a lesson's facts, WL-1, docs/wiki.md#lessons) is hidden with the title line (`headEnd`), and shows
  only while the caret is in it: before, a lesson page opened with its `key: value` lines on top (seen on the live site).
