# `src/screens/PersonDot.svelte`

A person's dot (ME-1, the user's pick 2026-12-12): their picture ringed by their colour (ME-1b), or the
first letter of their name in a circle of it,
beside their name in comment cards, Credits, History, the People list, the top bar and Settings › You. Three sizes
(`s` 18, `m` 22, `l` 56 pixels).

- **Used by:** `screens/CommentCard.svelte`, `Credits.svelte`, `History.svelte`, `People.svelte`, `Presence.svelte`,
  `YouSettings.svelte`, `WhoAreYou.svelte`. **Tests:** `tests/e2e/you.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- A picture that can't be drawn (its file changed by hand) gives way to the letter (`onerror`).
- The name is given as the record has it: the letter and colour come from `who` (lib/who.svelte.md), so a renamed
  person's older work shows their dot of today.
- `data-hide` and `aria-hidden`: the letter is part of a person's name (Feedback's Cover hides it), and a reader
  hears the name beside it, never the letter twice.
- The fill and the letter's colour are set as `--fill` and `--letter` through `style:` (the page's policy lets a
  script set a style; a colour of a person's own is a value from the folder, checked in `lib/people.ts`).
