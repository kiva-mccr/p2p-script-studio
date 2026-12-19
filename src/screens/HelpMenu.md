# `src/screens/HelpMenu.svelte`

The ? at the right end of every top bar (SB-5, board 77; on every screen since issue #219): a menu with Feedback…
(starts Feedback mode, AP-48), See the example (issue #239, left out while in it), GitHub (with GitHub's mark, #232) and "Version: PR #176" (the live version, AP-28: links to its pull request, the title and time on hover).
These used to float in the bottom corners, over the script and the timeline's drawer. On the website it also has
Download sealed (SE-10), and For IT (SE-8, here and in the sealed app) and Licences (LI-1, both too); the sealed app has Update… (SE-13, `update.asked`, App.svelte opens SealedUpdate); in the sealed app GitHub and the download go, and the version is plain text marked sealed.

- **Used by:** `screens/Header.svelte` (a script's bar), `screens/List.svelte`, `screens/Setup.svelte`,
  `screens/DownloadSealed.svelte`, `screens/Export.svelte`, `screens/Teleprompter.svelte`. `tone`: `main` on a screen
  of its own, `dim` behind a script's buttons (a touch dimmer until hovered), `dark` on the Teleprompter's black,
  where the menu opens upwards (its controls sit at the bottom). **Tests:** `tests/e2e/app.spec.ts`, `tests/e2e/feedback.spec.ts`, `tests/e2e/tour.spec.ts`.
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- The ? is a `.round` button (app.css), shared with the list's Settings gear (UX-18); the `dim` and `dark` tones
  restyle it here.

- Feedback mode itself stays in `Feedback.svelte`, mounted once by App: the menu only raises `feedback.asked`
  (`lib/help.svelte.ts`). Mounted inside a top bar, its strip and panel would vanish when the bar changes.
- Closes on a press outside it, on Esc, and when an item is chosen.
- The tour's ? step (AP-53) holds the menu open through `feedback.tour === 'menu'`, beside its own `open`; a click
  away closes only `open`, so the tour keeps it shown until the step is left.
- See the example only raises `example.asked` (`lib/help.svelte.ts`); App opens it, dropping the script's address
  first, or the example would try to open your script's path inside itself.
- Take the tour and Meet the helpers (TR-4, the user's ask 2026-12-19) set `tours` (lib/help.svelte.ts); App.svelte
  opens the example for the tour, and plays the helpers on the script that is open (the user's pick), the example only
  when none is.
