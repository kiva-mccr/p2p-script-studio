# `src/box/studio.ts`

The box's half of a plugin's messages (PL-1c): Penpal 8 (MIT) connecting the locked box to the site that frames it.
Built as one small script and put inside `sandbox.html`'s own inline script by `lib/boxbuild.ts`, since the box can
load no file. It leaves `studioBox()` on the box's window; the box's script calls it for a plugin and gives the
answer to the app and its adapter as `studio` (`studio.words()`, `studio.suggest(change)`).

- **Used by:** `public/sandbox.html` (through the build). **Tests:** `tests/e2e/plugins.spec.ts`, `tests/unit/boxbuild.test.ts`.

## Rules and pitfalls

- Nothing here is trusted by the site: the plugin shares the box's page and can call or fake anything in it. Every
  check is the site's (`screens/PluginBox.svelte`, `checkSuggestion` in lib/plugins.ts).
- `allowedOrigins: ['*']` on both sides: a sandboxed frame's origin is "null", which can't be named. The site's side
  is bound to its own frame's window instead.
- Not imported by the app: knip.jsonc lists it as an entry, and it must import nothing of the app (it would be
  built into the box).
