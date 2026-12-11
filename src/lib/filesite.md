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
- Every deploy starts the files repo's Publish itself (KP-8: GitHub ran its hourly schedule once in about 17 hours,
  2026-12-11), and so does a new big-example release (bigexample.yml), with the app repo's secret
  `FILES_PUBLISH_TOKEN`: a fine-grained token, Actions: write on the files repo only. Without the secret both say so
  in a warning and carry on, and the hourly schedule is the fallback. Renew the token before it expires (2027-12).
- The deploy's `ready` waits up to 40 minutes (FILES_WAIT) for the files site to hold a new pin, then fails before
  publishing: if it does, run the files repo's Publish by hand (Actions › Publish › Run workflow), then Deploy again.
- GitHub Pages sends `Access-Control-Allow-Origin: *`, which is what lets the app fetch from it; the files site isn't
  behind Cloudflare (a DNS-only CNAME), so GitHub's own certificate serves it.
- A scheduled workflow in a public repo stops after 60 days with no commit there. The live check fails when the
  files site lags the pins or the newest big example, so a stopped schedule shows.
