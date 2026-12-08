# `public/sandbox.html`

The wiki's locked box (AP-69): a calculator or simulation (an `.html` file a page shows with `![[name.html]]`) runs
here, framed by `screens/WikiFile.svelte` with `sandbox="allow-scripts"`. The app posts the file's HTML once the frame
says it's ready; its inline script puts it in place, runs its scripts and posts its height back.

- **Tests:** `tests/e2e/wiki.spec.ts` (a calculator runs, can't reach the app), `tests/unit/csp.test.ts` (the policy).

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
