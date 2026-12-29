# `src/screens/LockedNote.svelte`

The blue note over a published script's Write and Review: "Published, so the script is locked.", with Open the
Published video page and Unpublish to edit. Taken out of Editor.svelte so its tour cards sit beside their parts.

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/e2e/tour.spec.ts`, `tests/e2e/published.spec.ts`.
- **Tour:** its own cards (Part 3), declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- `data-hide` is on nothing here: every word is the app's own (Cover, AP-65).
