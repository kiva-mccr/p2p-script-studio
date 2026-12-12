# `src/screens/ReviewElsewhere.svelte`

The strip at the top of Review when another branch is the one out for review (HI-4d, the user's pick on a card):
"r2 was sent from Shorter cut. You are in the working line, which is not in review." and a button, "Review Shorter
cut", that goes into that branch and opens it on Review. The rows below stay this branch's own.

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/e2e/branchreview.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It shows only in a branch other than the one in review: in that branch Review works as it always has.
- A branch's name is the team's own words, so it is in `data-hide`; "Working line" (script.md) is ours and is not.
- A send that made no official version (nothing had changed since the newest one) has no name to show: the line then
  starts "It was sent for review from …".
- The button's words sit in one span: the shared `.primary` button is a flex box, which drops the space between
  "Review" and the name when they are its own children (seen on the live site, 2026-12-09).
