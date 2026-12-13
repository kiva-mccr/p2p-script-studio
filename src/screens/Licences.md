# `src/screens/Licences.svelte`

Licences (LI-1): ? › Licences (`#licences`, App.svelte), on the website and in the sealed file. The open-source pieces
the app ships and each one's licence, as the plain text `lib/licences.ts` makes at build time.

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/licences.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The website reads `licences.txt` beside it; the sealed file imports the same text (`virtual:licences`), since it has
  nothing beside it. On the dev server there is no list (it's made by `vite build`): the page says it couldn't load.
