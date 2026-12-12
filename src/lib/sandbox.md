# `public/sandbox.html`

The locked box. Plugins run here too (PL-1a, `screens/PluginBox.svelte`, lib/plugins.md), handed over the same way. First, the wiki's (AP-69): a calculator or simulation (an `.html` file a page shows with `![[name.html]]`) runs
here, framed by `screens/WikiFile.svelte` with `sandbox="allow-scripts"`. The app posts the file's HTML once the frame
says it's ready; its inline script puts it in place, runs its scripts and posts its height back.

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
