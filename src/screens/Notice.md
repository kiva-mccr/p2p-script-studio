# `src/screens/Notice.svelte`

The one look for a message (AR-8; the user picked "where it happens, in one look", mock-up
https://claude.ai/artifact/7xL2QTH6qezo7HSE8KiRx6): a box with a coloured left edge for its kind (`problem` red,
`note` grey, `done` green), the words, then any buttons the caller puts in. It stays where the caller draws it.

- **Used by:** every screen that tells the user something went wrong, is waiting or is done.
  **Tests:** `tests/unit/rules.test.ts` (a problem is shown only through it), `tests/e2e/notice.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- A problem is `role="alert"`, the others `role="status"`; a caller's `data-*` lands on the box, and one that passes
  `aria-live` gets no role (the Undo offers: tests and screen readers know the top bar's Saved as the one status). No screen writes `role="alert"` itself (`rules.test.ts`).
- `details` is the message given to `problem()` (lib/problems.md): the copy icon follows the words. Leave it out for
  a message that has nothing to copy.
- Space around it is the caller's, as `--notice-margin` on the tag (`<Notice --notice-margin="8px 0 0">`): a screen's
  scoped style can't reach the box.
- `small` is for a line beside a button or under a box; `lifted` is for one floating over the page (white, with a
  shadow).
- Words that are a person's, a file's or the script's go in `data-hide` inside it, as anywhere (AP-65).
