# `src/screens/WikiToolsPicture.svelte`

The working pictures of the wiki page's pair of helpers (WK-2, Kiva 2026-12-17: "A and B, pair of helpers") in
Settings › Help and helpers: `wiki-add` (the Add dropdown by the title, off: the row of outlined buttons) and
`wiki-dots` (a ⋯ by the title holding Versions and Save as a major version, off: those as links under the title).

- **Used by:** `screens/HelperSettings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It touches no page and no setting: each button only says it was picked.
- The ⋯ picture keeps Add on, so it shows one switch at a time.
