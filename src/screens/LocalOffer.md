# `src/screens/LocalOffer.svelte`

The offer of a folder on this computer (LF-1, mock-up https://claude.ai/artifact/TLat5gMoJczv6nvRzTcbSw), shown by
`App.svelte` once, after the team's folder opens: Choose a folder… or Skip for now. Either way the list comes next.

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/localfolder.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Never in the example, and never again once skipped or picked: Settings › This computer has it afterwards.
- The picker opens only from a click, so `chooseLocal` is the first thing the handler awaits.
- A wrong pick (the team's folder) is said in the page and the offer stays.
