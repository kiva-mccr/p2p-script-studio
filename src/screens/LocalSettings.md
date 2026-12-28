# `src/screens/LocalSettings.svelte`

Settings › This computer (LF-1): the folder on this computer by name, what is kept there, Change folder…, Stop using
it, and Allow when the browser wants its OK again. With no folder: what it is for (`LocalWhy.svelte`) and Choose a folder….

- **Used by:** `screens/ComputerSettings.svelte`. **Tests:** `tests/e2e/localfolder.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The folder's name is the person's own: it is in `data-hide` (Feedback's Cover, AP-65).
- A browser gives a picked folder's name, never its path, so only the name can be shown.
- "Stop using it" leaves the files where they are; it only forgets the pick.
- What is kept there is listed in words; add a line as later steps put more in the folder.
- Copies of scripts you open (LF-1c): what they take (counted when Settings opens), the limit in GB, Clear, and
  "Copying N files…" while any wait (`lib/localcopies.svelte.ts`).
- Clear, and a limit of 0, also remove the scripts' text kept here (LF-2a, `clearMirror`); the size shown is the big files' only.
- The limit's label, box and sizes take their look from this file's own styles (a parent's scoped styles don't reach a
  child): keep them the same as "Videos kept in memory" in `ComputerSettings.svelte`. They were missing once after a merge,
  and nothing failed; localcopies.spec.ts now holds the box's height.
