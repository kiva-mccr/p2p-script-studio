# `src/lib/csp.ts`

The Content Security Policy (SE-1): a Vite plugin (in `vite.config.ts`) that puts the policy and
`<meta name="referrer" content="no-referrer">` into the built `index.html`, so the browser itself refuses anything the
app doesn't need: scripts only from this site, no plugins, no forms sent anywhere, and the page can only reach this
site. No other site at all: the speech models are served from it too (SE-5, `lib/models.md`).

- **Used by:** `vite.config.ts`. **Tests:** `tests/unit/csp.test.ts`, `tests/e2e/policy.spec.ts`, and every e2e test
  through `tests/e2e/base.ts` (a test fails if the page broke the policy).

## Rules and pitfalls

- The live site also sends the policy as a header, from Cloudflare (SE-4, `lib/headers.ts`): a change here must be
  made in Cloudflare's rule too, or the daily live check fails.
- A `<meta>` tag because GitHub Pages can't send headers. A meta policy can't hold `frame-ancestors`, `report-uri` or
  `sandbox`, and the browser only applies it from the tag on, so it must come before any script (right after charset).
- Build only (`apply: 'build'`): the dev server's hot reload runs inline scripts the policy would stop. The e2e tests
  run the build, so they run under the policy.
- A new feature that needs something refused (a site, `eval`, a `<style>` tag) fails the e2e tests with the browser's
  message. Add the narrowest source that works, say why beside it, and never `'unsafe-inline'` or `'unsafe-eval'` in
  `script-src`.
- `style-src-attr 'unsafe-inline'` stays: Svelte and KaTeX write `style="…"`. Stylesheets and `<style>` tags still only
  come from the app's own files.
- dnd-kit (AR-7c) adds its drag styles in a `<style>` tag. The policy was not loosened for it: the same rules are
  served from `src/lift.css` and the library adds nothing (screens/Lift.md).
- wavesurfer.js (AS-16d) draws in a shadow root with one fixed `<style>`, and its renderer has no other way to style
  it: `style-src` allows exactly that text by its hash (`WAVESURFER_STYLE`). Updating wavesurfer changes the hash;
  csp.test.ts works it out from node_modules and fails until `WAVESURFER_STYLE` is the new one. The sealed file's
  own policy (lib/sealed.ts) allows the same hash.
- `connect-src data:`: the example's small files are built in as data: URLs and read with `fetch`.
- Hugging Face was allowed for the models until SE-5 (2026-11-19); the deploy now puts pinned copies beside the site.
- Links to other sites (GitHub, a file's link) are navigations the user clicks, which the policy doesn't cover.
- A picture linked from another site is never loaded, so it has no preview anywhere (Write, Review, Print, Files):
  its link shows instead (the user's pick, 2026-11-18). `img-src` stays this site, blob: and data:.
- Google's CSP Evaluator (checked 2026-11-19, issue #329, its `csp_evaluator` 1.1.8 with the strict checks) finds two
  things, both left as they are. "'self' can be problematic if you host JSONP, AngularJS or user uploaded files": the
  site is only the app's own built files (no JSONP, no AngularJS, nobody uploads to it; scripts and their files stay
  in the team's folder). "Consider requiring Trusted Types": would mean rewriting every `{@html}`, Svelte's own
  templates, the workers and the speech runtime, to guard against an injected script that `script-src` (no
  `'unsafe-inline'`) already refuses. Run it again after a change here.
- `frame-src 'self'` is for the wiki's locked box (AP-69, lib/sandbox.md), which has its own `SANDBOX_POLICY`.
