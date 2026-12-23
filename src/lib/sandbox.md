# `public/sandbox.html`

The locked box. Plugins run here too (PL-1a, `screens/PluginBox.svelte`, lib/plugins.md), handed over the same way. First, the wiki's (AP-69): a calculator or simulation (an `.html` file a page shows with `![[name.html]]`) runs
here, framed by `screens/WikiFile.svelte` with `sandbox="allow-scripts"`. The app posts the file's HTML once the frame
says it's ready; its inline script puts it in place, runs its scripts and posts its height back.

- **Where:** this note stays in lib/, not beside the page: everything in public/ is copied to the live site as it
  is (KP-19, 2026-12-13).
- **Tests:** `tests/e2e/wiki.spec.ts` (a calculator runs, can't reach the app), `tests/e2e/plugins.spec.ts` (a plugin does, with the storage stand-in), `tests/unit/csp.test.ts` (the policy).

## Rules and pitfalls

- No `allow-same-origin`: the frame has no origin, so it can't touch the folder, IndexedDB, localStorage or the app's
  page. No `allow-popups`, `allow-forms`, `allow-modals` or top navigation either (no dialogs, as everywhere).
- Its policy (`SANDBOX_POLICY` in lib/csp.ts) lets inline script run but names no address: nothing is fetched, so a
  calculator must be one self-contained file (no CDN libraries). The meta tag must match `policy(SANDBOX_POLICY)`
  (a unit test checks); the app's own policy allows it as `frame-src 'self'`.
- The live site's headers would refuse the frame (`X-Frame-Options: DENY`, `frame-ancestors 'none'`) and inline
  script: a second Cloudflare rule, for `/sandbox.html` only, sets `SANDBOX_HEADERS` (lib/headers.ts) over them. The
  live check fetches it.
- Its script is inline, never a file: the frame has no origin, so the site's `Cross-Origin-Resource-Policy:
  same-origin` refuses any file it asks for (seen on the live site, 2026-12-04; the test server sends no such header).
- Scripts in a parsed document don't run when moved, so each is made again; `DOMContentLoaded` and `load` are sent
  again because they fired before the calculator arrived.
- Messages: only ones whose `source` is the frame count; a height is kept between 60 and 2000 px.
- The sealed app (file://) has no sandbox.html: calculators show a note there.
- `localStorage` and `sessionStorage` are stand-ins made before the HTML runs (PL-1a): a page with no origin throws on
  reading either, which stopped unchanged apps at their first line. They forget everything when the frame goes, and
  are nothing of the site's own storage.
- What the box does not stop (found 2026-12-12, PL-1a; seen in test Chromium): WebRTC. No policy directive switches it
  off (`webrtc 'block'` is "unrecognized" in Chrome), and removing `RTCPeerConnection` in the box would not hold (a
  blank child frame hands out a fresh one). So HTML run here could send out what it is given, to a server its author
  runs. A calculator and a PL-1a plugin are given nothing; never write "can't send anything out" in the app, and
  anything that hands the box data (PL-1b, PL-1c) says so where the person agrees.
- A frame can also take itself to another page of this site (`frame-src 'self'` allows it, nothing else), where the
  site's own headers refuse to be framed; it stays sandboxed with no origin.
- PL-1b, in the box's own script: `give` puts a handed file into the app's `input[type=file]` when it has one, else
  drops it on the middle of the page (dragenter, dragover, drop with a `DataTransfer`). The app's Download is caught, after the app's own click handlers ran (some set the address only then),
  three ways (`link.click()`, a click event sent to a link not in the page as FileSaver.js does, a real click): a
  link with `download` to a blob: made here (`URL.createObjectURL` is wrapped to remember them) or a data: address is
  posted to the site as `{ download: { name, blob } }`. A blob: address can't be fetched under the policy, hence the
  wrap. The app shares this page, so it can post the same messages itself: the site trusts none of them
  (screens/PluginBox.md). A calculator's download is caught too, and WikiFile offers it the same way (WK-1,
  screens/WikiMade.md).
- Not caught: a save through `showSaveFilePicker` (not there without an origin), a new tab or a form.
- `URL.revokeObjectURL` is wrapped too, so a remembered blob goes when the app takes its address back (an image tool
  making an address per edit otherwise kept every one).
- PL-1c: the box's script holds Penpal and `studioBox()` (src/box/studio.ts, put in at build by lib/boxbuild.ts in
  place of `/*STUDIO_BOX*/`). For a plugin (`plugin: true` in the first message) `window.studio` is there before the
  app's scripts run; the adapter (`adapter`, a text) runs after them and after `load`, as an inline script at the end
  of the body. A calculator gets neither, and nothing on the wiki's side answers Penpal. The app shares the page with
  `studio`, so nothing the box sends is trusted by the site.
- The adapter runs after the app's ordinary scripts; a module or deferred script of the app runs later, so an adapter
  for such an app must wait for what it needs (docs/plugins.md, docs/known-gaps.md).
- DR-3, the tab: `where` in the box's script puts `tab` from the first message (a plugin's only) and from each
  handed file's message on the root as `data-studio-tab`, and only one of the four tab words: anything else is left
  out. It is set after the app's HTML replaced the page and before its scripts are made again, so the app reads it
  at its first line. A calculator is told nothing.
- WK-1, Take a picture: the site posts `{ snap: true }` and the box answers `{ snapped: Blob | null }`, a PNG of its
  page drawn by modern-screenshot (MIT, the library Feedback uses), which is built into the box's script with Penpal
  (src/box/studio.ts, `studioSnap`). The library works out an element's usual styles in a blank frame of its own; a
  page with no origin can't reach into any frame (it threw "Blocked a frame with origin null", seen 2026-12-13), so it
  is handed a frame with no window (`sandbox`, the library's own working value, not among its typed options) and
  copies every style instead: fine for a calculator's small page, slow on a page of thousands of parts. A library
  update that stops reading `sandbox` brings the throw back: the e2e test "Take a picture" fails then.
- The picture is what the box says it is: the calculator shares the page and can post `snapped` itself. WikiFile
  reads one only while it is waiting for it, names it itself, and it is only an offer (lib/madefile.md).
- Not in a picture: a video's frame, a WebGL canvas that doesn't keep its drawing, and anything the calculator shows
  only on hover (docs/known-gaps.md).
