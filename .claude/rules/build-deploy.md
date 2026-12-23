---
paths:
  - "package.json"
  - "package-lock.json"
  - ".npmrc"
  - "vite.config.ts"
  - "knip.jsonc"
  - "playwright.config.ts"
  - "scripts/**"
  - ".github/**"
---
# The build, CI and the deploy

How the app is built, tested on GitHub and published, and the rules that keep the supply chain sound. Security rules
for the app's own code are in security.md. Learnt from earlier steps: add a rule here when a step teaches one, and a
test for it when a look at the files can hold it (`tests/unit/rules.test.ts`).

## Pins and dependencies
- Playwright is pinned to 1.63.0 to match this container's Chromium.
- svelte-check needs TypeScript 6 (TypeScript 7 is not supported by it yet).
- `.npmrc` skips onnxruntime-node's CUDA download (a dependency of transformers.js, never used by the app): its GPU
  binary went 404 and broke `npm ci` (2026-11-18).
- onnxruntime-web is listed only for vite.config.ts's sealed build, at exactly the version transformers uses
  (`supplychain.test.ts`): update it with transformers, never alone (Dependabot ignores it).
- Actions are pinned to commit hashes (SE-2; `tests/unit/supplychain.test.ts`), and Tests runs `npm audit --omit=dev`:
  a new advisory fails every PR (fix: update, or `overrides` for a Node-only package; docs/security.md).

## CI
- Pushes to main that change only `.md` files or `docs/` skip the workflows; pull requests always run Tests, because
  the main ruleset requires the `test` check (merge only through a PR, no force-push or deletion).
- Tests (about 4 minutes): types and unit tests on one machine, the browser tests over 4 (`--shard`, 2 at a time each),
  and `test` passes when all have. A PR of only `.md` files outside `docs/example/` and `tests/` skips the browser tests.
- Import rules (LK-1): `npm run imports` (dependency-cruiser, `.dependency-cruiser.cjs`) runs in Tests' unit job. `lib`
  never imports a screen; no new import loop (the three files of History's known loop are named there: take one out
  when its loop is undone, never add one); a worker never reaches a `.svelte.ts` file; the carrying library only
  through lib/carrylib.ts; the app never imports tests/, scripts/ or src/box. A new "only X may import Y" rule goes
  there, not in a regex in rules.test.ts: it follows the real imports, through `.svelte` files too.
- Size ceilings (LK-2): `tests/unit/sizes.test.ts` holds every code file under 400 lines or under its own number
  there (its length on 2026-12-15 plus a tenth), and a number comes down when its file shrinks by a quarter.
  `npm run size` (size-limit, `.size-limit.json`) builds the app and holds the start-up download (index.html, the
  first script, the styles; brotlied) under 155 kB (149 kB on 2026-12-23, PF-23: Settings, the Files window and For IT
  fetched when opened, held by the `start-stays-small` import rule; 259 kB of 260 before). Earlier: 214 kB on 2026-12-17, once the script screen and its rare windows were loaded when opened (IM-1; 497 kB before). Vite 8.4 (2026-12-17) folds the 21 small chunks it used to preload into the first script, so the count rose to 246 kB although the real start-up JavaScript fell (221 kB in one file, from 236 kB in 22). To pass either, split the file or load
  the new part lazily (`import()`); raise a number only on purpose, in the same pull request, with the reason.

- Every job runs on `ubuntu-24.04`, never `ubuntu-latest` (`supplychain.test.ts`): ubuntu-latest began landing on
  26.04, where `playwright install --with-deps` fails on missing font packages (the speed check on PR 568,
  2026-12-10). Move to a newer Ubuntu on purpose, in one PR, once Playwright supports it.

- Speed's save job (the only job with a write token, to `speed-readings`) installs with `npm ci --ignore-scripts`
  and draws the README's charts in a step without the token; only the last step, which pushes, holds it.

## Deploy and the live site
- Live at https://p2p-script-studio.kivamccr.xyz/ (DNS at Cloudflare, a proxied CNAME to kiva-mccr.github.io;
  Cloudflare adds the security headers, SE-4, lib/headers.md; the domain is registered at Hostinger). vite.config.ts
  `base` is `./`, so a build works at any address. `deploy.yml` publishes every push to main that changes code (Pages'
  source: "GitHub Actions").
- deploy.yml builds and uploads in a `build` job and publishes in a `deploy` job (`needs: build`): in one job,
  deploy-pages asked for the 420 MB artifact a second after its upload and was told there was none, then two on a
  re-run (2026-12-10). A failed publish is started again with a new run (Actions › Deploy › Run workflow), not a re-run.
- BX-9: the speech models and the big example are on the files site (https://p2p-files.kivamccr.xyz/, the repo
  kiva-mccr/p2p-script-studio-files, src/lib/filesite.md), not in the deploy: every merge published 420 MB and
  GitHub's publishing ran past its 10 minutes (2026-12-10). The deploy fails before publishing if the files site
  lacks the pinned models (`filesite.ts ready`, which waits up to 40 minutes for one).
- KP-8: deploy.yml's `files` job and bigexample.yml (after a new release) start the files repo's Publish
  (`gh workflow run -R`), with the secret `FILES_PUBLISH_TOKEN`: a fine-grained token, Actions: write on the files
  repo only, expiring 2027-12 (a workflow's own token can't start another repo's workflow). Missing secret: a
  warning, not a failure; the files repo's hourly schedule stays as the fallback.
  Don't edit anything under scripts/bigexample/ for a change elsewhere: Big example builds a new release on any change there.
- A new big example no longer starts Deploy (BX-7, until BX-9): the files site serves it, and bigexample.yml starts
  that site's Publish instead.
