# `src/appname.ts`

The app's name in one place (AP-70): `APP_NAME` ("P2P Script Studio") and its slug (`p2p-script-studio`), from which
the tab title (vite.config.ts), every sentence that names the app, the sealed file (`<slug>-sealed.html`, lib/sealedfile.ts)
and its update downloads, and this browser's IndexedDB names (`dbName('history')`) are made.

- **Used by:** most of `src/`, vite.config.ts. **Tests:** `tests/unit/appname.test.ts`, `tests/e2e/formernames.spec.ts`.

The logo (the user's drawing, cropped, outside made see-through) is `src/icon.png` (64 px, the tab's icon, put in the
page as data: by vite.config.ts so the sealed file has it too) and `docs/logo.png` (512 px, the README). It is not shown
inside the app (the user's wish).

## Rules and pitfalls

- To rename: change `APP_NAME`, and add the old slug to `FORMER_SLUGS` so each browser drops the old saved data
  (people pick their folder again). Then `UPDATE_DOCS=1 npx vitest run forit` rewrites docs/for-it.md.
- Not derived from it: the site's address (headers.ts, DNS at Cloudflare) and the GitHub repo (version.ts); those
  change outside the code.
- A database name is always `dbName(…)`, never a written-out string: the For IT test finds databases by `dbName(`.
- Nothing that imports this may need a browser or Node only: the build (vite.config.ts) and the page both read it.
- Imported by plain Node too (scripts/livecheck.ts through lib/sealedfile.ts): import it with `.ts` there.
