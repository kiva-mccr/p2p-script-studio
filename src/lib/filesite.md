# `src/lib/filesite.ts`

The files site (BX-9): where the speech models and the big example are served from, https://p2p-files.kivamccr.xyz/,
a GitHub Pages site of its own (the repo kiva-mccr/p2p-script-studio-files). Every merge used to publish them again
with the app, 420 MB, and GitHub's publishing step ran past its 10-minute limit (2026-12-10); now the app's deploy is
a few MB and the files site publishes only when a pin or a big-example release changes.

- **Used by:** `lib/models.ts` (the models' address), `lib/bigexample.ts` and `lib/bigfiles.ts` (the big example),
  `lib/csp.ts` (the policy allows the site), `scripts/filesite.ts` (builds the files site, and the deploy's check
  that it is ready), `scripts/livecheck.ts`. **Tests:** `tests/unit/filesite.test.ts`.

## Rules and pitfalls

- The files site is built by `scripts/filesite.ts`, run by the files repo's own workflow (its `publish.yml`, every
  hour and by hand), which checks out this repo: the code lives here, the files repo holds only that workflow.
- The app's deploy fails, before publishing, if the files site doesn't hold the pinned models yet (a new pin): run
  the files repo's Publish workflow by hand, then Deploy again. The big example just shows up within the hour.
- GitHub Pages sends `Access-Control-Allow-Origin: *`, which is what lets the app fetch from it; the files site isn't
  behind Cloudflare (a DNS-only CNAME), so GitHub's own certificate serves it.
- A scheduled workflow in a public repo stops after 60 days with no commit there. The live check fails when the
  files site lags the pins or the newest big example, so a stopped schedule shows.
